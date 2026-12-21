"use strict";
(()=>{
 const C=window.TeacherChallenge,$=s=>document.querySelector(s),app=$("#challenge-app"),esc=C.esc;
 const KEY="anki-tobatsu:teacher-challenge-session-v1";
 let decks=[],run=null,phase="loading",fetching=null,loaded=false,failed=false,notice="";
 const blocked=()=>window.AnkiMaintenance?.blocked()===true;
 const label=d=>C.teacherName(d.teacher)+"からの挑戦";
 function save(){try{if(run)sessionStorage.setItem(KEY,JSON.stringify({deck:run.deck,round:run.round.map(q=>{if(!C.isInlineImage(q.commonImage))return q;const {commonImage,...rest}=q;return rest}),answers:run.answers,index:run.index,pending:run.pending||[],...(C.isExam(run.deck)?{selections:run.selections}:{}),phase}));else sessionStorage.removeItem(KEY);return true}catch{return "unsaved"}}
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
    decks.length?'<div class="challenge-list">'+decks.map(d=>'<button class="challenge-tile" data-start="'+esc(d.id)+'"><span><strong>'+esc(label(d))+'</strong>'+(d.title?'<small>'+esc(d.title)+'</small>':'')+'<small>'+(C.isExam(d)?'大問1題・小問':'')+d.questions.length+'問</small></span><b aria-hidden="true">挑戦する ›</b></button>').join("")+'</div>':'<div class="challenge-empty"><h3>現在公開中の挑戦はありません</h3><p>先生からの次の挑戦を待とう。</p></div>');
  art($("#challenge-art"))
 }
 // Images are kept at their natural proportions; a separate modal supports zoom and pan.
 function figure(value,label="資料画像"){
  const src=C.imageSource(value,window.ANKI_ASSET_BASE||"");if(!src)return "";
  return '<figure class="challenge-figure"><button type="button" class="challenge-figure-button" data-action="enlarge-image" aria-label="'+esc(label)+'を拡大"><img src="'+esc(src)+'" alt="'+esc(label)+'" decoding="async"><span class="challenge-image-failure" hidden>画像を読み込めません</span><span class="challenge-image-magnify" aria-hidden="true">拡大</span></button></figure>'
 }
 const imageDialog=document.createElement("dialog");imageDialog.className="challenge-image-dialog";imageDialog.id="challenge-image-dialog";
 imageDialog.innerHTML='<header><strong>資料画像</strong><div class="image-dialog-controls"><button type="button" data-image-zoom="out" aria-label="画像を縮小">−</button><span id="image-zoom-value">100%</span><button type="button" data-image-zoom="in" aria-label="画像を拡大">＋</button><button type="button" data-image-close>閉じる</button></div></header><div class="image-dialog-stage"><img alt="拡大資料画像"><p class="challenge-image-failure" hidden>画像を読み込めません</p></div>';
 document.body.append(imageDialog);let imageZoom=1;
 function zoomImage(value){imageZoom=Math.max(1,Math.min(4,value));imageDialog.querySelector("img").style.width=(imageZoom*100)+"%";$("#image-zoom-value").textContent=Math.round(imageZoom*100)+"%";imageDialog.querySelector('[data-image-zoom="out"]').disabled=imageZoom<=1;imageDialog.querySelector('[data-image-zoom="in"]').disabled=imageZoom>=4}
 function enlargeImage(button){const img=button.querySelector("img");if(!img||img.hidden)return;const target=imageDialog.querySelector("img");target.hidden=false;imageDialog.querySelector(".challenge-image-failure").hidden=true;target.src=img.getAttribute("src");target.alt=img.alt;zoomImage(1);imageDialog.showModal();const stage=imageDialog.querySelector(".image-dialog-stage");stage.scrollTop=0;stage.scrollLeft=0}
 imageDialog.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.hasAttribute("data-image-close")){imageDialog.close();return}if(b.dataset.imageZoom)zoomImage(imageZoom+(b.dataset.imageZoom==="in"?.5:-.5))});
 imageDialog.addEventListener("close",()=>{imageDialog.querySelector("img").removeAttribute("src")});
 document.addEventListener("error",e=>{const img=e.target;if(img.tagName!=="IMG")return;const holder=img.closest(".challenge-figure-button,.image-dialog-stage");if(!holder)return;img.hidden=true;const fallback=holder.querySelector(".challenge-image-failure");if(fallback)fallback.hidden=false;if(holder.tagName==="BUTTON"){holder.disabled=true;holder.querySelector(".challenge-image-magnify").hidden=true}},true);
 function passage(q){const box=(label,value)=>'<div class="challenge-passage"><div>'+label+'</div><p>'+esc(value)+'</p></div>';return (q.groupId&&q.commonPassage?box("大問の共通文・史料",q.commonPassage):"")+figure(q.commonImage,"大問の資料画像")+(C.typeOf(q)==="passage"&&q.passage?box("文章・史料",q.passage):"")}
 function orderUI(q,a){
  const selected=a?.selected||run.pending||[],done=!!a;
  if(done)return '<div class="challenge-order-slots" aria-label="解答順">'+selected.map((id,i)=>'<div class="filled"><b>'+(i+1)+'</b><span>'+esc(q.options[id].value)+'</span></div>').join("")+'</div><div class="challenge-order-correct"><strong>正しい順序</strong><p>'+esc(C.correctText(q))+'</p></div>';
  return '<div class="challenge-order-instruction"><p class="challenge-order-guide">正しい順にタップ</p><strong>'+selected.length+' / '+q.options.length+' 選択済み</strong></div><div class="challenge-options challenge-order-options">'+q.options.map((o,i)=>{const rank=selected.indexOf(i);return '<button class="challenge-option'+(rank>=0?" order-picked":"")+'" data-order="'+i+'" '+(rank>=0?"disabled":"")+'><span class="challenge-letter">'+(rank>=0?rank+1:"—")+'</span><span>'+esc(o.value)+'</span></button>'}).join("")+'</div><div class="challenge-order-actions"><button class="challenge-secondary" data-action="undo" '+(!selected.length?"disabled":"")+'>1つ戻す</button><button class="challenge-primary" data-action="confirm-order" '+(selected.length!==q.options.length?"disabled":"")+'>解答を確定</button></div>'
 }
 function showBattle(){
  phase="battle";const {deck,round,index,answers}=run,q=round[index],answer=answers[index],correct=answers.filter(a=>a.correct).length,type=C.typeOf(q);
  const percent=correct/round.length*100;
  const options=type==="order"?orderUI(q,answer):'<div class="challenge-options'+(type==="truefalse"?" challenge-tf-options":"")+'">'+q.options.map((o,i)=>'<button class="challenge-option'+(answer?(o.correct?" correct":i===answer.selected?" wrong":""):"")+'" data-choice="'+i+'" '+(answer?"disabled":"")+'><span class="challenge-letter">'+(type==="truefalse"?(i===0?"○":"×"):String.fromCharCode(65+i))+'</span><span>'+esc(o.value)+'</span>'+(answer&&o.correct?'<span class="challenge-mark" aria-label="正解">○</span>':answer&&i===answer.selected?'<span class="challenge-mark" aria-label="不正解">×</span>':'')+'</button>').join("")+'</div>';
  app.innerHTML='<section class="challenge-arena"><div class="challenge-arena-art"><canvas id="challenge-art" width="48" height="48" aria-hidden="true"></canvas></div><div class="challenge-arena-info"><p>'+esc(label(deck))+'</p><strong>第 '+(index+1)+' / '+round.length+' 問</strong><div class="challenge-hp" role="progressbar" aria-label="正解数" aria-valuenow="'+correct+'" aria-valuemin="0" aria-valuemax="'+round.length+'"><i style="width:'+percent+'%"></i></div><small>正解 '+correct+' / '+round.length+'</small></div></section>'+
   '<section class="challenge-question"><div class="challenge-format">'+esc((q.groupId?"小問 "+q.groupIndex+" / "+q.groupTotal+"　｜　":"")+(type==="choice"?q.options.length+"択問題":C.TYPES[type]))+'</div>'+passage(q)+'<h2>'+esc(q.question)+'</h2>'+figure(q.image,"問題の資料画像")+options+
   (answer?'<div class="challenge-feedback '+(answer.correct?"yes":"no")+'" role="status"><strong>'+(answer.correct?"正解":"不正解")+'</strong>'+(q.explanation?'<p>'+esc(q.explanation)+'</p>':'')+'</div><button class="challenge-primary" data-action="next">'+(index===round.length-1?"結果を見る":"次の問題")+' ›</button>':'')+'</section><button class="challenge-quit" data-action="quit">挑戦を中断する</button>';
  art($("#challenge-art"),answer&&!answer.correct?"lose":"idle");save()
 }
 // Exam papers use a single uninterrupted passage and editable answers until submission.
 function examAnswered(q,s){return C.typeOf(q)==="order"?C.validOrder(q,s):Number.isInteger(s)&&!!q.options[s]}
 function examCount(){return run.round.reduce((n,q,i)=>n+Number(examAnswered(q,run.selections[i])),0)}
 function examOptions(q,i){
  const selection=run.selections[i],order=C.typeOf(q)==="order",tf=C.typeOf(q)==="truefalse",picked=Array.isArray(selection)?selection:[];
  return '<div class="exam-options'+(tf?' exam-tf':'')+'" role="group" aria-label="小問'+(i+1)+'の解答">'+q.options.map((o,j)=>{
   const rank=order?picked.indexOf(j):-1,active=order?rank>=0:selection===j;
   return '<button class="exam-option'+(active?' selected':'')+'" data-exam-q="'+i+'" data-exam-opt="'+j+'" aria-pressed="'+active+'" '+(order&&active?'disabled':'')+'><span class="exam-letter">'+(order?(active?rank+1:'–'):tf?(j===0?'○':'×'):String.fromCharCode(65+j))+'</span><span class="exam-option-text">'+esc(o.value)+'</span></button>';
  }).join("")+'</div>'+(order?'<div class="exam-order-tools"><small>古い順など指定された順にタップ</small><button data-exam-undo="'+i+'" '+(!picked.length?'disabled':'')+'>1つ戻す</button></div>':'')
 }
 function syncExam(i,focus){
  const done=examCount(),total=run.round.length;
  $("#exam-count").textContent=done+' / '+total+' 解答済';
  $("#exam-submit").disabled=done!==total;
  $("#exam-unanswered").disabled=done===total;
  for(const b of document.querySelectorAll("[data-exam-jump]")){const idx=Number(b.dataset.examJump),yes=examAnswered(run.round[idx],run.selections[idx]);b.classList.toggle("answered",yes);b.setAttribute("aria-label","小問"+(idx+1)+(yes?" 解答済":" 未解答"))}
  if(Number.isInteger(i)){const status=$("#exam-status-"+i),answered=examAnswered(run.round[i],run.selections[i]);status.textContent=answered?"解答済":"未解答";status.classList.toggle("answered",answered);const target=$("#exam-answers-"+i);target.innerHTML=examOptions(run.round[i],i);if(focus!==undefined){const b=target.querySelector('[data-exam-opt="'+focus+'"]');if(b&&!b.disabled)b.focus({preventScroll:true})}}
  save()
 }
 function showExam(){
  phase="exam";const {deck,round}=run,body=deck.groups[0].passage,shared=deck.groups[0].image;
  app.innerHTML='<section class="exam-paper"><header class="exam-intro"><div class="exam-kicker">大問 1　｜　小問 '+round.length+'問</div><h2>'+esc(deck.title||label(deck))+'</h2><p>'+(shared?'次の資料を読み、各小問に答えなさい。':'次の文章を読み、各小問に答えなさい。')+'</p></header>'+(body?'<div id="exam-passage" class="exam-passage">'+esc(body)+'</div>':'')+figure(shared,"大問の資料画像")+'</section>'+
  '<nav class="exam-bar" aria-label="解答の進捗"><button data-action="exam-text">'+(shared?"資料を確認":"本文を確認")+'</button><span id="exam-count"></span><button id="exam-unanswered" data-action="exam-unanswered">未解答へ</button></nav>'+
  '<div class="exam-index" aria-label="小問一覧">'+round.map((q,i)=>'<button data-exam-jump="'+i+'">'+(i+1)+'</button>').join("")+'</div>'+
  '<section class="exam-questions">'+round.map((q,i)=>'<article class="exam-question" id="exam-q-'+i+'"><header><h3>小問 '+(i+1)+'</h3><span class="exam-status" id="exam-status-'+i+'">'+(examAnswered(q,run.selections[i])?'解答済':'未解答')+'</span></header>'+(C.typeOf(q)==="passage"&&q.passage?'<div class="exam-extra-passage">'+esc(q.passage)+'</div>':'')+'<div class="exam-prompt">'+esc(q.question)+'</div>'+figure(q.image,"小問の資料画像")+'<div id="exam-answers-'+i+'">'+examOptions(q,i)+'</div></article>').join("")+'</section>'+
  '<footer class="exam-submit-area"><button class="challenge-primary" id="exam-submit" data-action="exam-submit">採点する</button><p>全問解答すると採点できます。</p><button class="challenge-quit" data-action="quit">挑戦を中断する</button></footer>'+
  '<dialog class="exam-text-dialog" id="exam-text-dialog"><header><strong>大問の資料</strong><button data-action="exam-close-text" aria-label="資料を閉じる">閉じる</button></header><div class="exam-dialog-body">'+(body?esc(body):"")+figure(shared,"大問の資料画像")+'</div></dialog>';
  for(let i=0;i<round.length;i++)$("#exam-status-"+i).classList.toggle("answered",examAnswered(round[i],run.selections[i]));
  syncExam()
 }
 function examJump(i){const elem=$("#exam-q-"+i);elem?.scrollIntoView({block:"start",behavior:"instant"})}
 function restoreExam(s,deck,round){
  if(!["exam","result"].includes(s.phase)||!C.validGroupRound(round)||round.some((q,i)=>q.groupIndex!==i+1)||!Array.isArray(s.selections)||s.selections.length!==round.length)return false;
  if(s.selections.some((v,i)=>v!==null&&(C.typeOf(round[i])==="order"?!C.validOrder(round[i],v,false):!examAnswered(round[i],v))))return false;
  const answers=round.map((q,i)=>C.answer(q,s.selections[i]));
  if(s.phase==="result"&&(answers.some(a=>!a)||s.answers.length!==round.length||s.answers.some((a,i)=>JSON.stringify(a)!==JSON.stringify(answers[i]))))return false;
  if(s.phase==="exam"&&s.answers.length!==0)return false;
  run={deck,round,selections:s.selections,answers:s.phase==="result"?answers:[],index:0,pending:[]};
  if(s.phase==="result")showResult();else showExam();
  return true
 }
 function showResult(){
  phase="result";const {deck,round,answers}=run,r=C.grade(answers,round.length),exam=C.isExam(deck),wrong=round.map((q,i)=>({q,a:answers[i],i})).filter(x=>!x.a?.correct);
  app.innerHTML='<section class="challenge-result '+(r.clear?"victory":"")+'"><p>'+esc(label(deck))+'</p>'+(deck.title?'<small>'+esc(deck.title)+'</small>':'')+'<canvas id="challenge-art" width="48" height="48" aria-hidden="true"></canvas><h2>'+(r.perfect?"完全勝利！":r.clear?"挑戦クリア！":"再挑戦しよう")+'</h2><div class="challenge-result-score"><strong>'+r.correct+'</strong><span> / '+r.total+' 問正解</span></div><p class="challenge-rate">'+r.percent+'%</p><div class="challenge-result-actions"><button class="challenge-primary" data-action="retry">再挑戦</button><button class="challenge-secondary" data-action="list">挑戦一覧へ</button></div></section>'+
   (exam?'<details class="challenge-review exam-review"><summary>全'+round.length+'問の解答・解説</summary>'+(deck.groups[0].passage?'<div class="exam-extra-passage">'+esc(deck.groups[0].passage)+'</div>':'')+figure(deck.groups[0].image,"大問の資料画像")+round.map((q,i)=>'<article><strong>小問 '+(i+1)+'　'+(answers[i]?.correct?'正解':'不正解')+'</strong><div class="exam-review-question">'+esc(q.question)+'</div>'+figure(q.image,"小問の資料画像")+'<p>正解：'+esc(C.correctText(q))+'</p><p'+(!answers[i]?.correct?' class="challenge-wrong-answer"':'')+'>あなたの解答：'+esc(C.answerText(q,answers[i]))+'</p><p>'+esc(q.explanation)+'</p></article>').join("")+'</details>':wrong.length?'<details class="challenge-review"><summary>間違えた問題を確認する（'+wrong.length+'問）</summary>'+wrong.map(({q,a})=>'<article><strong>'+esc(q.question)+'</strong>'+passage(q)+figure(q.image,"問題の資料画像")+'<p>正解：'+esc(C.correctText(q))+'</p>'+(a?'<p class="challenge-wrong-answer">あなたの解答：'+esc(C.answerText(q,a))+'</p>':'')+(q.explanation?'<p>'+esc(q.explanation)+'</p>':'')+'</article>').join("")+'</details>':'');
  art($("#challenge-art"),r.clear?"win":"lose");save()
 }
 function restore(){
  try{
   const s=JSON.parse(sessionStorage.getItem(KEY)||"null");if(!s)return false;
   const deck=decks.find(d=>d.id===s.deck?.id&&JSON.stringify(d)===JSON.stringify(s.deck));
   if(!deck||!Array.isArray(s.round)||s.round.length!==deck.questions.length||!Array.isArray(s.answers)||!Number.isInteger(s.index)||s.index<0||s.index>=s.round.length){clear();return false}
   // Check stored question identities, option order, result integrity and bounds.
   const remaining=C.sourceQuestions(deck).slice(),round=[];
   for(const saved of s.round){const group=deck.groups?.find(g=>g.id===saved.groupId),q=group&&C.isInlineImage(group.image)&&saved.commonImage===undefined?{...saved,commonImage:group.image}:saved;const i=remaining.findIndex(x=>C.matchRound(x,q));if(i<0){clear();return false}remaining.splice(i,1);round.push(q)}
   if(C.isExam(deck)){if(restoreExam(s,deck,round))return true;clear();return false}
   if(!C.validGroupRound(round)||s.answers.length>s.index+1||s.answers.length<s.index||s.answers.some((a,i)=>{const checked=C.answer(round[i],a?.selected);return !checked||checked.correct!==a.correct})){clear();return false}
   const pending=s.pending||[];
   if(pending.length&&(!C.validOrder(round[s.index],pending,false)||C.typeOf(round[s.index])!=="order"||s.answers[s.index])){clear();return false}
   run={deck,round,answers:s.answers,index:s.index,pending:Array.isArray(pending)?pending:[]};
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
  run={deck,round:C.round(deck),answers:[],index:0,pending:[]};if(C.isExam(deck)){run.selections=Array(run.round.length).fill(null);showExam()}else showBattle();window.scrollTo({top:0,behavior:"instant"})
 }
 app.addEventListener("click",async e=>{
  const b=e.target.closest("button");if(!b||b.disabled||blocked())return;
  if(b.dataset.action==="enlarge-image"){enlargeImage(b);return}
  if(b.dataset.start){await start(b.dataset.start);return}
  if(phase==="exam"&&run){
   if(b.dataset.examOpt!==undefined){const i=Number(b.dataset.examQ),j=Number(b.dataset.examOpt),q=run.round[i];if(!q?.options[j])return;
    if(C.typeOf(q)==="order"){const selected=run.selections[i]||[];if(!selected.includes(j))run.selections[i]=[...selected,j]}else run.selections[i]=j;
    syncExam(i,j);return}
   if(b.dataset.examUndo!==undefined){const i=Number(b.dataset.examUndo);if(C.typeOf(run.round[i])==="order"){run.selections[i]=(run.selections[i]||[]).slice(0,-1);syncExam(i)}return}
   if(b.dataset.examJump!==undefined){examJump(Number(b.dataset.examJump));return}
   switch(b.dataset.action){
    case "exam-text":$("#exam-text-dialog").showModal();return;
    case "exam-close-text":$("#exam-text-dialog").close();return;
    case "exam-unanswered":{const i=run.round.findIndex((q,i)=>!examAnswered(q,run.selections[i]));if(i>=0)examJump(i);return}
    case "exam-submit":if(examCount()===run.round.length&&confirm("解答を提出して採点しますか？")){const answers=run.round.map((q,i)=>C.answer(q,run.selections[i]));if(answers.every(Boolean)){run.answers=answers;showResult();window.scrollTo({top:0,behavior:"instant"})}}return;
   }
  }
  if(b.dataset.choice!==undefined&&phase==="battle"&&run&&!run.answers[run.index]){
   const n=Number(b.dataset.choice),q=run.round[run.index];if(C.typeOf(q)==="order")return;const a=C.answer(q,n);if(!a)return;
   run.answers.push(a);showBattle();return
  }
  if(phase==="battle"&&run&&!run.answers[run.index]&&C.typeOf(run.round[run.index])==="order"){
   const q=run.round[run.index],selected=run.pending||[];
   if(b.dataset.order!==undefined){const i=Number(b.dataset.order);if(!selected.includes(i)&&q.options[i]){run.pending=[...selected,i];showBattle()}return}
   if(b.dataset.action==="undo"){run.pending=selected.slice(0,-1);showBattle();return}
   if(b.dataset.action==="confirm-order"){const a=C.answer(q,selected);if(a){run.answers.push(a);run.pending=[];showBattle()}return}
  }
  switch(b.dataset.action){
   case "next":if(phase==="battle"&&run?.answers[run.index]){if(run.index===run.round.length-1)showResult();else{run.index++;run.pending=[];showBattle();window.scrollTo({top:0,behavior:"instant"})}}break;
   case "retry":if(phase==="result"&&run)await start(run.deck.id);break;
   case "quit":if(["battle","exam"].includes(phase)&&confirm("この挑戦を中断しますか？")){clear();showList()}break;
   case "list":clear();showList();await refresh();if(phase==="list")showList();break;
   case "refresh":await refresh();if(phase==="list")showList();break;
  }
 });
 let initialized=false;
 async function resume(){
  if(initialized)return;initialized=true;await refresh();if(blocked()){initialized=false;return}if(!failed&&restore())return;showList()
 }
 window.AnkiMaintenance?.attach({pause:()=>{if(imageDialog.open)imageDialog.close();if($("#exam-text-dialog")?.open)$("#exam-text-dialog").close();return run?save():true},resume});
 if(!window.AnkiMaintenance)resume()
})();
