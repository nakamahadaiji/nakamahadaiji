"use strict";
/* Development 0.2.0 — release remains pending. */
(()=>{
 const $=s=>document.querySelector(s),content=$("#chronicle-content"),dialog=$("#chronicle-dialog"),body=$("#chronicle-dialog-body"),hero=$(".chronicle-hero"),tabs=$(".chronicle-tabs");
 const releaseText="2027年4月公開予定",{slots,groups,eras,printNo,sampleSheet}=window.ChronicleCatalog;
 const imageBase=new URL("chronicle-images/",document.currentScript.src);
 const spans=[[1,24],[25,48],[49,72],[73,96]];
 let active=location.hash==="#cards"?"cards":location.hash==="#battle"?"battle":"prints",preview=location.hash==="#preview",listMode="era",selectedEra=null,range=0,query="",searchOpen=false;
 const gate=()=>window.AnkiMaintenance?.blocked();
 const esc=s=>String(s).replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
 const normalize=v=>String(v??"").normalize("NFKC").trim().toLocaleLowerCase("ja");
 const searchNumber=value=>{
  const s=normalize(value).replace(/^no\.?\s*/i,"");
  return /^\d{1,2}$/.test(s)?Number(s):null;
 };
 const eraFor=id=>eras.find(e=>e.id===id);
 const slotHtml=s=>{
  const title=s.title||"内容準備中",no="No."+printNo(s.number),label=title+"、"+no,stars=window.ChronicleStudy?.stars(s.number)||0;
  return active==="prints"?'<button class="chronicle-print" type="button" data-print="'+s.number+'" aria-label="'+esc(label)+'"><span class="chronicle-print-name"><strong>'+esc(title)+'</strong><small>'+no+'</small></span><span class="chronicle-arrow" aria-hidden="true">›</span></button>':'<button class="chronicle-card" type="button" data-print="'+s.number+'" aria-label="'+esc("カード "+label)+'"><span class="chronicle-card-number">'+no+'</span><span class="chronicle-card-art" aria-hidden="true">'+esc(stars&&s.card?s.card:"?")+'</span><span class="chronicle-card-stars" aria-hidden="true">'+("★".repeat(stars)+"☆".repeat(5-stars))+'</span><span class="chronicle-card-label">'+esc(stars&&s.card?s.card:s.title||"公開予定")+'</span></button>';
 };
 const artwork=id=>'<canvas class="chronicle-stage-art" width="112" height="48" data-chronicle-art="'+esc(id)+'" aria-hidden="true"></canvas>';
 const battleIcon=id=>'<div class="chronicle-battle-icon" aria-hidden="true"><canvas width="28" height="28" data-chronicle-icon="'+esc(id)+'" aria-hidden="true"></canvas></div>';
 const paint=()=>window.ChronicleArt?.paint(content);
 function eraCount(e){return slots.filter(s=>s.era===e.id).length}
 function eraTiles(){
  return groups.filter(g=>g.eras.some(e=>eraCount(e)>0)).map(g=>'<section class="chronicle-era-group"><h4>'+esc(g.title)+'</h4><div class="chronicle-era-grid">'+g.eras.filter(e=>eraCount(e)>0).map(e=>'<button class="chronicle-era-tile" type="button" data-era="'+esc(e.id)+'">'+artwork(e.id)+'<span class="chronicle-stage-name"><strong>'+esc(e.title)+'</strong>'+(e.subtitle?'<small>'+esc(e.subtitle)+'</small>':'')+'</span><span class="chronicle-era-meta">'+(eraCount(e)?eraCount(e)+"枚":'')+' <b aria-hidden="true">›</b></span></button>').join("")+'</div></section>').join("");
 }
 function updateList(){
  const area=$("#chronicle-list"),q=normalize(query),cards=active==="cards";
  if(q){
   const n=searchNumber(q);
   const shown=slots.filter(s=>n===s.number||(s.title&&normalize(s.title).includes(q))||(cards&&s.card&&normalize(s.card).includes(q))||(!cards&&s.era&&normalize(eraFor(s.era)?.title).includes(q)));
   area.innerHTML='<div class="chronicle-results"><span>検索結果 '+shown.length+'件</span></div>'+listHtml(shown,cards?'該当するカードはありません。':'該当するプリントはありません。');
   return;
  }
  if(cards){area.innerHTML=listHtml(slots);return;}
  if(listMode==="era"){
   if(!selectedEra){area.innerHTML=eraTiles();paint();return}
   const e=eraFor(selectedEra);if(!e){selectedEra=null;area.innerHTML=eraTiles();paint();return}
   const shown=slots.filter(s=>s.era===e.id);
   area.innerHTML='<div class="chronicle-era-detail-head"><h4>'+esc(e.title)+'</h4></div>'+
    (shown.length?listHtml(shown):'<div class="chronicle-era-pending" data-stage="'+esc(e.id)+'">'+artwork(e.id)+'<strong>'+releaseText+'</strong></div>'+(e.id==="prehistoric"&&!cards?'<div class="chronicle-utility"><button type="button" class="chronicle-preview-link" data-action="preview">予習の見本 <span aria-hidden="true">›</span></button></div>':''));
   paint();return;
  }
  const [lo,hi]=spans[range],shown=slots.filter(s=>s.number>=lo&&s.number<=hi);
  area.innerHTML='<div class="chronicle-results"><label for="chronicle-range">番号一覧</label><select id="chronicle-range" class="chronicle-range" aria-label="プリント番号の範囲">'+spans.map(([start,end],i)=>'<option value="'+i+'"'+(range===i?' selected':'')+'>No.'+printNo(start)+'–'+printNo(end)+'</option>').join("")+'</select></div>'+listHtml(shown);
  $("#chronicle-range").addEventListener("change",e=>{range=Number(e.target.value);updateList()});
 }
 function listHtml(shown,empty="準備中です。"){
  return '<div id="chronicle-slots" class="'+(active==="cards"?"chronicle-card-grid":"chronicle-print-grid")+'">'+(shown.length?shown.map(slotHtml).join(""):'<p class="chronicle-empty" style="grid-column:1 / -1">'+esc(empty)+'</p>')+'</div>';
 }
 function resetList(){listMode="era";selectedEra=null;range=0;query="";searchOpen=false}
 function render(){
  hero.hidden=preview;tabs.hidden=preview;$(".chronicle-playtime").hidden=preview;
  if(preview){renderPreview();return}
  for(const button of tabs.querySelectorAll("[data-tab]"))button.setAttribute("aria-pressed",String(button.dataset.tab===active));
  if(active==="battle"){
   content.innerHTML='<section class="chronicle-panel chronicle-battle-panel"><div class="chronicle-battle-options">'+
    '<button type="button" class="chronicle-battle-option" data-stage="review" data-action="review-study">'+artwork("review")+battleIcon("review")+'<div class="chronicle-battle-copy"><h4>復習バトル</h4><p>苦手な問題・時間を空けた復習</p></div><span class="chronicle-battle-status">'+(window.ChronicleStudy?.reviewCount()||0)+'問</span></button>'+
    '<section class="chronicle-battle-option" data-stage="total">'+artwork("total")+battleIcon("total")+'<div class="chronicle-battle-copy"><h4>総合討伐</h4><p>時代別・文化史・範囲指定・mix・鬼</p></div><span class="chronicle-battle-status">準備中</span></section></div></section>';
   paint();return;
  }
  const cards=active==="cards",detail=!cards&&!!selectedEra,secondary=!cards&&(detail||listMode==="number");
  content.innerHTML='<section class="chronicle-panel chronicle-list-panel">'+
   '<div class="chronicle-section-head'+(secondary?' chronicle-stage-nav':'')+'">'+(secondary?'<button class="chronicle-back-list" type="button" data-action="eras"><span class="chronicle-back-arrow" aria-hidden="true">←</span><span class="chronicle-back-label">時代一覧へ戻る</span></button>':'<h3>'+(cards?"カード一覧":"時代を選ぶ")+'</h3>')+
   (!secondary?'<button class="chronicle-search-toggle" type="button" data-action="search" aria-expanded="'+searchOpen+'" aria-controls="chronicle-filter"><i aria-hidden="true"></i>'+(searchOpen?"閉じる":"検索")+'</button>':listMode==="number"?'<span>全96枚</span>':'')+'</div>'+
   '<div id="chronicle-filter" class="chronicle-search-drawer"'+(searchOpen&&!detail?'':' hidden')+'><div class="chronicle-filter"><input id="chronicle-search" class="chronicle-search" type="search" autocomplete="off" maxlength="60" placeholder="'+(cards?"カード名・番号で検索":"プリント名・番号で検索")+'" aria-label="'+(cards?"カード名・番号で検索":"プリント名・番号で検索")+'" value="'+esc(query)+'"></div>'+
   (!cards&&listMode==="era"?'<button type="button" class="chronicle-number-link" data-list="number">番号一覧（全96枚） ›</button>':'')+'</div>'+
   '<div id="chronicle-list"></div>'+
   (!cards&&!secondary&&!query?'<div class="chronicle-utility"><button type="button" class="chronicle-preview-link" data-action="preview">予習の見本 <span aria-hidden="true">›</span></button></div>':'')+'</section>';
  $("#chronicle-search").addEventListener("input",e=>{query=e.target.value;updateList();const utility=content.querySelector(".chronicle-utility");if(utility)utility.hidden=!!normalize(query)});
  updateList();
 }
 function openDetail(number){
  const slot=slots[number-1];if(!slot||gate())return;
  if(window.ChronicleStudy?.open(number,active==="cards"))return;
  const subtitle=slot.title?'<p class="chronicle-detail-no">No.'+printNo(number)+'</p>':'';
  body.innerHTML='<span class="chronicle-status">'+releaseText+'</span><h2 id="chronicle-dialog-title">'+esc(slot.title||(active==="cards"?"カード":"プリント")+' No.'+printNo(number))+'</h2>'+subtitle+
   (active==="cards"?'<p>このプリントのカードは、定着に応じて星5段階で進化します。</p>':'<p>予習・攻略・復習は4月に公開予定です。</p><button type="button" class="chronicle-preview-link chronicle-dialog-preview" data-mode="preview">予習の見本 <span aria-hidden="true">›</span></button>');
  dialog.showModal();
 }
 /* The example is original wording based only on the earlier teacher-supplied notes.
    The example is not a registered handout and has no progress, score or card effect. */
 const blank=(id,answer)=>'<button type="button" class="chronicle-blank" data-blank="'+id+'" aria-pressed="false" aria-label="空欄'+id+'、答えを表示"><span class="chronicle-blank-answer" aria-hidden="true">'+esc(answer)+'</span></button>';
 // Only reviewed, locally hosted images with attribution and explicit licenses.
 const imageLicenses=Object.freeze({"CC0 1.0":"https://creativecommons.org/publicdomain/zero/1.0/","Public Domain Mark 1.0":"https://creativecommons.org/publicdomain/mark/1.0/","CC BY 4.0":"https://creativecommons.org/licenses/by/4.0/","CC BY-SA 4.0":"https://creativecommons.org/licenses/by-sa/4.0/"});
 function figureHtml(f){
  if(!f||!Object.hasOwn(imageLicenses,f.license)||!/^\w[\w.-]*\.(?:jpe?g|png|webp|avif)$/i.test(f.file||"")||!f.title||!f.alt||!f.creator||!f.sourceTitle||!f.changes||!Number.isInteger(f.width)||!Number.isInteger(f.height)||f.width<1||f.height<1)return "";
  let source;try{source=new URL(f.source);if(source.protocol!=="https:"||source.username||source.password)return ""}catch{return ""}
  const src=new URL(f.file,imageBase).href;
  return '<figure class="chronicle-figure"><a class="chronicle-figure-image" href="'+esc(src)+'" target="_blank" rel="noopener" aria-label="'+esc(f.title+'を拡大（別タブ）')+'"><img src="'+esc(src)+'" width="'+f.width+'" height="'+f.height+'" alt="'+esc(f.alt)+'" loading="lazy" decoding="async"><span class="chronicle-figure-zoom" aria-hidden="true">拡大</span></a>'+
   '<figcaption><strong>'+esc(f.title)+'</strong>'+(f.caption?'<span>'+esc(f.caption)+'</span>':'')+'<details class="chronicle-figure-credit"><summary>写真情報</summary><small>写真：'+esc(f.creator)+' ／ <a href="'+esc(source.href)+'" target="_blank" rel="noopener">'+esc(f.sourceTitle)+'</a> ／ <a href="'+imageLicenses[f.license]+'" target="_blank" rel="noopener">'+esc(f.license)+'</a> ／ '+esc(f.changes)+'</small></details></figcaption></figure>';
 }
 function sheetHtml(sheet){
  let id=0;
  return '<article class="chronicle-paper"><header><h3>'+esc(sheet.title)+'</h3><button type="button" class="chronicle-reveal-all" data-action="reveal-all">すべて表示</button></header>'+
   sheet.sections.map(section=>{
    const figures=Array.isArray(section.figures)?section.figures:[];
    return '<section><h4>'+esc(section.title)+'</h4>'+section.paragraphs.map((parts,i)=>'<p>'+parts.map(part=>typeof part==="string"?esc(part):blank(++id,part.answer)).join("")+'</p>'+figures.filter(f=>f?.after===i).map(figureHtml).join("")).join("")+'</section>';
   }).join("")+
   '<footer>操作確認用の例文です。通史編のプリント本編ではありません。</footer></article>';
 }
 function renderPreview(){
  content.innerHTML='<section class="chronicle-preview"><div class="chronicle-preview-top"><button type="button" class="chronicle-text-button" data-action="back">‹ 学習へ</button></div>'+
   '<header class="chronicle-preview-heading"><h2>予習の見本</h2></header><p class="chronicle-preview-note">空欄をタップして答えを表示・非表示。</p>'+
   sheetHtml(sampleSheet)+'</section>';
  for(const img of content.querySelectorAll(".chronicle-figure img")){
   const remove=()=>img.closest("figure")?.remove();
   img.addEventListener("error",remove,{once:true});if(img.complete&&!img.naturalWidth)remove();
  }
 }
 function setBlank(button,reveal){
  const answer=button.querySelector(".chronicle-blank-answer");
  button.setAttribute("aria-pressed",String(reveal));answer.setAttribute("aria-hidden",String(!reveal));
  button.setAttribute("aria-label","空欄"+button.dataset.blank+"、"+(reveal?answer.textContent+"、答えを隠す":"答えを表示"));
 }
 function syncRevealAll(){const all=[...content.querySelectorAll("[data-blank]")];const control=content.querySelector('[data-action="reveal-all"]');if(control)control.textContent=all.every(b=>b.getAttribute("aria-pressed")==="true")?"すべて隠す":"すべて表示"}
 function switchPreview(on){
  if(gate())return;if(dialog.open)dialog.close();preview=on;
  history.replaceState(history.state,"",location.pathname+location.search+(preview?"#preview":active==="cards"?"#cards":active==="battle"?"#battle":""));
  render();scrollTo(0,0);
  const first=preview?content.querySelector('[data-action="back"]'):tabs.querySelector('[aria-pressed="true"]');first?.focus({preventScroll:true});
 }
 tabs.addEventListener("click",e=>{
  const t=e.target.closest("[data-tab]");if(!t||gate()||t.dataset.tab===active)return;
  active=t.dataset.tab;resetList();scrollTo(0,0);history.replaceState(history.state,"",location.pathname+location.search+(active==="cards"?"#cards":active==="battle"?"#battle":""));render();
 });
 content.addEventListener("click",e=>{
  if(gate())return;
  const blankButton=e.target.closest("[data-blank]"),p=e.target.closest("[data-print]"),l=e.target.closest("[data-list]"),era=e.target.closest("[data-era]"),action=e.target.closest("[data-action]")?.dataset.action;
  if(blankButton){setBlank(blankButton,blankButton.getAttribute("aria-pressed")!=="true");syncRevealAll()}
  else if(action==="reveal-all"){const all=[...content.querySelectorAll("[data-blank]")],reveal=!all.every(b=>b.getAttribute("aria-pressed")==="true");all.forEach(b=>setBlank(b,reveal));syncRevealAll()}
  else if(action==="review-study")window.ChronicleStudy?.review();else if(action==="preview")switchPreview(true);else if(action==="back")switchPreview(false);
  else if(action==="eras"){resetList();render();if(e.detail===0)content.querySelector('[data-era]')?.focus({preventScroll:true})}
  else if(action==="search"){searchOpen=!searchOpen;query="";render();(searchOpen?$("#chronicle-search"):content.querySelector('[data-action="search"]'))?.focus({preventScroll:true})}
  else if(l){listMode=l.dataset.list;selectedEra=null;query="";searchOpen=true;render();$("#chronicle-range")?.focus({preventScroll:true})}
  else if(era){selectedEra=era.dataset.era;query="";searchOpen=false;render();scrollTo(0,0);if(e.detail===0)content.querySelector('[data-action="eras"]')?.focus({preventScroll:true})}
  else if(p)openDetail(Number(p.dataset.print));
 });
 body.addEventListener("click",e=>{if(e.target.closest('[data-mode="preview"]'))switchPreview(true)});
 dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
 dialog.addEventListener("close",()=>{if(!preview)render()});
 window.AnkiMaintenance?.attach({pause(){if(dialog.open)dialog.close();return true},resume(){}});
 try{window.WorldScene?.draw($("#chronicle-landscape"),"ancient",0,"normal")}catch{}
 render();
})();
