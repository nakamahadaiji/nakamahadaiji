"use strict";
// Independent per-edition review records and original scholar pixel art.
window.Review=(()=>{
 const types=["name","pref","period","feature","reading","order","eventOrder","map"];
 const WAIT=7*24*60*60*1000;
 const stamp=t=>Number.isFinite(t)&&t>0&&t<8640000000000000-32400000?t:0;
 const ranks=[["bronze","銅",.10,"学問の門弟"],["silver","銀",.25,"記憶の探究者"],["gold","金",.50,"知識の守護者"],["platinum","白金",.75,"叡智の継承者"],["rainbow","虹",1,"天智学聖"]];
 function defs(edition){
  if(!edition.reviewCharacter)return [];
  return ranks.map(([key,rank,threshold,title],tier)=>({id:"review:"+key,title:tier===4?edition.reviewCharacter.epithet||title:title,rank,threshold,tier,mode:"memory",level:"復習",condition:"定着 "+Math.ceil(edition.total*threshold)+"語",character:edition.reviewCharacter}));
 }
 // A secret variant never adds a sixth rarity; it only appears after both existing goals.
 function secretDef(edition){
  if(!edition.reviewCharacter?.secretTitle)return null;
  return {id:"review:secret",title:edition.reviewCharacter.secretTitle,rank:"虹",tier:5,mode:"memory",level:"秘伝",secret:true,character:edition.reviewCharacter};
 }
 function current(profile,edition=window.ANKI_EDITION){
  const secret=secretDef(edition);
  return (secret&&profile.cards?.[secret.id]?secret:null)||defs(edition).filter(d=>profile.cards?.[d.id]).at(-1)||null;
 }
 function secretRecord(profile,edition){
  const def=secretDef(edition),memory=profile.cards?.["review:rainbow"]?.record,oni=profile.cards?.oni80?.record;
  if(!def||!memory||!oni||memory.edition!==edition.title||oni.edition!==edition.title||
    memory.mode!=="memory"||!memory.full||memory.total!==edition.total||memory.correct!==memory.total||
    oni.mode!=="oni"||!oni.full||oni.total!==edition.total||oni.correct/oni.total<.8)return null;
  return {id:"secret:"+memory.id+":"+oni.id,at:Math.max(memory.at,oni.at),mode:"memory",title:"復習",edition:edition.title,range:"review",score:0,correct:memory.correct,total:memory.total,win:true,full:true};
 }
 // Entries keep the earliest and latest post-error successes for each question pattern.
 // Confirmation requires at least seven elapsed days and review; map-only geography repeats in the same format.
 function cleanEntry(raw){
  const wrong=stamp(raw?.wrong),right={};
  for(const t of types){
   const timestamps=[stamp(raw?.right?.[t]?.first),stamp(raw?.right?.[t]?.last)].filter(x=>x>wrong);
   if(timestamps.length)right[t]={first:Math.min(...timestamps),last:Math.max(...timestamps)};
  }
  const first=stamp(raw?.confirmed?.first),at=stamp(raw?.confirmed?.at);
  const confirmed=first>wrong&&at-first>=WAIT?{first,at}:null;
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
   const old=Object.entries(entry.right).filter(([type,v])=>(type!==t||window.ANKI_EDITION.basic==="geo"&&t==="map")&&at-v.first>=WAIT).map(([,v])=>v.first);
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
  const groups=new Map(),mem=profile.reviewMemory||{};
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
   const d=ordered[0],rec=profile.records[d.id],oldTypes=Object.entries(entry.right).filter(([,v])=>at-v.first>=WAIT).map(([t])=>t);
   const due=!entry.confirmed&&oldTypes.length>0;
   const wrong=rec?.wrong>0&&!rec.mastered;
   // In a due item, a different pattern is picked whenever possible.
   const activeTypes=QuestionPolicy.format(d,"normal",window.ANKI_EDITION);
   const formats=due&&window.ANKI_EDITION.basic!=="geo"?activeTypes.filter(t=>oldTypes.some(old=>old!==t)):wrong&&activeTypes.includes(rec.lastMiss?.t)?[rec.lastMiss.t]:activeTypes;
   out.push({d,priority:due?0:wrong?1:entry.confirmed?3:2,formats,random:Math.random()});
  }
  return out.sort((a,b)=>a.priority-b.priority||a.random-b.random);
 }
 // Count the exact same distinct terms and seven-day eligibility used by the review deck.
 function summary(profile,at=Date.now()){
  const rows=candidates(profile,at);
  return {available:rows.length,due:rows.filter(x=>x.priority===0).length};
 }
 function deck(profile,at=Date.now()){
  return candidates(profile,at).slice(0,10).map(({d,formats})=>({id:d.id,t:formats[Math.floor(Math.random()*formats.length)]}));
 }
 function drawHara(r,poly,tier,metal,light,dark,robe,magic){
  // Original 64px historical-character-inspired sprite; progression changes suit, insignia and aura.
  const O="#18202b",skin="#dfad83",skinL="#f3cda8",hair="#2b2c31",white="#fff6dd";
  if(tier>=1)for(const [x,y] of [[8,14],[54,13],[4,32],[58,31],[13,6],[48,4]]){r(x,y,3,3,magic);if(tier>=3){r(x+1,y-2,1,7,light);r(x-2,y+1,7,1,light)}}
  if(tier>=3){poly(magic,[[4,39],[15,12],[18,38],[31,56],[48,36],[50,12],[61,39],[52,56],[10,56]]);poly(robe,[[9,42],[16,20],[24,44],[32,53],[42,44],[48,20],[55,42],[51,55],[12,55]])}
  if(tier>=4){r(16,4,32,3,metal);r(13,8,38,2,light);r(27,0,10,3,light);r(12,11,2,16,magic);r(50,11,2,16,magic)}
  // Suit silhouette.
  poly(O,[[14,57],[14,36],[22,30],[42,30],[50,36],[50,57],[43,61],[21,61]]);
  r(17,38,30,19,robe);r(22,34,20,25,dark);
  poly(white,[[24,32],[40,32],[36,51],[32,55],[28,51]]);poly(metal,[[28,36],[36,36],[34,40],[36,52],[32,56],[28,52],[30,40]]);
  poly(robe,[[18,37],[25,32],[30,47],[24,50],[18,45]]);poly(robe,[[46,37],[39,32],[34,47],[40,50],[46,45]]);
  r(21,34,2,21,tier>=2?metal:dark);r(41,34,2,21,tier>=2?metal:dark);
  // Face, combed hair, moustache.
  r(21,11,22,4,O);r(18,15,28,17,O);r(22,32,20,3,O);r(21,19,22,12,skin);r(24,15,16,17,skinL);
  r(20,14,24,6,hair);r(21,11,20,4,hair);r(23,12,13,2,"#62616a");r(21,17,4,9,hair);r(40,17,3,9,hair);
  r(26,22,3,2,O);r(35,22,3,2,O);r(31,24,2,3,skin);r(27,27,10,2,hair);r(29,30,6,1,"#8a5649");
  r(28,33,8,2,skin);r(25,58,6,4,O);r(35,58,6,4,O);
  // Document, insignia, academy regalia.
  r(9,43,14,12,O);r(10,44,12,10,tier>=2?light:"#e9ddbe");r(12,46,8,1,dark);r(12,49,8,1,dark);r(18,52,3,2,skin);
  if(tier>=1){r(41,37,4,5,metal);r(42,38,2,2,light)}
  if(tier>=2){r(43,43,9,8,O);r(44,44,7,6,metal);r(46,45,3,3,light)}
  if(tier>=4){r(12,35,6,3,light);r(46,35,6,3,light);for(let i=0;i<4;i++)r(8+i*15,59,3,2,magic)}
  if(tier===5){poly(light,[[28,7],[28,2],[32,0],[36,2],[36,7]]);r(30,4,4,3,metal)}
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
   ["#d8a8ee","#fff9dc","#755297","#693965","#75e8dc"],
   ["#d7a64e","#fff2b8","#433d83","#191d55","#ab84ff"]
  ][Math.max(0,Math.min(5,tier))], [metal,light,dark,robe,magic]=P;
  const O="#171720",ink="#24232d",skin="#e6b172",skinL="#ffdbad",skinD="#b37a58",white="#f5ede1";
  // New editions supply their own art key and artist-authored renderer. Never identify a generic sprite as Michizane.
  if(["ino","hakuseki"].includes(character?.art)&&window.ForestArt){window.ForestArt.scholar(canvas,tier,character,P);return}
  if(character?.art==="hara"){drawHara(r,poly,tier,metal,light,dark,robe,magic);return}
  if(character?.art!=="michizane"){r(24,8,16,15,metal);r(19,23,26,15,dark);r(12,38,40,16,metal);return}
  // Each new form changes the silhouette and regalia, not just the frame color.
  if(tier>=3){
   // Eight-point rising halo behind the courtier.
   for(let i=0;i<8;i++){const x=Math.round(32+25*Math.cos(i*Math.PI/4)),y=Math.round(28+25*Math.sin(i*Math.PI/4));r(x-2,y-2,5,5,dark);r(x-1,y-1,3,3,light)}
   poly(metal,[[7,30],[5,18],[17,26],[10,7],[24,17],[20,26],[24,39]]);
   poly(metal,[[57,30],[59,18],[47,26],[54,7],[40,17],[44,26],[40,39]]);
   poly(light,[[8,21],[18,29],[11,12],[20,19],[17,28]]);
   poly(light,[[56,21],[46,29],[53,12],[44,19],[47,28]]);
  }
  if(tier>=4){
   // Celestial ring with a plum crest, visible around the high-rank head.
   for(let y=4;y<53;y++)for(let x=5;x<59;x++){
    const a=(x-32)**2+(y-28)**2;
    if(a>=23**2&&a<=25**2)r(x,y,1,1,tier===5?magic:light);
   }
   for(const [x,y] of [[5,23],[55,23],[10,46],[50,46]]){
    r(x+2,y,3,7,metal);r(x,y+2,7,3,light);r(x+2,y+2,3,3,magic);
   }
  }
  if(tier===5){
   // Secret form: storm clouds, twin purple lightning and indigo vestments.
   poly("#564783",[[2,16],[8,12],[15,15],[20,12],[20,18],[3,18]]);
   poly("#564783",[[44,13],[50,10],[57,14],[62,12],[62,18],[45,18]]);
   poly(magic,[[7,15],[16,15],[10,27],[16,26],[4,44],[8,31],[4,32]]);
   poly(light,[[56,15],[48,15],[54,26],[48,26],[60,44],[55,31],[60,32]]);
  }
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
  // Scholar's implements evolve from a simple tablet to scroll, book and jeweled ceremonial tablet.
  if(tier===0){
   poly(O,[[37,55],[38,38],[44,32],[48,34],[43,54]]);
   poly("#ae8455",[[39,53],[40,39],[45,34],[46,35],[42,52]]);r(40,41,2,9,"#e6c28c");
  }else if(tier===1){
   poly(O,[[38,32],[48,33],[47,53],[36,52]]);poly("#f5e4b0",[[40,34],[46,35],[45,51],[38,50]]);
   r(39,32,9,2,metal);r(37,51,10,3,metal);for(let y=37;y<49;y+=3)r(41,y,3,1,dark);
  }else if(tier===2){
   // Open, gilt-edged book with pages turned toward the viewer.
   poly(O,[[17,39],[31,42],[33,44],[48,39],[50,51],[33,56],[15,51]]);
   poly("#fff4d8",[[19,41],[31,44],[31,53],[17,49]]);
   poly("#eed9a0",[[34,45],[46,41],[48,49],[34,53]]);
   r(32,45,1,9,metal);for(let y=45;y<50;y+=2){r(21,y,7,1,dark);r(37,y,7,1,dark)}
  }else{
   // Crown ornament, ornamental mantle and an illuminated shaku.
   r(27,5,10,3,metal);r(30,3,4,6,light);r(31,4,2,3,magic);
   poly(light,[[15,41],[21,36],[25,39],[20,49],[13,55],[9,53]]);
   poly(light,[[49,41],[43,36],[39,39],[44,49],[51,55],[55,53]]);
   poly(O,[[31,54],[35,34],[42,27],[47,32],[40,55]]);
   poly(metal,[[34,52],[37,36],[42,30],[44,33],[38,52]]);
   poly(light,[[37,49],[39,38],[42,33],[41,42]]);
   r(40,30,4,4,magic);r(41,31,2,2,light);
  }
  r(37,47,6,4,skin);r(38,47,4,2,skinL);
  r(20,49,7,5,skin);r(21,49,5,2,skinL);
  // Plum-shaped clasp differentiates scholarship from the teacher boss.
  r(30,47,6,3,light);r(32,45,2,7,light);r(32,47,2,3,metal);
  if(tier===4){
   const rainbow=["#f7b1c2","#ffc67e","#f9f098","#84efd1","#87c7ff","#d0a9ff"];
   for(let i=0;i<6;i++){r(5+i*9,1,5,1,rainbow[i]);r(5+i*9,62,5,1,rainbow[i]);r(10+i*8,57,3,1,rainbow[i])}
  }
  if(tier===5){
   // Thunder god's secret regalia: golden crest, floating clouds and luminous purple lightning.
   poly(O,[[22,12],[25,5],[28,7],[32,0],[36,7],[39,5],[42,12]]);
   poly(metal,[[25,11],[27,7],[30,9],[32,3],[34,9],[37,7],[39,11]]);
   r(31,5,2,4,light);r(27,10,10,2,light);
   poly("#332b62",[[2,58],[7,54],[12,55],[16,58],[24,57],[32,60],[40,57],[48,58],[52,55],[58,54],[62,58],[58,62],[6,62]]);
   r(7,59,14,2,magic);r(24,60,16,1,light);r(43,59,13,2,magic);
   poly(light,[[1,21],[8,21],[5,30],[10,29],[1,45],[3,33],[0,34]]);
   poly(magic,[[63,21],[56,21],[59,30],[54,29],[63,45],[61,33],[64,34]]);
   // The last visible flourish is a five-petalled plum in purple and gold.
   for(const [x,y] of [[5,5],[53,5],[4,51],[54,51]]){r(x+2,y,3,7,magic);r(x,y+2,7,3,light);r(x+2,y+2,3,3,"#e8ac59")}
  }
 }
 return {defs,secretDef,current,secretRecord,clean,mergeMemory,record,count,earned,candidates,summary,deck,draw};
})();
