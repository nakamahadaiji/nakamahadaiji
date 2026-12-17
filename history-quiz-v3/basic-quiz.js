"use strict";
// Independent, original questions for the introductory chapters.
// Choices always have one matching answer, including provinces spanning several prefectures.
window.BasicQuiz=(()=>{
 const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const unique=(a,f)=>[...new Map(a.map(x=>[f(x),x])).values()];
 const letters=a=>a.map(i=>String.fromCharCode(65+i)).join(" → ");
 const permutations=a=>a.length? a.flatMap((v,i)=>permutations(a.filter((_,j)=>j!==i)).map(p=>[v,...p])):[[]];
 const overlap=(a,b)=>a.some(v=>b.includes(v));
 const make=(d,t,difficulty,data,source=[])=>{
  const geo=d.id>=2001&&d.id<3000,modern=d.kind==="都道府県",star={easy:3,normal:2,hard:1}[difficulty]||1;
  const preferred=[...mix(source.filter(x=>x.id!==d.id)),...mix(data.filter(x=>x.id!==d.id&&x.stars>=star)),...mix(data.filter(x=>x.id!==d.id))];
  const others=unique(preferred,x=>x.id);
  if(!geo&&t==="order"){
   const rows=[d,...unique(others.filter(x=>x.period!==d.period),x=>x.period).slice(0,difficulty==="easy"?2:3)];
   const orderItems=mix(rows).map(x=>({id:x.id,text:x.period,order:x.order,reading:"",name:x.period}));
   const indices=orderItems.map((_,i)=>i).sort((a,b)=>orderItems[a].order-orderItems[b].order),answer=letters(indices);
   const vals=[answer,...mix(permutations(indices).map(letters).filter(x=>x!==answer)).slice(0,3)];
   return {d,t,label:"時代を古い順に並べると？",prompt:orderItems.map((x,i)=>String.fromCharCode(65+i)+". "+x.text).join(" ／ "),answer,orderItems,context:indices.map(i=>orderItems[i].text).join(" → "),opts:mix(vals.map(text=>({text,correct:text===answer})))};
  }
  let label,prompt,value,valid,reading=false,promptReading;
  if(geo){
   const same=others.filter(x=>x.kind===d.kind);
   if(t==="name"){
    label=modern?"この都道府県庁所在地はどの都道府県？":d.division==="歴史的呼称"?"この地域の歴史的な呼称は？":"この地域に主にあった旧国名は？";
    prompt=modern?d.capital:d.location;value=x=>x.name;reading=true;
    valid=modern?same:same.filter(x=>!overlap(x.prefs,d.prefs));
   }else if(t==="feature"){
    label=modern?"都道府県庁所在地は？":"この旧国・歴史的呼称の主な地域は？";prompt=d.name;
    value=x=>modern?x.capital:x.location;
    valid=modern?same:same.filter(x=>!overlap(x.prefs,d.prefs));
    promptReading=d.reading;
   }else if(t==="period"){
    label=modern?"どの地方にある？（8地方区分）":"現在の主な都道府県の組み合わせは？";prompt=d.name;promptReading=d.reading;
    value=x=>modern?x.region:x.prefecture;
    valid=modern?same:same.filter(x=>!overlap(x.prefs,d.prefs));
   }else{
    label="この名称の読み方は？";prompt=d.name;value=x=>x.reading;valid=same;
   }
  }else{
   if(t==="name"){label="この出来事・特徴に結びつくのは？";prompt=d.note;value=x=>x.name;reading=true;valid=[...others.filter(x=>x.kind===d.kind&&x.period!==d.period),...others.filter(x=>x.period!==d.period)];}
   else if(t==="period"){label="この人物・出来事が主に結びつく時代は？";prompt=d.name+"　"+d.note;value=x=>x.period;promptReading=d.reading;valid=others;}
   else{label="この人物・用語に結びつく出来事は？";prompt=d.name;value=x=>x.note;promptReading=d.reading;valid=[...others.filter(x=>x.kind===d.kind&&x.period!==d.period),...others.filter(x=>x.period!==d.period)];}
  }
  const answer=value(d);const wrong=unique(valid.filter(x=>value(x)&&value(x)!==answer),value).slice(0,3);
  if(wrong.length!==3)throw Error("Not enough distinct choices "+d.name+" "+t);
  return {d,t,label,prompt,answer,promptReading,opts:mix([d,...wrong].map(x=>({text:value(x),reading:reading?x.reading:"",id:x.id,correct:x.id===d.id})))};
 };
 return {make};
})();
