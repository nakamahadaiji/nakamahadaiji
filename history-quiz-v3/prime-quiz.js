"use strict";
// Every question is scoped to a distinct, unambiguous event from the supplied printed cabinet rows.
window.PrimeQuiz=(()=>{
 const mix=items=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const uniq=(a,fn)=>[...new Map(a.map(x=>[fn(x),x])).values()];
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const letters=a=>a.map(i=>String.fromCharCode(65+i)).join(" → ");
 const permutations=a=>a.length===0?[[]]:a.flatMap((x,i)=>permutations(a.filter((_,j)=>i!==j)).map(p=>[x,...p]));
 const star=difficulty=>({easy:3,normal:2,hard:1}[difficulty]||1);
 const eventChoices=(d,difficulty,data)=>{
  const safe=d.events.filter(e=>data.filter(x=>x.events.includes(e)).length===1);
  const preferred=safe.filter(e=>d.priority.includes(e));
  const values=difficulty==="easy"&&preferred.length?preferred:safe;
  if(!values.length)throw Error("No unambiguous printed event for "+d.id);
  return mix(values);
 };
 const labelFor=t=>({name:"この出来事に対応する内閣は？",feature:"この内閣に対応する出来事は？",order:"内閣を古い順に並べると？",eventOrder:"出来事を、対応する内閣の古い順に並べると？"})[t];
 function make(d,t,difficulty,data,settings={}){
  const eligible=data.filter(x=>x.stars>=star(difficulty)&&x.id!==d.id);
  const rest=(settings.source?.length?settings.source:eligible).filter(x=>x.id!==d.id&&x.stars>=star(difficulty));
  const near=mix(rest).sort((a,b)=>Math.abs(a.order-d.order)-Math.abs(b.order-d.order));
  const candidates=difficulty==="easy"?mix(rest):[...mix(near.slice(0,Math.max(12,Math.ceil(rest.length*.25)))),...mix(rest)];
  // Small temporary quests may need alternatives from other eligible printed rows.
  const others=uniq([...candidates,...mix(eligible)],x=>x.id);
  if(t==="order"||t==="eventOrder"){
   const count=difficulty==="easy"?3:4;
   const rows=[d,...others.slice(0,count-1)];
   if(rows.length!==count)throw Error("Not enough printed cabinets for ordering");
   const items=mix(rows).map(row=>({id:row.id,text:t==="order"?row.name:pick(eventChoices(row,difficulty,data)),order:row.order,reading:t==="order"?row.reading:"",name:row.name}));
   const correct=items.map((x,i)=>i).sort((a,b)=>items[a].order-items[b].order);
   const answer=letters(correct);
   const keys=[answer,...mix(permutations(correct).map(letters).filter(x=>x!==answer)).slice(0,3)];
   const prompt=items.map((x,i)=>String.fromCharCode(65+i)+". "+x.text).join(" ／ ");
   const context=correct.map(i=>String.fromCharCode(65+i)+". "+(t==="eventOrder"?items[i].name+"（"+items[i].text+"）":items[i].name)).join(" → ");
   return {d,t,label:labelFor(t),prompt,answer,orderItems:items,context,opts:mix(keys.map(text=>({text,correct:text===answer})))};
  }
  const e=pick(eventChoices(d,difficulty,data)),name=t==="name",answer=name?d.name:e;
  const falseValues=[];
  const seen=new Set([answer]);
  for(const row of others){
   if(row.name===d.name)continue;
   const value=name?row.name:eventChoices(row,difficulty,data).find(v=>!d.events.includes(v)&&!seen.has(v));
   if(!value||seen.has(value)||name&&row.events.includes(e))continue;
   seen.add(value);falseValues.push({text:value,reading:name?row.reading:"",id:row.id,correct:false});
   if(falseValues.length===3)break;
  }
  if(falseValues.length!==3)throw Error("Not enough distinct printed answers");
  return {d,t:name?"name":"feature",label:labelFor(name?"name":"feature"),prompt:name?e:d.name,answer,context:d.name+" ／ "+e,opts:mix([{text:answer,reading:name?d.reading:"",id:d.id,correct:true},...falseValues])};
 }
 // Validate stored questions against the corrected source before reusing them in a save or worksheet.
 const owner=(value,t,data)=>{const a=data.filter(x=>t==="name"?x.name===value:x.events.includes(value));return a.length===1?a[0]:null};
 function validSpec(d,t,spec,data){
  if(!d||!spec||spec.label!==labelFor(t))return false;
  if(t==="name")return spec.answer===d.name&&owner(spec.prompt,"event",data)?.id===d.id;
  if(t==="feature")return spec.prompt===d.name&&owner(spec.answer,"event",data)?.id===d.id;
  if(t!=="order"&&t!=="eventOrder"||typeof spec.prompt!=="string")return false;
  const parts=spec.prompt.split(" ／ ");
  if(![3,4].includes(parts.length))return false;
  const rows=parts.map((p,i)=>p.startsWith(String.fromCharCode(65+i)+". ")?owner(p.slice(3),t==="order"?"name":"event",data):null);
  if(rows.some(r=>!r)||new Set(rows.map(r=>r.id)).size!==rows.length||!rows.some(r=>r.id===d.id))return false;
  return spec.answer===letters(rows.map((x,i)=>i).sort((a,b)=>rows[a].order-rows[b].order));
 }
 function validQuestion(q,data){
  const d=data.find(x=>x.id===q?.d?.id);
  if(!validSpec(d,q?.t,q,data)||!Array.isArray(q.opts)||q.opts.length!==4||new Set(q.opts.map(x=>x.text)).size!==4||q.opts.some(x=>!!x.correct!==(x.text===q.answer))||q.opts.filter(x=>x.correct).length!==1)return false;
  if(q.t==="name"||q.t==="feature")return q.opts.every(x=>{const r=owner(x.text,q.t==="name"?"name":"event",data);return r&&r.id===x.id&&x.correct===(r.id===d.id)});
  const parts=q.prompt.split(" ／ ");
  if(!Array.isArray(q.orderItems)||q.orderItems.length!==parts.length)return false;
  const ids=q.orderItems.map((x,i)=>{
    const r=owner(x.text,q.t==="order"?"name":"event",data);
    return r&&r.id===x.id&&r.order===x.order&&r.name===x.name&&parts[i]===String.fromCharCode(65+i)+". "+x.text?r.id:null;
  });
  if(ids.some(x=>x===null))return false;
  const allowed=new Set(permutations(parts.map((_,i)=>i)).map(letters));
  return q.opts.every(x=>allowed.has(x.text));
 }
 const snapshot=q=>({label:q.label,prompt:q.prompt,answer:q.answer,context:q.context});
 return {make,snapshot,validSpec,validQuestion};
})();
