"use strict";
// A single public status file controls both entry URLs and all student chapters.
(()=>{
 const scriptURL=new URL(document.currentScript.src,location.href);
 const release=scriptURL.searchParams.get("v")||"4.23";
 const statusURL=new URL("maintenance.json",scriptURL);
 const POLL=15000,CHECK_TIMEOUT=8000;
 let state="checking",status=null,inflight=null,hooks={},lockedNodes=new Map(),lastText="",checkpointReady=true,lastChecked=0,attached=false,lastCheckGood=false,navigating=false,autoTriedFor="";
 const overlay=document.createElement("section");
 overlay.id="maintenance-screen";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-labelledby","maintenance-title");
 overlay.innerHTML='<div class="maintenance-box"><span class="maintenance-mark" aria-hidden="true">討</span><p class="maintenance-brand">【日本史】暗記討伐</p><h1 id="maintenance-title" tabindex="-1">接続確認中</h1><p id="maintenance-time"></p><p id="maintenance-detail"></p><button id="maintenance-action" type="button" hidden>再確認</button></div>';
 document.body.appendChild(overlay);
 const title=overlay.querySelector("#maintenance-title"),time=overlay.querySelector("#maintenance-time"),detail=overlay.querySelector("#maintenance-detail"),button=overlay.querySelector("#maintenance-action");
 function estimate(s,now=Date.now()){
  if(s?.estimatedEnd){
   const end=Date.parse(s.estimatedEnd);
   if(Number.isFinite(end)){
    if(end<=now)return "終了予定時刻を過ぎています。最終確認中です。";
    const mins=Math.max(1,Math.ceil((end-now)/60000));
    const clock=new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(end));
    return "終了予定 "+clock+"ごろ（あと約"+mins+"分）";
   }
  }
  return Number.isFinite(s?.estimatedMinutes)&&s.estimatedMinutes>0?"終了まで約"+Math.ceil(s.estimatedMinutes)+"分を予定しています。":"終了時刻は未定です。";
 }
 const isBlocked=()=>state!=="open";
 function updateInert(){
  if(isBlocked()){
   for(const n of Array.from(document.body.children)){
    if(n===overlay||n.tagName==="SCRIPT"||n.tagName==="STYLE")continue;
    if(!lockedNodes.has(n))lockedNodes.set(n,n.hasAttribute("inert"));n.setAttribute("inert","");
   }
  }else{
   for(const [n,was] of lockedNodes)if(n.isConnected)n.toggleAttribute("inert",was);
   lockedNodes.clear();
  }
  overlay.hidden=!isBlocked();document.documentElement.classList.toggle("maintenance-locked",isBlocked());
 }
 function checkpoint(){
  if(state==="open"||state==="checking")return true;
  try{return hooks.pause?.()??true}catch{return "unsaved"}
 }
 // Keep the verified release in the page and navigation URLs. Returning to an
 // unversioned cached HTML page was causing the completion screen repeatedly.
 function versionedURL(href,target=release,force=false){
  const url=new URL(href,location.href);
  url.searchParams.set("v",target);url.searchParams.delete("_update");
  if(force)url.searchParams.set("_update",target+"-"+Date.now());
  return url;
 }
 function canonicalize(){
  try{
   const url=versionedURL(location.href);
   if(url.href!==location.href)history.replaceState(history.state,"",url.href);
  }catch{}
 }
 function alreadyAttempted(target){
  try{return autoTriedFor===target||new URL(location.href).searchParams.get("_update")?.startsWith(target+"-")}catch{return autoTriedFor===target}
 }
 function navigate(target){
  if(navigating)return;
  autoTriedFor=target;navigating=true;
  try{
   location.replace(versionedURL(location.href,target,true).href);
   // If navigation cannot complete, give control back to the manual retry.
   setTimeout(()=>{navigating=false;if(state==="reload")paint()},6000);
  }catch{navigating=false;paint()}
 }
 function paint(){
  updateInert();
  if(!isBlocked())return;
  const paused=checkpoint();checkpointReady=paused!==false;
  const m=state==="maintenance",reload=state==="reload",offline=state==="offline";
  const auto=reload&&attached&&lastCheckGood&&paused===true&&!navigating&&!alreadyAttempted(status.release);
  const updating=reload&&(auto||navigating);
  const heading=m?"アップデート中":updating?"最新版を読み込み中":reload?"アップデート完了":offline?"接続を確認できません":"接続確認中";
  const timing=m?estimate(status):"";
  const message=m?"現在、プレイできません。終了後に再開できます。":updating?"そのままお待ちください。":reload?(checkpointReady?(paused==="unsaved"?"途中のバトルを保存できませんでした。更新後に再挑戦してください。":"最新版を読み込めない場合は、再確認してください。"):"保存処理が完了するまでお待ちください。"):offline?"通信状況を確認しています。接続でき次第、再開します。":"ゲームの公開状況を確認しています。";
  const text=[heading,timing,message].join("|");
  if(text!==lastText){title.textContent=heading;time.textContent=timing;time.hidden=!timing;detail.textContent=message;lastText=text}
  button.hidden=(!reload&&!offline)||updating;button.disabled=reload&&!checkpointReady;button.textContent=reload?"更新して再開":"再確認";
  if(auto)navigate(status.release);
 }
 function transition(next,s){
  const before=state;state=next;if(s)status=s;
  paint();
  if(next==="open"){canonicalize();if(before!=="open"){lastText="";hooks.resume?.()}}
  else if(next!=="open"&&next!==before)title.focus?.({preventScroll:true});
 }
 function validate(s){
  return s&&typeof s.active==="boolean"&&typeof s.release==="string"&&/^\d+\.\d+(?:\.\d+)?$/.test(s.release);
 }
 function check(){
  if(inflight)return inflight;
  inflight=(async()=>{
   const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),CHECK_TIMEOUT);
   try{
    const url=new URL(statusURL);url.searchParams.set("_",String(Date.now()));
    const response=await fetch(url.href,{cache:"no-store",signal:ctl.signal});
    if(!response.ok)throw Error("status");
    const s=await response.json();if(!validate(s))throw Error("invalid status");
    lastChecked=Date.now();lastCheckGood=true;transition(s.active?"maintenance":s.release!==release?"reload":"open",s);
    return true;
   }catch{
    // A known maintenance or update requirement cannot be lifted by a network failure.
    lastCheckGood=false;if(state==="maintenance"||state==="reload")paint();else transition("offline");
    return false;
   }finally{clearTimeout(timer);inflight=null}
  })();
  return inflight;
 }
 async function reload(){
  if(state!=="reload"||checkpoint()===false)return;
  // Recheck status immediately; don't reload into a later maintenance window.
  if(!await check()||state!=="reload"||checkpoint()===false)return;
  navigate(status.release);
 }
 button.addEventListener("click",()=>{if(state==="reload")reload();else check()});
 for(const event of ["click","pointerdown","touchstart","keydown","submit","input"]){
  document.addEventListener(event,e=>{
   if(!isBlocked()||overlay.contains(e.target))return;
   e.preventDefault();e.stopImmediatePropagation();
  },{capture:true,passive:false});
 }
 function recheck(){if(state==="open"&&Date.now()-lastChecked>=POLL)transition("checking");check()}
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)recheck()});
 window.addEventListener("online",recheck);window.addEventListener("focus",recheck);
 window.addEventListener("pageshow",e=>{if(e.persisted)recheck()});
 window.AnkiMaintenance={release,blocked:isBlocked,check,estimate,studentUrl:href=>versionedURL(href).href,get state(){return state},attach(callbacks){hooks=callbacks||{};attached=true;paint();if(state==="open")hooks.resume?.()},settled(){if(isBlocked())paint()}};
 updateInert();paint();check();
 setInterval(()=>{if(isBlocked())paint()},1000);setInterval(check,POLL);
})();
