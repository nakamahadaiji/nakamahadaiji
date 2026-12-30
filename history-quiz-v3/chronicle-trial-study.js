"use strict";
/* Development 0.2.5 — dialog-only extension of the existing chronicle page. */
(()=>{
 const data=window.ChronicleLessons,R=window.ChronicleRules,dialog=document.querySelector("#chronicle-dialog"),body=document.querySelector("#chronicle-dialog-body");
 if(!data||!R||!dialog||!body)return;
 let storage;try{storage=window.localStorage;const key="anki-chronicle-trial-storage-check";storage.setItem(key,"1");storage.removeItem(key)}catch{const map=new Map();storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}}
 const progress=window.ChronicleProgress.create(storage),all=data.lessons.flatMap(l=>l.questions),SESSION="anki-chronicle-trial-sessions-v1",SEEN="anki-chronicle-trial-preview-v1";
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const no=n=>"No."+String(n).padStart(2,"0"),labels={easy:"易しい",normal:"ふつう",hard:"難しい",review:"復習"};
 let lesson,mode="",session=null,feedback=null,segment=0,currentQuestion=null,selectedOrder=[],retryRows=new Map();
 function read(key){try{return JSON.parse(storage.getItem(key)||"{}")||{}}catch{return {}}}
 function save(key,val){try{storage.setItem(key,JSON.stringify(val))}catch{}}
 function seen(){const a=read(SEEN)[lesson.number];return new Set(Array.isArray(a)?a:[])}
 function groupIds(id){return lesson.previewGroups?.[id]??[id]}
 function previewStats(ids=seen()){const blanks=lesson.sections.flatMap(s=>s.paragraphs.flatMap(p=>p.filter(x=>typeof x!=="string")));return {count:blanks.filter(q=>groupIds(q.id).every(id=>ids.has(id))).length,total:blanks.length}}
 function mark(id){const state=read(SEEN),ids=seen();for(const member of groupIds(id))ids.add(member);state[lesson.number]=[...ids];save(SEEN,state);if(lesson.questions.every(q=>ids.has(q.id)))progress.preview(lesson.number)}
 function btn(action,label,extra=""){return '<button type="button" class="chronicle-study-button" data-study="'+action+'" '+extra+'>'+esc(label)+'</button>'}
 function head(title){return '<h2 id="chronicle-dialog-title">'+esc(title)+'</h2>'}
 function show(html){body.innerHTML=html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
 function menu(n){lesson=data.byNumber[n];if(!lesson)return false;mode="menu";session=null;feedback=null;
  const stars=progress.stars(n);show(head(no(n)+" "+lesson.title)+'<p class="chronicle-study-stars">'+"★".repeat(stars)+"☆".repeat(5-stars)+'</p><div class="chronicle-study-actions">'+btn("preview","予習") +btn("difficulty","バトル")+btn("review","復習")+'</div>');return true}
 function card(n){lesson=data.byNumber[n];if(!lesson)return false;mode="card";const stars=progress.stars(n);
  show(head(no(n)+" "+(stars?lesson.card:"未獲得"))+'<div class="chronicle-dev-card"><small>'+esc(lesson.title)+'</small><strong>'+esc(stars?lesson.card:"？")+'</strong><span>'+"★".repeat(stars)+"☆".repeat(5-stars)+'</span></div><p>予習と「難しい」を両方クリアすると★5。</p>'+btn("menu","学習へ"));return true}
 function previewAnswer(p){
  if(data.isCalendarAnswer?.(p.answer))return esc(p.answer);
  const ruby=(word,reading)=>reading&&reading!=="-"?'<ruby>'+esc(word)+'<rt>'+esc(reading)+'</rt></ruby>':esc(word);
  const alias=p.answer.match(/^(.+?)（(.+?)）$/),readings=(p.reading??"").split("|");
  return alias&&readings.length===2?ruby(alias[1],readings[0])+"（"+ruby(alias[2],readings[1])+"）":ruby(p.answer,p.reading);
 }
 function preview(){
  mode="preview";const {count,total}=previewStats();
  const importance=p=>[1,2,3].includes(data.byId[p.id]?.importance)?data.byId[p.id].importance:0;
  const legend='<div class="chronicle-importance-legend" aria-label="重要度の凡例"><span>重要度</span><span data-importance="3">3 最重要</span><span data-importance="2">2 重要</span><span data-importance="1">1 補足</span></div>';
  show(head(no(lesson.number)+" 予習")+'<div class="chronicle-preview chronicle-study-preview"><article class="chronicle-paper chronicle-importance-color"><header><h3>'+esc(lesson.title)+'</h3><button type="button" class="chronicle-reveal-all" data-study="reveal">すべて表示</button></header>'+legend+
  lesson.sections.map(s=>'<section><h4>'+esc(s.title)+'</h4>'+s.paragraphs.map(parts=>'<p>'+parts.map(p=>typeof p==="string"?esc(p):'<button type="button" class="chronicle-blank" data-study="blank" data-id="'+p.id+'"'+(data.isCalendarAnswer?.(p.answer)?' data-calendar="true"':"")+ (importance(p)?' data-importance="'+importance(p)+'"':"")+' aria-pressed="false" aria-label="'+(importance(p)?"重要度"+importance(p)+"、":"")+'答えを表示"><span class="chronicle-blank-answer" aria-hidden="true" data-answer="'+esc(p.answer)+'">'+previewAnswer(p)+'</span></button>').join("")+'</p>').join("")+'</section>').join("")+
  '<footer><p id="chronicle-preview-count">'+count+' / '+total+' 個別タップ済み</p><small class="chronicle-importance-note">※重要度の色分け<span data-importance="3">赤＝重要度3（最重要・中核知識）</span><span data-importance="2">青＝重要度2（重要・詳細知識）</span><span data-importance="1">黒＝重要度1（補足知識）</span><span class="chronicle-importance-note-detail">入試での出題価値・知識の関連性・歴史理解への必要性を基準に判断しています。全項目が出題対象です（出題頻度の実測ではありません）。</span></small></footer></article></div>'+btn("menu","学習メニューへ"));
 }
 function reveal(b,on,credit=true){b.setAttribute("aria-pressed",String(on));const a=b.querySelector("span");a.setAttribute("aria-hidden",String(!on));b.setAttribute("aria-label",(b.dataset.importance?"重要度"+b.dataset.importance+"、":"")+(on?a.dataset.answer+"、答えを隠す":"答えを表示"));if(on&&credit)mark(b.dataset.id)}
 function previewCount(){const {count,total}=previewStats();const p=body.querySelector("#chronicle-preview-count");if(p)p.textContent=count+" / "+total+" 個別タップ済み"+(count===total?"・予習完了":"")}
 function difficulty(){mode="difficulty";show(head(no(lesson.number)+" バトル")+'<p>全'+lesson.questions.length+'問・10問ずつ進められます。</p><div class="chronicle-study-actions">'+["easy","normal","hard"].map(d=>btn("start",labels[d]+'　'+battleLabel(d),'data-diff="'+d+'"')).join("")+'</div>'+btn("menu","戻る"))}
 function sessionKey(n,d){return n+":"+d}
 function reviewKey(n){return "review:"+(n||"all")}
 function battleLabel(d){
  const label={easy:"3択",normal:"4択・正誤",hard:"入力・並び替え"}[d],stored=read(SESSION)[sessionKey(lesson.number,d)];
  if(!stored)return label;
  const s=R.resumeSession(stored,lesson,d);
  return s.index>0?"続き "+(s.index+1)+"/"+s.ids.length+"問":label;
 }
 function persist(){if(!["battle","retry"].includes(mode))return;const state=read(SESSION),key=mode==="retry"?reviewKey(lesson?.number):sessionKey(lesson.number,session.diff);if(session.index>=session.ids.length)delete state[key];else state[key]=session;save(SESSION,state)}
 function start(d){
  if(!["easy","normal","hard"].includes(d))return;
  const stored=read(SESSION)[sessionKey(lesson.number,d)];
  session=R.resumeSession(stored,lesson,d);mode="battle";segment=0;feedback=null;persist();question();
 }
 function queue(n){return R.review(data,progress).filter(r=>!n||r.question.number===n)}
 function review(n){
  mode="review";session=null;const rows=queue(n);lesson=n?data.byNumber[n]:null;
  const s=R.resumeReviewSession(read(SESSION)[reviewKey(n)],rows),weak=rows.filter(R.isWeak).length;
  show(head("復習")+(rows.length?'<p>復習対象 '+rows.length+'問'+(weak?'（苦手 '+weak+'問）':'')+'</p>'+btn("retry",s.index>0?"復習バトルを再開（"+(s.index+1)+"/"+s.ids.length+"問）":"復習バトルを開始")+btn("print","復習プリント")+'<details><summary>復習箇所・答えを確認</summary><ul class="chronicle-review-list">'+rows.map(r=>'<li><small>'+no(r.question.number)+' ・ '+esc(r.question.section)+(R.isWeak(r)?' ・ 誤答 '+r.wrong+'回':' ・ 時間を空けた復習')+'</small><strong>'+esc((R.weakFormat(r)==='order'?'並び替え：':R.weakFormat(r)==='truth'?'正誤：':R.weakFormat(r)==='input'?'入力：':'')+r.question.answer)+'</strong><p>'+esc(R.weakExplanation(r))+'</p></li>').join("")+'</ul></details>':'<p>今すぐ復習する問題はありません。バトルで解いた問題は、日を空けて再出題されます。</p>')+(n?btn("menu","学習メニューへ"):""));
  return true
 }
 // Generate a local question sheet and separate answer key. No student name or upload.
 function printReview(){
  const rows=queue(lesson?.number);
  if(!rows.length)return;
  const ordered=[...rows].sort((a,b)=>a.question.number-b.question.number||a.id.localeCompare(b.id));
  const printRows=ordered.map(r=>({r,q:R.reviewQuestion(r)}));
  const label=lesson?no(lesson.number)+" "+lesson.title:"通史編";
  const root=document.createElement("section");
  root.id="chronicle-print-sheet";root.setAttribute("aria-hidden","true");
  root.innerHTML='<h1>'+esc(label)+' 復習プリント</h1><p>'+ordered.length+'問</p><h2>問題</h2><ol>'+
   printRows.map(({r,q})=>'<li><small>'+no(r.question.number)+'</small><p>'+esc(q.prompt)+'</p>'+(q.type==="order"?'<p>'+esc(q.items.join(" ／ "))+'</p>':q.type==="truth"?'<p>正しい ／ 誤り</p>':"")+'<div class="chronicle-print-answer-line"></div></li>').join("")+'</ol><section class="chronicle-print-key"><h2>解答</h2><ol>'+
   printRows.map(({r,q})=>'<li><small>'+no(r.question.number)+'・'+esc(r.question.section)+'</small> <strong>'+esc(R.answerText(q))+'</strong><p>'+esc(q.explanation||r.question.context)+'</p></li>').join("")+'</ol></section>';
  document.querySelector("#chronicle-print-sheet")?.remove();
  // Close modal temporarily: Safari may exclude nodes outside an open modal from the print document.
  const wasOpen=dialog.open;if(wasOpen)dialog.close();
  document.body.append(root);document.body.classList.add("chronicle-printing");
  let cleaned=false;
  const cleanup=()=>{if(cleaned)return;cleaned=true;document.body.classList.remove("chronicle-printing");root.remove();if(wasOpen&&!dialog.open&&!window.AnkiMaintenance?.blocked())dialog.showModal();};
  window.addEventListener("afterprint",cleanup,{once:true});
  try{window.print()}catch{cleanup()}
 }
 function retry(){const rows=queue(lesson?.number);retryRows=new Map(rows.map(r=>[r.id,r]));if(!rows.length)return;session=R.resumeReviewSession(read(SESSION)[reviewKey(lesson?.number)],rows);mode="retry";segment=0;feedback=null;persist();question()}
 function orderControls(){
  const q=currentQuestion;
  return '<div class="chronicle-order"><p class="chronicle-order-instruction">古い順にタップ</p><ol aria-live="polite" class="chronicle-order-selected">'+selectedOrder.map(i=>'<li>'+esc(q.items[i])+'</li>').join("")+'</ol><div class="chronicle-study-actions">'+q.items.map((item,i)=>btn("order-pick",item,'data-index="'+i+'" '+(selectedOrder.includes(i)?"disabled":""))).join("")+'</div><div class="chronicle-order-footer">'+btn("order-undo","1つ戻す",selectedOrder.length?"":"disabled")+btn("order-submit","解答",selectedOrder.length===q.items.length?"":"disabled")+'</div></div>';
 }
 function refreshOrder(){
  const root=body.querySelector("#chronicle-order-controls");if(root)root.innerHTML=orderControls();
 }
 function question(){
  const id=session.ids[session.index],q=mode==="retry"&&retryRows.has(id)?R.reviewQuestion(retryRows.get(id)):R.question(data.byId[id],session.diff);
  currentQuestion=q;selectedOrder=[];feedback=null;
  const opts=q.type==="truth"?["正しい","誤り"]:q.type==="order"?null:session.diff==="easy"?R.choices(q,all,3):session.diff==="normal"?R.choices(q,all,4):null;
  const controls=q.type==="order"?'<div id="chronicle-order-controls">'+orderControls()+'</div>':opts?'<div class="chronicle-study-actions">'+opts.map(o=>btn("answer",o,'data-value="'+esc(o)+'"')).join("")+'</div>':'<form id="chronicle-answer-form"><label for="chronicle-answer">空欄に入る語句</label><input id="chronicle-answer" type="text" maxlength="80" autocomplete="off" enterkeyhint="done" required><button type="submit" class="chronicle-study-button">解答</button></form>';
  show(head(labels[session.diff])+'<div class="chronicle-study-meter"><span>'+no(q.number)+'</span><span>'+(session.index+1)+' / '+session.ids.length+'</span></div><progress value="'+session.index+'" max="'+session.ids.length+'"></progress><p class="chronicle-question">'+esc(q.prompt)+'</p>'+controls+'<div id="chronicle-feedback" aria-live="polite"></div>');
 }
 function answer(value,format="choice"){
  if(feedback||!session||!currentQuestion||!["battle","retry"].includes(mode)||currentQuestion.id!==session.ids[session.index])return;
  const q=currentQuestion;
  if(q.type==="order"?(!Array.isArray(value)||value.length!==q.expected.length||new Set(value).size!==value.length):!R.normalize(value))return;
  const ok=R.evaluate(q,value);progress.record(q.number,q.id,ok,Date.now(),q.type||format);session.right+=Number(ok);session.index++;segment++;
  if(mode==="battle"&&session.index===session.ids.length&&R.passed(session.right,session.ids.length))progress.clear(lesson.number,session.diff);
  persist();feedback={ok};body.querySelectorAll('[data-study="answer"],#chronicle-answer-form input,#chronicle-answer-form button,#chronicle-order-controls button').forEach(b=>b.disabled=true);
  document.querySelector("#chronicle-feedback").innerHTML='<strong class="'+(ok?"correct":"incorrect")+'">'+(ok?"正解":"不正解")+'</strong><p>答え：'+esc(R.answerText(q))+'</p>'+(q.explanation?'<p>'+esc(q.explanation)+'</p>':!ok?'<p>'+esc(q.context)+'</p>':'')+btn("next",session.index===session.ids.length?"結果へ":segment>=10?"区切りへ":"次の問題");
 }
 function result(){
  const total=session.ids.length,right=session.right,done=session.index>=total,isBattle=mode==="battle",passed=done&&R.passed(right,total);
  if(!done){show(head("ここまでの結果")+'<p>'+session.index+' / '+total+'問　正解 '+right+'問</p>'+btn("continue","続ける")+btn("leave","終了"));return}
  show(head(isBattle?(passed?"クリア":"再挑戦"):"復習結果")+'<p class="chronicle-result">'+right+' / '+total+'問　'+Math.round(100*right/total)+'%</p>'+
    (isBattle?'<p>カード　'+"★".repeat(progress.stars(lesson.number))+"☆".repeat(5-progress.stars(lesson.number))+'</p>'+btn("menu","学習メニューへ"):btn("review","復習対象を確認")));
 }
 body.addEventListener("submit",e=>{if(e.target.id!=="chronicle-answer-form")return;e.preventDefault();if(!window.AnkiMaintenance?.blocked())answer(document.querySelector("#chronicle-answer").value,"input")});
 body.addEventListener("click",e=>{
  const b=e.target.closest("[data-study]");if(!b||window.AnkiMaintenance?.blocked())return;
  switch(b.dataset.study){
   case "menu":if(lesson)menu(lesson.number);break;
   case "preview":preview();break;
   case "difficulty":difficulty();break;
   case "blank":reveal(b,b.getAttribute("aria-pressed")!=="true");previewCount();break;
   case "reveal":{const blanks=[...body.querySelectorAll('[data-study="blank"]')],on=!blanks.every(x=>x.getAttribute("aria-pressed")==="true");blanks.forEach(x=>reveal(x,on,false));b.textContent=on?"すべて隠す":"すべて表示";previewCount();break}
   case "review":review(lesson?.number);break;
   case "retry":retry();break;
   case "print":printReview();break;
   case "start":start(b.dataset.diff);break;
   case "answer":answer(b.dataset.value);break;
   case "order-pick":{const i=Number(b.dataset.index);if(!feedback&&currentQuestion?.type==="order"&&Number.isInteger(i)&&i>=0&&i<currentQuestion.items.length&&!selectedOrder.includes(i)){selectedOrder.push(i);refreshOrder()}break}
   case "order-undo":if(!feedback&&currentQuestion?.type==="order"&&selectedOrder.length){selectedOrder.pop();refreshOrder()}break;
   case "order-submit":if(!feedback&&currentQuestion?.type==="order"&&selectedOrder.length===currentQuestion.items.length)answer(selectedOrder.map(i=>currentQuestion.items[i]));break;
   case "next":if(feedback){if(session.index===session.ids.length||segment>=10)result();else question()}break;
   case "continue":segment=0;question();break;
   case "leave":dialog.close();break;
  }
 });
 window.ChronicleStudy={open:(n,cards)=>cards?card(n):menu(n),review,stars:n=>progress.stars(n),reviewCount:()=>queue().length};
})();


