"use strict";
/* Register classroom handouts under their actual era once the source has been checked.
   Number is a permanent identifier, not the primary display title. */
(()=>{
 const groups=[
  {id:"ancient",title:"原始・古代",eras:[
   {id:"prehistoric",title:"原始・古墳時代",subtitle:"旧石器・縄文・弥生・古墳",prints:[]},
   {id:"asuka-nara",title:"飛鳥・奈良時代",prints:[]},
   {id:"heian",title:"平安時代",prints:[]}
  ]},
  {id:"medieval",title:"中世",eras:[
   {id:"kamakura",title:"鎌倉時代",prints:[]},
   {id:"muromachi",title:"南北朝・室町・戦国",prints:[]}
  ]},
  {id:"early-modern",title:"近世",eras:[
   {id:"momoyama",title:"安土桃山時代",prints:[]},
   {id:"edo",title:"江戸時代",prints:[]}
  ]},
  {id:"modern",title:"近代・現代",eras:[
   {id:"meiji",title:"明治時代",prints:[]},
   {id:"taisho-showa",title:"大正・昭和戦前",prints:[]},
   {id:"postwar",title:"戦後・現代",prints:[]}
  ]}
 ];
 for(const l of (typeof window!=="undefined"?window.ChronicleLessons.lessons:require("./chronicle-trial-lessons.js").lessons)){const era=groups.flatMap(g=>g.eras).find(e=>e.id===l.era);era.prints.push({number:l.number,title:l.title,card:l.card});}
 const MAX=96,printNo=n=>String(n).padStart(2,"0"),byNumber=new Map(),eras=groups.flatMap(g=>g.eras);
 for(const e of eras) for(const p of e.prints){
  if(!Number.isInteger(p.number)||p.number<1||p.number>MAX||byNumber.has(p.number)||typeof p.title!=="string"||!p.title.trim())throw new Error("Invalid chronicle handout: "+p.number);
  byNumber.set(p.number,{...p,era:e.id});
 }
 const slots=Array.from({length:MAX},(_,i)=>{
  const number=i+1,p=byNumber.get(number);
  return Object.freeze({...p,id:"print-"+printNo(number),number,title:p?.title??null,era:p?.era??null,cardId:"chronicle-"+printNo(number),state:p?"draft":"planned"});
 });
 // Sheet content uses text segments and answer segments, not trusted HTML.
 const sampleSheet={title:"旧石器時代",sections:[{title:"旧石器時代の遺跡",paragraphs:[
  ["群馬県にある",{answer:"岩宿遺跡"},"は、日本に旧石器時代が存在したことを示す遺跡である。"],
  ["長野県の野尻湖底遺跡では、",{answer:"ナウマンゾウ"},"の化石と",{answer:"打製石器"},"が発見された。"]
 ],figures:[{
   after:1,file:"araya-stone-tools.jpg",width:960,height:932,
   title:"打製石器の例",caption:"新潟県・荒屋遺跡出土（参考写真）",
   alt:"荒屋遺跡から出土した石器が展示されている写真",
   creator:"Ismoon",sourceTitle:"Wikimedia Commons",source:"https://commons.wikimedia.org/wiki/File:Araya_arch._site._Tools.Tokyo_National_Museum.jpg",
   license:"CC BY-SA 4.0",changes:"縮小版・その他変更なし"
  }]}]};
 const api={groups,eras,slots:Object.freeze(slots),printNo,MAX,sampleSheet};
 if(typeof module==="object"&&module.exports)module.exports=api;
 else window.ChronicleCatalog=api;
})();
