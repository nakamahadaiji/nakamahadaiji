"use strict";
/* Preview only: no question data, play or reward writes before a deliberate release. */
(()=>{
 const $=s=>document.querySelector(s),content=$("#chronicle-content"),dialog=$("#chronicle-dialog"),body=$("#chronicle-dialog-body"),hero=$(".chronicle-hero"),tabs=$(".chronicle-tabs");
 const releaseText="2027年4月公開予定",{slots,groups,eras,printNo,sampleSheet}=window.ChronicleCatalog;
 const spans=[[1,24],[25,48],[49,72],[73,96]];
 let active=location.hash==="#cards"?"cards":"prints",preview=location.hash==="#preview",listMode="era",selectedEra=null,range=0,query="";
 const gate=()=>window.AnkiMaintenance?.blocked();
 const esc=s=>String(s).replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
 const normalize=v=>String(v??"").normalize("NFKC").trim().toLocaleLowerCase("ja");
 const searchNumber=value=>{
  const s=normalize(value).replace(/^no\.?\s*/i,"");
  return /^\d{1,2}$/.test(s)?Number(s):null;
 };
 const eraFor=id=>eras.find(e=>e.id===id);
 const slotHtml=s=>{
  const title=s.title||"内容準備中",no="No."+printNo(s.number),label=title+"、"+no;
  return active==="prints"?'<button class="chronicle-print" type="button" data-print="'+s.number+'" aria-label="'+esc(label)+'"><span class="chronicle-print-name"><strong>'+esc(title)+'</strong><small>'+no+'</small></span><span class="chronicle-arrow" aria-hidden="true">›</span></button>':'<button class="chronicle-card" type="button" data-print="'+s.number+'" aria-label="'+esc("カード "+label)+'"><span class="chronicle-card-number">'+no+'</span><span class="chronicle-card-art" aria-hidden="true">?</span><span class="chronicle-card-stars" aria-hidden="true">☆☆☆☆☆</span><span class="chronicle-card-label">'+esc(s.title||"公開予定")+'</span></button>';
 };
 const mode=(key,icon,name,note)=>'<button type="button" class="chronicle-mode" data-mode="'+key+'"><span class="chronicle-mode-icon" aria-hidden="true">'+icon+'</span><span class="chronicle-mode-copy"><strong>'+name+'</strong><small>'+note+'</small></span><span class="chronicle-arrow" aria-hidden="true">›</span></button>';
 const plannedRow=(title,note)=>'<div class="chronicle-mode"><div class="chronicle-mode-copy"><strong>'+title+'</strong><small>'+note+'</small></div></div>';
 function eraCount(e){return slots.filter(s=>s.era===e.id).length}
 function eraTiles(){
  return groups.map(g=>'<section class="chronicle-era-group"><h4>'+esc(g.title)+'</h4><div class="chronicle-era-grid">'+g.eras.map(e=>'<button class="chronicle-era-tile" type="button" data-era="'+esc(e.id)+'"><span><strong>'+esc(e.title)+'</strong>'+(e.subtitle?'<small>'+esc(e.subtitle)+'</small>':'')+'</span><span class="chronicle-era-meta">'+(eraCount(e)?eraCount(e)+"枚":'')+' <b aria-hidden="true">›</b></span></button>').join("")+'</div></section>').join("");
 }
 function updateList(){
  const area=$("#chronicle-list"),q=normalize(query),cards=active==="cards";
  if(q){
   const n=searchNumber(q);
   const shown=slots.filter(s=>n===s.number||(s.title&&normalize(s.title).includes(q))||(s.era&&normalize(eraFor(s.era)?.title).includes(q)));
   area.innerHTML='<div class="chronicle-results"><span>検索結果 '+shown.length+'件</span></div>'+listHtml(shown,'該当するプリントはありません。プリント名は4月に登録予定です。');
   return;
  }
  if(listMode==="era"){
   if(!selectedEra){area.innerHTML=eraTiles();return}
   const e=eraFor(selectedEra);if(!e){selectedEra=null;area.innerHTML=eraTiles();return}
   const shown=slots.filter(s=>s.era===e.id);
   area.innerHTML='<div class="chronicle-era-detail-head"><button type="button" class="chronicle-text-button" data-action="eras">‹ 時代一覧</button><h4>'+esc(e.title)+'</h4></div>'+
    (shown.length?listHtml(shown):'<div class="chronicle-era-pending"><strong>'+releaseText+'</strong><p>プリント名・'+(cards?'カード':'学習内容')+'は教材確認後に追加します。</p></div>');
   return;
  }
  const [lo,hi]=spans[range],shown=slots.filter(s=>s.number>=lo&&s.number<=hi);
  area.innerHTML='<div class="chronicle-results"><label for="chronicle-range">番号一覧</label><select id="chronicle-range" class="chronicle-range" aria-label="プリント番号の範囲">'+spans.map(([start,end],i)=>'<option value="'+i+'"'+(range===i?' selected':'')+'>No.'+printNo(start)+'–'+printNo(end)+'</option>').join("")+'</select></div>'+listHtml(shown);
  $("#chronicle-range").addEventListener("change",e=>{range=Number(e.target.value);updateList()});
 }
 function listHtml(shown,empty="準備中です。"){
  return '<div id="chronicle-slots" class="'+(active==="cards"?"chronicle-card-grid":"chronicle-print-grid")+'">'+(shown.length?shown.map(slotHtml).join(""):'<p class="chronicle-empty" style="grid-column:1 / -1">'+esc(empty)+'</p>')+'</div>';
 }
 function render(){
  hero.hidden=preview;tabs.hidden=preview;$(".chronicle-playtime").hidden=preview;
  if(preview){renderPreview();return}
  for(const button of tabs.querySelectorAll("[data-tab]"))button.setAttribute("aria-pressed",String(button.dataset.tab===active));
  const cards=active==="cards";
  content.innerHTML='<section class="chronicle-panel">'+(!cards?'<div class="chronicle-modes">'+mode("review","↻","復習バトル","苦手・忘れかけた問題")+mode("total","討","総合討伐","時代別・文化史・mix")+'</div>':'')+
   '<div class="chronicle-section-head"><h3>'+(cards?"カードコレクション":"プリントを選ぶ")+'</h3><span>全96枚</span></div>'+
   '<p class="chronicle-notice">'+(cards?"1プリントにつき1枚。星5段階で進化予定。":"時代ごとにプリントを選びます。文化史も各時代に収録予定。")+'</p>'+
   (!cards?'<button type="button" class="chronicle-preview-link" data-action="preview"><span>予習の操作見本</span><small>空欄をタップして確認</small><b aria-hidden="true">›</b></button>':'')+
   '<div class="chronicle-list-switch" role="group" aria-label="一覧の表示形式"><button type="button" data-list="era" aria-pressed="'+(listMode==="era")+'">時代別</button><button type="button" data-list="number" aria-pressed="'+(listMode==="number")+'">番号一覧</button></div>'+
   '<div class="chronicle-filter"><input id="chronicle-search" class="chronicle-search" type="search" autocomplete="off" maxlength="60" placeholder="プリント名・番号で検索" aria-label="プリント名・番号で検索" value="'+esc(query)+'"></div><div id="chronicle-list"></div></section>';
  $("#chronicle-search").addEventListener("input",e=>{query=e.target.value;updateList()});
  updateList();
 }
 function openDetail(number){
  const slot=slots[number-1];if(!slot||gate())return;
  const subtitle=slot.title?'<p class="chronicle-detail-no">No.'+printNo(number)+'</p>':'';
  body.innerHTML='<span class="chronicle-status">'+releaseText+'</span><h2 id="chronicle-dialog-title">'+esc(slot.title||(active==="cards"?"カード":"プリント")+' No.'+printNo(number))+'</h2>'+subtitle+
   (active==="cards"?'<p>このプリント専用のカードです。攻略・定着に応じて同じカードが星5段階で進化します。</p>':'<p>プリント・問題・解説は4月に公開予定です。</p><div class="chronicle-modes">'+mode("preview","予","予習","穴埋め形式・操作見本")+plannedRow("攻略","10問程度・易しい／ふつう／難しい")+plannedRow("復習","苦手な問題・10問程度")+'</div>');
  dialog.showModal();
 }
 function openMode(key){
  if(gate()||!["review","total"].includes(key))return;
  const review=key==="review";
  body.innerHTML='<span class="chronicle-status">'+releaseText+'</span><h2 id="chronicle-dialog-title">'+(review?"復習バトル":"総合討伐")+'</h2><p>'+(review?"学習した範囲から苦手な問題を優先して出題する予定です。":"学習した範囲を横断して挑戦できる予定です。")+'</p>'+
   '<div class="chronicle-modes">'+(review?plannedRow("苦手問題","10問程度")+plannedRow("個人別復習プリント","問題・解答の印刷"):plannedRow("時代別討伐","10問")+plannedRow("文化史討伐","10問")+plannedRow("範囲指定・通史mix","10問")+plannedRow("鬼","30問"))+'</div>';
  dialog.showModal();
 }
 /* The example is original wording based only on the earlier teacher-supplied notes.
    The example is not a registered handout and has no progress, score or card effect. */
 const blank=(id,answer)=>'<button type="button" class="chronicle-blank" data-blank="'+id+'" aria-pressed="false" aria-label="空欄'+id+'、答えを表示"><span class="chronicle-blank-answer" aria-hidden="true">'+esc(answer)+'</span></button>';
 function sheetHtml(sheet){
  let id=0;
  return '<article class="chronicle-paper"><header><h3>'+esc(sheet.title)+'</h3><button type="button" class="chronicle-reveal-all" data-action="reveal-all">すべて表示</button></header>'+
   sheet.sections.map(section=>'<section><h4>'+esc(section.title)+'</h4>'+section.paragraphs.map(parts=>'<p>'+parts.map(part=>typeof part==="string"?esc(part):blank(++id,part.answer)).join("")+'</p>').join("")+'</section>').join("")+
   '<footer>操作確認用の例文です。通史編のプリント本編ではありません。</footer></article>';
 }
 function renderPreview(){
  content.innerHTML='<section class="chronicle-preview"><div class="chronicle-preview-top"><button type="button" class="chronicle-text-button" data-action="back">‹ プリント一覧</button><span class="chronicle-status">'+releaseText+'</span></div>'+
   '<header class="chronicle-preview-heading"><h2>予習</h2><span>操作見本</span></header><p class="chronicle-preview-note">空欄を押すと答えが赤字で表示されます。もう一度押すと隠せます。</p>'+
   sheetHtml(sampleSheet)+'</section>';
 }
 function setBlank(button,reveal){
  const answer=button.querySelector(".chronicle-blank-answer");
  button.setAttribute("aria-pressed",String(reveal));answer.setAttribute("aria-hidden",String(!reveal));
  button.setAttribute("aria-label","空欄"+button.dataset.blank+"、"+(reveal?answer.textContent+"、答えを隠す":"答えを表示"));
 }
 function syncRevealAll(){const all=[...content.querySelectorAll("[data-blank]")];const control=content.querySelector('[data-action="reveal-all"]');if(control)control.textContent=all.every(b=>b.getAttribute("aria-pressed")==="true")?"すべて隠す":"すべて表示"}
 function switchPreview(on){
  if(gate())return;if(dialog.open)dialog.close();preview=on;
  history.replaceState(history.state,"",location.pathname+location.search+(preview?"#preview":active==="cards"?"#cards":""));
  render();scrollTo(0,0);
  const first=preview?content.querySelector('[data-action="back"]'):tabs.querySelector('[aria-pressed="true"]');first?.focus({preventScroll:true});
 }
 tabs.addEventListener("click",e=>{
  const t=e.target.closest("[data-tab]");if(!t||gate()||t.dataset.tab===active)return;
  active=t.dataset.tab;history.replaceState(history.state,"",location.pathname+location.search+(active==="cards"?"#cards":""));render();
 });
 content.addEventListener("click",e=>{
  if(gate())return;
  const blankButton=e.target.closest("[data-blank]"),p=e.target.closest("[data-print]"),m=e.target.closest("[data-mode]"),l=e.target.closest("[data-list]"),era=e.target.closest("[data-era]"),action=e.target.closest("[data-action]")?.dataset.action;
  if(blankButton){setBlank(blankButton,blankButton.getAttribute("aria-pressed")!=="true");syncRevealAll()}
  else if(action==="reveal-all"){const all=[...content.querySelectorAll("[data-blank]")],reveal=!all.every(b=>b.getAttribute("aria-pressed")==="true");all.forEach(b=>setBlank(b,reveal));syncRevealAll()}
  else if(action==="preview")switchPreview(true);else if(action==="back")switchPreview(false);
  else if(action==="eras"){selectedEra=null;updateList()}
  else if(l){listMode=l.dataset.list;selectedEra=null;query="";render();content.querySelector('[data-list="'+listMode+'"]')?.focus({preventScroll:true})}
  else if(era){selectedEra=era.dataset.era;query="";updateList();content.querySelector('[data-action="eras"]')?.focus({preventScroll:true})}
  else if(p)openDetail(Number(p.dataset.print));else if(m)openMode(m.dataset.mode);
 });
 body.addEventListener("click",e=>{if(e.target.closest('[data-mode="preview"]'))switchPreview(true)});
 dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
 window.AnkiMaintenance?.attach({pause(){if(dialog.open)dialog.close();return true},resume(){}});
 try{window.WorldScene?.draw($("#chronicle-landscape"),"ancient",0,"normal")}catch{}
 render();
})();
