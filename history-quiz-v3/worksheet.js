"use strict";
// Private, browser-only worksheet generator. Questions come exclusively from PRINT_DATA.
window.Worksheet=(()=>{
 const allowed=new Set(["name","pref","period","feature","reading"]);
 const modes=new Set(["easy","normal","hard"]);
 const chunk=(items,n)=>Array.from({length:Math.ceil(items.length/n)},(_,i)=>items.slice(i*n,(i+1)*n));
 function build(entries){
  const seen=new Set(),out=[];
  for(const x of Array.isArray(entries)?entries:[]){
   if(!x||!allowed.has(x.t))continue;
   const d=DATA.find(a=>a.id===x.id);if(!d)continue;
   const difficulty=modes.has(x.diff)?x.diff:"hard";
   const q=questionSpec(d,x.t,difficulty);
   const key=d.id+"|"+x.t+"|"+q.answer;
   if(seen.has(key))continue;
   seen.add(key);out.push({...q,d,t:x.t,n:out.length+1});
  }
  return out;
 }
 const fromResult=g=>build((g?.results||[]).filter(x=>x.correct===false).map(x=>({...x,diff:g.diff})));
 const fromHistory=r=>build(r?.wrongQuestions);
 const fromMissed=()=>build(missed().map(d=>{
  const m=stats.records[d.id]?.lastMiss;
  return {id:d.id,t:allowed.has(m?.t)?m.t:"name",diff:m?.diff||"hard"};
 }));
 const entry=count=>'<button class="personal-print-action" data-worksheet="missed" '+(!count?'disabled':'')+'><span><strong>個人別復習プリント</strong><small>未復習の誤答 '+count+'件から作成</small></span><span aria-hidden="true">›</span></button>';
 const date=t=>new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(t));
 const e=s=>esc(s);
 const pageline=(n,total)=>'<span class="ws-page-number">'+n+' / '+total+'</span>';
 function markup(rows,source){
  const questions=[];let page=[],weight=0;
  for(const q of rows){const w=q.t==="feature"?1.3:1;if(page.length&&weight+w>8){questions.push(page);page=[];weight=0}page.push(q);weight+=w}
  if(page.length)questions.push(page);
  const solutions=chunk(rows,16),count=questions.length+solutions.length;
  const edition=e(window.ANKI_EDITION.title);
  const qSheets=questions.map((page,i)=>'<section class="ws-sheet"><header class="ws-sheet-head"><div><small>日本史　'+edition+'</small><h2>個人別復習プリント</h2></div>'+pageline(i+1,count)+'</header><div class="ws-meta"><span>'+e(source)+'　全'+rows.length+'問</span><span>氏名：<i></i>　日付：'+date(Date.now())+'</span></div>'+(i===0?'<p class="ws-instruction">次の問いに、選択肢なしで答えなさい。</p>':'')+'<ol class="ws-questions">'+page.map(q=>'<li><span class="ws-num">'+q.n+'</span><div><p class="ws-label">'+e(q.label)+'</p><p class="ws-prompt">'+e(q.prompt)+'</p><div class="ws-writing" aria-label="解答欄"></div>'+(q.t==="feature"?'<div class="ws-writing" aria-hidden="true"></div>':'')+'</div></li>').join("")+'</ol></section>');
  const aSheets=solutions.map((page,i)=>'<section class="ws-sheet ws-solutions"><header class="ws-sheet-head"><div><small>日本史　'+edition+'</small><h2>解答・確認</h2></div>'+pageline(questions.length+i+1,count)+'</header><p class="ws-instruction">プリントに掲載されている内容をもとに確認しましょう。特徴の問題は解答例です。</p><ol class="ws-answers">'+page.map(q=>'<li><span class="ws-num">'+q.n+'</span><div><strong>'+e(q.answer)+'</strong>'+(q.t==="name"?' <small>（'+e(q.d.reading)+'）</small>':'')+'<p>'+e(q.t==="name"?q.d.prefecture+" ／ "+periodText(q.d):q.d.name)+'</p></div></li>').join("")+'</ol></section>');
  return [...qSheets,...aSheets].join("");
 }
 let dialog=null;
 function open(rows,source){
  if(!rows.length)return;
  if(dialog?.open)dialog.close();
  dialog?.remove();
  const opener=document.activeElement;
  const node=document.createElement("dialog");
  dialog=node;node.className="worksheet-dialog";node.setAttribute("aria-labelledby","worksheet-title");
  node.innerHTML='<div class="ws-toolbar"><div><h2 id="worksheet-title">個人別復習プリント</h2><p>'+rows.length+'問 ／ A4 ／ 解答付き</p></div><div class="ws-actions"><button type="button" class="secondary" data-ws-close>戻る</button><button type="button" class="primary" data-ws-print>印刷・PDF保存</button></div></div><div class="ws-preview">'+markup(rows,source)+'</div>';
  node.addEventListener("click",ev=>{
   if(ev.target.closest("[data-ws-close]"))node.close();
   if(ev.target.closest("[data-ws-print]"))window.print();
  });
  const paper=document.createElement("div");paper.className="ws-print-document";paper.setAttribute("aria-hidden","true");paper.innerHTML=markup(rows,source);
  node.addEventListener("close",()=>{document.body.classList.remove("worksheet-open");paper.remove();node.remove();if(dialog===node)dialog=null;if(opener?.isConnected)opener.focus()},{once:true});
  document.body.appendChild(paper);document.body.appendChild(node);document.body.classList.add("worksheet-open");node.showModal();
  node.scrollTop=0;
 }
 function click(b){
  switch(b.dataset.worksheet){
   case "result":open(fromResult(game),"今回の誤答");return true;
   case "missed":open(fromMissed(),"未復習の誤答");return true;
   case "history":{
    const r=stats.history.find(x=>x.id===b.dataset.historyId);
    if(r)open(fromHistory(r),date(r.at)+" "+r.title+"の誤答");
    return true;
   }
   default:return false;
  }
 }
 return {build,fromMissed,fromResult,fromHistory,entry,markup,click};
})();
