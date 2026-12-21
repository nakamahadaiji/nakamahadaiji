"use strict";
// Original teacher-authored quizzes. Legacy choice-only catalog and drafts remain valid.
((root,factory)=>{const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.TeacherChallenge=api})(typeof window!=="undefined"?window:globalThis,()=>{
 const MAX_QUESTIONS=15,MAX_CHOICES=6,MAX_PASSAGE=3000,trim=v=>typeof v==="string"?v.trim():"";
 const MAX_IMAGE=260000,MAX_IMAGE_TOTAL=1500000;
 const isInlineImage=v=>typeof v==="string"&&v.length<=MAX_IMAGE&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
 const isImage=v=>isInlineImage(v)||typeof v==="string"&&/^challenge-images\/[A-Za-z0-9_-]{1,120}\.(?:jpg|jpeg|png|webp)$/.test(v);
 const imageSource=(v,assetBase="")=>isImage(v)?(isInlineImage(v)?v:assetBase+v):"";
 const inlineImageSize=deck=>[...(deck?.groups||[]),...(deck?.questions||[])].reduce((n,q)=>n+(isInlineImage(q?.image)?q.image.length:0),0);
 const TYPES={choice:"選択問題",passage:"文章問題",order:"並び替え",truefalse:"正誤問題"};
 const typeOf=q=>q?.type||"choice";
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
  const groupRows=raw?.groups===undefined?[]:raw.groups;
  const groups=[],groupIds=new Set();let imageTotal=0;
  const imageField=(v,err)=>{if(v===undefined||v==="")return {};if(!isImage(v)){err("画像の形式またはサイズが不正です。");return {}}if(isInlineImage(v))imageTotal+=v.length;return {image:v}};
  if(!Array.isArray(groupRows)||groupRows.length>MAX_QUESTIONS)errors.push("大問の設定が不正です。");
  else for(const g of groupRows){if(!idOk(g?.id)||groupIds.has(g.id)||typeof g.passage!=="string"||g.passage.trim().length>MAX_PASSAGE){errors.push("大問の共通文が不正です。");continue}groupIds.add(g.id);groups.push({id:g.id,passage:g.passage.trim(),...imageField(g.image,e=>errors.push("大問："+e))})}
  const visited=new Set();let lastGroup="";
  for(const [i,q] of arr.entries()){const id=q?.groupId||"";if(q?.groupId!==undefined&&(!idOk(id)||!groupIds.has(id)))errors.push((i+1)+"問目：大問の参照が不正です。");if(id&&id!==lastGroup){if(visited.has(id))errors.push((i+1)+"問目：同じ大問の小問は連続させてください。");visited.add(id)}lastGroup=id}
  if(groups.some(g=>!visited.has(g.id)))errors.push("小問のない大問があります。");
  const questions=arr.map((q,i)=>{
   const n=i+1,err=s=>errors.push(n+"問目："+s),type=typeOf(q),question=text(q?.question,500),explanation=trim(q?.explanation);
   if(!Object.hasOwn(TYPES,type))err("問題形式が不正です。");
   if(!question)err("問題文を500文字以内で入力してください。");
   if(explanation.length>500)err("解説は500文字以内にしてください。");
   const base={question:question||"",explanation},group={...(q?.groupId?{groupId:q.groupId}:{}),...imageField(q?.image,err)};
   if(type==="truefalse"){
    if(![0,1].includes(q.correct))err("正しい・誤りのどちらかを正解に指定してください。");
    return {type,question:base.question,correct:q.correct,explanation,...group};
   }
   const values=Array.isArray(q?.choices)?q.choices.map(trim):[],kept=values.map((value,index)=>({value,index})).filter(x=>x.value);
   if(values.length>MAX_CHOICES||kept.length<2||kept.some(x=>x.value.length>200))err((type==="order"?"並べる項目":"選択肢")+"を2〜6個、各200文字以内で入力してください。");
   if(new Set(kept.map(x=>x.value)).size!==kept.length)err("同じ項目が重複しています。");
   const choices=kept.map(x=>x.value);
   if(Number.isInteger(q?.choiceCount)&&(q.choiceCount!==values.length||q.choiceCount!==choices.length))err("指定した数の項目をすべて入力してください。");
   if(type==="order")return {type,question:base.question,choices,explanation,...group};
   const correct=kept.findIndex(x=>x.index===q?.correct);
   if(!Number.isInteger(q?.correct)||correct<0)err("正解の選択肢を指定してください。");
   if(type==="passage"){const passage=text(q.passage,MAX_PASSAGE);if(!passage&&!group.image)err("文章・史料または画像を入力してください。");if(typeof q.passage==="string"&&q.passage.trim().length>MAX_PASSAGE)err("文章・史料は"+MAX_PASSAGE+"文字以内にしてください。");return {type,question:base.question,passage:passage||"",choices,correct,explanation,...group}}
   // Preserve the legacy representation for normal selection questions.
   return {question:base.question,choices,correct,explanation,...group};
  });
  if(imageTotal>MAX_IMAGE_TOTAL)errors.push("画像の合計サイズが大きすぎます。画像を減らすか、より小さな画像にしてください。");
  return {ok:errors.length===0,errors,deck:{id:raw?.id,revision:raw?.revision,teacher:teacher||"",title,enabled:raw?.enabled,questions,...(groups.length?{groups}:{})}};
 }
 function catalog(raw){
  if(raw?.version!==1||!Array.isArray(raw.challenges))throw Error("公開データの形式が不正です。");
  const seen=new Set(),decks=[],invalid=[];
  for(const d of raw.challenges){const v=validate(d);if(!v.ok||seen.has(d?.id)){invalid.push(d?.id||"不明");continue}seen.add(d.id);decks.push(v.deck)}
  return {decks,invalid};
 }
 function shuffle(xs,random=Math.random){const a=xs.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 function questionOptions(q){
  const type=typeOf(q);
  if(type==="truefalse")return ["正しい","誤り"].map((value,i)=>({value,correct:i===q.correct}));
  if(type==="order")return q.choices.map((value,rank)=>({value,rank}));
  return q.choices.map((value,i)=>({value,correct:i===q.correct}));
 }
 function sourceQuestions(deck){
  const groups=new Map((deck.groups||[]).map(g=>[g.id,g])),counts=new Map(),positions=new Map();
  for(const q of deck.questions)if(q.groupId)counts.set(q.groupId,(counts.get(q.groupId)||0)+1);
  return deck.questions.map(q=>{if(!q.groupId)return q;const n=(positions.get(q.groupId)||0)+1;positions.set(q.groupId,n);return {...q,groupIndex:n,groupTotal:counts.get(q.groupId),commonPassage:groups.get(q.groupId)?.passage||"",...(groups.get(q.groupId)?.image?{commonImage:groups.get(q.groupId).image}:{})}})
 }
 // One common text with multiple small questions is a single exam paper.
 function isExam(deck){return !!(deck?.groups?.length===1&&(deck.groups[0].passage.trim()||isImage(deck.groups[0].image))&&deck.questions.length>1&&deck.questions.every(q=>q.groupId===deck.groups[0].id))}
 function groupMeta(q){return q.groupId?{groupId:q.groupId,groupIndex:q.groupIndex,groupTotal:q.groupTotal,commonPassage:q.commonPassage,...(q.commonImage?{commonImage:q.commonImage}:{})}:{}}
 function roundQuestion(q,random=Math.random){
  const type=typeOf(q),base={question:q.question,explanation:q.explanation,...(q.image?{image:q.image}:{})};
  let options=questionOptions(q);if(type!=="truefalse")options=shuffle(options,random);
  if(type==="order"&&options.every((o,i)=>o.rank===i))options.push(options.shift());
  return {...(type!=="choice"?{type}:{}),...base,...(type==="passage"?{passage:q.passage}:{}),...groupMeta(q),options};
 }
 function round(deck,random=Math.random){
  const blocks=[];for(const q of sourceQuestions(deck)){const prev=blocks.at(-1);if(q.groupId&&prev?.[0].groupId===q.groupId)prev.push(q);else blocks.push([q])}
  return shuffle(blocks,random).flatMap(block=>block.map(q=>roundQuestion(q,random)))
 }
 function validGroupRound(round){for(let i=0;i<round.length;i++){const q=round[i];if(!q.groupId)continue;if(q.groupIndex!==1||!Number.isInteger(q.groupTotal)||q.groupTotal<1||i+q.groupTotal>round.length)return false;for(let j=0;j<q.groupTotal;j++){const r=round[i+j];if(r.groupId!==q.groupId||r.groupIndex!==j+1||r.groupTotal!==q.groupTotal)return false}i+=q.groupTotal-1}return true}

 function matchRound(source,r){
  if(JSON.stringify(groupMeta(source))!==JSON.stringify(groupMeta(r))||typeOf(source)!==typeOf(r)||source.question!==r.question||source.explanation!==r.explanation||(source.image||"")!==(r.image||"")||(source.passage||"")!==(r.passage||"")||!Array.isArray(r.options))return false;
  const options=questionOptions(source);
  return options.length===r.options.length&&new Set(r.options.map(o=>o?.value)).size===options.length&&r.options.every(o=>options.some(e=>o?.value===e.value&&(typeOf(source)==="order"?o.rank===e.rank:o.correct===e.correct)));
 }
 function validOrder(q,ids,complete=true){return Array.isArray(ids)&&ids.length<=(q.options?.length||0)&&(!complete||ids.length===q.options.length)&&new Set(ids).size===ids.length&&ids.every(i=>Number.isInteger(i)&&!!q.options[i])}
 function answer(q,selected){
  if(typeOf(q)==="order"){if(!validOrder(q,selected))return null;return {selected:selected.slice(),correct:selected.every((id,i)=>q.options[id].rank===i)}}
  return Number.isInteger(selected)&&q.options[selected]?{selected,correct:q.options[selected].correct===true}:null;
 }
 function correctText(q){return typeOf(q)==="order"?q.options.slice().sort((a,b)=>a.rank-b.rank).map(o=>o.value).join(" → "):q.options.find(o=>o.correct)?.value||""}
 function answerText(q,a){return typeOf(q)==="order"?(a?.selected||[]).map(i=>q.options[i]?.value||"").join(" → "):q.options[a?.selected]?.value||""}
 function grade(answers,total){const correct=answers.filter(a=>a.correct).length,percent=Math.round(100*correct/Math.max(1,total));return {correct,total,percent,clear:correct*100>=80*total,perfect:correct===total}}
 // Mixed typed TSV and legacy question / correct / distractors / explanation.
 function fromTSV(raw){
  const lines=String(raw||"").replace(/^\uFEFF/,"").split(/\r?\n/).filter(s=>s.trim());
  if(lines.length&&/^(?:問題(?:文)?\t(?:正解|正答)\t|(?:形式|問題形式)\t)/.test(lines[0]))lines.shift();
  if(!lines.length||lines.length>MAX_QUESTIONS)throw Error("1〜"+MAX_QUESTIONS+"問分を貼り付けてください。");
  return lines.map((line,i)=>{
   const a=line.split("\t").map(s=>s.trim()),err=s=>{throw Error((i+1)+"行目："+s)},fmt=a[0],tf=/^(?:正誤|正誤問題)$/.test(fmt),order=fmt.match(/^並び替え([2-6])?$/),passage=fmt.match(/^文章([2-6])択$/),choice=fmt.match(/^([2-6])択$/);
   if(tf){const correct=/^(?:○|◯|〇|正|正しい)$/.test(a[2])?0:/^(?:×|✕|誤|誤り)$/.test(a[2])?1:-1;if(!a[1]||correct<0||a.length>4)err("正誤・問題文・○または×・解説（任意）の順で入力してください。");return {type:"truefalse",question:a[1],correct,explanation:a[3]||""}}
   if(order){const count=order[1]?Number(order[1]):a.length-2,values=a.slice(2,2+count);if(!a[1]||count<2||count>6||values.length!==count||values.some(x=>!x)||a.length>3+count)err("並び替えの項目を正しい順に2〜6個入力してください。");return {type:"order",question:a[1],choices:values,explanation:order[1]?a[2+count]||"":""}}
   if(passage||choice){const type=passage?"passage":"choice",count=Number((passage||choice)[1]),offset=passage?3:2,values=a.slice(offset,offset+count);if(!a[offset-1]||passage&&!a[1]||values.length!==count||values.some(x=>!x)||a.length>offset+count+1)err("問題文と指定した数の選択肢を入力してください。");return {type,question:a[offset-1],...(passage?{passage:a[1]}:{}),choices:values,correct:0,explanation:a[offset+count]||""}}
   if(a.length<3||a.length>6||!a[0]||!a[1]||!a.slice(2,5).some(Boolean))err("問題・正解・誤答を確認してください。");
   return {question:a[0],choices:[a[1],a[2]||"",a[3]||"",a[4]||""],correct:0,explanation:a[5]||""};
  })
 }
 return {MAX_QUESTIONS,MAX_CHOICES,MAX_PASSAGE,MAX_IMAGE,MAX_IMAGE_TOTAL,isImage,isInlineImage,imageSource,inlineImageSize,TYPES,typeOf,esc,teacherName,validate,catalog,shuffle,sourceQuestions,isExam,round,validGroupRound,matchRound,validOrder,answer,correctText,answerText,grade,fromTSV};
});
