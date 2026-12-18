const vm=require("vm"),fs=require("fs"),assert=require("assert");
const root="https://nakamahadaiji.github.io/nakamahadaiji/";
const source=fs.readFileSync(__dirname+"/maintenance.js","utf8");
function runtime({release="4.23",href=root+"history-quiz/eras.html",initial={active:false,release,estimatedMinutes:5,estimatedEnd:null}}={}){
 const listeners={},children=[],els={},replaced=[],historyChanges=[];
 const env={status:initial,failed:false,paused:0,resumed:0,pauseResult:true};
 function node(id=""){const attrs=new Set();return {id,tagName:"DIV",hidden:false,textContent:"",isConnected:true,children:[],classList:{toggle(){}},setAttribute:k=>attrs.add(k),hasAttribute:k=>attrs.has(k),toggleAttribute:(k,b)=>b?attrs.add(k):attrs.delete(k),querySelector:s=>els[s]||(els[s]=node(s)),contains(n){return n===this||Object.values(els).includes(n)},focus(){},addEventListener:(k,fn)=>listeners[id+k]=fn}}
 const app=node("app"),header=node("header");children.push(app,header);
 const doc={currentScript:{src:root+"history-quiz-v3/maintenance.js?v="+release},body:{children,appendChild(n){children.push(n)}},documentElement:node("html"),createElement:()=>node("overlay"),addEventListener:(k,fn)=>listeners[k]=fn};
 const loc={href,replace:s=>replaced.push(s)};
 const ctx={window:null,document:doc,location:loc,history:{state:null,replaceState(s,t,url){historyChanges.push(url);loc.href=url}},URL,Intl,Date,AbortController,setTimeout:(fn,ms)=>ms===6000?0:setTimeout(fn,ms),clearTimeout,setInterval(){},fetch:async(url)=>{assert.ok(url.startsWith(root+"history-quiz-v3/maintenance.json?"));if(env.failed)throw Error("offline");return {ok:true,json:async()=>env.status}},addEventListener:(k,fn)=>listeners[k]=fn};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(source,ctx);
 const gate=ctx.AnkiMaintenance;gate.attach({pause(){env.paused++;return env.pauseResult},resume(){env.resumed++}});
 return {gate,env,loc,app,els,listeners,replaced,historyChanges};
}
(async()=>{
 const {gate,env,loc,app,els,listeners,replaced}=runtime();
 await gate.check();assert.equal(gate.state,"open");assert.equal(app.hasAttribute("inert"),false);
 assert.equal(loc.href,root+"history-quiz/eras.html?v=4.23");
 assert.equal(gate.studentUrl("./"),root+"history-quiz/?v=4.23");
 assert.equal(gate.studentUrl("prefectures.html"),root+"history-quiz/prefectures.html?v=4.23");
 env.status={...env.status,active:true};await gate.check();assert.equal(gate.state,"maintenance");assert.equal(app.hasAttribute("inert"),true);assert.equal(els["#maintenance-title"].textContent,"アップデート中");assert.ok(els["#maintenance-time"].textContent.includes("約5分"));assert.ok(env.paused);
 let stopped=0;listeners.click({target:app,preventDefault(){stopped++},stopImmediatePropagation(){stopped++}});assert.equal(stopped,2);assert.equal(replaced.length,0);
 env.status.estimatedEnd=new Date(Date.now()-60000).toISOString();await gate.check();assert.ok(els["#maintenance-time"].textContent.includes("最終確認中"));assert.equal(gate.state,"maintenance");
 env.failed=true;await gate.check();assert.equal(gate.state,"maintenance");env.failed=false;
 env.status={...env.status,active:false};await gate.check();assert.equal(gate.state,"open");assert.equal(app.hasAttribute("inert"),false);assert.ok(env.resumed>=2);
 env.failed=true;await gate.check();assert.equal(gate.state,"offline");assert.equal(app.hasAttribute("inert"),true);env.failed=false;
 env.status={...env.status,release:"4.24"};env.pauseResult=false;await gate.check();assert.equal(gate.state,"reload");assert.equal(els["#maintenance-action"].disabled,true);assert.equal(replaced.length,0);
 env.pauseResult="unsaved";gate.settled();assert.equal(els["#maintenance-action"].disabled,false);assert.ok(els["#maintenance-detail"].textContent.includes("保存できませんでした"));assert.equal(replaced.length,0);
 listeners["#maintenance-actionclick"]();await new Promise(r=>setTimeout(r,20));assert.equal(replaced.length,1);assert.ok(replaced[0].includes("v=4.24&_update=4.24-"));
 // When a later release succeeds, migrate automatically once, never while maintenance is active.
 const a=runtime();await a.gate.check();a.env.status={active:true,release:"4.24"};await a.gate.check();assert.equal(a.replaced.length,0);
 a.env.status.active=false;a.env.pauseResult=false;await a.gate.check();assert.equal(a.replaced.length,0);
 a.env.pauseResult=true;a.gate.settled();assert.equal(a.replaced.length,1);assert.ok(a.replaced[0].includes("v=4.24&_update=4.24-"));assert.equal(a.els["#maintenance-action"].hidden,true);
 await a.gate.check();assert.equal(a.replaced.length,1);
 // A successful update keeps the versioned address, dropping only the one-time cache-buster.
 const updated=runtime({release:"4.24",href:a.replaced[0]});await updated.gate.check();assert.equal(updated.gate.state,"open");
 assert.equal(updated.loc.href,root+"history-quiz/eras.html?v=4.24");assert.equal(updated.replaced.length,0);
 assert.equal(updated.gate.studentUrl("./"),root+"history-quiz/?v=4.24");
 // Even if the host serves stale HTML after a forced fetch, do not enter an auto-reload loop.
 const stale=runtime({release:"4.23",href:a.replaced[0],initial:{active:false,release:"4.24"}});await stale.gate.check();assert.equal(stale.gate.state,"reload");assert.equal(stale.replaced.length,0);assert.equal(stale.els["#maintenance-action"].hidden,false);
 assert.ok(stale.loc.href.includes("_update=4.24-"));
 // Network failure while a card transaction is finishing cannot trigger reload from a stale status.
 const offline=runtime();await offline.gate.check();offline.env.status.release="4.24";offline.env.pauseResult=false;await offline.gate.check();offline.env.failed=true;await offline.gate.check();offline.env.pauseResult=true;offline.gate.settled();assert.equal(offline.replaced.length,0);offline.env.failed=false;await offline.gate.check();assert.equal(offline.replaced.length,1);
 console.log("PASS: maintenance locks, versioned navigation, auto-update after save, cache-buster retained until verified, manual fallback, no reload loop, network loss safety");
})().catch(e=>{console.error(e);process.exit(1)});
