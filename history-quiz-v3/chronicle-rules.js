"use strict";
/* Chronicle development 0.2.0. Pure learning rules, no network or identity. */
(function(){
 const normalize=s=>String(s??"").normalize("NFKC").trim().replace(/[\s『』「」]/g,"").toLowerCase();
 const answers=q=>[q.answer,...q.aliases].map(normalize);
 const correct=(q,value)=>answers(q).includes(normalize(value));
 function shuffle(items,random=Math.random){
  const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;
 }
 function deck(lesson){return shuffle(lesson.questions.map(q=>q.id))}
 function choices(q,all,count){
  const used=new Set(answers(q)),near=[],far=[];
  for(const c of shuffle(all)){
   if(c.category!==q.category||c.id===q.id||answers(c).some(a=>used.has(a))||q.prompt.includes(c.answer))continue;
   answers(c).forEach(a=>used.add(a));(Math.abs(c.number-q.number)<=2?near:far).push(c.answer);
  }
  const options=[q.answer,...near,...far].slice(0,count);
  return options.length===count?shuffle(options):null;
 }
 function review(data,progress,now=Date.now()){
  return data.lessons.flatMap(l=>progress.review(l.number,now).map(r=>({...r,question:data.byId[r.id]})).filter(r=>r.question))
    .sort((a,b)=>Number(b.wrong>0&&b.streak<2)-Number(a.wrong>0&&a.streak<2)||a.due-b.due);
 }
 function passed(right,total){return total>0&&right/total>=.8}
 const api={normalize,correct,shuffle,deck,choices,review,passed};
 if(typeof module==="object"&&module.exports)module.exports=api;else window.ChronicleRules=api;
})();
