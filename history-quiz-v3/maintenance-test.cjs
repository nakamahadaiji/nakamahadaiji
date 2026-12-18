const vm=require("vm"),fs=require("fs"),assert=require("assert");
const root="https://nakamahadaiji.github.io/nakamahadaiji/";
const listeners={},children=[],els={},replaced=[];
function node(id=""){const attrs=new Set();return {id,tagName:"DIV",hidden:false,textContent:"",isConnected:true,children:[],classList:{toggle(){}},setAttribute:k=>attrs.add(k),hasAttribute:k=>attrs.has(k),toggleAttribute:(k,b)=>b?attrs.add(k):attrs.delete(k),querySelector:s=>els[s]||(els[s]=node(s)),contains(n){return n===this||Object.values(els).includes(n)},focus(){},addEventListener:(k,fn)=>listeners[id+k]=fn}}
const app=node("app"),header=node("header");children.push(app,header);
const doc={currentScript:{src:root+"history-quiz-v3/maintenance.js?v=4.21"},body:{children,appendChild(n){children.push(n)}},documentElement:node("html"),createElement:()=>node("overlay"),addEventListener:(k,fn)=>listeners[k]=fn};
let status={active:false,release:"4.21",estimatedMinutes:5,estimatedEnd:null},failed=false,paused=0,resumed=0,pauseResult=true;
const ctx={window:null,document:doc,location:{href:root+"history-quiz/eras.html",replace:s=>replaced.push(s)},history:{replaceState(){}},URL,Intl,Date,AbortController,setTimeout,clearTimeout,setInterval(){},fetch:async(url)=>{assert.ok(url.startsWith(root+"history-quiz-v3/maintenance.json?"));if(failed)throw Error("offline");return {ok:true,json:async()=>status}},addEventListener:(k,fn)=>listeners[k]=fn};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+"/maintenance.js","utf8"),ctx);
(async()=>{
 const gate=ctx.AnkiMaintenance;gate.attach({pause(){paused++;return pauseResult},resume(){resumed++}});
 await gate.check();assert.equal(gate.state,"open");assert.equal(app.hasAttribute("inert"),false);
 status={...status,active:true};await gate.check();assert.equal(gate.state,"maintenance");assert.equal(app.hasAttribute("inert"),true);assert.equal(els["#maintenance-title"].textContent,"アップデート中");assert.ok(els["#maintenance-time"].textContent.includes("約5分"));assert.ok(paused);
 let stopped=0;listeners.click({target:app,preventDefault(){stopped++},stopImmediatePropagation(){stopped++}});assert.equal(stopped,2);
 status.estimatedEnd=new Date(Date.now()-60000).toISOString();await gate.check();assert.ok(els["#maintenance-time"].textContent.includes("最終確認中"));assert.equal(gate.state,"maintenance");
 failed=true;await gate.check();assert.equal(gate.state,"maintenance");failed=false;
 status={...status,active:false};await gate.check();assert.equal(gate.state,"open");assert.equal(app.hasAttribute("inert"),false);assert.ok(resumed>=2);
 failed=true;await gate.check();assert.equal(gate.state,"offline");assert.equal(app.hasAttribute("inert"),true);failed=false;
 status={...status,release:"4.22"};pauseResult=false;await gate.check();assert.equal(gate.state,"reload");assert.equal(els["#maintenance-action"].disabled,true);
 pauseResult="unsaved";gate.settled();assert.equal(els["#maintenance-action"].disabled,false);assert.ok(els["#maintenance-detail"].textContent.includes("保存できませんでした"));
 listeners["#maintenance-actionclick"]();await new Promise(r=>setTimeout(r,20));assert.equal(replaced.length,1);assert.ok(replaced[0].includes("_update=4.22-"));
 console.log("PASS: live status routing, maintenance overlay, input lock, ETA, no premature unlock, offline recovery, safe reload and storage failure");
})().catch(e=>{console.error(e);process.exit(1)});
