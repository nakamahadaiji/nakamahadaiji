"use strict";
// Private, browser-only worksheet generator. Questions come exclusively from PRINT_DATA.
window.Worksheet=(()=>{
 const allowed=new Set(window.ANKI_EDITION.id==="prime-ministers"?["name","feature","order","eventOrder"]:["name","pref","period","feature"]);
 const modes=new Set(["easy","normal","hard"]);
 const chunk=(items,n)=>Array.from({length:Math.ceil(items.length/n)},(_,i)=>items.slice(i*n,(i+1)*n));
 function build(entries){
  const seen=new Set(),out=[];
  for(let x of Array.isArray(entries)?entries:[]){
   if(x?.t==="reading")x={...x,t:"feature"};
   if(!x||!allowed.has(x.t))continue;
   const d=DATA.find(a=>a.id===x.id);if(!d)continue;
   const difficulty=modes.has(x.diff)?x.diff:"hard";
   const t=QuestionPolicy.format(d,difficulty).includes(x.t)?x.t:"feature";
   const q=t===x.t&&window.ANKI_EDITION.id==="prime-ministers"&&QuestionPolicy.snapshotSafe(x.spec,t)?x.spec:questionSpec(d,t,difficulty);
   x={...x,t};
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
  return {id:d.id,t:allowed.has(m?.t)?m.t:"name",diff:m?.diff||"hard",spec:m?.spec};
 }));
 const entry=count=>'<button class="personal-print-action" data-worksheet="missed" '+(!count?'disabled':'')+'><span><strong>個人別復習プリント</strong><small>未復習の誤答 '+count+'件から作成</small></span><span aria-hidden="true">›</span></button>';
 const date=t=>new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(t));
 const e=s=>esc(s);
 const pageline=(n,total)=>'<span class="ws-page-number">'+n+' / '+total+'</span>';
 function paginate(rows){
  const questions=[];let page=[],weight=0;
  for(const q of rows){const w=q.t==="order"||q.t==="eventOrder"?2.8:q.t==="feature"?1.3:1;if(page.length&&weight+w>8){questions.push(page);page=[];weight=0}page.push(q);weight+=w}
  if(page.length)questions.push(page);
  return {questions,solutions:chunk(rows,window.ANKI_EDITION.id==="prime-ministers"?6:12)};
 }
 function markup(rows,source,stamp=date(Date.now())){
  const {questions,solutions}=paginate(rows),count=questions.length+solutions.length;
  const edition=e(window.ANKI_EDITION.title);
  const qSheets=questions.map((page,i)=>'<section class="ws-sheet"><header class="ws-sheet-head"><div><small>日本史　'+edition+'</small><h2>個人別復習プリント</h2></div>'+pageline(i+1,count)+'</header><div class="ws-meta"><span>'+e(source)+'　全'+rows.length+'問</span><span>氏名：<i></i>　日付：'+e(stamp)+'</span></div>'+(i===0?'<p class="ws-instruction">次の問いに、選択肢なしで答えなさい。</p>':'')+'<ol class="ws-questions">'+page.map(q=>'<li><span class="ws-num">'+q.n+'</span><div><p class="ws-label">'+e(q.label)+'</p><p class="ws-prompt">'+e(q.prompt)+'</p><div class="ws-writing" aria-label="解答欄"></div>'+(q.t==="feature"?'<div class="ws-writing" aria-hidden="true"></div>':'')+'</div></li>').join("")+'</ol></section>');
  const aSheets=solutions.map((page,i)=>'<section class="ws-sheet ws-solutions"><header class="ws-sheet-head"><div><small>日本史　'+edition+'</small><h2>解答・確認</h2></div>'+pageline(questions.length+i+1,count)+'</header><p class="ws-instruction">プリントに掲載されている内容をもとに確認しましょう。特徴の問題は解答例です。</p><ol class="ws-answers">'+page.map(q=>'<li><span class="ws-num">'+q.n+'</span><div><strong>'+e(q.answer)+'</strong>'+(q.t==="name"?' <small>（'+e(q.d.reading)+'）</small>':'')+'<p>'+e(q.context||(window.ANKI_EDITION.id==="prime-ministers"?q.d.name+" ／ "+q.d.note:q.t==="name"?q.d.prefecture+" ／ "+periodText(q.d):q.d.name))+'</p></div></li>').join("")+'</ol></section>');
  return [...qSheets,...aSheets].join("");
 }
 // A regular document is printable on browsers where printing a modal dialog fails.
 let active=null;
 function close(){
  if(!active)return;
  const {node,opener,scroll,url}=active;active=null;
  document.body.classList.remove("worksheet-open");node.remove();
  if(url)URL.revokeObjectURL(url);
  window.scrollTo(0,scroll);if(opener?.isConnected)opener.focus({preventScroll:true});
 }
 function open(rows,source){
  if(!rows.length)return;
  close();
  const opener=document.activeElement,scroll=window.scrollY,stamp=date(Date.now());
  const node=document.createElement("section");node.className="worksheet-view";
  node.setAttribute("aria-labelledby","worksheet-title");
  const {questions,solutions}=paginate(rows);
  node.innerHTML='<div class="ws-toolbar"><div><h2 id="worksheet-title">個人別復習プリント</h2><p>'+rows.length+'問 ／ A4 '+(questions.length+solutions.length)+'枚・解答付き</p></div><div class="ws-actions"><button type="button" class="secondary" data-ws-close>戻る</button><button type="button" class="secondary" data-ws-print>印刷</button><button type="button" class="primary" data-ws-download>PDF保存</button></div><p class="ws-status" role="status" hidden></p><a class="ws-ready" hidden target="_blank" rel="noopener noreferrer">PDFを開く</a></div><div class="ws-preview">'+markup(rows,source,stamp)+'</div>';
  active={node,opener,scroll,url:null};
  const state=active,download=node.querySelector("[data-ws-download]"),status=node.querySelector(".ws-status"),ready=node.querySelector(".ws-ready");
  const showStatus=t=>{status.textContent=t;status.hidden=!t};
  function savePDF(){
   if(state.url){
    const link=document.createElement("a");link.href=state.url;link.download="個人別復習プリント_"+stamp.replaceAll("/","-")+".pdf";node.appendChild(link);link.click();link.remove();
    showStatus("PDFを作成しました。保存できない場合は「PDFを開く」を押してください。");ready.hidden=false;return;
   }
   download.disabled=true;download.textContent="作成中…";showStatus("");
   // Font load may be asynchronous. Provide a persistent link as a fallback for browsers
   // which require an explicit user gesture to open the generated file.
   Promise.resolve(document.fonts?.ready).then(async()=>{
    const pdf=await window.WorksheetPDF.generate({rows,questions,solutions,edition:window.ANKI_EDITION.title,source,stamp,periodText});
    if(active!==state)return;
    state.url=URL.createObjectURL(pdf);
    ready.href=state.url;ready.hidden=false;download.disabled=false;download.textContent="PDF保存";savePDF();
   }).catch(()=>{
    if(active!==state)return;download.disabled=false;download.textContent="PDF保存";showStatus("PDFを作成できませんでした。「印刷」から保存してください。");
   });
  }
  node.addEventListener("click",ev=>{
   if(ev.target.closest("[data-ws-close]"))close();
   else if(ev.target.closest("[data-ws-print]")){
    try{if(typeof window.print!=="function")throw Error("print unavailable");window.print();showStatus("印刷画面が開かない場合は「PDF保存」をお試しください。")}catch{showStatus("このブラウザでは印刷画面を開けません。「PDF保存」をお使いください。")}
   }else if(ev.target.closest("[data-ws-download]"))savePDF();
  });
  document.body.appendChild(node);document.body.classList.add("worksheet-open");
  window.scrollTo(0,0);node.querySelector("[data-ws-close]").focus({preventScroll:true});
 }
 document.addEventListener("keydown",ev=>{if(active&&ev.key==="Escape"){ev.preventDefault();close()}});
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
 return {build,fromMissed,fromResult,fromHistory,entry,markup,paginate,click};
})();
