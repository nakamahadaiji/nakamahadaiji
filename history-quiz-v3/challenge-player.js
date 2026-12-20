"use strict";
(()=>{
 const C=window.TeacherChallenge,$=s=>document.querySelector(s),app=$("#challenge-app"),esc=C.esc;
 const KEY="anki-tobatsu:teacher-challenge-session-v1";
 let decks=[],run=null,phase="loading",fetching=null,loaded=false,failed=false,notice="";
 const blocked=()=>window.AnkiMaintenance?.blocked()===true;
 const label=d=>C.teacherName(d.teacher)+"からの挑戦";
 function save(){try{if(run)sessionStorage.setItem(KEY,JSON.stringify({deck:run.deck,round:run.round,answers:run.answers,index:run.index,phase}));else sessionStorage.removeItem(KEY);return true}catch{return "unsaved"}}
 function clear(){run=null;save()}
 function art(canvas,mode="idle"){
  if(!canvas)return;
  const c=canvas.getContext("2d"),p=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  c.clearRect(0,0,48,48);const win=mode==="win",lose=mode==="lose";
  p(9,40,30,3,"#17172b");p(6,41,36,2,"#10101c");
  // Original ancient-archive guardian: a robed scholar with a magic book.
  p(14,23,20,16,"#262341");p(10,29,28,10,"#493a63");p(15,24,18,15,"#76587d");p(17,24,3,16,"#d3a65e");p(28,24,3,16,"#d3a65e");
  p(13,39,10,3,"#332a41");p(25,39,10,3,"#332a41");
  p(17,10,14,13,"#e9bb84");p(15,7,18,9,"#2d2940");p(18,5,12,4,"#3d354a");p(12,14,24,3,"#d5af68");p(15,17,2,5,"#362d3a");p(31,17,2,5,"#362d3a");
  p(19,17,3,2,win?"#453d44":"#3a3446");p(26,17,3,2,win?"#453d44":"#3a3446");
  p(23,21,3,1,"#9b624c");p(22,22,5,2,"#f3cd98");p(21,24,7,4,"#e0dcd2");
  p(8,25,6,7,"#745780");p(35,25,6,7,"#745780");p(10,30,5,3,"#ddb783");p(33,30,5,3,"#ddb783");
  p(17,30,14,6,"#342742");p(14,29,10,6,"#f6e5b6");p(24,29,10,6,"#f6e5b6");p(23,30,2,7,"#a56e4d");p(16,31,6,1,"#ae865d");p(26,31,6,1,"#ae865d");p(16,33,5,1,"#ae865d");p(27,33,5,1,"#ae865d");
  if(win){p(6,9,4,2,"#fce29c");p(7,8,2,4,"#fce29c");p(37,11,5,2,"#fce29c");p(39,9,1,6,"#fce29c")}
  else if(lose){p(4,19,3,3,"#d9a45f");p(40,19,3,3,"#d9a45f")}
  else{p(5,15,2,2,"#d8ac66");p(40,16,2,2,"#d8ac66")}
 }
 async function refresh(){
  if(fetching)return fetching;
  fetching=(async()=>{const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),8000);try{
   const r=await fetch((window.ANKI_ASSET_BASE||"")+"teacher-challenges.json?check="+Date.now(),{cache:"no-store",signal:ctl.signal});if(!r.ok)throw Error();
   const list=C.catalog(await r.json());decks=list.decks.filter(d=>d.enabled);failed=false;loaded=true;return true
  }catch{failed=true;return false}finally{clearTimeout(timer);fetching=null}})();
  return fetching
 }
 function showList(){
  phase="list";app.innerHTML='<section class="challenge-hero"><div><h2>先生からの挑戦</h2><p>先生がつくったオリジナル問題に挑め。</p></div><canvas id="challenge-art" width="48" height="48" aria-hidden="true"></canvas></section>'+
   (notice?'<p class="challenge-notice" role="status">'+esc(notice)+'</p>':'')+
   (failed?'<div class="challenge-empty"><p>開催情報を取得できませんでした。</p><button data-action="refresh" class="challenge-secondary">再確認</button></div>':
    !loaded?'<p class="challenge-loading">挑戦を確認中…</p>':
    decks.length?'<div class="challenge-list">'+decks.map(d=>'<button class="challenge-tile" data-start="'+esc(d.id)+'"><span><strong>'+esc(label(d))+'</strong>'+(d.title?'<small>'+esc(d.title)+'</small>':'')+'<small>'+d.questions.length+'問</small></span><b aria-hidden="true">挑戦する ›</b></button>').join("")+'</div>':'<div class="challenge-empty"><h3>現在公開中の挑戦はありません</h3><p>先生からの次の挑戦を待とう。</p></div>');
  art($("#challenge-art"))
 }
 function showBattle(){
  phase="battle";const {deck,round,index,answers}=run,q=round[index],answer=answers[index],correct=answers.filter(a=>a.correct).length;
  const percent=correct/round.length*100;
  app.innerHTML='<section class="challenge-arena"><div class="challenge-arena-art"><canvas id="challenge-art" width="48" height="48" aria-hidden="true"></canvas></div><div class="challenge-arena-info"><p>'+esc(label(deck))+'</p><strong>第 '+(index+1)+' / '+round.length+' 問</strong><div class="challenge-hp" role="progressbar" aria-label="正解数" aria-valuenow="'+correct+'" aria-valuemin="0" aria-valuemax="'+round.length+'"><i style="width:'+percent+'%"></i></div><small>正解 '+correct+' / '+round.length+'</small></div></section>'+
   '<section class="challenge-question"><h2>'+esc(q.question)+'</h2><div class="challenge-options">'+q.options.map((o,i)=>'<button class="challenge-option'+(answer?(o.correct?" correct":i===answer.selected?" wrong":""):"")+'" data-choice="'+i+'" '+(answer?"disabled":"")+'><span class="challenge-letter">'+String.fromCharCode(65+i)+'</span><span>'+esc(o.value)+'</span>'+(answer&&o.correct?'<span class="challenge-mark" aria-label="正解">○</span>':answer&&i===answer.selected?'<span class="challenge-mark" aria-label="不正解">×</span>':'')+'</button>').join("")+'</div>'+
   (answer?'<div class="challenge-feedback '+(answer.correct?"yes":"no")+'" role="status"><strong>'+(answer.correct?"正解":"不正解")+'</strong>'+(q.explanation?'<p>'+esc(q.explanation)+'</p>':'')+'</div><button class="challenge-primary" data-action="next">'+(index===round.length-1?"結果を見る":"次の問題")+' ›</button>':'')+'</section><button class="challenge-quit" data-action="quit">挑戦を中断する</button>';
  art($("#challenge-art"),answer&&!answer.correct?"lose":"idle");save()
 }
 function showResult(){
  phase="result";const {deck,round,answers}=run,r=C.grade(answers,round.length),wrong=round.map((q,i)=>({q,a:answers[i]})).filter(x=>!x.a?.correct);
  app.innerHTML='<section class="challenge-result '+(r.clear?"victory":"")+'"><p>'+esc(label(deck))+'</p>'+(deck.title?'<small>'+esc(deck.title)+'</small>':'')+'<canvas id="challenge-art" width="48" height="48" aria-hidden="true"></canvas><h2>'+(r.perfect?"完全勝利！":r.clear?"挑戦クリア！":"再挑戦しよう")+'</h2><div class="challenge-result-score"><strong>'+r.correct+'</strong><span> / '+r.total+' 問正解</span></div><p class="challenge-rate">'+r.percent+'%</p><div class="challenge-result-actions"><button class="challenge-primary" data-action="retry">再挑戦</button><button class="challenge-secondary" data-action="list">挑戦一覧へ</button></div></section>'+
   (wrong.length?'<details class="challenge-review"><summary>間違えた問題を確認する（'+wrong.length+'問）</summary>'+wrong.map(({q,a})=>'<article><strong>'+esc(q.question)+'</strong><p>正解：'+esc(q.options.find(o=>o.correct)?.value)+'</p>'+(a?'<p class="challenge-wrong-answer">あなたの解答：'+esc(q.options[a.selected]?.value)+'</p>':'')+(q.explanation?'<p>'+esc(q.explanation)+'</p>':'')+'</article>').join("")+'</details>':'');
  art($("#challenge-art"),r.clear?"win":"lose");save()
 }
 function restore(){
  try{
   const s=JSON.parse(sessionStorage.getItem(KEY)||"null");if(!s)return false;
   const deck=decks.find(d=>d.id===s.deck?.id&&JSON.stringify(d)===JSON.stringify(s.deck));
   if(!deck||!Array.isArray(s.round)||s.round.length!==deck.questions.length||!Array.isArray(s.answers)||!Number.isInteger(s.index)||s.index<0||s.index>=s.round.length){clear();return false}
   // Check stored question identities, option order, result integrity and bounds.
   const remaining=deck.questions.slice(),round=[];
   for(const q of s.round){const i=remaining.findIndex(x=>x.question===q.question&&x.explanation===q.explanation&&Array.isArray(q.options)&&q.options.length===x.choices.length&&q.options.every(o=>x.choices.includes(o.value)&&o.correct===(x.choices[x.correct]===o.value))&&new Set(q.options.map(o=>o.value)).size===x.choices.length);if(i<0){clear();return false}remaining.splice(i,1);round.push(q)}
   if(s.answers.length>s.index+1||s.answers.length<s.index||s.answers.some((a,i)=>!Number.isInteger(a.selected)||!round[i]?.options[a.selected]||a.correct!==round[i].options[a.selected].correct)){clear();return false}
   run={deck,round,answers:s.answers,index:s.index};
   if(s.phase==="result"&&s.answers.length===round.length)showResult();else showBattle();
   return true
  }catch{clear();return false}
 }
 async function start(id){
  if(blocked()||fetching)return;
  const before=phase;notice="";
  if(!await refresh()){if(!blocked()){notice="最新の公開情報を取得できません。";clear();showList()}return}
  if(blocked()||phase!==before)return;
  const deck=decks.find(d=>d.id===id);
  if(!deck){clear();notice="この挑戦は公開を終了しました。";showList();return}
  run={deck,round:C.round(deck),answers:[],index:0};showBattle();window.scrollTo({top:0,behavior:"instant"})
 }
 app.addEventListener("click",async e=>{
  const b=e.target.closest("button");if(!b||b.disabled||blocked())return;
  if(b.dataset.start){await start(b.dataset.start);return}
  if(b.dataset.choice!==undefined&&phase==="battle"&&run&&!run.answers[run.index]){
   const n=Number(b.dataset.choice),q=run.round[run.index];if(!Number.isInteger(n)||!q.options[n])return;
   run.answers.push({selected:n,correct:q.options[n].correct});showBattle();return
  }
  switch(b.dataset.action){
   case "next":if(phase==="battle"&&run?.answers[run.index]){if(run.index===run.round.length-1)showResult();else{run.index++;showBattle();window.scrollTo({top:0,behavior:"instant"})}}break;
   case "retry":if(phase==="result"&&run)await start(run.deck.id);break;
   case "quit":if(phase==="battle"&&confirm("この挑戦を中断しますか？")){clear();showList()}break;
   case "list":clear();showList();await refresh();if(phase==="list")showList();break;
   case "refresh":await refresh();if(phase==="list")showList();break;
  }
 });
 let initialized=false;
 async function resume(){
  if(initialized)return;initialized=true;await refresh();if(blocked()){initialized=false;return}if(!failed&&restore())return;showList()
 }
 window.AnkiMaintenance?.attach({pause:()=>run?save():true,resume});
 if(!window.AnkiMaintenance)resume()
})();
