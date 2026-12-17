"use strict";
// Questions and alternatives are made only from the supplied printed cabinet rows.
window.PrimeQuiz=(()=>{
 const mix=items=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const uniq=(a,fn)=>[...new Map(a.map(x=>[fn(x),x])).values()];
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const letters=a=>a.map(i=>String.fromCharCode(65+i)).join(" → ");
 const event=(d,difficulty)=>pick(QuestionPolicy.events(d,difficulty==="easy"));
 const eventChoices=(d,difficulty)=>mix(QuestionPolicy.events(d,difficulty==="easy"));
 const eventFor=(d,difficulty,avoid)=>eventChoices(d,difficulty).find(e=>!avoid.has(QuestionPolicy.eventOrderCue(e)))||event(d,difficulty);
 function make(d,t,difficulty,data,settings={}){
  const allowed=QuestionPolicy.format(d,difficulty,window.ANKI_EDITION);
  if(!allowed.includes(t))t=pick(allowed);
  const star={easy:3,normal:2,hard:1}[difficulty]||1;
  const source=settings.source?.length?settings.source:data.filter(x=>x.stars>=star||x.id===d.id);
  const rest=source.filter(x=>x.id!==d.id);
  const near=mix(rest).sort((a,b)=>Math.abs(a.order-d.order)-Math.abs(b.order-d.order));
  const candidates=difficulty==="easy"?mix(rest):[...mix(near.slice(0,Math.max(12,Math.ceil(rest.length*.25)))),...mix(rest)];
  const others=uniq([...candidates,...mix(data.filter(x=>x.id!==d.id))],x=>x.id);
  if(t==="order"||t==="eventOrder"){
   const count=difficulty==="easy"?3:4;
   const ordered=[...others.filter(x=>source.includes(x)&&x.stars>=2),...others.filter(x=>source.includes(x)&&x.stars<2),...others.filter(x=>!source.includes(x))];
   const person=x=>x.name.replace(/（.*?）/g,"");
   const used=new Set([person(d)]);
   const distinct=ordered.filter(x=>{const k=person(x);if(used.has(k))return false;used.add(k);return true});
   const rows=[d,...(distinct.length>=count-1?distinct:ordered).slice(0,count-1)];
   const occupied=new Set();
   const items=mix(rows).map(row=>{
    const text=t==="order"?row.name:QuestionPolicy.eventOrderCue(eventFor(row,difficulty,occupied));occupied.add(text);
    return {id:row.id,text,order:row.order,reading:t==="order"?row.reading:"",name:row.name};
   });
   const correct=items.map((x,i)=>i).sort((a,b)=>items[a].order-items[b].order);
   const answer=letters(correct),keys=new Set([answer]);
   while(keys.size<4)keys.add(letters(mix(correct)));
   const label=t==="order"?"内閣を古い順に並べると？":"出来事を、対応する内閣の古い順に並べると？";
   const prompt=items.map((x,i)=>String.fromCharCode(65+i)+". "+x.text).join(" ／ ");
   const context=correct.map(i=>String.fromCharCode(65+i)+". "+(t==="eventOrder"?items[i].name+"（"+items[i].text+"）":items[i].name)).join(" → ");
   return {d,t,label,prompt,answer,orderItems:items,context,opts:mix([...keys].map(text=>({text,correct:text===answer})))};
  }
  const e=event(d,difficulty),name=t==="name",answer=name?d.name:e;
  const falseValues=[];
  const seen=new Set([answer]);
  for(const row of others){
   if(row.name===d.name)continue;
   // Avoid alternatives containing an event that is also listed for the target.
   const value=name?row.name:eventChoices(row,difficulty).find(v=>!QuestionPolicy.events(d).includes(v)&&!seen.has(v));
   if(!value||seen.has(value)||name&&QuestionPolicy.events(row).includes(e))continue;
   seen.add(value);falseValues.push({text:value,reading:name?row.reading:"",id:row.id,correct:false});
   if(falseValues.length===3)break;
  }
  if(falseValues.length!==3)throw Error("Not enough distinct printed answers");
  return {d,t:name?"name":"feature",label:name?"この出来事に対応する内閣は？":"この内閣に対応する出来事は？",prompt:name?e:d.name,answer,context:d.name+" ／ "+e,opts:mix([{text:answer,reading:name?d.reading:"",id:d.id,correct:true},...falseValues])};
 }
 const snapshot=q=>({label:q.label,prompt:q.prompt,answer:q.answer,context:q.context,policy:QuestionPolicy.version});
 return {make,snapshot};
})();
