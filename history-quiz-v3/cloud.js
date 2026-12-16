import {firebaseConfig} from "./firebase-config.js";
if(firebaseConfig?.projectId&&firebaseConfig?.apiKey&&firebaseConfig?.authDomain){
 const cloud={enabled:true,user:null,status:"連携を確認中…"};
 window.ankiCloud=cloud;
 let sdk,auth,db,timer,syncing=false,pending=false,switching=false;
 const repaint=()=>{if(view==="history"&&!switching)V2.history()};
 const status=s=>{cloud.status=s;repaint()};
 async function sync(){
  if(!cloud.user||!db||switching)return;
  if(syncing){pending=true;return}
  const uid=cloud.user.uid,key=storeKey+":"+uid;
  if(activeStoreKey!==key)return;
  syncing=true;status("同期中…");
  try{
   const snapshot=V2.sanitize(stats);delete snapshot.challengeRun;
   const ref=sdk.doc(db,"players_v3",uid,"editions",window.ANKI_EDITION.id);
   const merged=await sdk.runTransaction(db,async tx=>{
     const snap=await tx.get(ref);
     let remote={};
     if(snap.exists())remote=JSON.parse(snap.data().payload);
     const data=V2.merge(snapshot,remote);delete data.challengeRun;
     const payload=JSON.stringify(data);
     tx.set(ref,{payload,updatedAt:sdk.serverTimestamp()});
     return data;
   });
   if(activeStoreKey===key&&cloud.user?.uid===uid){stats=V2.merge(stats,merged);save();status("クラウド同期済み")}
  }catch(e){status("同期できませんでした（端末に保存済み）");console.warn("Cloud sync",e.code||"error")}
  finally{syncing=false;if(pending){pending=false;cloud.queue()}}
 }
 cloud.sync=sync;cloud.queue=()=>{clearTimeout(timer);timer=setTimeout(sync,500)};
 cloud.login=async()=>{
  if(!auth||switching||view==="battle")return;
  if(!confirm("Googleアカウント用の成績・カードに切り替えます。この端末の未連携データは別に残ります。"))return;
  try{await sdk.signInWithPopup(auth,new sdk.GoogleAuthProvider())}
  catch(e){status("ログインできませんでした");console.warn("Sign in",e.code||"error")}
 };
 cloud.logout=async()=>{
  if(!auth||switching||view==="battle")return;
  try{await sync();await sdk.signOut(auth)}catch{status("ログアウトできませんでした")}
 };
 try{
  const base="https://www.gstatic.com/firebasejs/13.5.1/";
  const [appSdk,authSdk,dbSdk]=await Promise.all([import(base+"firebase-app.js"),import(base+"firebase-auth.js"),import(base+"firebase-firestore.js")]);
  sdk={...appSdk,...authSdk,...dbSdk};
  const fire=sdk.initializeApp(firebaseConfig,"anki-tobatsu-v3");
  auth=sdk.getAuth(fire);db=sdk.getFirestore(fire);
  await sdk.setPersistence(auth,sdk.browserSessionPersistence);
  // An account transition never switches a player's save in the middle of a battle.
  sdk.onAuthStateChanged(auth,async user=>{
   switching=true;
   while(view==="battle"||view==="result"){await new Promise(resolve=>setTimeout(resolve,1000))}
   cloud.user=user;activeStoreKey=user?storeKey+":"+user.uid:storeKey;
   stats=V2.readStats(activeStoreKey);save();switching=false;
   status(user?"端末の記録を読み込みました":"この端末に保存中");render();
   if(user)await sync();
  });
 }catch(e){status("クラウド接続を利用できません");console.warn("Firebase initialization",e.code||"error")}
}
