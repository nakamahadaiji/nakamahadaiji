"use strict";
// Independent, original questions for the introductory chapters.
// Geography always uses map selection; historical provinces can have multiple current prefectures.
window.BasicQuiz=(()=>{
 const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const unique=(a,f)=>[...new Map(a.map(x=>[f(x),x])).values()];
 const letters=a=>a.map(i=>String.fromCharCode(65+i)).join(" → ");
 const permutations=a=>a.length? a.flatMap((v,i)=>permutations(a.filter((_,j)=>j!==i)).map(p=>[v,...p])):[[]];
 const make=(d,t,difficulty,data,source=[])=>{
  const geo=d.id>=2001&&d.id<3000,modern=d.kind==="都道府県",star={easy:3,normal:2,hard:1}[difficulty]||1;
  if(geo){
   const modernRows=data.filter(x=>x.kind==="都道府県"),names=modern?[d.name]:d.prefs,targets=modernRows.filter(x=>names.includes(x.name));
   if(targets.length!==names.length)throw Error("Unknown prefecture for "+d.name);
   const required=targets.length,candidates=difficulty==="easy"?mix([...targets,...mix(modernRows.filter(x=>!names.includes(x.name))).slice(0,3)]):modernRows;
   return {d,t:"map",map:true,required,label:modern?"地図でこの都道府県を選ぼう":required===1?"旧国・呼称の主な地域がある都道府県は？":"旧国の主な地域がある都道府県をすべて選ぼう",prompt:d.name,answer:names.join("・"),promptReading:d.reading,opts:candidates.map(x=>({text:x.name,id:x.id,code:x.id-2000,correct:names.includes(x.name)}))};
  }
  const allowed=QuestionPolicy.format(d,difficulty,window.ANKI_EDITION);
  if(!allowed.includes(t))t=mix(allowed)[0];
  const preferred=[...mix(source.filter(x=>x.id!==d.id)),...mix(data.filter(x=>x.id!==d.id&&x.stars>=star)),...mix(data.filter(x=>x.id!==d.id))];
  const others=unique(preferred,x=>x.id);
  if(!geo&&t==="order"){
   const viable=others.filter(x=>x.period!==d.period);
   const ordered=[...viable.filter(x=>!x.name.includes(x.period.replace(/時代$/,""))),...viable];
   const seenPeriods=new Set([d.period]);
   const otherPeriods=ordered.filter(x=>{if(seenPeriods.has(x.period))return false;seenPeriods.add(x.period);return true});
   const rows=[d,...otherPeriods.slice(0,difficulty==="easy"?2:3)];
   const orderItems=mix(rows).map(x=>({id:x.id,text:QuestionPolicy.noYears(x.name).replace(/[（(][）)]/g,""),detail:QuestionPolicy.orderCue(x),order:x.order,reading:x.reading,name:x.period}));
   const indices=orderItems.map((_,i)=>i).sort((a,b)=>orderItems[a].order-orderItems[b].order),answer=letters(indices);
   const vals=[answer,...mix(permutations(indices).map(letters).filter(x=>x!==answer)).slice(0,3)];
   return {d,t,label:"人物・出来事の時代が古い順は？",prompt:orderItems.map((x,i)=>String.fromCharCode(65+i)+". "+x.text).join(" ／ "),answer,orderItems,context:indices.map(i=>orderItems[i].text+"（"+orderItems[i].name+"）").join(" → "),opts:mix(vals.map(text=>({text,correct:text===answer})))};
  }
  let label,prompt,value,valid,reading=false,promptReading,contextCue;
   if(t==="name"){label="この出来事・特徴に結びつくのは？";prompt=QuestionPolicy.note(d);value=x=>x.name;reading=true;valid=[...others.filter(x=>x.kind===d.kind&&x.period!==d.period),...others.filter(x=>x.period!==d.period)];}
   else if(t==="period"){label="この人物・出来事が主に結びつく時代は？";prompt=d.name;contextCue=QuestionPolicy.periodCue(d);value=x=>x.period;promptReading=d.reading;valid=others;}
   else{label="この人物・用語に結びつく出来事は？";prompt=d.name;value=QuestionPolicy.note;promptReading=d.reading;valid=[...others.filter(x=>x.kind===d.kind&&x.period!==d.period),...others.filter(x=>x.period!==d.period)];}
  const answer=value(d);const wrong=unique(valid.filter(x=>value(x)&&value(x)!==answer),value).slice(0,3);
  if(wrong.length!==3)throw Error("Not enough distinct choices "+d.name+" "+t);
  return {d,t,label,prompt,answer,promptReading,contextCue,opts:mix([d,...wrong].map(x=>({text:value(x),reading:reading?x.reading:"",id:x.id,correct:x.id===d.id})))};
 };
 return {make};
})();
