"use strict";
/* Chronicle development 0.2.2. No personal data or network writes. */
(()=>{
 const KEY="anki-chronicle-trial-progress-v1";
 function create(storage){
  let state={};
  try{const raw=JSON.parse(storage.getItem(KEY)||"{}");if(raw&&typeof raw==="object"&&!Array.isArray(raw))state=raw}catch{}
  const valid=n=>Number.isInteger(n)&&n>=1&&n<=96;
  function entry(n){if(!valid(n))throw new RangeError("print");return state[n]??(state[n]={preview:false,clears:{},records:{}})}
  function save(){storage.setItem(KEY,JSON.stringify(state))}
  function preview(n){entry(n).preview=true;save()}
  function clear(n,difficulty){if(!["easy","normal","hard"].includes(difficulty))throw new RangeError("difficulty");entry(n).clears[difficulty]=true;save()}
  function stars(n){const p=entry(n);return p.preview&&p.clears.hard?5:p.clears.hard?4:p.clears.normal?3:p.clears.easy?2:p.preview?1:0}
  function record(n,id,correct,now=Date.now(),format="cloze"){
   if(typeof id!=="string"||!/^[-\w]{1,100}$/.test(id)||typeof correct!=="boolean")throw new TypeError("answer");
   const p=entry(n),r=p.records[id]??(p.records[id]={right:0,wrong:0,streak:0,due:0});
   // Only a correct answer at the scheduled review time extends the interval.
   // Preserve existing due dates and infer the interval level for older records.
   const step=Number.isInteger(r.intervalStep)?Math.max(0,Math.min(5,r.intervalStep)):Math.max(0,Math.min(5,r.streak||0));
   if(correct){
    r.right++;r.streak++;
    if(step===0||!Number.isFinite(r.due)||r.due<=now){
     r.intervalStep=Math.min(5,step+1);
     r.due=now+[1,3,7,14,30][r.intervalStep-1]*86400000;
    }else r.intervalStep=step;
   }else{r.wrong++;r.streak=0;r.intervalStep=0;r.due=now}
   // Optional per-format weaknesses; legacy records remain valid.
   if(["truth","order","input"].includes(format)){
    const weak=r.weakFormats&&typeof r.weakFormats==="object"?{...r.weakFormats}:{};
    if(!correct)weak[format]=0;
    else if(Object.hasOwn(weak,format)){weak[format]++;if(weak[format]>=2)delete weak[format]}
    if(Object.keys(weak).length)r.weakFormats=weak;else delete r.weakFormats;
   }
   save();return {...r};
  }
  function review(n,now=Date.now()){return Object.entries(entry(n).records).filter(([,r])=>r.wrong>0&&r.streak<2||Object.keys(r.weakFormats||{}).length>0||r.due<=now).sort((a,b)=>a[1].due-b[1].due).map(([id,r])=>({id,...r}))}
  return {preview,clear,stars,record,review};
 }
 const api={create};
 if(typeof module==="object"&&module.exports)module.exports=api;else window.ChronicleProgress=api;
})();

