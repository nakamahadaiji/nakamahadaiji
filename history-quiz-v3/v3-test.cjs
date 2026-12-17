const vm=require('vm'),fs=require('fs'),assert=require('assert');
const element=()=>({innerHTML:"",textContent:"",dataset:{},style:{},classList:{add(){},toggle(){}},append(){},appendChild(){},remove(){},querySelector(){return null},getContext(){return new Proxy({},{get(t,p){return t[p]||(()=>{})},set(t,p,v){t[p]=v;return true}})},focus(){}});
const oldGrade={id:"old",at:1700000000000,mode:"hard",title:"難しい",edition:"遺跡・古墳・寺院編",score:1800,correct:12,total:13,win:true,full:true,range:"all"};
const db=new Map([["anki-tobatsu-v2",JSON.stringify({history:[oldGrade],cards:{hard:{record:oldGrade,earnedAt:oldGrade.at}},best:1800})]]);
const old=db.get("anki-tobatsu-v2");
function runtime(title=false){
 const el=new Map(),get=s=>{if(!el.has(s))el.set(s,element());return el.get(s)};
 const ctx={console,window:null,location:{pathname:title?"/history-quiz-v3/":"/history-quiz-v3/sites-temples.html"},document:{body:{dataset:title?{page:"title"}:{edition:"sites-temples"}},querySelector:get,querySelectorAll(){return []},createElement:element,addEventListener(){}},localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)},confirm:()=>true,alert(){},setInterval(){},setTimeout,clearTimeout,fetch:async()=>({ok:true,json:async()=>({quests:[]})}),crypto:require('crypto').webcrypto};ctx.window=ctx;ctx.scrollTo=()=>{};
 vm.createContext(ctx);for(const name of ['editions.js','data.js','review.js','features.js','app.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+name,'utf8'),ctx,{filename:name});
 return {ctx,run:s=>vm.runInContext(s,ctx),html:()=>get("#app").innerHTML};
}
const t=runtime(true);
assert.ok(t.html().includes("編を選ぶ")&&t.html().includes("すべての称号"));
assert.ok(t.html().includes('href="sites-temples.html"'));
assert.equal(db.get("anki-tobatsu-v2"),old);
const newSave=JSON.parse(db.get("anki-tobatsu-v3:sites-temples"));assert.equal(newSave.history.length,1);assert.equal(Object.keys(newSave.cards).length,3);
t.run('changeView("allcards")');assert.ok(t.html().includes("すべての称号")&&t.html().includes("遺跡・古墳・寺院編")&&t.html().includes("史跡守護王 前岡先生"));
t.run('changeView("title")');assert.ok(t.html().includes("編を選ぶ"));
// Simulate a future registered chapter with its own saved quest card; it must never leak into the active chapter.
const b=runtime();
b.run('diff="oni";startGame();for(let i=0;i<115;i++){answer(game.q.opts.findIndex(a=>a.correct));advance()}');
assert.equal(b.run('game.correct'),115);assert.equal(b.run('Object.keys(stats.cards).length'),7);assert.equal(db.get("anki-tobatsu-v2"),old);
const other={...oldGrade,edition:"検証用別編",mode:"quest",questId:"other",title:"未来の限定",correct:1,total:1};db.set("anki-tobatsu-v3:other",JSON.stringify({history:[other],cards:{"quest:other":{record:other,definition:{id:"quest:other",title:"未来の限定カード",rank:"金",mode:"quest",level:"限定",enemy:2}}}}));
b.run('window.ANKI_EDITIONS.push({id:"other",title:"検証用別編",path:"other.html",storageKey:"anki-tobatsu-v3:other",total:20});view="collection";render()');
assert.ok(b.html().includes("遺跡・古墳・寺院編"));assert.ok(!b.html().includes("未来の限定カード"));assert.ok(!b.html().includes("検証用別編"));
b.run('view="allcards";render()');assert.ok(b.html().includes("検証用別編")&&b.html().includes("未来の限定カード"));
assert.equal(JSON.parse(db.get("anki-tobatsu-v3:other")).history.length,1);
console.log("PASS: title, edition navigation, V2 untouched, V3 migration, 115/115, all 7 cards, edition isolation and global collection.");
