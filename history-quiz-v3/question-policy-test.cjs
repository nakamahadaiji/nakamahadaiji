const vm=require("vm"),fs=require("fs"),assert=require("assert");
const files={"sites-temples":"data.js","prime-ministers":"prime-data.js","eras":"eras-data.js","prefectures":"prefectures-data.js"};
const node=()=>({dataset:{},style:{},innerHTML:"",classList:{add(){},toggle(){}},querySelector(){return null},append(){},appendChild(){},getContext(){return new Proxy({},{get(t,p){return t[p]||(()=>{})},set(t,p,v){t[p]=v;return true}})}});
function runtime(edition){
 const elems=new Map(),storage=new Map();
 const ctx={window:null,console,location:{pathname:"/"+edition+".html"},document:{body:{dataset:{edition}},querySelector:k=>{if(!elems.has(k))elems.set(k,node());return elems.get(k)},querySelectorAll:()=>[],createElement:node,addEventListener(){}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},setInterval(){},setTimeout,clearTimeout,alert(){},confirm:()=>true,scrollTo(){},fetch:async()=>({ok:true,json:async()=>({quests:[]})}),crypto:require("crypto").webcrypto};
 ctx.window=ctx;vm.createContext(ctx);
 for(const f of ["editions.js",files[edition],...(edition==="prime-ministers"?["prime-quiz.js"]:["eras","prefectures"].includes(edition)?["basic-quiz.js"]:[]),...(edition==="prefectures"?["japan-map-data.js","map-quiz.js"]:[]),"review.js","features.js","worksheet.js","app.js"])vm.runInContext(fs.readFileSync(__dirname+"/"+f,"utf8"),ctx,{filename:f});
 return s=>vm.runInContext(s,ctx);
}
for(const edition of Object.keys(files)){
 const run=runtime(edition);
 const count=run(`{
  let count=0;const prohibited=/伊能図|第2次安倍内閣|松隈内閣|隈板内閣|近衛声明|福田ドクトリン|村山談話|アベノミクス|亀ヶ岡式土器|四天王寺式伽藍配置|板付式土器|天龍寺船/;
  for(const difficulty of ["easy","normal","hard"])for(const d of DATA){
   if(d.stars<DIFF[difficulty].stars)continue;
   game={diff:difficulty,range:"all",source:DATA.filter(x=>x.stars>=DIFF[difficulty].stars)};
   const formats=formatsFor(d,difficulty);
   if(!formats.length||formats.includes("reading"))throw Error("bad formats "+d.name);
   if(d.stars===1&&BASIC!=="geo"&&(formats.includes("period")||formats.includes("pref")||formats.includes("order")||formats.includes("eventOrder")))throw Error("low priority extra format");
   for(const t of formats)for(let i=0;i<12;i++){
    const q=makeQuestion(d,t);
    if(window.ANKI_EDITION.id==="sites-temples"&&t==="period"&&q.opts.some(x=>!x.correct&&QuestionPolicy.periodOverlap(d,DATA.find(v=>v.id===x.id))))throw Error("overlapping period "+d.name);

    if(q.t!==t)throw Error("wrong question type "+d.name+" "+q.t+" expected "+t);
    if(q.map){if(BASIC!=="geo"||q.opts.filter(x=>x.correct).length!==q.required)throw Error("bad map");}
    else{
     if(q.opts.length!==4||new Set(q.opts.map(x=>x.text)).size!==4||q.opts.filter(x=>x.correct).length!==1||q.opts.find(x=>x.correct).text!==q.answer)throw Error("ambiguous "+d.name+" "+t);
     const clue=q.prompt+" "+(q.contextCue||"")+" "+(q.orderItems||[]).map(x=>x.detail||"").join(" ")+" "+q.opts.map(x=>x.text).join(" ");
     if(prohibited.test(clue))throw Error("direct answer in "+d.name+" "+t+" "+clue);
     if(t==="period"&&BASIC==="era"&&(q.prompt+" "+(q.contextCue||"")).includes(d.period.replace(/時代$/,"")))throw Error("period revealed "+d.name);
     if(q.orderItems){
      const answer=q.orderItems.map((_,i)=>i).sort((a,b)=>q.orderItems[a].order-q.orderItems[b].order).map(i=>String.fromCharCode(65+i)).join(" → ");
      if(answer!==q.answer||new Set(q.orderItems.map(x=>x.text)).size!==q.orderItems.length)throw Error("order");
     }
    }
    count++;
   }
  }
  if(BASIC!=="geo"){
   for(let i=0;i<20;i++){
    const deck=challengeDeck();if(deck.length!==challengeTotal||new Set(deck.map(p=>p.id)).size!==challengeTotal||deck.some(p=>!formatsFor(DATA.find(d=>d.id===p.id),"hard").includes(p.t)))throw Error("challenge pool");
   }
   const scores={1:[],2:[],3:[]};
   for(let j=0;j<150;j++)regularDeck(DATA).forEach((d,i)=>scores[d.stars].push(i));
   const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
   if(scores[1].length&&mean(scores[1])<=mean(scores[3])||scores[2].length&&mean(scores[2])<=mean(scores[3]))throw Error("priority");
  }
  stats=V2.defaultStats();
  const old=Date.now()-8*86400000;
  for(const d of DATA){stats.records[d.id]={right:1,wrong:0,updatedAt:old};Review.record(stats,d,BASIC==="geo"?"map":"name",true,false,old)}
  for(const c of Review.candidates(stats)){if(c.formats.some(t=>!formatsFor(c.d,"normal").includes(t))||!c.formats.length)throw Error("review format")}
  count;
 }`);
 if(edition==="eras"){
  assert.equal(run('QuestionPolicy.note(DATA.find(d=>d.name==="伊能忠敬"))'),"1800年から全国を測量し、日本の地図の作成に取り組んだ");
  assert.ok(run('!formatsFor(DATA.find(d=>d.name==="縄文土器"),"hard").includes("period")'));
 }
 if(edition==="sites-temples"){
  assert.ok(run('Worksheet.build([{id:17,t:"name",diff:"hard"}]).every(q=>!q.prompt.includes("亀ヶ岡"))'));
  assert.equal(run('Worksheet.build([{id:3,t:"period",diff:"hard"}])[0].t'),"feature");
 }
 if(edition==="prime-ministers"){
  assert.ok(run('Worksheet.build([{id:1067,t:"name",diff:"hard",spec:{prompt:"福田ドクトリン",answer:"福田赳夫"}}]).every(q=>!q.prompt.includes("福田ドクトリン"))'));
  assert.ok(run('DATA.every(d=>QuestionPolicy.events(d).length>0)'));
 }
 console.log("PASS",edition,count,"checks; original data, priority, questions, review, complete decks");
}
