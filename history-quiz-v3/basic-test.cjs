const vm=require('vm'),fs=require('fs'),assert=require('assert');
const element=()=>({innerHTML:"",textContent:"",dataset:{},style:{},classList:{add(){},toggle(){}},append(){},appendChild(){},remove(){},querySelector(){return null},getContext(){return new Proxy({},{get(t,p){return t[p]||(()=>{})},set(t,p,v){t[p]=v;return true}})},focus(){}});
const db=new Map();
const results=[];
for(const ed of ['prefectures','eras']){
 const el=new Map(),get=s=>{if(!el.has(s))el.set(s,element());return el.get(s)};
 const ctx={location:{pathname:"/history-quiz/"+ed+".html"},console,window:null,document:{body:{dataset:{edition:ed}},querySelector:get,querySelectorAll(){return []},createElement:element,addEventListener(){}},localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)},confirm:()=>true,alert(){},setInterval(){},setTimeout,clearTimeout,fetch:async()=>({ok:true,json:async()=>({quests:[]})}),crypto:require('crypto').webcrypto};ctx.window=ctx;ctx.scrollTo=()=>{};
 vm.createContext(ctx);for(const name of ['editions.js',ed+'-data.js','basic-quiz.js',...(ed==='prefectures'?['japan-map-data.js','map-quiz.js']:[]),'forest-art.js','review.js','features.js','app.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+name,'utf8'),ctx,{filename:name});
 const run=s=>vm.runInContext(s,ctx),html=()=>get('#app').innerHTML;
 assert.equal(run('DATA.length'),ed==='prefectures'?134:90);
 assert.equal(run('DATA.length'),run('ANKI_EDITION.total'));
 assert.ok(run('DATA.every(d=>d.name&&d.note&&d.reading&&d.stars>=1&&d.stars<=3&&d.period)'));
 assert.equal(run('new Set(DATA.map(d=>d.id)).size'),run('DATA.length'));
 assert.equal(run('new Set(DATA.map(d=>d.name)).size'),run('DATA.length'));
 assert.equal(run(ed==='prefectures'?'DATA.filter(d=>d.kind==="都道府県").length':'new Set(DATA.map(d=>d.period)).size'),ed==='prefectures'?47:16);
 assert.ok(!html().includes('data-value="oni"'));
 const count=run(`{let checked=0;for(const difficulty of ["easy","normal","hard"])for(const [r] of ANKI_EDITION.ranges){const source=DATA.filter(d=>inRange(d,r)&&d.stars>=DIFF[difficulty].stars);if(!source.length)throw Error("empty pool "+r);for(const d of source)for(const t of TYPE_KEYS)for(let i=0;i<4;i++){const q=BasicQuiz.make(d,t,difficulty,DATA,source);if(q.map){const names=d.prefs||[d.name],correct=q.opts.filter(x=>x.correct);if(BASIC!=="geo"||q.t!=="map"||q.required!==names.length||correct.length!==names.length||q.answer!==names.join("・")||new Set(q.opts.map(x=>x.text)).size!==(difficulty==="easy"?names.length+3:47)||correct.some(x=>!names.includes(x.text))||q.opts.some(x=>JAPAN_MAP.find(y=>y[0]===x.code)?.[1]!==x.text)||q.label.includes("県庁所在地"))throw Error("bad map "+d.name)}else{if(BASIC==="geo")throw Error("non-map geography");if(q.opts.filter(x=>x.correct).length!==1||new Set(q.opts.map(x=>x.text)).size!==4||q.opts.find(x=>x.correct).text!==q.answer)throw Error("bad choice");if(q.orderItems){const expected=q.orderItems.map((x,i)=>({i,order:x.order})).sort((a,b)=>a.order-b.order).map(x=>String.fromCharCode(65+x.i)).join(" → ");if(expected!==q.answer||new Set(q.orderItems.map(x=>x.order)).size!==q.orderItems.length)throw Error("bad order")}else if(q.answer!==(q.t==="name"?d.name:q.t==="period"?d.period:QuestionPolicy.note(d)))throw Error("bad historical match")}checked++}}checked}`);
 assert.ok(!run('TYPE_KEYS.includes("reading")'));
 if(ed==="prefectures"){
   assert.equal(run('TYPE_KEYS.join(",")'),"map");
   assert.equal(run('JAPAN_MAP.length'),47);
   assert.equal(run('JAPAN_MAP.every(([c,n,p,b])=>DATA.find(x=>x.id===2000+c)?.name===n&&p.startsWith("M")&&b.length===4)'),true);
   run('diff="easy";startGame();game.q=BasicQuiz.make(DATA[12],"map","easy",DATA);game.mapSelections=[];battle()');
   assert.ok(html().includes('id="quiz-map"')&&html().includes('id="map-confirm"')&&html().includes('map-battle'));
   assert.ok(!html().includes('県庁所在地'));
   run('JapanTouch.select(13,game);answer(game.mapSelections)');
   assert.equal(run('game.lastCorrect'),true);assert.ok(html().includes('map-success')&&html().includes('map-correct'));
   // Multi-prefecture province: exact set required, not just a correct member.
   run('diff="hard";startGame();game.q=BasicQuiz.make(DATA.find(d=>d.name==="武蔵"),"name","hard",DATA);game.mapSelections=[];battle()');
   assert.equal(run('game.q.required'),3);
   run('JapanTouch.select(13,game);answer(game.mapSelections)');
   assert.equal(run('game.answered'),false);
   run('JapanTouch.select(11,game);JapanTouch.select(14,game);JapanTouch.select(14,game);JapanTouch.select(12,game);answer(game.mapSelections)');
   assert.equal(run('game.lastCorrect'),false);assert.ok(html().includes('map-wrong'));
   run('diff="hard";startGame();game.q=BasicQuiz.make(DATA.find(d=>d.name==="武蔵"),"feature","hard",DATA);game.mapSelections=[];battle();JapanTouch.select(13,game);JapanTouch.select(11,game);JapanTouch.select(14,game);answer(game.mapSelections)');
   assert.equal(run('game.lastCorrect'),true);assert.ok(html().includes('東京都・埼玉県・神奈川県'));
   // Zoom keeps viewport geometry valid and within map extent.
   assert.ok(run('JapanTouch.fit([0,0,100,200],400,200).join(",")==="-150,0,400,200"'));
   assert.ok(run('JapanTouch.normalize([-999,-999,100,200],[0,0,400,800]).join(",")==="0,0,100,200"'));
   run(`{const p=V2.defaultStats(),d=DATA[0],a=Date.now()-7*86400000,b=Date.now();p.records[d.id]={right:1,wrong:0};Review.record(p,d,"map",true,false,a);if(Review.deck(p)[0].t!=="map")throw Error("bad review map");Review.record(p,d,"map",true,true,b);if(Review.count(p)!==1)throw Error("map-only review cannot evolve");}`);
 }
 for(const difficulty of ['easy','normal','hard']){
   run(`diff="${difficulty}";range="all";startGame();for(let i=0;i<12;i++){if(game.q.d.stars<DIFF[diff].stars)throw Error("bad pool");answer(game.q.map?game.q.opts.map((a,i)=>a.correct?i:-1).filter(i=>i>=0):game.q.opts.findIndex(a=>a.correct));advance()}`);
   assert.equal(run('game.win'),true);assert.ok(!html().includes('startChallenge'));assert.ok(!html().includes('プリント'));
 }
 assert.equal(run('Object.keys(stats.cards).sort().join(",")'),'easy,hard,normal');
 assert.equal(run('stats.history.length'),3);
 assert.ok(run('stats.history.every(r=>r.edition===ANKI_EDITION.title)'));
 run('view="library";render()');assert.ok(!html().includes('プリントPDF'));
 run('view="history";render()');assert.ok(!html().includes('鬼 最高得点')&&!html().includes('復習プリント'));
 run('view="review";render()');assert.ok(!html().includes('プリント'));
 run('view="collection";render()');assert.equal((html().match(/aria-label="レア度 /g)||[]).length,8);assert.ok(html().includes(ed==='prefectures'?'伊能忠敬':'新井白石'));assert.ok(!html().includes('前岡先生'));
 run(`{const a=Date.now()-7*86400000,b=Date.now();stats.reviewMemory={};for(const d of DATA){Review.record(stats,d,BASIC==="geo"?"map":"name",true,false,a);Review.record(stats,d,BASIC==="geo"?"map":"feature",true,true,b)}if(Review.count(stats)!==DATA.length)throw Error("review coverage");const r={id:"test",at:b,mode:"memory",title:"復習",edition:ANKI_EDITION.title,range:"review",score:0,correct:DATA.length,total:DATA.length,win:true,full:true};stats=V2.sanitize({...stats,history:[...stats.history,r]});if(Review.current(stats).tier!==4)throw Error("review evolution")}`);
 assert.equal(run('Object.keys(stats.cards).length'),8);
 run('diff="oni";startGame(false,true)');assert.equal(run('game.challenge'),false);assert.equal(run('game.diff'),'hard');
 results.push(count);
 run(`{const pictures=[];for(const e of ANKI_EDITIONS.filter(e=>e.basic))for(const difficulty of ["easy","normal","hard"])for(let i=0;i<3;i++){const marks=[];const c={fillStyle:"",clearRect(){},fillRect(...r){marks.push([...r,this.fillStyle])}};drawEnemy(i,difficulty,{width:32,height:32,getContext:()=>c},e);if(!marks.length)throw Error("empty sprite");pictures.push(JSON.stringify(marks))}if(new Set(pictures).size!==18)throw Error("repeated sprite")}`);
 run('V2.titleHome()');assert.ok(html().indexOf('href="prefectures.html"')<html().indexOf('href="eras.html"'));assert.ok(html().indexOf('href="eras.html"')<html().indexOf('href="sites-temples.html"'));
 console.log("PASS",ed,count,"random question checks, all battle levels, correct answers, review, cards, independent save, no oni or print, sprites and title order");
}
assert.ok(db.has('anki-tobatsu-v3:prefectures')&&db.has('anki-tobatsu-v3:eras'));console.log("PASS",results.reduce((a,b)=>a+b),"total randomized checks");
