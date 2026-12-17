const vm=require('vm'),fs=require('fs'),assert=require('assert');
const element=()=>({innerHTML:"",textContent:"",dataset:{},style:{},classList:{add(){},toggle(){}},append(){},appendChild(){},remove(){},querySelector(){return null},getContext(){return new Proxy({},{get(t,p){return t[p]||(()=>{})},set(t,p,v){t[p]=v;return true}})},focus(){}});
const oldGrade={id:"old",at:1700000000000,mode:"hard",title:"難しい",edition:"遺跡・古墳・寺院編",score:1800,correct:12,total:13,win:true,full:true,range:"all"};
const db=new Map([["anki-tobatsu-v2",JSON.stringify({history:[oldGrade],cards:{hard:{record:oldGrade,earnedAt:oldGrade.at}},best:1800})]]);
const old=db.get("anki-tobatsu-v2");
function runtime(title=false){
 const listeners=new Map(),el=new Map(),get=s=>{if(!el.has(s))el.set(s,element());return el.get(s)};
 const ctx={console,window:null,location:{pathname:title?"/history-quiz-v3/":"/history-quiz-v3/sites-temples.html"},document:{body:{dataset:title?{page:"title"}:{edition:"sites-temples"}},querySelector:get,querySelectorAll(){return []},createElement:element,addEventListener(name,fn){if(!listeners.has(name))listeners.set(name,[]);listeners.get(name).push(fn)}},localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)},confirm:()=>true,alert(){},setInterval(){},setTimeout,clearTimeout,fetch:async()=>({ok:true,json:async()=>({quests:[]})}),crypto:require('crypto').webcrypto};ctx.window=ctx;ctx.scrollTo=()=>{};
 vm.createContext(ctx);for(const name of ['editions.js','data.js','review.js','features.js','worksheet.js','app.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+name,'utf8'),ctx,{filename:name});
 return {ctx,dispatch:(name,event)=>{for(const fn of listeners.get(name)||[])fn(event)},run:s=>vm.runInContext(s,ctx),html:()=>get("#app").innerHTML};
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

const w=runtime();
assert.ok(t.html().includes("推奨プレイ時間10分"));
w.run('startGame();for(let i=0;i<5;i++){answer(game.q.opts.findIndex(a=>!a.correct));advance()}if(game.cardChoice)cancelCardChoice()');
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

const m=runtime();
m.run('stats=V2.defaultStats(); const testingDay1=Date.parse("2026-12-01T10:00:00+09:00"), testingDay2=Date.parse("2026-12-08T10:00:00+09:00");');
assert.equal(m.run('Review.defs(window.ANKI_EDITION).length'),5);
assert.equal(m.run('Review.defs(window.ANKI_EDITION).every(x=>x.character.name==="菅原道真")'),true);
assert.equal(m.run('Review.defs({...window.ANKI_EDITION,reviewCharacter:undefined}).length'),0);
assert.equal(m.run('Review.defs({...window.ANKI_EDITION,reviewCharacter:{name:"別人物",epithet:"別の称号",art:"future"}}).every(x=>x.character.name==="別人物")'),true);
m.run('Review.record(stats,DATA[0],"name",true,false,testingDay1);Review.record(stats,DATA[0],"pref",true,true,testingDay1+60000)');
assert.equal(m.run('Review.count(stats)'),0);
m.run('Review.record(stats,DATA[0],"name",true,true,testingDay2)');
assert.equal(m.run('Review.count(stats)'),0); // same format; alternate answer is still one minute too young
m.run('Review.record(stats,DATA[0],"pref",true,true,testingDay2-1)');
assert.equal(m.run('Review.count(stats)'),0); // one millisecond short
m.run('Review.record(stats,DATA[0],"pref",true,true,testingDay2)');
assert.equal(m.run('Review.count(stats)'),1); // another format, seven elapsed days
m.run('Review.record(stats,DATA[0],"name",false,true,testingDay2+60000)');
assert.equal(m.run('Review.count(stats)'),0);
m.run('Review.record(stats,DATA[0],"name",true,true,testingDay2+120000);Review.record(stats,DATA[0],"pref",true,true,testingDay2+180000)');
assert.equal(m.run('Review.count(stats)'),0);
m.run('stats=V2.defaultStats();for(const d of DATA.slice(0,15)){stats.records[d.id]={right:1,wrong:0};Review.record(stats,d,"name",true,false,testingDay1);Review.record(stats,d,"pref",true,true,testingDay2)}');
assert.equal(m.run('Review.count(stats)'),15);
assert.equal(m.run('Review.deck(stats).length'),10);
assert.equal(m.run('new Set(Review.deck(stats).map(x=>x.id)).size'),10);
m.run('startGame(true,false);for(let i=0;i<10;i++){answer(game.q.opts.findIndex(a=>a.correct));advance()}');
assert.equal(m.run('game.reviewTotal'),10);
assert.equal(m.run('game.finished'),true);
assert.equal(m.run('game.attempts'),10);
assert.equal(m.run('!!stats.cards["review:bronze"]'),true);
assert.equal(m.run('!!stats.cards["review:silver"]'),false);
assert.equal(m.run('game.evolution.tier'),0);
assert.equal(m.run('stats.best'),0);
m.run('const snapshotBefore=JSON.parse(JSON.stringify(stats));Review.record(stats,DATA[0],"name",false,true,Date.now()+100);stats=V2.merge(stats,snapshotBefore)');
assert.equal(m.run('Review.count(stats)'),14);
assert.equal(m.run('!!stats.cards["review:bronze"]'),true);
m.run('changeView("collection")');
assert.ok(m.html().includes("菅原道真")&&m.html().includes("現在の姿")&&m.html().includes("宇多天皇のもとで894年"));
m.run('changeView("review")');
assert.ok(m.html().includes('id="reviewStart"')&&!m.html().includes('id="reviewStart" disabled'));
m.run('stats=V2.defaultStats();stats.records[1]={right:1,wrong:0};startGame(true,false);answer(game.q.opts.findIndex(a=>!a.correct));advance()');
assert.equal(m.run('game.attempts'),1);
assert.equal(m.run('game.finished'),true);
assert.equal(m.run('game.reviewTotal'),1);
const sameName=m.run('DATA.find(x=>DATA.filter(d=>d.name===x.name).length>1).name');
m.run('stats=V2.defaultStats();const dup=DATA.filter(d=>d.name==='+JSON.stringify(sameName)+');Review.record(stats,dup[0],"name",true,false,testingDay1);Review.record(stats,dup[1],"feature",true,true,testingDay2)');
assert.equal(m.run('Review.count(stats)'),1);
console.log("PASS: review cards, 5 rarities, same character, 10-question limit, seven-day/pattern mastery, correct-only review, merge, no card loss and 115 distinct terms.");

// Star-only presentation must apply to all card collections, including legacy saved quests.
const stars=html=>[...html.matchAll(/aria-label="レア度 (\d) \/ 5"/g)].map(m=>Number(m[1]));
b.run('changeView("collection")');
assert.deepEqual(stars(b.html()),[1,2,3,4,5,1,2,3,2,3,4,5]);
b.run('changeView("allcards")');
assert.deepEqual(stars(b.html()),[1,2,3,4,5,1,2,3, 1,2,3,4,5,1,2,3, 1,2,3,4,5,1,2,3,2,3,4,5, 1,2,3,4,5,1,2,3,2,3,4,5,1,2,3,2,3,4,5,3]);
assert.ok(b.html().includes('aria-hidden="true">★★★★★</span>'));
assert.ok(b.html().includes('aria-hidden="true">☆☆☆☆</span>'));
assert.ok(!/<span class="collect-rank">(?:銅|銀|金|白金|虹)<\/span>/.test(b.html()));
assert.equal(b.run('Object.keys(stats.cards).length'),7);
assert.equal(db.get("anki-tobatsu-v2"),old);
console.log("PASS: five-star ratings on all regular, review, and legacy quest cards; previous awards unchanged.");

// Evolution remains at the highest acquired form even if a later miss resets mastery.
const e=runtime();
e.run('stats=V2.defaultStats();changeView("collection")');
assert.ok(e.html().includes("次の姿")&&e.html().includes("？？？"));
assert.ok(!e.html().includes("梅雷天神")&&!e.html().includes("叡智の継承者"));
assert.equal(e.run('Review.current(stats)'),null);
e.run('const completeMemory={id:"memory-full",at:Date.now()-1000,mode:"memory",title:"復習",edition:window.ANKI_EDITION.title,range:"review",score:0,correct:115,total:115,win:true,full:true}; const oni80={id:"oni-80",at:Date.now(),mode:"oni",title:"鬼",edition:window.ANKI_EDITION.title,range:"all",score:15000,correct:92,total:115,win:false,full:true};');
e.run('stats=V2.sanitize({cards:{"review:rainbow":{record:completeMemory}}});render()');
assert.equal(e.run('Review.current(stats).tier'),4);
assert.equal(e.run('Object.keys(stats.cards).filter(k=>k.startsWith("review:")).length'),5);
assert.ok(!e.html().includes("梅雷天神"));
e.run('stats=V2.merge(stats,{history:[oni80]});render()');
assert.equal(e.run('Review.current(stats).tier'),5);
assert.ok(e.html().includes("梅雷天神")&&e.html().includes("secret-card"));
assert.equal(stars(e.html()).filter(x=>x===5).length,3);
assert.equal(e.run('stats.cards["review:secret"].record.correct'),115);
assert.equal(e.run('Object.keys(V2.sanitize(stats).cards).length'),Object.keys(e.run('stats.cards')).length);
e.run('stats=V2.sanitize({history:[oni80]});render()');
assert.ok(!e.html().includes("梅雷天神"));
e.run('stats=V2.merge(stats,{cards:{"review:rainbow":{record:completeMemory}}});render()');
assert.ok(e.html().includes("梅雷天神"));
e.run('stats=V2.sanitize({history:[{...oni80,correct:91}],cards:{"review:rainbow":{record:completeMemory}}});render()');
assert.ok(!e.html().includes("梅雷天神"));
assert.equal(e.run('Review.secretDef({...window.ANKI_EDITION,reviewCharacter:{name:"他",art:"other"}})'),null);
// Hinted answers do not contribute to mastery or establish fresh success evidence.
e.run('stats=V2.defaultStats();');
e.run('stats.records[1]={right:1,wrong:0};stats.records[2]={right:1,wrong:0};startGame(true,false);game.hint=true;answer(game.q.opts.findIndex(a=>a.correct));');
assert.equal(e.run('Object.keys(stats.reviewMemory).length'),0);
e.run('changeView("collection")');
assert.equal(e.run('stats.history.length'),1);
assert.equal(e.run('stats.history[0].full'),false);
console.log("PASS: staged evolution, preserved prior cards, concealed future forms, both secret unlock orders, 80% boundary, no duplicated secret, separate edition policy, hinted evidence, navigation saves.");

// A completed review session must award the secret immediately when the homework goal was already earned.
e.run('stats=V2.sanitize({history:[oni80]});for(const d of DATA){stats.records[d.id]={right:1,wrong:0};Review.record(stats,d,"name",true,false,Date.parse("2026-12-01T09:00:00+09:00"));Review.record(stats,d,"pref",true,true,Date.parse("2026-12-08T09:00:00+09:00"))}');
assert.equal(e.run('Review.count(stats)'),115);
e.run('startGame(true,false);for(let i=0;i<10;i++){answer(game.q.opts.findIndex(a=>a.correct));advance()}');
assert.equal(e.run('game.evolution.id'),'review:secret');
assert.equal(e.run('game.evolution.tier'),5);
assert.equal(e.run('game.awards.length'),6);
e.run('changeView("collection")');
assert.ok(e.html().includes("梅雷天神")&&e.html().includes("現在の姿"));
e.run('startGame(true,false);for(let i=0;i<10;i++){answer(game.q.opts.findIndex(a=>a.correct));advance()}');
assert.equal(e.run('game.awards.length'),0);
assert.equal(e.run('game.evolution'),undefined);
console.log("PASS: actual review finish grants all evolution forms and hidden variant once.");

// New mastery criterion: calendar midnight alone never qualifies, old short confirmations
// are reinterpreted, and an ordinary battle can't create the delayed confirmation.
const z=runtime();
z.run('stats=V2.defaultStats();const a=Date.parse("2026-12-01T23:59:00+09:00"), week=7*86400000;Review.record(stats,DATA[0],"name",true,false,a);Review.record(stats,DATA[0],"pref",true,true,a+120000)');
assert.equal(z.run('Review.count(stats)'),0);
z.run('Review.record(stats,DATA[0],"feature",true,false,a+week)');
assert.equal(z.run('Review.count(stats)'),0);
z.run('Review.record(stats,DATA[0],"pref",true,true,a+week)');
assert.equal(z.run('Review.count(stats)'),1);
assert.equal(z.run('Review.clean({"1":{wrong:0,right:{name:{first:a,last:a}},confirmed:{first:a,at:a+86400000}}})["1"].confirmed'),null);
assert.equal(z.run('Review.clean({"1":{wrong:0,right:{name:{first:a,last:a}},confirmed:{first:a,at:a+week}}})["1"].confirmed.at'),z.run('a+week'));
z.run('stats=V2.defaultStats();for(const d of DATA.slice(0,3))stats.records[d.id]={right:1,wrong:0};Review.record(stats,DATA[0],"name",true,false,a);Review.record(stats,DATA[1],"name",false,false,a);stats.records[DATA[1].id].wrong=1;Review.record(stats,DATA[2],"name",true,false,a+week-60000)');
assert.equal(z.run('Review.candidates(stats,a+week)[0].d.id'),z.run('DATA[0].id'));
assert.equal(z.run('Review.candidates(stats,a+week)[1].d.id'),z.run('DATA[1].id'));
assert.equal(z.run('Review.candidates(stats,a+week)[0].formats.includes("name")'),false);
z.run('changeView("collection")');assert.ok(z.html().includes('class="memory-help"')&&z.html().includes("7日以上"));
const attrs=new Map(),classes=new Set();
const help={closest:s=>s===".memory-help"?help:null,classList:{add:s=>classes.add(s),remove:s=>classes.delete(s)},setAttribute:(k,v)=>attrs.set(k,v),setPointerCapture(){}};
const evt={target:help,button:0,pointerId:1,isPrimary:true,preventDefault(){}};
const held=()=>classes.has("is-held");
for(const release of ["pointerup","pointercancel","lostpointercapture","focusout"]){z.dispatch("pointerdown",evt);assert.ok(held());assert.equal(attrs.get("aria-expanded"),"true");z.dispatch(release,evt);assert.ok(!held());assert.equal(attrs.get("aria-expanded"),"false")}
for(const key of [" ","Enter"]){z.dispatch("keydown",{...evt,key});assert.ok(held());z.dispatch("keyup",{...evt,key});assert.ok(!held())}
z.dispatch("pointerdown",evt);assert.ok(held());z.ctx.document.hidden=true;z.dispatch("visibilitychange",evt);assert.ok(!held());
z.run('changeView("allcards")');assert.ok(z.html().includes('memory-tip-sites-temples'));
console.log("PASS: exact 168h threshold, review-only confirmation, previous short-confirmation migration, due priority and hold-only help (press, release, cancel, lost capture, focusout, keyboard, hidden).");
