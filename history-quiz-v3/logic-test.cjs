const vm=require('vm'),fs=require('fs'),assert=require('assert');
const element=()=>({innerHTML:"",textContent:"",dataset:{},style:{},classList:{add(){},toggle(){}},append(){},appendChild(){},remove(){},querySelector(){return null},getContext(){return new Proxy({},{get(t,p){return t[p]||(()=>{})},set(t,p,v){t[p]=v;return true}})},focus(){}});
const el=new Map(),get=s=>{if(!el.has(s))el.set(s,element());return el.get(s)};
const db=new Map(),ctx={location:{pathname:"/history-quiz-v3/sites-temples.html"},console,window:null,document:{body:{dataset:{edition:"sites-temples"}},querySelector:get,querySelectorAll(){return []},createElement:element,addEventListener(){}},localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)},confirm:()=>true,alert(){},setInterval(){},setTimeout,clearTimeout,fetch:async()=>({ok:true,json:async()=>({quests:[]})}),crypto:require('crypto').webcrypto};ctx.window=ctx;ctx.scrollTo=()=>{};
vm.createContext(ctx);for(const name of ['editions.js','data.js','review.js','features.js','worksheet.js','app.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+name,'utf8'),ctx,{filename:name});
const run=s=>vm.runInContext(s,ctx);
run('diff="oni";startGame()');assert.ok(get('#app').innerHTML.includes("史跡守護王"));assert.ok(!get('#app').innerHTML.includes("全知天魔王"));
run('for(let i=0;i<115;i++){answer(game.q.opts.findIndex(a=>i<104?a.correct:!a.correct));advance()}');
assert.ok(get('#app').innerHTML.includes("史跡守護王 前岡先生"));
assert.equal(run('game.correct'),104);assert.equal(run('view'),'result');assert.equal(run('stats.history.length'),1);assert.equal(run('Object.keys(stats.cards).length'),6);assert.ok(run('stats.cards.oni90'));assert.ok(!run('stats.cards.oni100'));
run('diff="oni";startGame();for(let i=0;i<115;i++){answer(game.q.opts.findIndex(a=>a.correct));advance()}');
assert.equal(run('game.correct'),115);assert.ok(run('stats.cards.oni100'));assert.equal(run('stats.cards.oni80.record.correct'),115);
run('for(let i=0;i<35;i++){V2.recordFinish({attempts:12,correct:12,win:true,diff:"hard",range:"all",score:2000,review:false,challenge:false,lives:2})}save()');
assert.equal(run('stats.history.length'),30);assert.ok(run('stats.cards.oni100'));assert.equal(run('V2.readStats(activeStoreKey).history.length'),30);assert.equal(run('V2.readStats(activeStoreKey).cards.oni100.record.correct'),115);
run('view="collection";render()');assert.ok(get('#app').innerHTML.includes("史跡守護王討伐者"));
assert.ok(get('#app').innerHTML.includes("史跡守護王 前岡先生"));
run('view="prints";render()');assert.ok(get('#app').innerHTML.includes("materials/temples.pdf"));assert.ok(get('#app').innerHTML.includes("materials/sites-and-tombs.pdf"));assert.ok(get('#app').innerHTML.includes("覚えること"));
run('view="history";render()');assert.ok(get('#app').innerHTML.includes('class="study-tabs"'));assert.ok(get('#app').innerHTML.includes("成績記録"));
run('view="library";render()');assert.ok(get('#app').innerHTML.includes('<h2>覚えること</h2>'));
run('view="home";render()');assert.ok(get('#app').innerHTML.includes("quest-entry"));assert.ok(!get('#app').innerHTML.includes("materials/"));
console.log("PASS: game, retention, card enemy names, study navigation, PDF placement and quest placement");
// Original dialogue decks: no recurrence until the bag is exhausted, including across reloads.
// Result grade determines the line, and rendering / PNG export never reroll its value.
assert.equal(run('Object.values(BOSS_DIALOGUE).flat().length'),300);
assert.equal(run('new Set(Object.values(BOSS_DIALOGUE).flat()).size'),300);
assert.equal(run('BOSS_DIALOGUE.opening.length'),60);
assert.equal(run('Object.entries(BOSS_DIALOGUE).filter(([k])=>k.startsWith("result")).every(([,v])=>v.length===40)'),true);
run(`for(const [kind,list] of Object.entries(BOSS_DIALOGUE)){
 bossBags.delete(kind);localStorage.setItem("anki-tobatsu:boss-dialogue:v1:"+kind,"null");
 const seen=new Set();let prior="";
 for(let i=0;i<list.length;i++){const line=pickBossDialogue(kind);if(!list.includes(line)||seen.has(line))throw Error("duplicate dialogue");seen.add(line);prior=line;bossBags.delete(kind)}
 if(pickBossDialogue(kind)===prior)throw Error("repeat at cycle boundary");
}`);
run('stats.challengeRun=null;diff="oni";startGame()');
const opening=run('game.bossOpening');
assert.ok(get('#app').innerHTML.includes('class="boss-opening"'));
assert.ok(get('#app').innerHTML.includes(opening));
run('render()');
assert.equal(run('game.bossOpening'),opening);
assert.equal(run('stats.challengeRun.bossOpening'),opening);
run('changeView("home");diff="oni";startGame()');
assert.equal(run('game.bossOpening'),opening);
run('answer(game.q.opts.findIndex(a=>a.correct));advance()');
assert.ok(!get('#app').innerHTML.includes('class="boss-opening"'));
run('stats.challengeRun=null;diff="oni";startGame()');
assert.notEqual(run('game.bossOpening'),opening);
for(const [correct,tier] of [[0,0],[46,1],[69,2],[92,3],[104,4],[115,5]]){
 const r=run(`(()=>{const g={correct:${correct},score:0};const a=challengeGrade(g),b=challengeGrade(g);return {tier:a.tier,valid:BOSS_DIALOGUE["result"+a.tier].includes(a.line),stable:a.line===b.line&&g.bossResult===a.line}})()`);
 assert.equal(r.tier,tier);assert.ok(r.valid&&r.stable);
}
console.log("PASS: 300 original lines, all six grades, no repeats across simulated reload or deck boundary, stable opening and result, resume, first-question-only UI.");

// Every grade has a unique portrait, and the new artwork is scoped to this edition.
run(`{
 const sites=ANKI_EDITIONS.find(e=>e.id==="sites-temples"),prime=ANKI_EDITIONS.find(e=>e.id==="prime-ministers");
 if(sites.challengeEnemy.art!=="site-guardian"||prime.challengeEnemy.art!=="statesman")throw Error("art scope");
 const make=(size)=>{const marks=[];const c={fillStyle:"",imageSmoothingEnabled:false,fillRect(...a){marks.push(["rect",...a,this.fillStyle])},clearRect(...a){marks.push(["clear",...a])},save(){marks.push(["save"])},restore(){marks.push(["restore"])},translate(...a){marks.push(["translate",...a])},rotate(...a){marks.push(["rotate",...a])},drawImage(b,...a){marks.push(["image",...a,...(b.marks||[])])}};return {width:size,height:size,marks,getContext:()=>c}};
 const previous=document.createElement;document.createElement=()=>make(48);
 try{
  const battle=make(48),legacy=make(48),modern=make(48);drawEnemy(2,"challenge",battle,sites);drawEnemy(2,"challenge",legacy,{...sites,challengeEnemy:{...sites.challengeEnemy,art:"scholar"}});drawEnemy(2,"challenge",modern,prime);
  if(JSON.stringify(battle.marks)===JSON.stringify(legacy.marks)||JSON.stringify(battle.marks)===JSON.stringify(modern.marks))throw Error("old sprite");
  const portraits=[];
  for(let tier=0;tier<6;tier++){const cv=make(64);drawResultBoss(cv,tier,sites);if(!cv.marks.some(m=>m[0]==="image"&&m.length>100))throw Error("empty portrait");portraits.push(JSON.stringify(cv.marks))}
  if(new Set(portraits).size!==6)throw Error("duplicate portraits");
  const pm=make(64),expected=make(64);drawResultBoss(pm,5,prime);drawStatesmanResult(expected,5);
  if(JSON.stringify(pm.marks)!==JSON.stringify(expected.marks))throw Error("changed prime art");
 }finally{document.createElement=previous}
}`);
console.log("PASS: original guardian artwork, six distinct result poses, unchanged prime illustration.");
(async()=>{const now=Date.now();ctx.fetch=async()=>({ok:true,json:async()=>({quests:[{id:"test",title:"test quest",enabled:true,start:new Date(now-60000).toISOString(),end:new Date(now+600000).toISOString(),ids:[1,6,12]}]})});run('view="quests"');await run('V2.startQuest("test")');if(run('view')==="quests")await run('V2.startQuest("test")');assert.equal(run('game.quest.total'),3);run('for(let i=0;i<3;i++){answer(game.q.opts.findIndex(a=>a.correct));advance()}');assert.equal(run('view'),'result');assert.ok(run('stats.cards["quest:test"]'));console.log("PASS: temporary quest, questions, result, limited card")})().catch(e=>{console.error(e);process.exitCode=1});
