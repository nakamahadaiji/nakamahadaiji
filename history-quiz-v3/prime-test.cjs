const vm=require('vm'),fs=require('fs'),assert=require('assert');
const element=()=>({innerHTML:"",textContent:"",dataset:{},style:{},classList:{add(){},toggle(){}},append(){},appendChild(){},remove(){},querySelector(){return null},getContext(){return new Proxy({},{get(t,p){return t[p]||(()=>{})},set(t,p,v){t[p]=v;return true}})},focus(){}});
const el=new Map(),get=s=>{if(!el.has(s))el.set(s,element());return el.get(s)};
const db=new Map(),ctx={location:{pathname:"/history-quiz-v3/prime-ministers.html"},console,window:null,document:{body:{dataset:{edition:"prime-ministers"}},querySelector:get,querySelectorAll(){return []},createElement:element,addEventListener(){}},localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)},confirm:()=>true,alert(){},setInterval(){},setTimeout,clearTimeout,fetch:async()=>({ok:true,json:async()=>({quests:[]})}),crypto:require('crypto').webcrypto};ctx.window=ctx;ctx.ANKI_ASSET_BASE="../history-quiz-v3/";ctx.scrollTo=()=>{};
vm.createContext(ctx);for(const name of ['editions.js','prime-data.js','prime-quiz.js','review.js','features.js','worksheet.js','app.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+name,'utf8'),ctx,{filename:name});
const run=s=>vm.runInContext(s,ctx);

assert.equal(run("DATA.length"),84);
assert.equal(run("DATA.filter(x=>x.stars===3).length"),39);
assert.equal(run("TYPE_KEYS.join(',')"),"name,feature,order,eventOrder");
run(`for(const d of DATA)for(const t of TYPE_KEYS)for(let i=0;i<15;i++){const q=PrimeQuiz.make(d,t,'hard',DATA,{});if(q.opts.filter(x=>x.correct).length!==1||new Set(q.opts.map(x=>x.text)).size!==4)throw Error('bad choice');if(q.orderItems){const expected=q.orderItems.map((x,i)=>({i,order:x.order})).sort((a,b)=>a.order-b.order).map(x=>String.fromCharCode(65+x.i)).join(' → ');if(expected!==q.answer)throw Error('bad order')}else if(t==='name'&&q.answer!==d.name||t==='feature'&&!d.events.includes(q.answer))throw Error('bad event match')}`);
run(`for(let i=0;i<25;i++){const deck=challengeDeck();if(deck.length!==84||new Set(deck.map(x=>x.id)).size!==84||new Set(deck.map(x=>x.t)).size!==4)throw Error('bad deck')}`);
run('diff="oni";startGame();for(let i=0;i<84;i++){answer(game.q.opts.findIndex(a=>i<68?a.correct:!a.correct));advance()}');
assert.equal(run('game.correct'),68);assert.equal(run('view'),'result');assert.equal(run('stats.history[0].edition'),'歴代内閣総理大臣編');
assert.ok(run('stats.cards.oni80'));assert.ok(!run('stats.cards.oni90'));
assert.ok(get('#app').innerHTML.includes('歴代内閣総理大臣編'));
assert.ok(get('#app').innerHTML.includes('政界覇王 前岡先生'));
assert.ok(!get('#app').innerHTML.includes('全知天魔王'));
assert.equal(run('Worksheet.fromHistory(stats.history[0]).length'),16);
assert.ok(run('Worksheet.fromHistory(stats.history[0]).every(q=>q.prompt&&q.answer)'));
run('view="prints";render()');assert.ok(get('#app').innerHTML.includes('prime-ministers.pdf'));
run('view="library";render()');assert.ok(get('#app').innerHTML.includes('首相名・出来事'));
run('view="collection";render()');assert.ok(get('#app').innerHTML.includes('原敬'));assert.ok(!get('#app').innerHTML.includes('菅原道真'));
assert.ok(get('#app').innerHTML.includes('政界覇王討伐者'));
assert.ok(get('#app').innerHTML.includes('政界覇王 前岡先生'));
assert.ok(!get('#app').innerHTML.includes('全知天魔王'));
assert.ok(db.has('anki-tobatsu-v3:prime-ministers'));assert.ok(!db.has('anki-tobatsu-v3:sites-temples'));
run('diff="easy";range="meiji";startGame();for(let i=0;i<12;i++){if(game.q.d.stars!==3||game.q.d.section!=="明治")throw Error("bad pool");answer(game.q.opts.findIndex(a=>a.correct));advance()}');
assert.equal(run('game.win'),true);
console.log("PASS: 5040 randomized question checks; 84 anchor terms; 80% unlock; saved wrong-question snapshots; new review character; isolated saves; difficulty and scope.");

// The title-wide collection must draw each chapter's own boss even while another chapter is active.
run('V2.allCollection()');
assert.ok(get('#app').innerHTML.includes('政界覇王 前岡先生'));
assert.ok(get('#app').innerHTML.includes('全知天魔王 前岡先生'));
assert.ok(get('#app').innerHTML.includes('政界覇王討伐者'));
assert.ok(get('#app').innerHTML.includes('全知天魔王討伐者'));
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

// Audit every printed row, every permitted difficulty and scope, including all retained event alternatives.
run(`{
 const excluded=['超然主義','立憲政友会結成','海軍軍縮条約の履行','関東大震災後の復興','超然内閣','幣原外交','挙国一致内閣','日独伊三国同盟締結に反対','『日本列島改造論』','増税なき財政再建','構造改革','リーマン・ショック後の世界金融危機','第2次内閣発足','東京五輪・パラリンピック','参議院選挙で自民党過半数割れ','総選挙で自民党過半数割れ'];
 const all=DATA.flatMap(d=>d.events);
 if(new Set(all).size!==all.length||all.some(e=>excluded.includes(e)))throw Error('ambiguous event in bank');
 if(!all.includes('東京五輪・パラリンピック（2021）')||!all.includes('IMF8条国移行・OECD加盟・東京五輪（1964）'))throw Error('missing year distinction');
 let next=1;
 for(const d of DATA){
  const [first,last=first]=d.number.split('–').map(Number);
  if(first!==next||first!==d.order||last<first)throw Error('missing or out-of-order cabinet');
  next=last+1;
 }
 if(next!==106)throw Error('missing cabinet at end');
 let checks=0;
 for(const difficulty of ['easy','normal','hard']){
  for(const [scope] of PM_RANGES){
   const source=DATA.filter(d=>inRange(d,scope)&&d.stars>=DIFF[difficulty].stars);
   for(const d of source)for(const t of TYPE_KEYS)for(let i=0;i<12;i++){
    const q=PrimeQuiz.make(d,t,difficulty,DATA,{source});
    if(!PrimeQuiz.validQuestion(q,DATA))throw Error('question rejected: '+d.name+' '+t);
    const ids=q.orderItems?q.orderItems.map(x=>x.id):q.opts.map(x=>x.id);
    if(ids.some(id=>!source.some(x=>x.id===id)))throw Error('scope or stars violated '+scope+' '+difficulty);
    if(q.t==='name'&&DATA.filter(x=>x.events.includes(q.prompt)).length!==1)throw Error('ambiguous prompt');
    if(q.t==='feature'&&q.opts.filter(x=>d.events.includes(x.text)).length!==1)throw Error('ambiguous answer');
    checks++;
   }
  }
 }
 if(checks!==2*48*(39+69+84))throw Error('unexpected coverage '+checks);
 const d=DATA.find(x=>x.order===10),obsolete={label:'この出来事に対応する内閣は？',prompt:'立憲政友会結成',answer:d.name,context:'obsolete'};
 if(PrimeQuiz.validSpec(d,'name',obsolete,DATA))throw Error('unsafe archived worksheet');
 const regenerated=Worksheet.fromHistory({wrongQuestions:[{id:d.id,t:'name',diff:'hard',spec:obsolete}]})[0];
 if(regenerated.prompt!=='官営八幡製鉄所操業開始'||regenerated.answer!==d.name)throw Error('archive was not repaired');
 if(!PrimeQuiz.validSpec(d,'name',regenerated,DATA))throw Error('bad regenerated worksheet');
 diff='oni';stats.challengeRun=null;startGame();game.q={...PrimeQuiz.make(d,'name','hard',DATA),...obsolete};game.answered=false;
 const oldNumber=game.qNumber,oldAttempts=game.attempts;saveChallenge();startGame();
 if(!PrimeQuiz.validQuestion(game.q,DATA)||game.q.prompt!==regenerated.prompt||game.qNumber!==oldNumber||game.attempts!==oldAttempts)throw Error('resume did not repair obsolete question');
}`);
console.log("PASS: 18,432 additional randomized questions across difficulty/scope; exact owner, valid unique choices, grouped cabinet order, retired-event exclusion, corrected archived worksheets and saved challenges.");
