const vm=require("vm"),fs=require("fs"),assert=require("assert");
const file=n=>fs.readFileSync(__dirname+"/"+n,"utf8");
const remote=new Map(),writes=[];
const guest=new Map();
const E=(id,edition,mode="hard",at=1)=>({id,at:1700000000000+at,mode,title:"難しい",edition,score:1800,correct:12,total:13,win:true,full:true,range:"all"});
const pg=E("guest","遺跡・古墳・寺院編");
guest.set("anki-tobatsu-v3:sites-temples",JSON.stringify({history:[pg],cards:{hard:{record:pg}},best:1800}));
const ele=()=>({innerHTML:"",textContent:"",dataset:{},style:{},classList:{add(){},toggle(){}},append(){},appendChild(){},remove(){},querySelector(){return null},getContext(){return new Proxy({},{get(t,p){return t[p]||(()=>{})},set(t,p,v){t[p]=v;return true}})},focus(){}});
function runtime(editionId,title,cache,initialUser){
 const els=new Map(),get=s=>{if(s===".worksheet-view")return null;if(!els.has(s))els.set(s,ele());return els.get(s)};
 const auth={currentUser:initialUser?{uid:initialUser}:null};let onChange;let fail=false;let nextUser="a";let pauseNext=null;
 const sdk={initializeApp:()=>({}),getAuth:()=>auth,getFirestore:()=>({}),browserSessionPersistence:"session",setPersistence:async()=>{},GoogleAuthProvider:class{},onAuthStateChanged(_,cb){onChange=cb;return ()=>{}},signInWithPopup:async()=>{auth.currentUser={uid:nextUser};await onChange(auth.currentUser)},signOut:async()=>{auth.currentUser=null;await onChange(null)},doc:(_, ...parts)=>parts.join("/"),serverTimestamp:()=>({timestamp:true}),runTransaction:async(_,cb)=>{
  if(fail)throw Error("offline");
  if(pauseNext){const gate=pauseNext;pauseNext=null;gate.started();await gate.wait}
  let mutation=null;
  const ret=await cb({get:async path=>{assert.equal(path.split("/")[1],auth.currentUser.uid);return {exists:()=>remote.has(path),data:()=>remote.get(path)}},set:(path,value)=>{assert.equal(path.split("/")[1],auth.currentUser.uid);mutation=[path,value]}});
  if(mutation){remote.set(...mutation);writes.push(mutation)}
  return ret;
 }};
 const ses=new Map(),ctx={window:null,console,TextEncoder,document:{body:{dataset:title?{page:"title"}:{edition:editionId}},querySelector:get,querySelectorAll(){return []},createElement:ele,addEventListener(){}},location:{pathname:title?"/history-quiz/":"/history-quiz/"+editionId+".html"},localStorage:{getItem:k=>cache.get(k)||null,setItem:(k,v)=>cache.set(k,v)},sessionStorage:{getItem:k=>ses.get(k)||null,setItem:(k,v)=>ses.set(k,v),removeItem:k=>ses.delete(k)},setTimeout,clearTimeout,setInterval(){},confirm:()=>true,alert(){},scrollTo(){},fetch:async()=>({ok:true,json:async()=>({quests:[]})}),crypto:require("crypto").webcrypto,__sdk:sdk};
 ctx.window=ctx;vm.createContext(ctx);
 for(const n of ["editions.js","forest-art.js",title||editionId==="sites-temples"?"data.js":editionId==="prefectures"?"prefectures-data.js":"eras-data.js",...editionId==="prefectures"&&!title?["basic-quiz.js","japan-map-data.js","map-quiz.js"]:[], "review.js","features.js","app.js"])vm.runInContext(file(n),ctx,{filename:n});
 const src=file("cloud.js").replace(/^import .*?;\n/,'const firebaseConfig={projectId:"test",apiKey:"test",authDomain:"test"};\n').replace(/const \[appSdk,authSdk,dbSdk\]=await Promise\.all\([^\n]*\);/,"const [appSdk,authSdk,dbSdk]=[__sdk,__sdk,__sdk];");
 const run=s=>vm.runInContext(s,ctx);
 return {run,ctx,html:()=>get("#app").innerHTML,ready:async()=>{await run("(async()=>{"+src+"})()");await onChange(auth.currentUser)},setUser:id=>nextUser=id,setFailure:v=>fail=v,pause:()=>{let release,started;const wait=new Promise(r=>release=r),entered=new Promise(r=>started=r);pauseNext={wait,started};return {release,entered}}};
}
const path=(uid,edition)=>"players_v3/"+uid+"/editions/"+edition;
(async()=>{
 const a=runtime("sites-temples",true,guest,null);await a.ready();
 const guestJSON=guest.get("anki-tobatsu-v3:sites-temples");
 assert.ok(a.ctx.ankiCloud.ready&&!a.ctx.ankiCloud.user);
 const geo=E("geo-a","都道府県編","hard"),era=E("era-a","時代区分編","hard");
 remote.set(path("a","prefectures"),{payload:JSON.stringify({history:[geo],best:1900,cards:{hard:{record:geo}},reviewMemory:{"2001":{wrong:0,right:{map:{first:1700000000000,last:1700100000000}},confirmed:{first:1700000000000,at:1700100000000}}}})});
 remote.set(path("a","eras"),{payload:JSON.stringify({history:[era],best:2000,cards:{hard:{record:era}}})});
 await a.ctx.ankiCloud.login();
 assert.equal(a.ctx.ankiCloud.user.uid,"a");assert.equal(a.ctx.ankiCloud.status,"クラウド同期済み");
 assert.equal(guest.get("anki-tobatsu-v3:sites-temples"),guestJSON);
 assert.ok(!remote.has(path("a","sites-temples")));
 assert.equal(JSON.parse(guest.get("anki-tobatsu-v3:prefectures:a")).history[0].id,"geo-a");
 assert.equal(JSON.parse(guest.get("anki-tobatsu-v3:eras:a")).history[0].id,"era-a");
 a.run('changeView("allcards")');assert.ok(a.html().includes("都道府県編")&&a.html().includes("時代区分編")&&a.html().includes("若葉の探検者"));
 // A chapter in another browser receives account A's own cloud save.
 const deviceB=new Map(),b=runtime("prefectures",false,deviceB,"a");await b.ready();
 assert.equal(b.run("stats.history[0].id"),"geo-a");
 assert.equal(b.run("activeStoreKey"),"anki-tobatsu-v3:prefectures:a");
 b.run('stats.history.push(...Array.from({length:35},(_,i)=>({id:"new-"+i,at:1800000000000+i,mode:"easy",title:"易しい",edition:"都道府県編",score:i,total:12,correct:12,full:true,win:true,range:"all"})));stats.best=9999;stats.challengeRun={version:3,at:5};save()');
 await b.ctx.ankiCloud.sync();
 const saved=JSON.parse(remote.get(path("a","prefectures")).payload);
 assert.equal(saved.history.length,30);assert.equal(saved.best,9999);assert.ok(!("challengeRun" in saved));assert.equal(b.run("stats.challengeRun.version"),3);
 assert.equal(saved.history[0].id,"new-34");
 // Local changes made while a sync is outstanding must be uploaded before reporting success.
 const gate=b.pause();
 b.run('stats.best=10000;save();V2.queueCloud()');
 assert.equal(b.ctx.ankiCloud.status,"クラウド保存待ち");
 const pending=b.ctx.ankiCloud.sync();await gate.entered;
 b.run('stats.best=10001;save();V2.queueCloud()');
 assert.equal(b.ctx.ankiCloud.status,"同期中…");
 gate.release();assert.equal(await pending,true);
 assert.equal(JSON.parse(remote.get(path("a","prefectures")).payload).best,10001);
 assert.equal(b.ctx.ankiCloud.status,"クラウド同期済み");
 console.log("PASS: queued revision of a profile saved before displaying sync success");
 // Two devices have the same single normal-card token. A transaction consumes it only once.
 const c=runtime("prefectures",false,new Map(),"a");await c.ready();
 assert.equal(b.run('V2.stockCount(stats,"hard")'),1);assert.equal(c.run('V2.stockCount(stats,"hard")'),1);
 assert.equal(await b.ctx.ankiCloud.spendCard("hard"),true);
 assert.equal(await c.ctx.ankiCloud.spendCard("hard"),false);
 assert.equal(c.run('V2.stockCount(stats,"hard")'),0);
 await b.ctx.ankiCloud.sync();
 assert.equal(b.run('V2.stockCount(stats,"hard")'),0);
 assert.ok(!JSON.parse(remote.get(path("a","prefectures")).payload).cards.hard);
 assert.equal(await b.ctx.ankiCloud.spendCard("oni80"),false);
 console.log("PASS: atomic cloud card spend, stale second device cannot restore or reuse the last token");
 // Device A now sees the same profile without mixing editions.
 await a.ctx.ankiCloud.sync();assert.equal(JSON.parse(guest.get("anki-tobatsu-v3:prefectures:a")).best,10001);
 assert.equal(JSON.parse(guest.get("anki-tobatsu-v3:eras:a")).best,2000);
 await a.ctx.ankiCloud.logout();assert.equal(a.ctx.ankiCloud.user,null);assert.equal(guest.get("anki-tobatsu-v3:sites-temples"),guestJSON);
 a.setUser("b");await a.ctx.ankiCloud.login();assert.equal(a.ctx.ankiCloud.user.uid,"b");assert.ok(!remote.has(path("b","prefectures")));
 assert.ok(!JSON.parse(guest.get("anki-tobatsu-v3:prefectures:b")||"{}").history?.length);
 a.setFailure(true);assert.equal(await a.ctx.ankiCloud.sync(),false);assert.ok(a.ctx.ankiCloud.status.includes("端末に保存済み"));
 console.log("PASS: guest preservation, account isolation, four-edition title restoration, cross-device sync, history cap, local-only interrupted challenge, offline fallback, logout.");
})().catch(e=>{console.error(e);process.exit(1)});
