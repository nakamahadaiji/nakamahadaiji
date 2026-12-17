"use strict";
// Local SVG map — individual prefecture paths, no geolocation or external requests.
window.JapanTouch=(()=>{
 const map=window.JAPAN_MAP;
 const regions=[["all","日本全体",1,47],["north","北海道・東北",1,7],["kanto","関東",8,14],["chubu","中部",15,23],["kinki","近畿",24,30],["west","中国・四国",31,39],["kyushu","九州",40,46],["okinawa","沖縄",47,47]];
 function box(key){
  if(key==="all")return "220 -15 800 895";
  const r=regions.find(x=>x[0]===key);if(!r)return box("all");
  const a=map.filter(x=>x[0]>=r[2]&&x[0]<=r[3]).map(x=>x[3]),p=12;
  const x=Math.min(...a.map(b=>b[0]))-p,y=Math.min(...a.map(b=>b[1]))-p;
  return [x,y,Math.max(...a.map(b=>b[2]))+p-x,Math.max(...a.map(b=>b[3]))+p-y].join(" ");
 }
 function render(q,g){
  const active=new Map(q.opts.map((o,i)=>[o.code,i]));const selected=g.answered?g.selected:g.mapSelection;
  const paths=map.map(([code,name,path])=>{
   const i=active.get(code),candidate=i!==undefined,correct=candidate&&q.opts[i].correct;
   let cl=candidate?"map-candidate":"map-muted";
   if(g.answered&&correct)cl+=" map-correct";else if(g.answered&&candidate&&i===selected)cl+=" map-wrong";else if(candidate&&i===selected)cl+=" map-selected";
   return '<path d="'+path+'" class="map-region '+cl+'" data-map-code="'+code+'" '+(candidate&&!g.answered?'role="button" tabindex="0" aria-label="地図上の候補 '+code+'" aria-pressed="'+(i===selected)+'"':'aria-hidden="true"')+'/>';
  }).join("");
  return '<div class="map-quiz"><div class="map-tools"><span>'+(g.answered?'正解：'+q.answer:q.opts.length===4?'色のついた4地点から選択':'地図をタッチして選択')+'</span><select id="map-zoom" aria-label="地方別に拡大">'+regions.map(([key,label])=>'<option value="'+key+'" '+((g.mapZoom||"all")===key?'selected':'')+'>'+label+'</option>').join("")+'</select></div><div class="map-stage"><svg xmlns="http://www.w3.org/2000/svg" id="quiz-map" viewBox="'+box(g.mapZoom||"all")+'" aria-label="日本の都道府県地図">'+paths+'</svg></div><div class="map-bottom"><small>沖縄は別枠・一部離島省略</small>'+(!g.answered?'<button id="map-confirm" class="primary" '+(!(selected>=0)?'disabled':'')+'>決定</button>':'')+'</div></div>';
 }
 function select(code,g){
  const i=g.q.opts.findIndex(o=>o.code===code);if(i<0||g.answered)return;
  g.mapSelection=i;
  document.querySelectorAll("#quiz-map .map-region").forEach(p=>{const yes=Number(p.dataset.mapCode)===code;p.classList.toggle("map-selected",yes);if(p.getAttribute("role")==="button")p.setAttribute("aria-pressed",String(yes))});
  const b=document.querySelector("#map-confirm");if(b)b.disabled=false;
 }
 function zoom(key){document.querySelector("#quiz-map")?.setAttribute("viewBox",box(key))}
 return {render,select,zoom,box};
})();
