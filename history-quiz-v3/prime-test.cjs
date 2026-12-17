const vm=require('vm'),fs=require('fs'),assert=require('assert');
const element=()=>({innerHTML:"",textContent:"",dataset:{},style:{},classList:{add(){},toggle(){}},append(){},appendChild(){},remove(){},querySelector(){return null},getContext(){return new Proxy({},{get(t,p){return t[p]||(()=>{})},set(t,p,v){t[p]=v;return true}})},focus(){}});
const el=new Map(),get=s=>{if(!el.has(s))el.set(s,element());return el.get(s)};
const db=new Map(),ctx={location:{pathname:"/history-quiz-v3/prime-ministers.html"},console,window:null,document:{body:{dataset:{edition:"prime-ministers"}},querySelector:get,querySelectorAll(){return []},createElement:element,addEventListener(){}},localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)},confirm:()=>true,alert(){},setInterval(){},setTimeout,clearTimeout,fetch:async()=>({ok:true,json:async()=>({quests:[]})}),crypto:require('crypto').webcrypto};ctx.window=ctx;ctx.ANKI_ASSET_BASE="../history-quiz-v3/";ctx.scrollTo=()=>{};
vm.createContext(ctx);for(const name of ['editions.js','prime-data.js','prime-quiz.js','review.js','features.js','worksheet.js','app.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+name,'utf8'),ctx,{filename:name});
const run=s=>vm.runInContext(s,ctx);

assert.equal(run("DATA.length"),84);
assert.equal(run("DATA.filter(x=>x.stars===3).length"),39);
assert.equal(run("TYPE_KEYS.join(',')"),"name,feature,order,eventOrder");
run(`for(const d of DATA)for(const t of TYPE_KEYS)for(let i=0;i<15;i++){const q=PrimeQuiz.make(d,t,'hard',DATA,{});if(q.opts.filter(x=>x.correct).length!==1||new Set(q.opts.map(x=>x.text)).size!==4)throw Error('bad choice');if(q.orderItems){const expected=q.orderItems.map((x,i)=>({i,order:x.order})).sort((a,b)=>a.order-b.order).map(x=>String.fromCharCode(65+x.i)).join(' → ');if(expected!==q.answer)throw Error('bad order')}else if(q.t==='name'&&q.answer!==d.name||q.t==='feature'&&!QuestionPolicy.events(d).includes(q.answer))throw Error('bad event match')}`);
run(`for(let i=0;i<25;i++){const deck=challengeDeck();if(deck.length!==84||new Set(deck.map(x=>x.id)).size!==84||new Set(deck.map(x=>x.t)).size!==4)throw Error('bad deck')}`);
run('diff="oni";startGame();for(let i=0;i<84;i++){answer(game.q.opts.findIndex(a=>i<68?a.correct:!a.correct));advance()}');
assert.equal(run('game.correct'),68);assert.equal(run('view'),'result');assert.equal(run('stats.history[0].edition'),'歴代内閣総理大臣編');
assert.ok(run('stats.cards.oni80'));assert.ok(!run('stats.cards.oni90'));
assert.ok(get('#app').innerHTML.includes('歴代内閣総理大臣編'));
assert.ok(get('#app').innerHTML.includes('政界覇王 前岡先生'));
assert.ok(!get('#app').innerHTML.includes('史跡守護王'));
assert.equal(run('Worksheet.fromHistory(stats.history[0]).length'),16);
assert.ok(run('Worksheet.fromHistory(stats.history[0]).every(q=>q.prompt&&q.answer)'));
run('view="prints";render()');assert.ok(get('#app').innerHTML.includes('prime-ministers.pdf'));
run('view="library";render()');assert.ok(get('#app').innerHTML.includes('首相名・出来事'));
run('view="collection";render()');assert.ok(get('#app').innerHTML.includes('原敬'));assert.ok(!get('#app').innerHTML.includes('菅原道真'));
assert.ok(get('#app').innerHTML.includes('政界覇王討伐者'));
assert.ok(get('#app').innerHTML.includes('政界覇王 前岡先生'));
assert.ok(!get('#app').innerHTML.includes('史跡守護王'));
assert.ok(db.has('anki-tobatsu-v3:prime-ministers'));assert.ok(!db.has('anki-tobatsu-v3:sites-temples'));
run('diff="easy";range="meiji";startGame();for(let i=0;i<12;i++){if(game.q.d.stars!==3||game.q.d.section!=="明治")throw Error("bad pool");answer(game.q.opts.findIndex(a=>a.correct));advance()}');
assert.equal(run('game.win'),true);
console.log("PASS: 5040 randomized question checks; 84 anchor terms; 80% unlock; saved wrong-question snapshots; new review character; isolated saves; difficulty and scope.");

// The title-wide collection must draw each chapter's own boss even while another chapter is active.
run('V2.allCollection()');
assert.ok(get('#app').innerHTML.includes('政界覇王 前岡先生'));
assert.ok(get('#app').innerHTML.includes('史跡守護王 前岡先生'));
assert.ok(get('#app').innerHTML.includes('政界覇王討伐者'));
assert.ok(get('#app').innerHTML.includes('史跡守護王討伐者'));
run('diff="oni";view="home";render()');
assert.ok(get('#app').innerHTML.includes('政界覇王'));
console.log("PASS: chapter-specific challenge title, result, collection, and global archive.");

// Nine distinct modern-history mobs and chapter-aware art in both card views.
run(`{
 const prime=window.ANKI_EDITION,old=window.ANKI_EDITIONS[0],pictures=[];
 for(const difficulty of ["easy","normal","hard"]){
   const stages=stagesFor(difficulty,prime);
   if(stages.length!==3||stages.map(x=>x.hp).join(",")!=="3,4,5")throw Error("stage HP changed");
   if(stages.some(x=>!x.art)||stagesFor(difficulty,old).some(x=>x.art))throw Error("edition mobs crossed");
   for(let i=0;i<3;i++){
     let marks=[];const c={fillStyle:"",clearRect(){},fillRect(...r){marks.push([...r,this.fillStyle])}};
     const cv={width:32,height:32,getContext:()=>c};
     drawEnemy(i,difficulty,cv,prime);if(!marks.length)throw Error("empty mob");
     pictures.push(JSON.stringify(marks));
     marks=[];drawEnemy(i,difficulty,cv,old);
     if(pictures.at(-1)===JSON.stringify(marks))throw Error("old and new mob identical");
   }
 }
 if(new Set(pictures).size!==9)throw Error("mob art repeated");
}`);
run('diff="hard";view="home";render()');assert.ok(get('#app').innerHTML.includes('鋼鉄の書記官')&&get('#app').innerHTML.includes('議場の魔像')&&get('#app').innerHTML.includes('黒幕の魔人'));
run('view="collection";render()');assert.ok(get('#app').innerHTML.includes('新聞フクロウ討伐者')&&get('#app').innerHTML.includes('時計塔の突破者')&&get('#app').innerHTML.includes('黒幕を暴く者'));
assert.ok(!get('#app').innerHTML.includes('古代龍の討伐者'));
run('V2.allCollection()');assert.ok(get('#app').innerHTML.includes('古代龍の討伐者')&&get('#app').innerHTML.includes('黒幕を暴く者'));
console.log("PASS: nine independent mob sprites, unchanged HP, chapter-specific and global collection names.");
