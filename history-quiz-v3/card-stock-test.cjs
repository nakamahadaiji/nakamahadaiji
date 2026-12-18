const vm=require("vm"),fs=require("fs"),assert=require("assert");
const makeEl=()=>({innerHTML:"",textContent:"",dataset:{},style:{},classList:{add(){},toggle(){}},append(){},appendChild(){},querySelector(){return null},getContext(){return new Proxy({},{get(t,p){return t[p]||(()=>{})},set(t,p,v){t[p]=v;return true}})},focus(){}});
const files={"sites-temples":"data.js","prime-ministers":"prime-data.js","eras":"eras-data.js","prefectures":"prefectures-data.js"};
function runtime(edition="sites-temples"){
 const els=new Map(),db=new Map(),session=new Map(),get=k=>{if(!els.has(k))els.set(k,makeEl());return els.get(k)};
 const ctx={window:null,console,location:{pathname:"/"+edition+".html"},document:{body:{dataset:{edition}},querySelector:get,querySelectorAll(){return []},createElement:makeEl,addEventListener(){}},localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)},sessionStorage:{getItem:k=>session.get(k)||null,setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)},confirm:()=>true,alert(){},setTimeout,clearTimeout,setInterval(){},fetch:async()=>({ok:true,json:async()=>({quests:[]})}),crypto:require("crypto").webcrypto,scrollTo(){}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const f of ["editions.js",files[edition],...(edition==="prime-ministers"?["prime-quiz.js"]:["eras","prefectures"].includes(edition)?["basic-quiz.js"]:[]),...(edition==="prefectures"?["japan-map-data.js","map-quiz.js"]:[]),"forest-art.js","review.js","features.js","worksheet.js","app.js"])vm.runInContext(fs.readFileSync(__dirname+"/"+f,"utf8"),ctx,{filename:f});
 const run=s=>vm.runInContext(s,ctx);run('stats=V2.defaultStats();save()');
 run(`function earn(mode,x){const old=Math.random;Math.random=()=>x;try{let g={attempts:12,correct:12,win:true,diff:mode,range:"all",score:2000,lives:1,results:[]};V2.recordFinish(g);V2.recordFinish(g);save();return g.cardDrop}finally{Math.random=old}}`);
 return {run,html:()=>get("#app").innerHTML,ctx};
}
(async()=>{
 for(const edition of Object.keys(files)){
  const {run}=runtime(edition);
  run('diff="easy";startGame();answer(game.q.opts.findIndex(x=>x.correct));var previous=JSON.stringify({q:game.q,attempts:game.attempts,lives:game.lives,score:game.score,answered:game.answered});window.AnkiMaintenance={blocked:()=>true};');
  assert.equal(run('checkpointMaintenance()'),true);
  run('advance();answer(0);startGame()');
  assert.equal(run('JSON.stringify({q:game.q,attempts:game.attempts,lives:game.lives,score:game.score,answered:game.answered})===previous'),true);
  run('game=null;view="home";window.AnkiMaintenance={blocked:()=>false};var key=activeStoreKey;activeStoreKey="other-account"');
  await run('resumeMaintenanceBattle()');assert.equal(run('game'),null);
  run('activeStoreKey=key');await run('resumeMaintenanceBattle()');
  assert.equal(run('view'),"battle");
  assert.equal(run('JSON.stringify({q:game.q,attempts:game.attempts,lives:game.lives,score:game.score,answered:game.answered})===previous'),true);
  assert.equal(run('sessionStorage.getItem(pauseKey)'),null);
 }
 console.log("PASS: maintenance pauses all four editions, preserves battle state and prevents cross-account restore");
 for(const edition of Object.keys(files)){
  const {run,html}=runtime(edition);
  assert.equal(run('earn("easy",.99)'),true);
  assert.equal(run('V2.stockCount(stats,"easy")'),1);
  assert.equal(run('earn("easy",.34)'),false);
  assert.equal(run('earn("easy",.32)'),true);
  assert.equal(run('earn("easy",.1)'),true);
  assert.equal(run('V2.stockCount(stats,"easy")'),3);
  assert.equal(run('earn("normal",.99)'),true);
  assert.equal(run('earn("normal",.5)'),false);
  assert.equal(run('earn("normal",.49)'),true);
  assert.equal(run('earn("hard",.99)'),true);
  assert.equal(run('earn("hard",.999)'),true);
  assert.equal(run('V2.stockCount(stats,"normal")'),2);
  assert.equal(run('V2.stockCount(stats,"hard")'),2);
  assert.equal(run('V2.stockCount(stats,"easy")'),3); // higher clears do not repeatedly mint lower stock
  run('view="collection";render()');assert.ok(html().includes("所持 <b>3</b> 枚"));
  run('var stale=JSON.parse(JSON.stringify(stats));V2.spendCard(stats,"easy");save()');
  assert.equal(run('V2.stockCount(stats,"easy")'),2);
  assert.ok(run('!!stats.cards.easy'));
  run('V2.spendCard(stats,"easy");V2.spendCard(stats,"easy");save();stats=V2.readStats(activeStoreKey)');
  assert.equal(run('V2.stockCount(stats,"easy")'),0);
  assert.ok(run('!stats.cards.easy'));
  assert.equal(run('V2.spendCard(stats,"easy")'),false);
  assert.equal(run('V2.spendCard(stats,"review:rainbow")'),false);
  assert.equal(run('V2.spendCard(stats,"oni80")'),false);
  assert.equal(run('V2.stockCount(V2.merge(stats,stale),"easy")'),0);
  assert.equal(run('V2.stockCount(V2.merge(stale,stats),"easy")'),0);
  run('view="collection";render()');assert.ok(html().includes("card-locked"));
  assert.equal(run('earn("easy",.7)'),false);
  assert.equal(run('V2.stockCount(stats,"easy")'),0);
  assert.equal(run('earn("easy",.1)'),true);
  assert.equal(run('V2.stockCount(stats,"easy")'),1);
  // Take the final remaining heart, then recover exactly one, without retrying the missed question.
  run('diff="easy";startGame();game.lives=1;var beforeQ=game.qNumber;var beforeHP=game.hp;answer(game.q.map?game.q.opts.map((x,i)=>x.correct?i:-1).filter(i=>i>=0).map((v,i,a)=>i===0?game.q.opts.findIndex(x=>!x.correct):v):game.q.opts.findIndex(x=>!x.correct));advance()');
  assert.equal(run('game.cardChoice'),"continue");
  assert.equal(run('game.lives'),0);
  assert.ok(html().includes("コンティニュー")&&html().includes("1枚使う"));
  run('chooseCard("easy")');assert.equal(await run('useCard()'),true);
  assert.equal(run('game.lives'),1);assert.equal(run('game.continues'),1);
  assert.equal(run('game.qNumber'),run('beforeQ+1'));assert.equal(run('game.hp'),run('beforeHP'));
  assert.equal(run('V2.stockCount(stats,"easy")'),0);
  run('answer(game.q.map?game.q.opts.map((x,i)=>x.correct?i:-1).filter(i=>i>=0).map((v,i)=>i===0?game.q.opts.findIndex(x=>!x.correct):v):game.q.opts.findIndex(x=>!x.correct));advance()');
  assert.equal(run('view'),"result");
  assert.equal(run('stats.history[0].continues'),1);
  console.log("PASS",edition,"first clears, 1/3 and 1/2 boundaries, guaranteed hard, stacks, merge, continue and life limit");
 }
 // A stale tab with an older unspent token must not resurrect it when saving another grade.
 const multi=runtime();
 multi.run('earn("easy",.9);var other=JSON.parse(localStorage.getItem(activeStoreKey));V2.spendCard(other,"easy");localStorage.setItem(activeStoreKey,JSON.stringify(other));stats.best=4321;save()');
 assert.equal(multi.run('V2.stockCount(stats,"easy")'),0);
 assert.equal(multi.run('stats.best'),4321);
 assert.equal(multi.run('V2.stockCount(V2.readStats(activeStoreKey),"easy")'),0);
 console.log("PASS: stale-tab save preserves consumed card and latest grade");
 const {run,html,ctx}=runtime();
 run('earn("hard",.9);earn("hard",.9);earn("hard",.9);diff="oni";startGame();var target=game.q.d;var originally=game.q.answer;openCardChoice("hint");chooseCard("hard")');
 for(let i=0;i<3;i++){
  assert.equal(await run('useCard()'),true);
  assert.equal(run('game.q.opts.length'),2);assert.equal(run('game.q.opts.filter(q=>q.correct).length'),1);
  assert.equal(run('game.hintUses'),i+1);
  assert.equal(run('game.q.answer'),run('originally'));
  assert.equal(run('V2.stockCount(stats,"hard")'),2-i);
  assert.equal(run('stats.challengeRun.q.opts.length'),2);
  run('if(game.q.policy===QuestionPolicy.version){stats.challengeRun.q.policy=1;save()}diff="oni";startGame()');assert.equal(run('game.q.opts.length'),2);assert.equal(run('game.hintUses'),i+1);assert.equal(run('game.q.policy'),run('QuestionPolicy.version'));
  run('answer(3)');assert.equal(run('game.answered'),false);
  run('answer(game.q.opts.findIndex(x=>x.correct));advance()');
  assert.ok(run('!stats.reviewMemory[String(target.id)]?.right?.name&&!stats.reviewMemory[String(target.id)]?.right?.feature&&!stats.reviewMemory[String(target.id)]?.right?.period&&!stats.reviewMemory[String(target.id)]?.right?.pref'));
  if(i<2)run('target=game.q.d;originally=game.q.answer;openCardChoice("hint");chooseCard("hard")');
 }
 run('openCardChoice("hint")');assert.ok(run('!game.cardChoice'));
 run('while(view==="battle"){answer(game.q.opts.findIndex(x=>x.correct));advance()}');
 assert.equal(run('stats.history[0].hintUses'),3);assert.ok(html().includes("ヒント使用 3 回"));
 assert.equal(run('V2.stockCount(stats,"hard")'),0); // replaying oni does not restore spent normal titles
 console.log("PASS paid hint 4→2, three-use limit, persisted question and count, no hinted mastery or free recovery");
 // A five-question quest has a real life limit and only one continuation.
 const now=Date.now();ctx.fetch=async()=>({ok:true,json:async()=>({quests:[{id:"test",title:"検証",enabled:true,start:new Date(now-60000).toISOString(),end:new Date(now+600000).toISOString(),ids:[1,2,6,12,16]}]})});
 run('view="quests";earn("easy",.1)');
 await run('V2.startQuest("test")');if(run('view')==="quests")await run('V2.startQuest("test")');
 run('for(let i=0;i<3;i++){answer(game.q.opts.findIndex(x=>!x.correct));advance()}');
 assert.equal(run('game.cardChoice'),"continue");assert.equal(run('game.attempts'),3);assert.equal(run('game.lives'),0);
 run('chooseCard("easy")');assert.equal(await run('useCard()'),true);assert.equal(run('game.lives'),1);
 run('answer(game.q.opts.findIndex(x=>!x.correct));advance()');
 assert.equal(run('view'),"result");assert.ok(run('!game.win'));assert.equal(run('game.attempts'),4);assert.equal(run('stats.history[0].continues'),1);
 console.log("PASS quest heart loss and continue, missed question not retried, no incomplete quest reward");
})().catch(e=>{console.error(e);process.exit(1)});
