"use strict";
// Independent per-edition review records and original scholar pixel art.
window.Review=(()=>{
 const types=["name","pref","period","feature","reading"], day=t=>new Date(t+32400000).toISOString().slice(0,10);
 const stamp=t=>Number.isFinite(t)&&t>0&&t<8640000000000000-32400000?t:0;
 const ranks=[["bronze","銅",.10,"学問の門弟"],["silver","銀",.25,"記憶の探究者"],["gold","金",.50,"知識の守護者"],["platinum","白金",.75,"叡智の継承者"],["rainbow","虹",1,"天智学聖"]];
 function defs(edition){
  if(!edition.reviewCharacter)return [];
  return ranks.map(([key,rank,threshold,title],tier)=>({id:"review:"+key,title,rank,threshold,tier,mode:"memory",level:"復習",condition:"定着 "+Math.ceil(edition.total*threshold)+"語",character:edition.reviewCharacter}));
 }
 // Entries keep the earliest and latest post-error successes for each question pattern.
 // A confirmation requires a different format, on a later JST calendar day, in a review battle.
 function cleanEntry(raw){
  const wrong=stamp(raw?.wrong),right={};
  for(const t of types){
   const timestamps=[stamp(raw?.right?.[t]?.first),stamp(raw?.right?.[t]?.last)].filter(x=>x>wrong);
   if(timestamps.length)right[t]={first:Math.min(...timestamps),last:Math.max(...timestamps)};
  }
  const first=stamp(raw?.confirmed?.first),at=stamp(raw?.confirmed?.at);
  const confirmed=first>wrong&&at>first&&day(first)!==day(at)?{first,at}:null;
  return {wrong,right,confirmed};
 }
 function clean(raw){
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return {};
  return Object.fromEntries(Object.entries(raw).filter(([k,v])=>/^\d+$/.test(k)&&v&&typeof v==="object").map(([k,v])=>[k,cleanEntry(v)]));
 }
 function mergeMemory(a,b){
  const out=clean(a);
  for(const [key,val] of Object.entries(clean(b))){
   const prev=out[key];
   if(!prev){out[key]=val;continue}
   const wrong=Math.max(prev.wrong,val.wrong),right={};
   for(const t of types){
    const ts=[prev.right[t]?.first,prev.right[t]?.last,val.right[t]?.first,val.right[t]?.last].filter(x=>stamp(x)>wrong);
    if(ts.length)right[t]={first:Math.min(...ts),last:Math.max(...ts)};
   }
   const confirmed=[prev.confirmed,val.confirmed].filter(c=>c&&c.first>wrong).sort((x,y)=>y.at-x.at)[0]||null;
   out[key]={wrong,right,confirmed};
  }
  return out;
 }
 const keyFor=d=>String((window.PRINT_DATA.find(x=>x.name===d.name)||d).id);
 function record(profile,d,t,ok,isReview,at=Date.now()){
  if(!types.includes(t))return;
  const mem=profile.reviewMemory||(profile.reviewMemory={}),key=keyFor(d),entry=cleanEntry(mem[key]);
  if(!ok){mem[key]={wrong:at,right:{},confirmed:null};return}
  if(isReview&&!entry.confirmed){
   const old=Object.entries(entry.right).filter(([type,v])=>type!==t&&v.first<at&&day(v.first)!==day(at)).map(([,v])=>v.first);
   if(old.length)entry.confirmed={first:Math.min(...old),at};
  }
  const before=entry.right[t];entry.right[t]={first:before?Math.min(before.first,at):at,last:Math.max(before?.last||0,at)};
  mem[key]=entry;
 }
 function count(profile,edition=window.ANKI_EDITION){
  return Math.min(edition.total,Object.values(clean(profile.reviewMemory)).filter(x=>x.confirmed).length);
 }
 function earned(r,edition){
  if(r?.mode!=="memory"||r.edition!==edition.title||r.total!==edition.total||!r.full)return [];
  return defs(edition).filter(d=>r.correct/r.total>=d.threshold);
 }
 function candidates(profile,at=Date.now()){
  const groups=new Map(),mem=profile.reviewMemory||{},today=day(at);
  for(const d of window.PRINT_DATA){
   const rows=groups.get(d.name)||[];rows.push(d);groups.set(d.name,rows);
  }
  const out=[];
  for(const rows of groups.values()){
   const key=keyFor(rows[0]),entry=cleanEntry(mem[key]);
   const attempted=rows.filter(d=>profile.records[d.id]?.right||profile.records[d.id]?.wrong);
   if(!attempted.length&&!mem[key])continue;
   const ordered=[...rows].sort((x,y)=>{
    const a=profile.records[x.id],b=profile.records[y.id];
    const unmastered=r=>r?.wrong>0&&!r.mastered?1:0;
    return unmastered(b)-unmastered(a)||(b?.updatedAt||0)-(a?.updatedAt||0);
   });
   const d=ordered[0],rec=profile.records[d.id],oldTypes=Object.entries(entry.right).filter(([,v])=>day(v.first)!==today).map(([t])=>t);
   const due=!entry.confirmed&&oldTypes.length>0;
   const wrong=rec?.wrong>0&&!rec.mastered;
   // In a due item, a different pattern is picked whenever possible.
   const formats=due?types.filter(t=>oldTypes.some(old=>old!==t)):wrong&&types.includes(rec.lastMiss?.t)?[rec.lastMiss.t]:types;
   out.push({d,priority:wrong?0:due?1:entry.confirmed?3:2,formats,random:Math.random()});
  }
  return out.sort((a,b)=>a.priority-b.priority||a.random-b.random);
 }
 function deck(profile){
  return candidates(profile).slice(0,10).map(({d,formats})=>({id:d.id,t:formats[Math.floor(Math.random()*formats.length)]}));
 }
 function draw(canvas,tier=0,character=window.ANKI_EDITION.reviewCharacter){
  if(!canvas)return;
  const c=canvas.getContext("2d");c.imageSmoothingEnabled=false;c.clearRect(0,0,canvas.width,canvas.height);
  const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const poly=(color,p)=>{c.fillStyle=color;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
  const P=[
   ["#a56942","#f7c690","#633b2b","#815047","#e9a46c"],
   ["#91afd0","#edf6ff","#566b8c","#375677","#95cbdf"],
   ["#dca541","#fff0bd","#926521","#8b3949","#ffd069"],
   ["#9bbacb","#fbffff","#657b98","#343b70","#d2f5fb"],
   ["#d8a8ee","#fff9dc","#755297","#693965","#75e8dc"]
  ][Math.max(0,Math.min(4,tier))], [metal,light,dark,robe,magic]=P;
  const O="#171720",ink="#24232d",skin="#e6b172",skinL="#ffdbad",skinD="#b37a58",white="#f5ede1";
  // New editions supply their own art key and artist-authored renderer. Never identify a generic sprite as Michizane.
  if(character?.art!=="michizane"){r(24,8,16,15,metal);r(19,23,26,15,dark);r(12,38,40,16,metal);return}
  // Higher ranks add plum blossoms, celestial rays, and original lightning motifs.
  if(tier>=1){
   for(const [x,y] of [[5,13],[55,9],[3,44],[56,45]]){r(x+2,y,2,6,magic);r(x,y+2,6,2,light)}
  }
  if(tier>=2){
   for(const [x,y] of [[11,5],[48,4],[2,28],[57,27]]){
    r(x+2,y,3,7,metal);r(x,y+2,7,3,light);r(x+2,y+2,3,3,dark);
   }
   poly(magic,[[5,32],[12,17],[10,28],[16,27],[8,41],[10,32]]);
   poly(light,[[59,32],[52,17],[54,28],[48,27],[56,41],[54,32]]);
  }
  if(tier>=3){for(let i=0;i<7;i++){const x=5+i*8;r(x,2,3,1,light);r(3+i*8,59,4,1,i%2?magic:metal)}}
  // Shared seated Heian scholar silhouette: kanmuri, formal robe, shaku, beard.
  poly(O,[[22,31],[43,31],[51,38],[55,49],[60,56],[55,61],[9,61],[4,56],[9,48],[12,40]]);
  poly(robe,[[23,34],[41,34],[48,40],[52,48],[57,55],[53,58],[11,58],[7,55],[12,48],[15,41]]);
  poly(dark,[[15,42],[22,40],[20,52],[13,56],[8,56],[12,49]]);
  poly(dark,[[43,40],[49,43],[55,55],[50,57],[43,52]]);
  poly(metal,[[11,56],[19,53],[27,56],[36,56],[45,53],[54,56],[52,58],[12,58]]);
  r(23,55,18,3,light);r(25,35,14,9,white);
  poly(metal,[[21,34],[27,35],[34,43],[40,35],[43,35],[38,52],[33,55],[27,50]]);
  poly(ink,[[25,36],[29,40],[33,45],[37,40],[39,36],[36,49],[33,51],[30,48]]);
  // Hair and face, with distinctive black formal cap (kanmuri).
  r(22,15,22,17,O);r(19,20,4,8,O);r(44,20,3,8,O);
  r(23,17,20,12,skin);r(20,21,4,5,skinD);r(43,21,3,5,skinD);
  r(25,18,13,4,skinL);r(25,22,5,2,skinL);r(36,22,5,2,skinL);
  r(25,21,5,2,ink);r(36,21,5,2,ink);r(27,24,2,2,O);r(37,24,2,2,O);
  r(32,23,2,5,skinD);r(30,27,7,2,ink);
  r(25,29,4,4,ink);r(37,29,4,4,ink);r(29,30,8,5,ink);r(31,35,4,3,ink);
  r(30,31,5,1,skinD);r(33,34,2,2,light);
  r(19,13,27,5,O);r(21,9,23,6,ink);r(25,3,16,8,O);r(27,2,12,2,ink);r(29,4,8,6,"#45404a");
  r(41,5,3,11,O);r(44,8,3,7,ink);r(47,10,5,3,O);r(50,12,3,4,O);
  r(21,14,23,2,metal);r(24,14,7,1,light);
  // Wooden ceremonial tablet held in front; unchanged person across every rarity.
  poly(O,[[37,55],[38,38],[44,32],[48,34],[43,54]]);
  poly("#ae8455",[[39,53],[40,39],[45,34],[46,35],[42,52]]);
  r(40,41,2,9,"#e6c28c");r(37,47,6,4,skin);r(38,47,4,2,skinL);
  r(20,49,7,5,skin);r(21,49,5,2,skinL);
  // Plum-shaped clasp differentiates scholarship from the teacher boss.
  r(30,47,6,3,light);r(32,45,2,7,light);r(32,47,2,3,metal);
  if(tier===4){
   const rainbow=["#f7b1c2","#ffc67e","#f9f098","#84efd1","#87c7ff","#d0a9ff"];
   for(let i=0;i<6;i++){r(5+i*9,1,5,1,rainbow[i]);r(5+i*9,62,5,1,rainbow[i]);r(10+i*8,57,3,1,rainbow[i])}
  }
 }
 return {defs,clean,mergeMemory,record,count,earned,candidates,deck,draw};
})();
