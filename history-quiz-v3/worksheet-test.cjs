const vm=require('vm'),fs=require('fs'),assert=require('assert');
const element=()=>({innerHTML:"",textContent:"",dataset:{},style:{},classList:{add(){},toggle(){}},append(){},appendChild(){},remove(){},querySelector(){return null},getContext(){return new Proxy({},{get(t,p){return t[p]||(()=>{})},set(t,p,v){t[p]=v;return true}})},focus(){}});
const oldGrade={id:"old",at:1700000000000,mode:"hard",title:"難しい",edition:"遺跡・古墳・寺院編",score:1800,correct:12,total:13,win:true,full:true,range:"all"};
const db=new Map([["anki-tobatsu-v2",JSON.stringify({history:[oldGrade],cards:{hard:{record:oldGrade,earnedAt:oldGrade.at}},best:1800})]]);
const old=db.get("anki-tobatsu-v2");
function runtime(title=false){
 const el=new Map(),get=s=>{if(!el.has(s))el.set(s,element());return el.get(s)};
 const ctx={console,window:null,location:{pathname:title?"/history-quiz-v3/":"/history-quiz-v3/sites-temples.html"},document:{body:{dataset:title?{page:"title"}:{edition:"sites-temples"}},querySelector:get,querySelectorAll(){return []},createElement:element,addEventListener(){}},localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)},confirm:()=>true,alert(){},setInterval(){},setTimeout,clearTimeout,fetch:async()=>({ok:true,json:async()=>({quests:[]})}),crypto:require('crypto').webcrypto};ctx.window=ctx;ctx.scrollTo=()=>{};
 vm.createContext(ctx);for(const name of ['editions.js','data.js','features.js','worksheet.js','app.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+name,'utf8'),ctx,{filename:name});
 return {ctx,run:s=>vm.runInContext(s,ctx),html:()=>get("#app").innerHTML};
}
const t=runtime(true);
assert.ok(t.html().includes("編を選ぶ")&&t.html().includes("すべての称号"));
assert.ok(t.html().includes('href="sites-temples.html"'));
assert.equal(db.get("anki-tobatsu-v2"),old);
const newSave=JSON.parse(db.get("anki-tobatsu-v3:sites-temples"));assert.equal(newSave.history.length,1);assert.equal(Object.keys(newSave.cards).length,3);
t.run('changeView("allcards")');assert.ok(t.html().includes("すべての称号")&&t.html().includes("遺跡・古墳・寺院編")&&t.html().includes("全知天魔王 前岡先生"));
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

const w=runtime();
assert.ok(t.html().includes("推奨プレイ時間10分"));
w.run('startGame();for(let i=0;i<5;i++){answer(game.q.opts.findIndex(a=>!a.correct));advance()}');
assert.equal(w.run('Worksheet.fromResult(game).length'),5);
assert.equal(w.run('Worksheet.fromMissed().length'),5);
assert.equal(w.run('Worksheet.fromHistory(stats.history[0]).length'),5);
assert.equal(w.run('Worksheet.fromResult(game).every(q=>q.answer===questionSpec(q.d,q.t,game.diff).answer)'),true);
assert.ok(w.run('Worksheet.markup(Worksheet.fromResult(game),"今回の誤答")').includes("解答・確認"));
assert.equal(w.run('Worksheet.build([{id:1,t:"name"},{id:1,t:"name"},{id:1,t:"pref"},{id:999,t:"name"},{id:2,t:"bogus"}]).length'),2);
w.run('stats.records[1]={right:0,wrong:3,mastered:false};');
assert.equal(w.run('Worksheet.fromMissed().find(q=>q.d.id===1).t'),"name");
assert.equal(w.run('V2.merge({records:{1:{right:0,wrong:1,lastMiss:{t:"pref",at:10}}}},{records:{1:{right:0,wrong:2,lastMiss:{t:"reading",at:20}}}}).records[1].lastMiss.t'),"reading");
w.run('changeView("review")');assert.ok(w.html().includes("個人別復習プリント"));
w.run('changeView("prints")');assert.ok(w.html().includes("個人別復習プリント"));
w.run('changeView("history")');assert.ok(w.html().includes('data-worksheet="history"'));
const out=w.run('Worksheet.markup(Worksheet.build(DATA.map(d=>({id:d.id,t:"feature",diff:"hard"}))),"検証")');
assert.equal((out.match(/class="ws-num"/g)||[]).length,232);
console.log("PASS: personal worksheets, single-session results, saved history, legacy missed data, cloud merge, duplicate elimination, and all 116 data rows.");
