import {firebaseConfig} from "./firebase-config.js?v=4.11";
if(firebaseConfig?.projectId&&firebaseConfig?.apiKey&&firebaseConfig?.authDomain){
 const cloud={enabled:true,user:null,status:"連携を確認中…",ready:false,busy:false,syncing:false,loadingProfile:false};
 window.ankiCloud=cloud;
 let sdk,auth,db,timer,inflight=null,revision=0,syncedRevision=0,authGeneration=0;
 const active=window.ANKI_EDITION;
 const sessionKey="anki-tobatsu-v3:cloud-session";
 const keyFor=(edition,uid)=>edition.storageKey+":"+uid;
 let switching=false;
 const safeView=()=>view!=="battle"&&view!=="result";
 // Update the existing status controls without disturbing a worksheet or an active battle.
 const repaint=()=>{
  for(const node of document.querySelectorAll("[data-cloud-panel]")){
   node.outerHTML=V2.cloudPanel();
  }
  for(const node of document.querySelectorAll("[data-cloud-save-status]"))node.textContent=cloud.status;
 };
 const status=s=>{cloud.status=s;repaint()};
 const refresh=()=>{if(safeView()&&["title","allcards","home","history","collection","review"].includes(view)&&!document.querySelector(".worksheet-view"))render();else repaint()};
 const accountActive=uid=>cloud.user?.uid===uid&&auth?.currentUser?.uid===uid&&!switching;
 const currentProfile=(edition,uid)=>!titlePage&&edition.id===active.id&&activeStoreKey===keyFor(edition,uid)?stats:V2.readStats(keyFor(edition,uid),edition);
 const cloudSnapshot=(profile,edition)=>{const data=V2.sanitize(profile,edition);delete data.challengeRun;return data};
 const hasProgress=data=>data.best>0||data.challengeBest>0||data.hardCleared||data.history.length||Object.keys(data.cards).length||Object.keys(data.records).length||Object.keys(data.reviewMemory).length||Object.values(data.cardWallet||{}).some(w=>w.earned.length||w.spent.length||w.cleared);
 async function syncEdition(edition,uid){
   const key=keyFor(edition,uid),local=cloudSnapshot(currentProfile(edition,uid),edition);
   const ref=sdk.doc(db,"players_v3",uid,"editions",edition.id);
   const merged=await sdk.runTransaction(db,async tx=>{
     if(!accountActive(uid))throw Error("account changed");
     const snap=await tx.get(ref);
     let remote={};
     if(snap.exists()){
      const payload=snap.data()?.payload;
      if(typeof payload!=="string")throw Error("invalid saved data");
      remote=JSON.parse(payload);
      if(!remote||typeof remote!=="object"||Array.isArray(remote))throw Error("invalid saved data");
     }
     const data=cloudSnapshot(V2.merge(local,remote,edition),edition);
     const payload=JSON.stringify(data);
     if(new TextEncoder().encode(payload).length>350000)throw Error("save too large");
     if(accountActive(uid)&&((snap.exists()&&payload!==JSON.stringify(cloudSnapshot(remote,edition)))||(!snap.exists()&&hasProgress(data)))){
      tx.set(ref,{payload,updatedAt:sdk.serverTimestamp()});
     }
     return data;
   });
   if(!accountActive(uid))return;
   // Re-read the latest device profile so an answer made during network I/O is not discarded.
   const latest=V2.merge(currentProfile(edition,uid),merged,edition);
   if(!titlePage&&edition.id===active.id&&activeStoreKey===key){stats=latest;save()}
   else localStorage.setItem(key,JSON.stringify(latest));
 }
 async function sync(){
  if(!cloud.user||!db||switching)return false;
  if(inflight)return inflight
  const uid=cloud.user.uid;
  if(!accountActive(uid))return false;
  const targets=titlePage?window.ANKI_EDITIONS:[active];
  clearTimeout(timer);cloud.syncing=true;status("同期中…");
  inflight=(async()=>{
   try{
    // Do not report success for a revision that changed while the cloud request was in flight.
    do{
     const requestedRevision=revision;
     const results=await Promise.allSettled(targets.map(edition=>syncEdition(edition,uid)));
     if(results.some(r=>r.status==="rejected"))throw results.find(r=>r.status==="rejected").reason;
     if(!accountActive(uid))return false;
     syncedRevision=requestedRevision;
    }while(syncedRevision!==revision);
    cloud.status="クラウド同期済み";refresh();
    return true;
   }catch(e){
    if(accountActive(uid))status(typeof deviceSaved!=="undefined"&&!deviceSaved?"保存できませんでした。再度同期してください。":"同期できませんでした（端末に保存済み）");
    console.warn("Cloud sync",e.code||"error");return false;
   }finally{
    cloud.syncing=false;inflight=null;repaint();
   }
  })();
  return inflight;
 }
 // Spending uses the same private document and a transaction, not a new server or collection.
 // A stale device must not spend a card that has already been used on another device.
 cloud.spendCard=async(k,valid=()=>true)=>{
  const uid=cloud.user?.uid,edition=active,key=uid?keyFor(edition,uid):null;
  if(!uid||!db||!accountActive(uid)||titlePage||activeStoreKey!==key||!["easy","normal","hard"].includes(k)||!valid())return false;
  const local=cloudSnapshot(currentProfile(edition,uid),edition),ref=sdk.doc(db,"players_v3",uid,"editions",edition.id);
  try{
   const result=await sdk.runTransaction(db,async tx=>{
    if(!accountActive(uid))throw Error("account changed");
    const snap=await tx.get(ref);let remote={};
    if(snap.exists()){
     const payload=snap.data()?.payload;
     if(typeof payload!=="string")throw Error("invalid saved data");
     remote=JSON.parse(payload);
     if(!remote||typeof remote!=="object"||Array.isArray(remote))throw Error("invalid saved data");
    }
    const data=cloudSnapshot(V2.merge(local,remote,edition),edition),ok=valid()&&V2.spendCard(data,k);
    if(ok){
     const payload=JSON.stringify(data);
     if(new TextEncoder().encode(payload).length>350000)throw Error("save too large");
     tx.set(ref,{payload,updatedAt:sdk.serverTimestamp()});
    }
    return {data,ok};
   });
   if(!accountActive(uid)||activeStoreKey!==key)return false;
   stats=V2.merge(currentProfile(edition,uid),result.data,edition);save();
   return result.ok;
  }catch(e){console.warn("Card spend",e.code||"error");return false}
 };
 cloud.sync=sync;
 cloud.queue=()=>{
  if(!cloud.user||switching)return;
  revision++;clearTimeout(timer);
  if(!cloud.syncing){status("クラウド保存待ち");timer=setTimeout(sync,350)}
 };
 // Retry unsaved changes when a device comes back online or the learner returns to the app.
 const retryPending=()=>{if(cloud.user&&!switching&&!cloud.syncing&&(revision!==syncedRevision||cloud.status.startsWith("同期できません")||cloud.status.startsWith("保存できません")))sync()};
 window.addEventListener?.("online",retryPending);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)retryPending()});
 cloud.login=async()=>{
  if(!auth||!cloud.ready||cloud.busy||switching||!safeView())return;
  if(!confirm("Googleアカウント用の成績・カードに切り替えます。この端末の未連携データは別に残ります。"))return;
  cloud.busy=true;status("Googleログイン中…");
  try{
   // Popup uses an explicit user gesture; the Firebase auth handler owns the account transition.
   await sdk.signInWithPopup(auth,new sdk.GoogleAuthProvider());
  }catch(e){
   cloud.busy=false;status(e.code==="auth/popup-closed-by-user"?"この端末に保存中":e.code==="auth/popup-blocked"?"ポップアップを許可して再試行":"ログインできませんでした");console.warn("Sign in",e.code||"error");
  }
 };
 cloud.logout=async()=>{
  if(!auth||!cloud.user||switching||cloud.busy||!safeView())return;
  cloud.busy=true;repaint();
  try{
   const ok=await sync();
   if(!ok&&!confirm("未同期の記録はこの端末に残ります。ログアウトしますか？"))return;
   // Let pending writes complete before changing the account.
   await sdk.signOut(auth);
  }catch(e){status("ログアウトできませんでした");console.warn("Sign out",e.code||"error")}
  finally{cloud.busy=false;repaint()}
 };
 repaint();
 try{
  const base="https://www.gstatic.com/firebasejs/13.5.1/";
  const [appSdk,authSdk,dbSdk]=await Promise.all([import(base+"firebase-app.js"),import(base+"firebase-auth.js"),import(base+"firebase-firestore.js")]);
  sdk={...appSdk,...authSdk,...dbSdk};
  const fire=sdk.initializeApp(firebaseConfig,"anki-tobatsu-v3");
  auth=sdk.getAuth(fire);db=sdk.getFirestore(fire);
  // Keep the account for this browser session, not permanently on a shared school device.
  await sdk.setPersistence(auth,sdk.browserSessionPersistence);
  sdk.onAuthStateChanged(auth,async user=>{
   const generation=++authGeneration;
   switching=true;cloud.ready=false;cloud.busy=true;clearTimeout(timer);
   const changed=(cloud.user?.uid||null)!==(user?.uid||null);
   // A late auth callback must not switch data in the middle of a battle or its results screen.
   while(changed&&!safeView()&&generation===authGeneration)await new Promise(resolve=>setTimeout(resolve,500));
   if(generation!==authGeneration)return;
   if(inflight)await inflight;
   if(generation!==authGeneration)return;
   cloud.user=user;activeStoreKey=user?keyFor(active,user.uid):storeKey;
   revision=syncedRevision=0;cloud.loadingProfile=!!user;
   try{if(user)sessionStorage.setItem(sessionKey,"1");else sessionStorage.removeItem(sessionKey)}catch{}
   if(!titlePage&&changed){stats=V2.readStats(activeStoreKey);save()}
   switching=false;cloud.ready=true;cloud.busy=false;
   cloud.status=user?"記録を読み込み中…":"この端末に保存中";
   refresh();
   if(user){await sync();if(generation===authGeneration){cloud.loadingProfile=false;refresh()}}
   if(generation===authGeneration)window.resumeMaintenanceBattle?.();
  },e=>{
   switching=false;cloud.ready=false;cloud.busy=false;cloud.loadingProfile=false;status("クラウド接続を利用できません");console.warn("Auth state",e.code||"error");
   try{sessionStorage.removeItem(sessionKey)}catch{}
  });
 }catch(e){cloud.ready=false;cloud.busy=false;cloud.loadingProfile=false;try{sessionStorage.removeItem(sessionKey)}catch{}status("クラウド接続を利用できません");console.warn("Firebase initialization",e.code||"error")}
}
