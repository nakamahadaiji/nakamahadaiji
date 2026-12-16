"use strict";
const DATA=window.PRINT_DATA;
const $=s=>document.querySelector(s);
const app=$("#app");
const STAGES=[{name:"石の番人",hp:3,body:"#738c80",light:"#a9c2a3",dark:"#465b53",eye:"#f3be52"},{name:"青銅の魔像",hp:4,body:"#629798",light:"#a2c3b2",dark:"#35595d",eye:"#efc463"},{name:"歴史の魔王",hp:5,body:"#94534e",light:"#d98b68",dark:"#613d41",eye:"#ffe48b"}];
const DIFF={easy:{label:"易しい",stars:3,lives:5,sub:"★★★のみ・ふりがな"},normal:{label:"ふつう",stars:2,lives:4,sub:"★★以上・ヒント可"},hard:{label:"難しい",stars:1,lives:3,sub:"すべて・ヒントなし"}};
const TYPES={name:"名称",pref:"所在地",period:"時期",feature:"特徴",reading:"読み方"};
const storeKey="anki-tobatsu-v1";
let stats={best:0,records:{}};
try{const saved=JSON.parse(localStorage.getItem(storeKey));if(saved&&typeof saved==="object"){stats.best=Number(saved.best)||0;stats.records=saved.records||{}}}catch{}
const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify(stats))}catch{};syncHeader()};
const missed=()=>DATA.filter(d=>stats.records[d.id]?.wrong>0&&!stats.records[d.id]?.mastered);
const syncHeader=()=>{$("#best").textContent=stats.best;$("#missCount").textContent=missed().length};
let view="home",range="all",diff="easy",type="mix",libraryRange="all",search="",starFilter=0,game=null;
const esc=(v)=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const unique=(a,key)=>[...new Map(a.map(o=>[key(o),o])).values()];
const category=(d)=>d.kind==="寺院"?"寺院":d.name.includes("古墳")||d.name==="吉見百穴"?"古墳":"遺跡";
const inRange=(d,r)=>r==="all"||r==="temple"&&d.kind==="寺院"||r==="site"&&d.kind==="遺跡・古墳"||r==="arch"&&category(d)==="遺跡"||r==="tomb"&&category(d)==="古墳"||r==="review"&&missed().some(x=>x.id===d.id);
const pool=()=>DATA.filter(d=>inRange(d,range)&&d.stars>=DIFF[diff].stars);
const stars=d=>"★".repeat(d.stars)+"☆".repeat(3-d.stars);
const periodText=d=>d.kind==="寺院"?d.period:d.section+(d.period==="旧石器"?"":"・"+d.period.replace("※",""));
const quizPeriod=d=>game.diff==="easy"&&d.kind!=="寺院"?d.section:periodText(d);
const showReading=()=>game?.diff==="easy"||game?.hint;
const niceName=(d,reading=false)=>esc(d.name)+(reading?'<span class="reading">'+esc(d.reading)+'</span>':"");
function changeView(v){
  if(v===view)return;
  if(view==="battle"&&game&&!game.finished&&v!=="battle"&&!confirm("バトルを中断しますか？"))return;
  view=v;game=v==="battle"?game:null;
  document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.view===v||v==="battle"&&b.dataset.view==="home"||v==="result"&&b.dataset.view==="home"));
  render();window.scrollTo({top:0,behavior:"instant"});
}
function seg(key,items,value){return '<div class="seg '+(items.length===3?'three':'five')+'">'+items.map(([id,label,sub])=>'<button data-setting="'+key+'" data-value="'+id+'" class="'+(value===id?'selected':'')+'" aria-pressed="'+(value===id)+'">'+esc(label)+(sub?'<span class="segsub">'+esc(sub)+'</span>':'')+'</button>').join("")+'</div>'}
function arena(stage=0,hp=STAGES[stage].hp,preview=false){
  const st=STAGES[stage],lives=game?game.lives:DIFF[diff].lives,max=game?game.maxLives:lives;
  return '<aside class="arena" id="arena"><div class="arenahead"><span class="label">討伐ミッション</span><span class="stagecounter">第 <b>'+(stage+1)+'</b> / 3 戦</span></div><div class="enemybox" id="enemybox"><canvas class="enemycanvas" id="enemy" width="32" height="32" aria-label="'+esc(st.name)+'"></canvas></div><div class="enemytag">'+(stage===2?"最終ボス":"出現する敵")+'</div><div class="enemyname">'+esc(st.name)+'</div><div class="hpblock"><div class="hp-label"><span>敵の体力</span><strong>'+hp+' / '+st.hp+'</strong></div><div class="hp">'+Array.from({length:st.hp},(_,i)=>'<span class="'+(i<hp?'full':'')+'"></span>').join("")+'</div></div><div class="stages">'+STAGES.map((s,i)=>'<div class="stage '+(i<stage?'done':i===stage?'current':'')+'"><span>第'+(i+1)+'戦</span><strong>'+(i<stage?'撃破':esc(s.name))+'</strong></div>').join("")+'</div><div class="arena-foot"><div><span class="small-stat">自分の体力</span><span class="hearts" aria-label="残り'+lives+'">'+Array.from({length:max},(_,i)=>'<span class="'+(i>=lives?'lost':'')+'">♥</span>').join("")+'</span></div><div class="score-area"><div class="small-stat">得点<strong>'+(game?.score||0)+'</strong></div><div class="small-stat">連続正解<strong>'+(game?.streak||0)+'</strong></div></div></div></aside>';
}
function drawEnemy(n){
 const canvas=$("#enemy");if(!canvas)return;const c=canvas.getContext("2d");c.imageSmoothingEnabled=false;c.clearRect(0,0,32,32);const s=STAGES[n];
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 // Original 32x32 stone guardians: layered pixel silhouettes, stepped armour, no borrowed characters.
 const outline="#11191a";
 const body=(x,y,w,h)=>{rect(x-1,y,w+2,h,outline);rect(x,y-1,w,h+2,outline);rect(x,y,w,h,s.body);rect(x+1,y+1,w-2,2,s.light);rect(x,y+h-2,w,2,s.dark)};
 if(n===0){
  body(10,4,12,11);body(8,15,16,10);body(4,16,4,9);body(24,16,4,9);body(9,25,5,4);body(18,25,5,4);
  rect(13,8,2,2,outline);rect(17,8,2,2,outline);rect(13,8,1,1,s.eye);rect(17,8,1,1,s.eye);rect(14,12,4,1,s.dark);rect(15,17,2,5,s.dark);rect(14,19,4,1,s.light);
 }else if(n===1){
  body(9,5,14,10);body(6,15,20,11);body(3,14,5,11);body(24,14,5,11);body(8,26,6,3);body(18,26,6,3);
  rect(12,2,8,3,s.light);rect(8,5,3,3,s.dark);rect(21,5,3,3,s.dark);rect(11,9,4,2,outline);rect(17,9,4,2,outline);rect(12,9,2,1,s.eye);rect(18,9,2,1,s.eye);rect(12,18,8,5,s.dark);rect(15,19,2,3,s.eye);rect(4,18,3,1,s.light);rect(25,18,3,1,s.light);
 }else{
  body(8,5,16,10);body(6,15,20,11);body(2,15,5,12);body(25,15,5,12);body(7,26,7,4);body(18,26,7,4);
  rect(7,2,3,5,s.light);rect(5,1,3,4,s.dark);rect(22,2,3,5,s.light);rect(24,1,3,4,s.dark);rect(12,3,8,2,s.light);
  rect(10,8,5,3,outline);rect(17,8,5,3,outline);rect(11,9,3,1,s.eye);rect(18,9,3,1,s.eye);rect(13,13,6,1,outline);
  rect(11,17,10,7,s.dark);rect(14,18,4,5,s.eye);rect(15,19,2,3,"#fff2bf");rect(3,16,3,2,s.light);rect(26,16,3,2,s.light);
 }
}
function home(){
 const count=pool().length;
 app.innerHTML='<div class="shell">'+arena(0,3,true)+'<section class="panel"><div class="overline"><span class="rule"></span>チャレンジ設定</div><h2>知識で敵を倒せ。</h2><p class="intro">正解で敵にダメージ。3体を撃破すればクリア。</p><div class="formgroup"><h3>出題範囲</h3>'+seg("range",[["all","全部ミックス","寺院・遺跡・古墳"],["temple","寺院のみ","飛鳥〜江戸"],["site","遺跡・古墳","旧石器〜古墳"]],range)+'</div><div class="formgroup"><h3>難易度 <small>プリントの星と連動</small></h3>'+seg("diff",Object.entries(DIFF).map(([k,x])=>[k,x.label,x.sub]),diff)+'</div><div class="formgroup"><h3>出題形式</h3>'+seg("type",[["mix","おまかせミックス"],...Object.entries(TYPES)],type)+'</div><div class="startline"><div class="countline"><strong>'+count+'</strong> 項目から出題<br>12問正解で3体撃破</div><button class="primary" id="start" '+(!count?"disabled":"")+'>挑戦する</button></div></section></div>';
 drawEnemy(0);
}
function distractors(d,t,correct){
 const all=DATA.filter(x=>x.id!==d.id&&(game.review||x.stars>=DIFF[game.diff].stars));
 const within=all.filter(x=>x.kind===d.kind);
 const val=x=>t==="name"?x.name:t==="pref"?x.prefecture:t==="period"?quizPeriod(x):t==="feature"?x.note:x.reading;
 // A distractor must be a distinct printed value and cannot be another row for the same named place.
 const valid=x=>x.name!==d.name&&val(x)!==correct;
 let near=within.filter(x=>x.section===d.section&&valid(x)),rest=within.filter(valid),everyone=all.filter(valid);
 let candidates;
 if(game.diff==="hard")candidates=[...shuffle(near),...shuffle(rest),...shuffle(everyone)];
 else if(game.diff==="easy")candidates=[...shuffle(within.filter(x=>x.section!==d.section&&valid(x))),...shuffle(rest),...shuffle(everyone)];
 else candidates=[...shuffle(near),...shuffle(rest),...shuffle(everyone)];
 if(t==="period"&&d.kind!=="寺院"&&game.diff!=="easy"){
   // Use precise worksheet labels plus the era, not ambiguous overlapping choices in isolation.
   candidates=[...shuffle(near),...candidates];
 }
 return unique(candidates,val).slice(0,3).map(x=>({text:val(x),reading:t==="name"?x.reading:"",id:x.id}));
}
function makeQuestion(d,t){
 // Rows that share one site name span two periods; include the relevant printed feature if asking period.
 let label="",prompt="",answer="";
 if(t==="name"){label="この特徴に当てはまる名称は？";prompt=d.note;answer=d.name}
 if(t==="pref"){label="この場所がある都道府県は？";prompt=d.name;answer=d.prefecture}
 if(t==="period"){label=game.diff==="easy"&&d.kind!=="寺院"?"この遺跡・古墳が分類される時代は？":"プリントの時期・文化の分類は？";prompt=d.name;answer=quizPeriod(d)}
 if(t==="feature"){label="プリントでこの名称に対応する説明は？";prompt=d.name;answer=d.note}
 if(t==="reading"){label="プリントに記載された読み方は？";prompt=d.name;answer=d.reading}
 const ds=distractors(d,t,answer);
 if(ds.length<3)throw Error("not enough answers");
 const opts=shuffle([{text:answer,reading:t==="name"?d.reading:"",id:d.id,correct:true},...ds.map(x=>({...x,correct:false}))]);
 return {d,t,label,prompt,answer,opts};
}
function nextQuestion(){
 const g=game;
 if(!g.deck.length)g.deck=shuffle(g.source);
 const d=g.deck.shift();
 if(!g.typeDeck.length)g.typeDeck=shuffle(Object.keys(TYPES));
 let t=g.type==="mix"?g.typeDeck.shift():g.type;
 if(t==="period"&&DATA.filter(x=>x.name===d.name).length>1)t="name";
 g.q=makeQuestion(d,t);g.answered=false;g.selected=-1;g.hint=false;g.qNumber++;
 render();
}
function startGame(review=false){
 const source=review?missed():pool();
 if(!source.length)return;
 const dd=review?"normal":diff;
 // Alternate temple and archaeology whenever both remain so the mixed mode always covers both.
 let a=shuffle(source.filter(x=>x.kind==="寺院")), b=shuffle(source.filter(x=>x.kind==="遺跡・古墳")),deck=[];
 if(Math.random()<.5)[a,b]=[b,a];
 while(a.length||b.length){if(a.length)deck.push(a.shift());if(b.length)deck.push(b.shift())}
 game={source,deck,typeDeck:[],type:review?"mix":type,diff:dd,range:review?"review":range,review,stage:0,hp:STAGES[0].hp,maxLives:DIFF[dd].lives,lives:DIFF[dd].lives,score:0,streak:0,correct:0,attempts:0,qNumber:0,finished:false,results:[],hint:false};
 view="battle";document.querySelectorAll(".nav").forEach(x=>x.classList.toggle("active",x.dataset.view==="home"));nextQuestion();window.scrollTo({top:0,behavior:"instant"});
}
function battle(){
 const g=game,q=g.q,d=q.d,show=showReading();
 const showNameReading=show&&q.t!=="name"&&q.t!=="reading";
 const question=esc(q.prompt)+(showNameReading?'<span class="reading">'+esc(d.reading)+'</span>':'');
 const options=q.opts.map((a,i)=>{
  let cl=g.answered?(a.correct?" correct":i===g.selected?" wrong":" dim"):"";
  return '<button class="answer '+(q.t==="feature"?"small":"")+cl+'" data-answer="'+i+'" '+(g.answered?"disabled":"")+'><span class="num">'+(i+1)+'</span><span class="ansbody">'+esc(a.text)+(q.t==="name"&&show&&a.reading?'<span class="reading">'+esc(a.reading)+'</span>':'')+'</span></button>'
 }).join("");
 const feedback=g.answered?'<div class="feedback"><div class="feedbackhead"><span class="resultmark '+(g.lastCorrect?'':'fail')+'">'+(g.lastCorrect?(g.hp===0?"撃破！":"正解！　1ダメージ"):"不正解　体力 −1")+'</span></div><div class="fact"><strong>'+niceName(d,false)+'</strong>　'+esc(d.reading)+'<br>'+esc(d.prefecture)+' ／ '+esc(periodText(d))+'<br>'+esc(d.note)+'</div><div class="footline"><span class="tag">'+(g.attempts?Math.round(g.correct/g.attempts*100):0)+'% 正答率</span><button class="primary" id="next">'+(g.lives===0||g.hp===0&&g.stage===2?"結果を見る":g.hp===0?"次の敵へ":"次の問題")+'</button></div></div>':'<div class="game-toolbar"><button id="quit" class="linkbtn">バトルを終了</button></div>';
 app.innerHTML='<div class="shell">'+arena(g.stage,g.hp)+'<section class="panel"><div class="quizhead"><div class="questnum">問題 <strong>'+String(g.qNumber).padStart(2,"0")+'</strong></div><div><span class="tag">'+esc(category(d))+'</span><span class="tag">'+esc(DIFF[g.diff].label)+'</span></div></div><div class="qtype">'+esc(q.label)+'</div><div class="question '+(q.t==="name"&&q.prompt.length>25?'small':'')+'">'+question+'</div><div class="hint-row">'+(g.diff==="normal"&&!g.answered&&q.t!=="reading"&&!g.hint?'<button class="hint" id="hint">ふりがなヒント</button>':g.hint?'<span class="muted">ヒント表示中</span>':'')+'</div><div class="options">'+options+'</div>'+feedback+'</section></div>';
 drawEnemy(g.stage);
}
function answer(i){
 const g=game;if(view!=="battle"||!g||g.answered||!g.q.opts[i])return;
 const q=g.q,correct=q.opts[i].correct;
 g.answered=true;g.selected=i;g.attempts++;g.lastCorrect=correct;
 const rec=stats.records[q.d.id]||{right:0,wrong:0,mastered:false};
 if(correct){g.correct++;g.streak++;g.score+=100+Math.min(g.streak-1,5)*20;g.hp--;rec.right++;if(g.review)rec.mastered=true}
 else{g.streak=0;g.lives--;rec.wrong++;rec.mastered=false}
 stats.records[q.d.id]=rec;g.results.push({id:q.d.id,correct});save();render();
 if(correct){const box=$("#enemybox");box.classList.add(g.hp===0?"defeat":"hit");const hit=document.createElement("span");hit.className="damage";hit.textContent="−1";box.appendChild(hit)}
 else $("#arena").classList.add("shake");
 $("#next")?.focus({preventScroll:true});
}
function advance(){
 if(!game||!game.answered)return;
 if(game.lives===0||game.hp===0&&game.stage===2){finish();return}
 if(game.hp===0){game.stage++;game.hp=STAGES[game.stage].hp}
 nextQuestion();
}
function finish(){
 const g=game;g.finished=true;g.win=g.hp===0&&g.stage===2;g.newBest=g.score>stats.best;if(g.newBest)stats.best=g.score;save();view="result";render();window.scrollTo({top:0,behavior:"instant"});
}
function result(){
 const g=game,cleared=g.stage+(g.hp===0?1:0),rate=g.attempts?Math.round(g.correct/g.attempts*100):0;
 app.innerHTML='<div class="shell">'+arena(g.stage,g.hp)+'<section class="panel"><div class="summary"><div class="overline"><span class="rule"></span>討伐結果</div><h2>'+(g.win?"完全撃破！":"討伐終了")+'</h2><p class="intro">'+(g.win?"3体の敵をすべて倒しました。":"間違えた問題は復習に残ります。")+'</p>'+(g.newBest?'<span class="newbest">最高得点を更新</span>':'')+'<div class="metrics"><div class="metric"><span>撃破</span><b>'+cleared+'/3</b></div><div class="metric"><span>正答率</span><b>'+rate+'%</b></div><div class="metric"><span>得点</span><b>'+g.score+'</b></div></div><p class="intro">正解 '+g.correct+'問 ／ 解答 '+g.attempts+'問</p><div class="btnrow"><button class="primary" id="again">もう一度挑戦</button><button class="secondary" id="toReview">間違いを復習</button><button class="secondary" id="backHome">設定に戻る</button></div></div></section></div>';drawEnemy(g.stage);if(g.win)$("#enemybox").classList.add("defeat");
}
function record(d,review=false){
 const rec=stats.records[d.id];
 return '<article class="record"><div class="meta"><span>'+esc(category(d))+'</span><span>'+esc(periodText(d))+'</span><span>'+esc(d.prefecture)+'</span><span class="stars">'+stars(d)+'</span></div><h3>'+niceName(d,true)+'</h3><p>'+esc(d.note)+'</p>'+(review?'<div class="recbottom"><span class="muted">誤答 '+(rec?.wrong||0)+'回</span><button data-mastered="'+d.id+'">覚えた</button></div>':'')+'</article>';
}
function review(){
 const list=missed();app.innerHTML='<div class="pagebox"><div class="pagehead"><div><h2>間違い復習</h2><p>これまでに間違えたプリントの項目 '+list.length+'件</p></div><button class="primary" id="reviewStart" '+(!list.length?"disabled":"")+'>復習バトル</button></div>'+(list.length?'<div class="cards">'+list.map(x=>record(x,true)).join("")+'</div>':'<div class="empty"><strong>復習する項目はありません</strong>バトルで間違えた問題がここに表示されます。</div>')+'</div>';
}
function library(){
 app.innerHTML='<div class="pagebox"><div class="pagehead"><div><h2>プリント一覧</h2><p>表面の掲載内容をそのまま確認</p></div><strong id="shownCount"></strong></div><div class="list-controls"><input id="search" type="search" placeholder="寺院・遺跡名、都道府県、特徴で検索" value="'+esc(search)+'"><div class="chips">'+[["all","すべて"],["temple","寺院"],["arch","遺跡"],["tomb","古墳"]].map(([k,v])=>'<button data-lib-range="'+k+'" class="'+(libraryRange===k?"selected":"")+'">'+v+'</button>').join("")+'</div><div class="chips">'+[[0,"全重要度"],[3,"★★★"],[2,"★★以上"]].map(([k,v])=>'<button data-lib-star="'+k+'" class="'+(starFilter===k?"selected":"")+'">'+v+'</button>').join("")+'</div></div><div id="records" class="cards"></div></div>';updateList();
}
function updateList(){
 const s=search.trim().toLowerCase();
 const list=DATA.filter(d=>inRange(d,libraryRange)&&d.stars>=starFilter&&(!s||[d.name,d.reading,d.note,d.prefecture,periodText(d)].join(" ").toLowerCase().includes(s)));
 $("#shownCount").textContent=list.length+"項目";
 $("#records").innerHTML=list.length?list.map(d=>record(d)).join(""):'<div class="empty"><strong>該当する項目がありません</strong></div>';
}
function render(){syncHeader();if(view==="home")home();else if(view==="battle")battle();else if(view==="result")result();else if(view==="review")review();else library()}
document.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b||b.disabled)return;
 if(b.dataset.view){changeView(b.dataset.view);return}
 if(b.dataset.setting){const k=b.dataset.setting,v=b.dataset.value;if(k==="range")range=v;else if(k==="diff")diff=v;else type=v;home();return}
 if(b.id==="start")startGame();
 if(b.id==="reviewStart")startGame(true);
 if(b.dataset.answer!==undefined)answer(Number(b.dataset.answer));
 if(b.id==="next")advance();
 if(b.id==="hint"){game.hint=true;battle()}
 if(b.id==="quit"&&confirm("バトルを終了しますか？"))finish();
 if(b.id==="again")startGame(game?.review);
 if(b.id==="toReview")changeView("review");
 if(b.id==="backHome")changeView("home");
 if(b.dataset.mastered){stats.records[b.dataset.mastered].mastered=true;save();review()}
 if(b.dataset.libRange){libraryRange=b.dataset.libRange;library()}
 if(b.dataset.libStar!==undefined){starFilter=Number(b.dataset.libStar);library()}
});
document.addEventListener("input",e=>{if(e.target.id==="search"){search=e.target.value;updateList()}});
document.addEventListener("keydown",e=>{
 if(view!=="battle"||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key>="1"&&e.key<="4"){e.preventDefault();answer(Number(e.key)-1)}
 if(game?.answered&&e.code==="Space"&&document.activeElement?.id!=="next"){e.preventDefault();advance()}
});
render();
