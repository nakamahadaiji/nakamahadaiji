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
 const count=run(`{let checked=0;for(const difficulty of ["easy","normal","hard"])for(const [r] of ANKI_EDITION.ranges){const source=DATA.filter(d=>inRange(d,r)&&d.stars>=DIFF[difficulty].stars);if(!source.length)throw Error("empty pool "+r);for(const d of source)for(const t of TYPE_KEYS)for(let i=0;i<4;i++){const q=BasicQuiz.make(d,t,difficulty,DATA,source);if(q.opts.filter(x=>x.correct).length!==1||new Set(q.opts.map(x=>x.text)).size!==(q.map&&difficulty!=="easy"?47:4)||q.opts.find(x=>x.correct).text!==q.answer)throw Error('bad choice '+d.name+' '+t);if(q.orderItems){const expected=q.orderItems.map((x,i)=>({i,order:x.order})).sort((a,b)=>a.order-b.order).map(x=>String.fromCharCode(65+x.i)).join(' → ');if(expected!==q.answer||new Set(q.orderItems.map(x=>x.order)).size!==q.orderItems.length)throw Error('bad order');}else if(q.map){const target=q.opts.find(x=>x.correct);if(JAPAN_MAP.find(x=>x[0]===target.code)?.[1]!==target.text||(!d.prefs?target.id!==d.id:!d.prefs.includes(target.text)))throw Error("bad map target");}else if(BASIC==="geo"){const modern=d.kind==="都道府県";const expected=q.t==="name"?d.name:q.t==="feature"?(modern?d.capital:d.location):q.t==="period"?(modern?d.region:d.prefecture):d.reading;if(expected!==q.answer)throw Error("bad geography");if(!modern)for(const o of q.opts.filter(o=>!o.correct)){if(DATA.find(v=>v.id===o.id).prefs.some(p=>d.prefs.includes(p)))throw Error("overlapping province choice")}}else if(q.answer!==(t==="name"?d.name:t==="period"?d.period:d.note))throw Error("bad historical match");checked++}}checked}`);
 assert.ok(!run('TYPE_KEYS.includes("reading")'));
 if(ed==="prefectures"){
   assert.equal(run('JAPAN_MAP.length'),47);
   assert.equal(run('JAPAN_MAP.every(([c,n,p,b])=>DATA.find(x=>x.id===2000+c)?.name===n&&p.startsWith("M")&&b.length===4)'),true);
   run('diff="easy";startGame();game.q=BasicQuiz.make(DATA[12],"map","easy",DATA);game.mapSelection=-1;battle()');
   assert.ok(html().includes('id="quiz-map"')&&html().includes('id="map-confirm"'));
   assert.ok(!html().includes('正解：東京都'));
   run('JapanTouch.select(13,game);answer(game.mapSelection)');
   assert.ok(html().includes('正解：東京都'));
   assert.ok(html().includes('map-correct'));
 }
 for(const difficulty of ['easy','normal','hard']){
   run(`diff="${difficulty}";range="all";startGame();for(let i=0;i<12;i++){if(game.q.d.stars<DIFF[diff].stars)throw Error("bad pool");answer(game.q.opts.findIndex(a=>a.correct));advance()}`);
   assert.equal(run('game.win'),true);assert.ok(!html().includes('startChallenge'));assert.ok(!html().includes('プリント'));
 }
 assert.equal(run('Object.keys(stats.cards).sort().join(",")'),'easy,hard,normal');
 assert.equal(run('stats.history.length'),3);
 assert.ok(run('stats.history.every(r=>r.edition===ANKI_EDITION.title)'));
 run('view="library";render()');assert.ok(!html().includes('プリントPDF'));
 run('view="history";render()');assert.ok(!html().includes('鬼 最高得点')&&!html().includes('復習プリント'));
 run('view="review";render()');assert.ok(!html().includes('プリント'));
 run('view="collection";render()');assert.equal((html().match(/aria-label="レア度 /g)||[]).length,8);assert.ok(html().includes(ed==='prefectures'?'伊能忠敬':'新井白石'));assert.ok(!html().includes('前岡先生'));
 run(`{const a=Date.now()-86400000,b=Date.now();for(const d of DATA){Review.record(stats,d,"name",true,false,a);Review.record(stats,d,"feature",true,true,b)}if(Review.count(stats)!==DATA.length)throw Error("review coverage");const r={id:"test",at:b,mode:"memory",title:"復習",edition:ANKI_EDITION.title,range:"review",score:0,correct:DATA.length,total:DATA.length,win:true,full:true};stats=V2.sanitize({...stats,history:[...stats.history,r]});if(Review.current(stats).tier!==4)throw Error("review evolution")}`);
 assert.equal(run('Object.keys(stats.cards).length'),8);
 run('diff="oni";startGame(false,true)');assert.equal(run('game.challenge'),false);assert.equal(run('game.diff'),'hard');
 results.push(count);
 run(`{const pictures=[];for(const e of ANKI_EDITIONS.filter(e=>e.basic))for(const difficulty of ["easy","normal","hard"])for(let i=0;i<3;i++){const marks=[];const c={fillStyle:"",clearRect(){},fillRect(...r){marks.push([...r,this.fillStyle])}};drawEnemy(i,difficulty,{width:32,height:32,getContext:()=>c},e);if(!marks.length)throw Error("empty sprite");pictures.push(JSON.stringify(marks))}if(new Set(pictures).size!==18)throw Error("repeated sprite")}`);
 run('V2.titleHome()');assert.ok(html().indexOf('href="prefectures.html"')<html().indexOf('href="eras.html"'));assert.ok(html().indexOf('href="eras.html"')<html().indexOf('href="sites-temples.html"'));
 console.log("PASS",ed,count,"random question checks, all battle levels, correct answers, review, cards, independent save, no oni or print, sprites and title order");
}
assert.ok(db.has('anki-tobatsu-v3:prefectures')&&db.has('anki-tobatsu-v3:eras'));console.log("PASS",results.reduce((a,b)=>a+b),"total randomized checks");
