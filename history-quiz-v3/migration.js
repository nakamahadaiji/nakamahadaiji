// Explicit one-time transfer only. This module is imported after consent, never during play.
import {firebaseConfig} from "./firebase-config.js?v=4.11";
let sdk,fire,auth,db;
export const ready=()=>!!(sdk&&auth&&db);
export async function prepare(){
 if(ready())return;
 const base="https://www.gstatic.com/firebasejs/13.5.1/";
 const [a,b,c]=await Promise.all([import(base+"firebase-app.js"),import(base+"firebase-auth.js"),import(base+"firebase-firestore.js")]);
 sdk={...a,...b,...c};
 try{
 fire=sdk.initializeApp(firebaseConfig,"anki-tobatsu-migration");
 // Never restore a persistent sign-in or persist migration credentials.
 auth=sdk.initializeAuth(fire,{persistence:sdk.inMemoryPersistence,popupRedirectResolver:sdk.browserPopupRedirectResolver});
 db=sdk.initializeFirestore(fire,{localCache:sdk.memoryLocalCache()});
 }catch(error){await close();throw error}
}
export async function fetchOld(editions){
 if(!sdk||!auth||!db)throw Error("先に引き継ぎ機能を準備してください。");
 try{
  const provider=new sdk.GoogleAuthProvider();
  provider.setCustomParameters({prompt:"select_account"});
  const credential=await sdk.signInWithPopup(auth,provider);
  const uid=credential.user.uid;
  if(sdk.getAdditionalUserInfo(credential)?.isNewUser)throw Error("旧データのあるアカウントではありません。当時のアカウントで再試行してください。");
  const pairs=await Promise.all(editions.map(async e=>{
   const snap=await sdk.getDocFromServer(sdk.doc(db,"players_v3",uid,"editions",e.id));
   if(!snap.exists())return null;
   const payload=snap.data()?.payload;
   if(typeof payload!=="string")throw Error("旧保存データを確認できません。変更は行っていません。");
   return [e.id,window.AnkiSave.clean(JSON.parse(payload),e)];
  }));
  return {uid,profiles:Object.fromEntries(pairs.filter(Boolean))};
 }finally{
  // No database writes and no account deletion. Sign out even on failure.
  await close();
 }
}

async function close(){
 if(auth)try{await sdk.signOut(auth)}catch{}
 if(db)try{await sdk.terminate(db)}catch{}
 if(fire)try{await sdk.deleteApp(fire)}catch{}
 sdk=fire=auth=db=null;
}
