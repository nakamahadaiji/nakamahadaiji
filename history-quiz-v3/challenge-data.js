"use strict";
// The public challenge catalog contains only teacher-authored questions, not student data.
((root,factory)=>{const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.TeacherChallenge=api})(typeof window!=="undefined"?window:globalThis,()=>{
 const MAX_QUESTIONS=15, trim=v=>typeof v==="string"?v.trim():"";
 const idOk=v=>typeof v==="string"&&/^[a-zA-Z0-9_-]{1,64}$/.test(v);
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const text=(v,max)=>{const s=trim(v);return s&&s.length<=max?s:null};
 function teacherName(v){const s=trim(v);return s.endsWith("先生")?s:s+"先生"}
 function validate(raw){
  const errors=[],teacher=text(raw?.teacher,40),title=trim(raw?.title);
  if(!idOk(raw?.id))errors.push("管理IDが不正です。");
  if(!teacher)errors.push("先生名を40文字以内で入力してください。");
  if(title.length>80)errors.push("テーマは80文字以内にしてください。");
  if(typeof raw?.enabled!=="boolean")errors.push("公開設定が不正です。");
  if(!Number.isInteger(raw?.revision)||raw.revision<1)errors.push("更新番号が不正です。");
  const arr=Array.isArray(raw?.questions)?raw.questions:[];
  if(arr.length<1||arr.length>MAX_QUESTIONS)errors.push("問題数は1〜"+MAX_QUESTIONS+"問にしてください。");
  const questions=arr.map((q,i)=>{
   const n=i+1,question=text(q?.question,500),explanation=trim(q?.explanation);
   const choices=Array.isArray(q?.choices)?q.choices.map(trim):[];
   const kept=choices.map((value,index)=>({value,index})).filter(x=>x.value);
   const correct=kept.findIndex(x=>x.index===q?.correct);
   if(!question)errors.push(n+"問目：問題文を500文字以内で入力してください。");
   if(choices.length>4||kept.length<2||kept.some(x=>x.value.length>200))errors.push(n+"問目：選択肢を2〜4個、各200文字以内で入力してください。");
   if(new Set(kept.map(x=>x.value)).size!==kept.length)errors.push(n+"問目：同じ選択肢が重複しています。");
   if(!Number.isInteger(q?.correct)||correct<0)errors.push(n+"問目：正解の選択肢を指定してください。");
   if(explanation.length>500)errors.push(n+"問目：解説は500文字以内にしてください。");
   return {question:question||"",choices:kept.map(x=>x.value),correct,explanation};
  });
  return {ok:errors.length===0,errors,deck:{id:raw?.id,revision:raw?.revision,teacher:teacher||"",title,enabled:raw?.enabled,questions}};
 }
 function catalog(raw){
  if(raw?.version!==1||!Array.isArray(raw.challenges))throw Error("公開データの形式が不正です。");
  const seen=new Set(),decks=[],invalid=[];
  for(const d of raw.challenges){const v=validate(d);if(!v.ok||seen.has(d?.id)){invalid.push(d?.id||"不明");continue}seen.add(d.id);decks.push(v.deck)}
  return {decks,invalid};
 }
 function shuffle(xs,random=Math.random){const a=xs.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 function round(deck,random=Math.random){return shuffle(deck.questions,random).map(q=>({question:q.question,explanation:q.explanation,options:shuffle(q.choices.map((value,i)=>({value,correct:i===q.correct})),random)}))}
 function grade(answers,total){const correct=answers.filter(a=>a.correct).length,percent=Math.round(100*correct/Math.max(1,total));return {correct,total,percent,clear:correct*100>=80*total,perfect:correct===total}}
 // TSV paste: question, correct answer, up to 3 distractors, optional explanation.
 function fromTSV(raw){
  const lines=String(raw||"").trim().split(/\r?\n/).filter(s=>s.trim());
  if(lines.length&&/^問題(?:文)?\t(?:正解|正答)\t/.test(lines[0]))lines.shift();
  if(!lines.length||lines.length>MAX_QUESTIONS)throw Error("1〜"+MAX_QUESTIONS+"問分を貼り付けてください。");
  return lines.map((line,i)=>{
   const a=line.split("\t").map(s=>s.trim());
   if(a.length<3||a.length>6||!a[0]||!a[1]||!a.slice(2,5).some(Boolean))throw Error((i+1)+"行目：問題・正解・誤答を確認してください。");
   return {question:a[0],choices:[a[1],a[2]||"",a[3]||"",a[4]||""],correct:0,explanation:a[5]||""};
  })
 }
 return {MAX_QUESTIONS,esc,teacherName,validate,catalog,shuffle,round,grade,fromTSV};
});
