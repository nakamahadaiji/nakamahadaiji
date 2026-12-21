"use strict";
/* Preview only: no question data, play or reward writes before a deliberate release. */
(()=>{
 const $=s=>document.querySelector(s),content=$("#chronicle-content"),dialog=$("#chronicle-dialog"),body=$("#chronicle-dialog-body");
 const releaseText="2027年4月公開予定",MAX=96;
 const printNo=n=>String(n).padStart(2,"0");
 // Permanent IDs match class handouts; titles, period assignments, sources and art remain unset.
 const slots=Object.freeze(Array.from({length:MAX},(_,i)=>Object.freeze({id:"print-"+printNo(i+1),number:i+1,title:null,era:null,cardId:"chronicle-"+printNo(i+1),state:"planned"})));
 const spans=[[1,24],[25,48],[49,72],[73,96]];
 let active=location.hash==="#cards"?"cards":"prints",range=0,query="";
 const gate=()=>window.AnkiMaintenance?.blocked();
 const esc=s=>String(s).replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
 const numberFromSearch=value=>{
  const s=value.normalize("NFKC").trim().replace(/^no\.?\s*/i,"");
  return /^\d{1,2}$/.test(s)?Number(s):null;
 };
 const slotHtml=s=>active==="prints"?'<button class="chronicle-print" type="button" data-print="'+s.number+'" aria-label="プリントNo.'+printNo(s.number)+'、準備中"><strong>No.'+printNo(s.number)+'</strong><small>準備中</small></button>':'<button class="chronicle-card" type="button" data-print="'+s.number+'" aria-label="カードNo.'+printNo(s.number)+'、公開予定"><span class="chronicle-card-number">No.'+printNo(s.number)+'</span><span class="chronicle-card-art" aria-hidden="true">?</span><span class="chronicle-card-stars" aria-hidden="true">☆☆☆☆☆</span><span class="chronicle-card-label">公開予定</span></button>';
 const mode=(key,icon,name,note)=>'<button type="button" class="chronicle-mode" data-mode="'+key+'"><span class="chronicle-mode-icon" aria-hidden="true">'+icon+'</span><span class="chronicle-mode-copy"><strong>'+name+'</strong><small>'+note+'</small></span><span class="chronicle-arrow" aria-hidden="true">›</span></button>';
 function updateList(){
  const [lo,hi]=spans[range],q=numberFromSearch(query);
  const shown=query.trim()?slots.filter(s=>s.number===q):slots.filter(s=>s.number>=lo&&s.number<=hi);
  $("#chronicle-match").textContent=query.trim()?(shown.length?shown.length+"件":"0件"):"No."+printNo(lo)+"–"+printNo(hi);
  $("#chronicle-slots").innerHTML=shown.length?shown.map(slotHtml).join(""):'<p class="chronicle-empty" style="grid-column:1 / -1">No.1〜96の番号で検索してください。</p>';
 }
 function render(){
  for(const button of document.querySelectorAll("[data-tab]"))button.setAttribute("aria-pressed",String(button.dataset.tab===active));
  const cards=active==="cards";
  content.innerHTML='<section class="chronicle-panel">'+(!cards?'<div class="chronicle-modes">'+mode("review","↻","復習バトル","苦手・忘れかけた問題")+mode("total","討","総合討伐","時代別・文化史・mix")+'</div>':'')+
   '<div class="chronicle-section-head"><h3>'+(cards?"カードコレクション":"プリントを選ぶ")+'</h3><span>全96'+(cards?"枚":"項目")+'</span></div>'+
   '<p class="chronicle-notice">'+(cards?"1プリントにつき1枚。星5段階で進化予定。":"予習・攻略・復習をプリントごとに選べる予定です。")+'</p>'+
   '<div class="chronicle-filter"><select id="chronicle-range" class="chronicle-range" aria-label="プリント番号の範囲">'+spans.map(([lo,hi],i)=>'<option value="'+i+'"'+(range===i?' selected':'')+'>No.'+printNo(lo)+'–'+printNo(hi)+'</option>').join("")+'</select><input id="chronicle-search" class="chronicle-search" type="search" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="番号で検索" aria-label="プリント番号を検索" value="'+esc(query)+'"></div>'+
   '<div class="chronicle-results"><span id="chronicle-match"></span></div><div id="chronicle-slots" class="'+(cards?"chronicle-card-grid":"chronicle-print-grid")+'"></div></section>';
  $("#chronicle-range").addEventListener("change",e=>{range=Number(e.target.value);query="";$("#chronicle-search").value="";updateList()});
  $("#chronicle-search").addEventListener("input",e=>{query=e.target.value;updateList()});
  updateList();
 }
 const plannedRow=(title,note)=>'<div class="chronicle-mode"><div class="chronicle-mode-copy"><strong>'+title+'</strong><small>'+note+'</small></div></div>';
 function openDetail(number){
  const slot=slots[number-1];if(!slot||gate())return;
  body.innerHTML='<span class="chronicle-status">'+releaseText+'</span><h2 id="chronicle-dialog-title">'+(active==="cards"?"カード":"プリント")+' No.'+printNo(number)+'</h2>'+
   (active==="cards"?'<p>このプリント専用のカードです。攻略・定着に応じて同じカードが星5段階で進化します。</p>':'<p>プリント・問題・解説は4月に公開予定です。</p><div class="chronicle-modes">'+plannedRow("予習","基本問題・5問程度")+plannedRow("攻略","10問程度・易しい／ふつう／難しい")+plannedRow("復習","苦手な問題・10問程度")+'</div>');
  dialog.showModal();
 }
 function openMode(key){
  if(gate()||!["review","total"].includes(key))return;
  const review=key==="review";
  body.innerHTML='<span class="chronicle-status">'+releaseText+'</span><h2 id="chronicle-dialog-title">'+(review?"復習バトル":"総合討伐")+'</h2><p>'+(review?"学習した範囲から苦手な問題を優先して出題する予定です。":"学習した範囲を横断して挑戦できる予定です。")+'</p>'+
   '<div class="chronicle-modes">'+(review?plannedRow("苦手問題","10問程度")+plannedRow("個人別復習プリント","問題・解答の印刷"):plannedRow("時代別討伐","10問")+plannedRow("文化史討伐","10問")+plannedRow("範囲指定・通史mix","10問")+plannedRow("鬼","30問"))+'</div>';
  dialog.showModal();
 }
 document.querySelector(".chronicle-tabs").addEventListener("click",e=>{
  const t=e.target.closest("[data-tab]");if(!t||gate()||t.dataset.tab===active)return;
  active=t.dataset.tab;history.replaceState(history.state,"",location.pathname+location.search+(active==="cards"?"#cards":""));render();
 });
 content.addEventListener("click",e=>{if(gate())return;const p=e.target.closest("[data-print]"),m=e.target.closest("[data-mode]");if(p)openDetail(Number(p.dataset.print));else if(m)openMode(m.dataset.mode)});
 dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
 // Maintenance closes top-layer dialogs before showing the shared blocking screen.
 window.AnkiMaintenance?.attach({pause(){if(dialog.open)dialog.close();return true},resume(){}});
 try{window.WorldScene?.draw($("#chronicle-landscape"),"ancient",0,"normal")}catch{}
 render();
})();
