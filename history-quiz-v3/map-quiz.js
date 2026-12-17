"use strict";
// Self-contained map controls. The geographic paths remain north-up at every zoom level.
window.JapanTouch=(()=>{
 const map=window.JAPAN_MAP;
 const regions=[["all","日本全体",1,47],["north","北海道・東北",1,7],["kanto","関東",8,14],["chubu","中部",15,23],["kinki","近畿",24,30],["west","中国・四国",31,39],["kyushu","九州",40,46],["okinawa","沖縄",47,47]];
 const zoomLabel=key=>regions.find(r=>r[0]===key)?.[1]||"自由拡大";
 function syncZoomLabel(key){
  const label=document.querySelector("#map-zoom-label");if(label)label.textContent=zoomLabel(key);
  document.querySelector("#map-zoom")?.setAttribute?.("aria-label","地方別に拡大："+zoomLabel(key));
  document.querySelectorAll("[data-map-region]").forEach(opt=>opt.setAttribute("aria-selected",String(opt.dataset.mapRegion===key)));
 }
 const world=[224,-12,788,884],clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const same=(a,b)=>a.length===b.length&&a.every((n,i)=>Math.abs(n-b[i])<.001);
 function bounds(key){
  if(key==="all")return [...world];
  const r=regions.find(x=>x[0]===key);if(!r)return [...world];
  const a=map.filter(x=>x[0]>=r[2]&&x[0]<=r[3]).map(x=>x[3]),p=9;
  const x=Math.min(...a.map(b=>b[0]))-p,y=Math.min(...a.map(b=>b[1]))-p;
  return [x,y,Math.max(...a.map(b=>b[2]))+p-x,Math.max(...a.map(b=>b[3]))+p-y];
 }
 const box=key=>bounds(key).join(" ");
 function fit(b,w,h){
  if(!w||!h)return [...b];
  const ar=w/h;let [x,y,a,z]=b;
  if(a/z<ar){const next=z*ar;x-=(next-a)/2;a=next}
  else{const next=a/ar;y-=(next-z)/2;z=next}
  return [x,y,a,z];
 }
 function normalize(b,max){
  let [x,y,w,h]=b,[mx,my,mw,mh]=max;
  const width=clamp(w,mw/12,mw),height=width/mw*mh;
  x+=(w-width)/2;y+=(h-height)/2;
  return [clamp(x,mx,mx+mw-width),clamp(y,my,my+mh-height),width,height];
 }
 const svg=()=>document.querySelector("#quiz-map");
 function full(el){const r=el?.getBoundingClientRect?.();return fit(world,r?.width,r?.height)}
 function current(g,el){return g.mapView||full(el)}
 function setView(g,b,el=svg()){
  if(!el?.setAttribute)return;
  g.mapView=normalize(b,full(el));el.setAttribute("viewBox",g.mapView.join(" "));
  const m=full(el),pct=Math.round(m[2]/g.mapView[2]*100);
  el.setAttribute("data-overview",pct<=100?"true":"false");
  const out=document.querySelector("#map-scale");if(out)out.textContent=pct+"%";
  const plus=document.querySelector('[data-map-action="in"]'),minus=document.querySelector('[data-map-action="out"]');
  if(plus)plus.disabled=pct>=1199;if(minus)minus.disabled=pct<=100;
 }
 function zoom(key,g){
  const el=svg(); if(!el?.getBoundingClientRect)return;
  g.mapZoom=key;const r=el.getBoundingClientRect();setView(g,fit(bounds(key),r.width,r.height),el);
  syncZoomLabel(key);
 }
 function relative(g,el,px,py){
  const r=el.getBoundingClientRect(),b=current(g,el);
  return [b[0]+(px-r.left)/r.width*b[2],b[1]+(py-r.top)/r.height*b[3]];
 }
 function zoomAt(g,factor,px,py,el=svg(),newX=px,newY=py){
  if(!el?.getBoundingClientRect)return;
  const b=current(g,el),r=el.getBoundingClientRect(),m=full(el),p=relative(g,el,px,py);
  if(!r.width||!r.height)return;
  const w=clamp(b[2]/factor,m[2]/12,m[2]),h=w/m[2]*m[3];
  const x=p[0]-(newX-r.left)/r.width*w,y=p[1]-(newY-r.top)/r.height*h;
  setView(g,[x,y,w,h],el);
  g.mapZoom="custom";syncZoomLabel("custom");
 }
 function control(action,g){
  if(action==="reset"){zoom("all",g);return}
  const el=svg();if(!el?.getBoundingClientRect)return;const r=el.getBoundingClientRect();
  zoomAt(g,action==="in"?1.5:1/1.5,r.left+r.width/2,r.top+r.height/2,el);
 }
 function render(q,g){
  const active=new Map(q.opts.map((o,i)=>[o.code,i])),selected=new Set(g.mapSelections||[]);
  const paths=map.map(([code,name,path])=>{
   const i=active.get(code),candidate=i!==undefined,correct=candidate&&q.opts[i].correct,chosen=selected.has(i);
   let cl=candidate?"map-candidate":"map-muted";
   if(g.answered&&correct)cl+=" map-correct";else if(g.answered&&candidate&&chosen)cl+=" map-wrong";else if(candidate&&chosen)cl+=" map-selected";
   return '<path d="'+path+'" class="map-region '+cl+'" data-map-code="'+code+'" '+(candidate&&!g.answered?'role="button" tabindex="0" aria-label="地図上の候補 '+code+'" aria-pressed="'+chosen+'"':'aria-hidden="true"')+'/>';
  }).join("");
  const desc=g.answered?"正解を緑色で表示":q.required>1?q.required+"箇所を選択":q.opts.length<47?"色のついた地点から選択":"地図をタッチして選択";
  // Geometry is unchanged. Only the non-interactive atlas skin and controls are styled.
  const atlas='<defs><linearGradient id="map-land-idle" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f8f3df"/><stop offset="100%" stop-color="#e9e8d1"/></linearGradient><linearGradient id="map-land-active" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#c4d79d"/><stop offset="100%" stop-color="#9ebd78"/></linearGradient><linearGradient id="map-land-selected" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#ffe2a1"/><stop offset="100%" stop-color="#f4bd59"/></linearGradient></defs><rect class="map-inset" x="230" y="30" width="264" height="175" rx="8" aria-hidden="true"/>';
  const compass='<g class="map-compass" aria-hidden="true" transform="translate(366 357)"><circle r="27" class="compass-ring"/><path d="M0 -20 8 0 0 20 -8 0Z" class="compass-body"/><path d="M0 -20 8 0 0 -2 -8 0Z" class="compass-north"/><path d="M-20 0H-11M11 0H20" class="compass-tick"/><text x="0" y="-33" text-anchor="middle">北</text></g>';
  const buttons='<div class="map-zoom-actions"><button class="map-zoom-button" type="button" data-map-action="out" aria-label="縮小"><span class="map-sign map-minus" aria-hidden="true"></span></button><button class="map-zoom-button" type="button" data-map-action="in" aria-label="拡大"><span class="map-sign map-plus" aria-hidden="true"></span></button><button class="map-zoom-button map-reset" type="button" data-map-action="reset" aria-label="日本全体に戻す">全国</button></div>';
  return '<div class="map-quiz"><div class="map-tools"><div class="map-select-wrap"><button id="map-zoom" type="button" class="map-zoom-trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="map-region-list" aria-label="地方別に拡大：'+zoomLabel(g.mapZoom||"all")+'"><span id="map-zoom-label">'+zoomLabel(g.mapZoom||"all")+'</span><span class="map-chevron" aria-hidden="true"></span></button><div id="map-region-list" class="map-region-list" role="listbox" aria-label="拡大する地方" hidden>'+regions.map(([key,label])=>'<div class="map-region-option" role="option" tabindex="-1" data-map-region="'+key+'" aria-selected="'+((g.mapZoom||"all")===key)+'">'+label+'<span class="map-option-check" aria-hidden="true"></span></div>').join("")+'</div></div>'+buttons+'<span id="map-scale" class="map-scale">100%</span></div><div class="map-stage"><svg xmlns="http://www.w3.org/2000/svg" id="quiz-map" viewBox="'+(g.mapView||bounds(g.mapZoom)).join(" ")+'" aria-label="日本の都道府県地図">'+atlas+compass+'<g class="map-land">'+paths+'</g></svg><div class="map-guide">'+desc+'</div></div><div class="map-caption"><span>沖縄は別枠・一部離島省略</span><span>2本指・ドラッグで拡大／移動</span></div></div>';
 }
 function select(code,g){
  const i=g.q.opts.findIndex(o=>o.code===code);if(i<0||g.answered)return;
  let arr=Array.isArray(g.mapSelections)?g.mapSelections:[];
  if(arr.includes(i))arr=arr.filter(v=>v!==i);
  else if(g.q.required===1)arr=[i];
  else if(arr.length<g.q.required)arr=[...arr,i];
  else return;
  g.mapSelections=arr;g.mapSelection=arr[0]??-1;
  const codes=new Set(arr.map(x=>g.q.opts[x].code));
  document.querySelectorAll("#quiz-map .map-region").forEach(p=>{const yes=codes.has(Number(p.dataset.mapCode));p.classList.toggle("map-selected",yes);if(p.getAttribute("role")==="button")p.setAttribute("aria-pressed",String(yes))});
  const b=document.querySelector("#map-confirm");if(b)b.disabled=arr.length!==g.q.required;
  const count=document.querySelector("#map-count");if(count)count.textContent=arr.length+" / "+g.q.required+" 選択";
 }
 // A page-rendered list avoids OS-native select font overrides. It supports keyboard and touch.
 function bindMenu(g){
  const trigger=document.querySelector("#map-zoom"),list=document.querySelector("#map-region-list");
  if(!trigger?.addEventListener||!list)return;
  const wrap=trigger.parentElement,options=Array.from(list.querySelectorAll("[data-map-region]"));
  function close(restore=false){list.hidden=true;trigger.setAttribute("aria-expanded","false");if(restore)trigger.focus()}
  function open(){
   if(!list.hidden)return;
   const rect=trigger.getBoundingClientRect(),vh=window.visualViewport?.height||window.innerHeight;
   const below=vh-rect.bottom-10,above=rect.top-10,up=below<Math.min(352,above)&&above>below;
   wrap.classList.toggle("map-menu-up",up);
   list.style.maxHeight=Math.max(90,Math.min(354,up?above:below))+"px";
   list.hidden=false;trigger.setAttribute("aria-expanded","true");
   const item=options.find(o=>o.dataset.mapRegion===g.mapZoom)||options[0];
   item?.focus({preventScroll:true});if(item)list.scrollTop=Math.max(0,item.offsetTop-list.clientHeight+item.offsetHeight+4);
  }
  function choose(opt){if(!opt)return;zoom(opt.dataset.mapRegion,g);close(true)}
  trigger.addEventListener("click",()=>{if(list.hidden)open();else close()});
  trigger.addEventListener("keydown",e=>{
   if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();open()}
   else if(e.key==="Escape"&&!list.hidden){e.preventDefault();close(true)}
  });
  list.addEventListener("click",e=>choose(e.target.closest("[data-map-region]")));
  list.addEventListener("keydown",e=>{
   const i=options.indexOf(document.activeElement);
   if(e.key==="Escape"){e.preventDefault();close(true)}
   else if(e.key==="Enter"||e.key===" "){e.preventDefault();choose(options[i])}
   else if(["ArrowDown","ArrowUp","Home","End"].includes(e.key)){
    e.preventDefault();const j=e.key==="Home"?0:e.key==="End"?options.length-1:clamp(i+(e.key==="ArrowDown"?1:-1),0,options.length-1);
    options[j]?.focus({preventScroll:true});options[j]?.scrollIntoView({block:"nearest"});
   }else if(e.key==="Tab"){close(true)}
  });
  wrap.addEventListener("focusout",e=>{if(e.relatedTarget&&!wrap.contains(e.relatedTarget))close()});
  // Prevent app-level answer/advance shortcuts from firing when using any zoom control.
  wrap.closest(".map-tools")?.addEventListener("keydown",e=>e.stopPropagation());
 }
 document.addEventListener("pointerdown",e=>{
  const trigger=document.querySelector("#map-zoom"),list=document.querySelector("#map-region-list");
  if(!trigger?.parentElement||!list||list.hidden||trigger.parentElement.contains(e.target))return;
  list.hidden=true;trigger.setAttribute("aria-expanded","false");
 });
 // Pointer events unify mouse, pen, and touch. Drag and pinch never submit an answer.
 function bind(g){
  const el=svg();if(!el?.addEventListener||!el.getBoundingClientRect)return;
  bindMenu(g);
  const r=el.getBoundingClientRect(),saved=g.mapView;setView(g,saved?fit(saved,r.width,r.height):fit(bounds(g.mapZoom),r.width,r.height),el);
  const pointers=new Map();let dragged=false,startCode=0,start=null;
  const point=e=>({x:e.clientX,y:e.clientY});
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const center=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  el.addEventListener("pointerdown",e=>{
   if(e.pointerType==="mouse"&&e.button!==0)return;
   const p=point(e);if(!pointers.size){dragged=false;start=p;startCode=Number(e.target.closest?.("[data-map-code]")?.dataset.mapCode)||0}
   else dragged=true;
   pointers.set(e.pointerId,p);try{el.setPointerCapture(e.pointerId)}catch{}
  });
  el.addEventListener("pointermove",e=>{
   if(!pointers.has(e.pointerId))return;
   const old=pointers.get(e.pointerId),p=point(e);
   if(!dragged&&start&&distance(start,p)>6)dragged=true;
   if(pointers.size===2){
    const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)?.[1];
    if(other){const before=center(old,other),after=center(p,other),d0=distance(old,other),d1=distance(p,other);
     if(d0>3&&d1>3)zoomAt(g,d1/d0,before.x,before.y,el,after.x,after.y);
    }
   }else if(dragged&&pointers.size===1){
    const b=current(g,el),r=el.getBoundingClientRect();
    const next=[b[0]-(p.x-old.x)/r.width*b[2],b[1]-(p.y-old.y)/r.height*b[3],b[2],b[3]];
    setView(g,next,el);g.mapZoom="custom";syncZoomLabel("custom");
   }
   pointers.set(e.pointerId,p);
  });
  function up(e,cancel){
   if(!pointers.has(e.pointerId))return;
   const tap=!cancel&&!dragged&&pointers.size===1&&start&&distance(start,point(e))<=6;
   pointers.delete(e.pointerId);if(tap&&startCode)select(startCode,g);
   if(!pointers.size){start=null;startCode=0;dragged=false}
  }
  el.addEventListener("pointerup",e=>up(e,false));el.addEventListener("pointercancel",e=>up(e,true));el.addEventListener("lostpointercapture",e=>up(e,true));
  el.addEventListener("click",e=>{if(e.detail===0&&e.target.closest?.("[data-map-code]"))select(Number(e.target.closest("[data-map-code]").dataset.mapCode),g)});
  el.addEventListener("wheel",e=>{e.preventDefault();const f=Math.exp(-clamp(e.deltaY,-240,240)*.0025);zoomAt(g,f,e.clientX,e.clientY,el)},{passive:false});
  // Explicit keyboard activation is handled by app.js; resize keeps the view normalized.
  if(typeof ResizeObserver!=="undefined"){
   let prev=[r.width,r.height];
   const ro=new ResizeObserver(()=>{if(!el.isConnected){ro.disconnect();return}const r2=el.getBoundingClientRect(),next=[r2.width,r2.height];if(same(prev,next))return;prev=next;setView(g,fit(current(g,el),r2.width,r2.height),el)});
   ro.observe(el);g.mapObserver?.disconnect?.();g.mapObserver=ro;
  }
 }
 return {render,select,zoom,box,control,bind,fit,normalize};
})();
