"use strict";
(()=>{
 const C=window.TeacherChallenge,$=s=>document.querySelector(s),esc=C.esc,KEY="anki-tobatsu-v3:teacher-challenge-drafts",A=window.TeacherAdmin;
 const blank=(type="choice")=>({type,question:"",...(type==="truefalse"?{correct:-1}:{choices:["","","",""],choiceCount:4,correct:-1}),...(type==="passage"?{passage:""}:{}),explanation:""});
 function editQuestion(q){const type=C.typeOf(q);if(type==="truefalse")return {...q,type};const choices=[...(q.choices||[])];return {...q,type,choices,choiceCount:choices.length,correct:type==="order"?-1:q.correct}}

 let publicDecks=[],drafts=Object.create(null),current=null,ready=false;
 try{const s=JSON.parse(localStorage.getItem(KEY)||"{}");if(s&&typeof s==="object"&&!Array.isArray(s))drafts=Object.assign(Object.create(null),s)}catch{}
 const status=(s,tone="")=>A.setStatus("challenge",s,tone);
 const draft=()=>current&&drafts[current];
 const fresh=()=>({id:"challenge-"+(crypto.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,9)),baseRevision:0,changed:true,teacher:"",title:"",enabled:true,questions:[blank()]});
 const editable=d=>({...(C.isExam(d)?{authorMode:"exam"}:{}),id:d.id,baseRevision:d.revision,changed:false,teacher:d.teacher,title:d.title,enabled:d.enabled,questions:d.questions.map(editQuestion),...(d.groups?.length?{groups:d.groups.map(g=>({...g}))}:{})});
 const examDraft=d=>d?.authorMode==="exam"&&d.groups?.length===1&&d.questions.every(q=>q.groupId===d.groups[0].id);
 const filled=q=>!!(q.image||q.question?.trim()||q.passage?.trim()||q.explanation?.trim()||q.choices?.some(x=>x.trim())||q.correct>=0);
 function freshExam(){const d=fresh(),id=makeGroup(d);d.authorMode="exam";d.questions=Array.from({length:10},()=>({...blank(),groupId:id}));return d}
 function persist(){try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(Object.entries(drafts).filter(([,d])=>d.changed!==false||d.baseRevision===0))));return true}catch{status("この端末に下書きを保存できません。画面を閉じる前に依頼文をコピーしてください。","error");return false}}
 function dirty(){if(!draft())return;draft().changed=true;const saved=persist();list();$("#draftStatus").textContent="下書き";A.invalidate("challenge");A.update();if(saved)status("未公開の変更があります。")}
 function display(){
  const d=draft();if(!d)return;const exam=examDraft(d);
  $("#displayName").textContent=d.teacher.trim()?C.teacherName(d.teacher)+"からの挑戦":"先生名を入れると挑戦名が表示されます。";
  $("#questionCount").textContent=(exam?"小問 ":"")+d.questions.length+" / "+C.MAX_QUESTIONS+" 問";
  $("#addQuestion").disabled=d.questions.length>=C.MAX_QUESTIONS;$("#addGroup").disabled=d.questions.length>=C.MAX_QUESTIONS;$("#addGroup").hidden=exam;
  $("#addQuestion").textContent=exam?"＋ 小問を追加":"＋ 問題を追加";
  $("#examSetup").hidden=!exam;
  $("#bulkHint").textContent=exam?"小問だけを貼り付けます。共通本文はそのまま残ります。":"Excel・スプレッドシートから1行1問で貼り付け。形式を混ぜて登録できます。";
  if(exam){$("#examQuestionCount").value=String(d.questions.length);$("#examChars").textContent=d.groups[0].passage.length+" / "+C.MAX_PASSAGE+" 字"}
 }
 function list(){
  const ids=[...new Set([...publicDecks.map(d=>d.id),...Object.keys(drafts)])];
  $("#deckSelect").innerHTML=ids.length?ids.map(id=>{const p=publicDecks.find(d=>d.id===id),d=drafts[id]||p;return '<option value="'+esc(id)+'">'+esc(d.teacher?C.teacherName(d.teacher)+"からの挑戦":"名称未設定")+(d.title?"｜"+esc(d.title):"")+(drafts[id]?.pendingDelete?"（削除予定）":drafts[id]&&(drafts[id].changed!==false||drafts[id].baseRevision===0)?"（下書き）":p?.enabled?"（公開中）":"（非公開）")+'</option>'}).join(""):'<option value="">未登録</option>';
  $("#deckSelect").value=current||"";$("#deckSelect").disabled=!ready||!ids.length
 }
 const fmtOptions=t=>Object.entries(C.TYPES).map(([key,name])=>'<option value="'+key+'" '+(key===t?"selected":"")+'>'+name+'</option>').join("");
 const sizeOptions=n=>[2,3,4,5,6].map(v=>'<option value="'+v+'" '+(n===v?"selected":"")+'>'+v+'</option>').join("");
 function choiceRows(q,i){
  const type=C.typeOf(q),order=type==="order",choices=q.choices||[];
  return '<div class="challenge-input-meta"><label>'+(order?"並べる項目数":"選択肢数")+'<select data-size>'+sizeOptions(choices.length)+'</select></label><p>'+(order?"正しい順に、上から入力してください。":"左の○で正解を1つ指定してください。")+'</p></div><div class="challenge-typed-choices">'+choices.map((x,j)=>'<div class="challenge-typed-choice"><label class="challenge-correct-control">'+(order?'<span class="challenge-item-number">'+(j+1)+'</span>':'<input type="radio" name="correct-'+i+'" data-field="correct" value="'+j+'" aria-label="選択肢 '+String.fromCharCode(65+j)+' を正解にする" '+(q.correct===j?"checked":"")+'>')+'</label><label class="challenge-choice-field"><span>'+(order?"項目 "+(j+1):"選択肢 "+String.fromCharCode(65+j))+'</span><input type="text" maxlength="200" data-choice="'+j+'" value="'+esc(x)+'" placeholder="'+(order?"順序 "+(j+1):"選択肢 "+String.fromCharCode(65+j))+'"></label></div>').join("")+'</div>'
 }
 function imageEditor(target,scope){
  const src=C.imageSource(target?.image,window.ANKI_ASSET_BASE||"");
  return '<div class="teacher-image-editor" data-image-scope="'+scope+'">'+(src?'<img class="teacher-image-thumb" src="'+esc(src)+'" alt="登録済み資料画像">':'')+'<div class="teacher-image-controls"><label class="teacher-image-pick"><span>'+(src?"画像を変更":"＋ 画像を追加")+'</span><input type="file" data-image-input accept="image/jpeg,image/png,image/webp" aria-label="'+(src?"画像を変更":"画像を追加")+'"></label>'+(src?'<button type="button" class="teacher-text-btn" data-image-remove>削除</button>':'')+'</div><p class="teacher-image-status" aria-live="polite"></p></div>'
 }
 function imageTarget(editor,d){
  if(editor.dataset.imageScope==="exam")return examDraft(d)?d.groups[0]:null;
  if(editor.dataset.imageScope==="group")return d.groups?.find(g=>g.id===editor.closest("[data-group]")?.dataset.group);
  return d.questions[Number(editor.closest("[data-q]")?.dataset.q)]
 }
 async function compressImage(file){
  if(!file||!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>20*1024*1024)throw Error("JPEG・PNG・WebP（20MB以下）を選択してください。");
  const url=URL.createObjectURL(file);
  try{
   const im=new Image();im.src=url;await im.decode();if(!im.naturalWidth||!im.naturalHeight||im.naturalWidth*im.naturalHeight>65000000)throw Error("画像が大きすぎます。");
   const c=document.createElement("canvas"),ctx=c.getContext("2d");let scale=Math.min(1,1800/Math.max(im.naturalWidth,im.naturalHeight));
   for(let i=0;i<12;i++){
    c.width=Math.max(1,Math.round(im.naturalWidth*scale));c.height=Math.max(1,Math.round(im.naturalHeight*scale));ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);
    const formats=[["image/png",1],["image/webp",.88],["image/jpeg",.86],["image/webp",.7],["image/jpeg",.66]];
    for(const [format,quality] of formats){const value=c.toDataURL(format,quality);if(C.isInlineImage(value))return value}
    scale*=.8
   }
   throw Error("画像サイズを小さくして再度お試しください。")
  }finally{URL.revokeObjectURL(url)}
 }
 const editorRoot=$("#challengeEdit");
 editorRoot.addEventListener("change",async e=>{
  if(!e.target.hasAttribute("data-image-input"))return;
  const input=e.target,editor=input.closest(".teacher-image-editor"),file=input.files?.[0],d=draft(),target=d&&imageTarget(editor,d);if(!file||!target)return;
  const note=editor.querySelector(".teacher-image-status");input.disabled=true;note.textContent="画像を準備中…";
  try{const value=await compressImage(file);if(draft()!==d||!editor.isConnected||imageTarget(editor,d)!==target)return;
   const length=C.inlineImageSize(d)-(C.isInlineImage(target.image)?target.image.length:0)+value.length;
   if(length>C.MAX_IMAGE_TOTAL)throw Error("画像の合計サイズが上限です。別の画像を削除するか、小さくしてください。");
   target.image=value;dirty();editor.outerHTML=imageEditor(target,editor.dataset.imageScope)
  }catch(e){if(editor.isConnected){note.textContent=e.message||"画像を読み込めません。";input.disabled=false;input.value=""}}
 });
 editorRoot.addEventListener("click",e=>{
  const b=e.target.closest("[data-image-remove]"),d=draft();if(!b||!d)return;const editor=b.closest(".teacher-image-editor"),target=imageTarget(editor,d);if(!target)return;
  delete target.image;dirty();editor.outerHTML=imageEditor(target,editor.dataset.imageScope)
 });
 function previewImage(value,label){const src=C.imageSource(value,window.ANKI_ASSET_BASE||"");return src?'<figure class="teacher-preview-image"><img src="'+esc(src)+'" alt="'+esc(label)+'"></figure>':''}
 function questionRows(open=-1){
  const d=draft();if(!d)return;const exam=examDraft(d);
  const rows=d.questions.map((q,i)=>{
   const type=C.typeOf(q),tf=type==="truefalse",order=type==="order",small=q.groupId?d.questions.slice(0,i+1).filter(x=>x.groupId===q.groupId).length:0;
   return '<details class="challenge-question-edit" data-q="'+i+'" '+(i===open?"open":"")+'><summary><span>'+(small?'小問 '+small:'第'+(i+1)+'問')+'</span><span class="challenge-question-format">'+esc(C.TYPES[type])+'</span><span class="challenge-question-summary">'+esc(q.question||"問題文を入力")+'</span></summary><div class="challenge-q-fields"><label>問題形式<select data-type>'+fmtOptions(type)+'</select></label>'+
    (type==="passage"?'<label>文章・史料<textarea maxlength="'+C.MAX_PASSAGE+'" rows="5" data-field="passage" placeholder="リード文・史料を入力">'+esc(q.passage||"")+'</textarea></label>'+(i>0&&d.questions.slice(0,i).some(x=>C.typeOf(x)==="passage"&&x.passage)?'<button type="button" class="teacher-text-btn challenge-copy-passage" data-copy-passage>前の文章をコピー</button>':''):'')+
    '<label>'+(tf?"正誤を判定する文章":"問題文・設問")+'<textarea maxlength="500" rows="2" data-field="question" placeholder="'+(tf?"正しいか誤りかを判定する文":order?"例：古いものから順に並べなさい。":"問題文を入力")+'">'+esc(q.question)+'</textarea></label>'+
    imageEditor(q,"question")+
    (tf?'<div class="challenge-tf-edit"><span>正解</span><label><input type="radio" name="correct-'+i+'" data-field="correct" value="0" '+(q.correct===0?"checked":"")+'>○ 正しい</label><label><input type="radio" name="correct-'+i+'" data-field="correct" value="1" '+(q.correct===1?"checked":"")+'>× 誤り</label></div>':choiceRows(q,i))+
    '<label>解説（任意）<textarea maxlength="500" rows="2" data-field="explanation">'+esc(q.explanation)+'</textarea></label><div class="challenge-question-actions">'+(!q.groupId?'<button type="button" class="teacher-btn" data-make-group '+(d.questions.length>=C.MAX_QUESTIONS?"disabled":"")+'>＋ 小問を追加</button>':'')+(exam?'<button type="button" class="teacher-btn" data-move="up" '+(i===0?"disabled":"")+'>↑ 上へ</button><button type="button" class="teacher-btn" data-move="down" '+(i===d.questions.length-1?"disabled":"")+'>↓ 下へ</button>':'')+'<button type="button" class="teacher-btn" data-duplicate="'+i+'" '+(d.questions.length>=C.MAX_QUESTIONS?"disabled":"")+'>複製</button><button type="button" class="teacher-danger" data-remove="'+i+'" '+(d.questions.length<=(exam?2:1)?"disabled":"")+'>削除</button></div></div></details>'
  });
  if(exam){$("#questionEditor").innerHTML=rows.join("");display();return}
  const blocks=[],groups=new Map((d.groups||[]).map(g=>[g.id,g]));let groupNo=0;
  for(let i=0;i<rows.length;i++){const id=d.questions[i].groupId,g=groups.get(id);if(!g){blocks.push(rows[i]);continue}const start=i,parts=[rows[i]];while(i+1<rows.length&&d.questions[i+1].groupId===id){i++;parts.push(rows[i])}blocks.push('<section class="challenge-group-edit" data-group="'+esc(id)+'"><div class="challenge-group-heading"><strong>大問 '+(++groupNo)+'</strong><span>'+parts.length+' 小問</span></div><label class="challenge-group-passage">共通のリード文・史料（任意）<textarea data-group-passage maxlength="'+C.MAX_PASSAGE+'" rows="4" placeholder="この大問の全小問に表示されます">'+esc(g.passage)+'</textarea></label>'+imageEditor(g,"group")+'<div class="challenge-group-rows">'+parts.join("")+'</div><button type="button" class="teacher-btn challenge-group-add" data-add-small '+(d.questions.length>=C.MAX_QUESTIONS?"disabled":"")+'>＋ 小問を追加</button></section>')}
  $("#questionEditor").innerHTML=blocks.join("");
  display()
 }
 function show(id){
  current=id;try{localStorage.setItem(KEY+":selected",current||"")}catch{}const p=publicDecks.find(d=>d.id===id);
  if(id&&!drafts[id]&&p)drafts[id]=editable(p);
  if(p&&drafts[id]&&drafts[id].baseRevision!==p.revision){
   const check=C.validate({...drafts[id],revision:p.revision});
   if(!drafts[id].pendingDelete&&check.ok&&JSON.stringify(check.deck)===JSON.stringify(p)){drafts[id]=editable(p);persist()}
  }
  const d=draft();if(d&&!d.authorMode&&p&&C.isExam(p)&&C.isExam(d))d.authorMode="exam";$("#challengeEdit").hidden=!d;$("#challengeEmpty").hidden=!!d;list();A.invalidate("challenge");A.update();if(!d){status("作成形式を選んで問題を登録できます。");return}
  $("#teacherName").value=d.teacher;$("#challengeTheme").value=d.title;$("#challengeEnabled").checked=d.enabled;
  $("#bulkInput").value="";$("#examPassage").value=examDraft(d)?d.groups[0].passage:"";$("#examImage").innerHTML=examDraft(d)?imageEditor(d.groups[0],"exam"):"";$("#draftStatus").textContent=p&&d.changed===false?"公開版":"下書き";$("#deleteDeck").disabled=!p||!!d.pendingDelete;$("#challengeEdit").dataset.delete=String(!!d.pendingDelete);$("#deleteNotice").hidden=!d.pendingDelete;questionRows(0);
  status(d.baseRevision!==(p?.revision||0)?"公開版が更新されています。下書きを取り消してから編集してください。":d.pendingDelete?"削除予定です。公開依頼を送ると生徒画面から消えます。":"この端末に下書きが保存されます。",d.baseRevision!==(p?.revision||0)?"error":"");A.update()
 }
 async function loadPublished(){
  const r=await fetch((window.ANKI_ASSET_BASE||"")+"teacher-challenges.json?check="+Date.now(),{cache:"no-store"});if(!r.ok)throw Error("公開データを取得できません。");
  const c=C.catalog(await r.json());if(c.invalid.length)throw Error("公開データに不正な項目があります。修正が必要です。");
  publicDecks=c.decks;$("#publishedStatus").textContent="公開中 "+publicDecks.filter(d=>d.enabled).length+"件 ／ 登録 "+publicDecks.length+"件";return publicDecks
 }
 function valid(){
  const d=draft();if(!d)return null;
  if(examDraft(d)&&((!d.groups[0].passage.trim()&&!d.groups[0].image)||d.questions.length<2)){status("共通本文または画像を登録し、小問を2問以上設定してください。","error");$("#examPassage").focus();return null}
  const v=C.validate({...d,revision:d.baseRevision+1});
  if(!v.ok){status(v.errors[0]+"（未入力・重複・正解を確認）","error");const m=v.errors[0].match(/^(\d+)問目/);if(m){const row=$('[data-q="'+(Number(m[1])-1)+'"]');if(row){row.open=true;row.scrollIntoView({block:"center",behavior:"smooth"})}}return null}
  return v.deck
 }
 $("#newExamDeck").onclick=()=>{const d=freshExam();drafts[d.id]=d;persist();show(d.id);$("#teacherName").focus()};
 $("#newDeck").onclick=()=>{const d=fresh();drafts[d.id]=d;persist();show(d.id);$("#teacherName").focus()};
 $("#deckSelect").onchange=e=>show(e.target.value);
 $("#teacherName").oninput=e=>{draft().teacher=e.target.value;dirty();display();A.update()};
 $("#challengeTheme").oninput=e=>{draft().title=e.target.value;dirty()};
 $("#challengeEnabled").onchange=e=>{draft().enabled=e.target.checked;dirty()};
 $("#examPassage").oninput=e=>{const d=draft();if(!examDraft(d))return;d.groups[0].passage=e.target.value;dirty();display()};
 $("#examQuestionCount").onchange=e=>{const d=draft();if(!examDraft(d))return;const n=Number(e.target.value),old=d.questions.length;if(!Number.isInteger(n)||n<2||n>C.MAX_QUESTIONS||n===old)return;if(n<old&&d.questions.slice(n).some(filled)&&!confirm("小問 "+(n+1)+"〜"+old+" の入力済みの内容が削除されます。変更しますか？")){e.target.value=String(old);return}if(n<old)d.questions.splice(n);else for(let i=old;i<n;i++)d.questions.push({...blank(),groupId:d.groups[0].id});dirty();questionRows(n>old?old:0)};
 $("#questionEditor").addEventListener("input",e=>{const row=e.target.closest("[data-q]");if(!draft())return;if(e.target.hasAttribute("data-group-passage")){const group=draft().groups?.find(g=>g.id===e.target.closest("[data-group]")?.dataset.group);if(group){group.passage=e.target.value;dirty()}return}if(!row)return;const q=draft().questions[Number(row.dataset.q)];if(e.target.dataset.choice!==undefined)q.choices[Number(e.target.dataset.choice)]=e.target.value;else if(e.target.dataset.field&&e.target.dataset.field!=="correct"){q[e.target.dataset.field]=e.target.value;if(e.target.dataset.field==="question")row.querySelector(".challenge-question-summary").textContent=q.question||"問題文を入力"}else return;dirty()});
 $("#questionEditor").addEventListener("change",e=>{
  const row=e.target.closest("[data-q]");if(!row||!draft())return;const i=Number(row.dataset.q),q=draft().questions[i],type=C.typeOf(q);
  if(e.target.dataset.field==="correct"){q.correct=Number(e.target.value);dirty();return}
  if(e.target.hasAttribute("data-size")){const n=Number(e.target.value);if(!Number.isInteger(n)||n<2||n>6)return;if(n<q.choices.length&&q.choices.slice(n).some(Boolean)&&!confirm("入力済みの項目が削除されます。変更しますか？")){e.target.value=q.choices.length;return}q.choices=Array.from({length:n},(_,j)=>q.choices[j]||"");q.choiceCount=n;if(q.correct>=n)q.correct=-1;dirty();questionRows(i);return}
  if(e.target.hasAttribute("data-type")){const next=e.target.value;if(next===type||!Object.hasOwn(C.TYPES,next))return;const compatible=["choice","passage"].includes(type)&&["choice","passage"].includes(next);if((!compatible&&(q.choices?.some(Boolean)||q.correct>=0)||type==="passage"&&next!=="passage"&&q.passage)&&!confirm("形式に固有の入力内容が失われることがあります。変更しますか？")){e.target.value=type;return}
   const changed=blank(next);if(q.groupId)changed.groupId=q.groupId;changed.question=q.question;changed.explanation=q.explanation;if(q.image)changed.image=q.image;if(compatible){changed.choices=q.choices.slice();changed.choiceCount=q.choices.length;changed.correct=q.correct}if(next==="passage"&&q.passage)changed.passage=q.passage;draft().questions[i]=changed;dirty();questionRows(i)
  }
 });
 function makeGroup(d,passage=""){const id="group-"+(crypto.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7));(d.groups||(d.groups=[])).push({id,passage});return id}
 function cleanupGroups(d){if(d.groups){d.groups=d.groups.filter(g=>d.questions.some(q=>q.groupId===g.id));if(!d.groups.length)delete d.groups}}
 function insertSmall(d,id,i){d.questions.splice(i,0,{...blank(),groupId:id});dirty();questionRows(i);$('[data-q="'+i+'"]')?.scrollIntoView({block:"nearest",behavior:"smooth"})}
 $("#questionEditor").addEventListener("click",e=>{const row=e.target.closest("[data-q]"),d=draft(),b=e.target.closest("button");if(!d||!b)return;
  if(b.hasAttribute("data-add-small")){const id=b.closest("[data-group]")?.dataset.group;if(id&&d.questions.length<C.MAX_QUESTIONS){const i=d.questions.map(q=>q.groupId).lastIndexOf(id)+1;insertSmall(d,id,i)}return}
  if(!row)return;const i=Number(row.dataset.q),q=d.questions[i];
  if(b.hasAttribute("data-make-group")&&!q.groupId&&d.questions.length<C.MAX_QUESTIONS){const isPassage=C.typeOf(q)==="passage",id=makeGroup(d,isPassage?q.passage||"":"");q.groupId=id;if(isPassage){q.type="choice";delete q.passage;if(q.image){d.groups.find(g=>g.id===id).image=q.image;delete q.image}}insertSmall(d,id,i+1);return}
  if(b.dataset.move&&examDraft(d)){const to=i+(b.dataset.move==="up"?-1:1);if(to>=0&&to<d.questions.length){[d.questions[i],d.questions[to]]=[d.questions[to],d.questions[i]];dirty();questionRows(to);$('[data-q="'+to+'"]')?.scrollIntoView({block:"nearest",behavior:"smooth"})}return}
  if(b.hasAttribute("data-remove")&&d.questions.length>(examDraft(d)?2:1)&&confirm("この問題を削除しますか？")){d.questions.splice(i,1);cleanupGroups(d);dirty();questionRows(Math.max(0,i-1))}
  if(b.hasAttribute("data-duplicate")&&d.questions.length<C.MAX_QUESTIONS){if(C.isInlineImage(q.image)&&C.inlineImageSize(d)+q.image.length>C.MAX_IMAGE_TOTAL){status("画像の合計サイズが上限です。","error");return}d.questions.splice(i+1,0,JSON.parse(JSON.stringify(q)));dirty();questionRows(i+1)}
  if(b.hasAttribute("data-copy-passage")){const text=d.questions.slice(0,i).reverse().find(x=>C.typeOf(x)==="passage"&&x.passage)?.passage;if(text&&(!q.passage||confirm("現在の文章を置き換えますか？"))){q.passage=text;dirty();questionRows(i)}}
 });
 $("#addQuestion").onclick=()=>{const d=draft();if(!d||d.questions.length>=C.MAX_QUESTIONS)return;d.questions.push({...blank($("#addQuestionType").value),...(examDraft(d)?{groupId:d.groups[0].id}:{})});dirty();questionRows(d.questions.length-1);$("#questionEditor").lastElementChild.scrollIntoView({block:"nearest",behavior:"smooth"})};
 $("#addGroup").onclick=()=>{const d=draft();if(!d||examDraft(d)||d.questions.length>=C.MAX_QUESTIONS)return;const id=makeGroup(d);insertSmall(d,id,d.questions.length)};
 $("#bulkApply").onclick=()=>{try{
  const d=draft(),exam=examDraft(d),questions=C.fromTSV($("#bulkInput").value);if(exam&&questions.length<2)throw Error("大問形式は小問を2問以上入力してください。");
  if((d.questions.some(filled)||(!exam&&d.groups?.some(g=>g.passage||g.image)))&&!confirm(exam?"現在の小問を貼り付けた内容で置き換えますか？ 共通本文は残ります。":"現在の問題を貼り付けた内容で置き換えますか？"))return;
  const id=exam?d.groups[0].id:null;if(!exam)delete d.groups;
  d.questions=questions.map(q=>{const item=C.typeOf(q)==="choice"&&!q.type?editQuestion({...q,choices:q.choices.filter(Boolean)}):editQuestion(q);return id?{...item,groupId:id}:item});
  dirty();questionRows(0);status(questions.length+"問を入力しました。正解と問題文を確認してください。","success")
 }catch(e){status(e.message,"error")}};
 function preview(){
  const d=draft();if(!d)return;if(d.pendingDelete){A.preview("<h3>先生からの挑戦</h3><p>削除： "+esc(C.teacherName(d.teacher)+"からの挑戦")+"</p>");return}
  const v=valid();if(!v)return;A.preview('<h3>'+esc(C.teacherName(v.teacher)+"からの挑戦")+'</h3>'+(v.title?'<p>'+esc(v.title)+'</p>':'')+'<p>'+(v.enabled?"公開する":"非公開にする")+' ／ '+(C.isExam(v)?'大問1題・小問':'')+v.questions.length+'問'+(C.isExam(v)?'（提出後に一括採点）':'')+'</p>'+C.sourceQuestions(v).map((q,i)=>{
   const type=C.typeOf(q),opts=type==="truefalse"?["正しい","誤り"]:q.choices;
   return '<article><small>'+esc((q.groupId?"小問 "+q.groupIndex+" / "+q.groupTotal+"　｜　":"")+C.TYPES[type])+'</small>'+(q.groupIndex===1&&q.commonPassage?'<div class="challenge-passage"><div>大問の共通文・史料</div><p>'+esc(q.commonPassage)+'</p></div>':'')+(q.groupIndex===1?previewImage(q.commonImage,"大問の資料画像"):"")+(q.passage?'<div class="challenge-passage"><p>'+esc(q.passage)+'</p></div>':'')+'<strong>'+(C.isExam(v)?'小問 '+(i+1):'第'+(i+1)+'問')+'　'+esc(q.question)+'</strong>'+previewImage(q.image,"問題の資料画像")+(type==="order"?'<p class="preview-correct">正しい順序：'+esc(opts.join(" → "))+'</p>':'<ol>'+opts.map((x,j)=>'<li class="'+(q.correct===j?"preview-correct":"")+'">'+esc(x)+(q.correct===j?"（正解）":"")+'</li>').join("")+'</ol>')+(q.explanation?'<p>'+esc(q.explanation)+'</p>':'')+'</article>'
  }).join(""))

 }
 async function prepare(){
  const initial=draft();if(!initial)return null;const id=initial.id,remove=!!initial.pendingDelete, before=JSON.stringify(initial);
  if(!remove&&!valid())return null;
  await loadPublished();
  if(current!==id||!draft()||JSON.stringify(draft())!==before)throw Error("編集内容が変更されました。もう一度作成してください。");
  const d=draft(),p=publicDecks.find(x=>x.id===id),rev=p?.revision||0;
  if(d.baseRevision!==rev){A.update();throw Error("公開版が更新されています。下書きを取り消して最新の内容から編集してください。")}
  if(remove&&!p)throw Error("公開されていない下書きです。下書きを取り消してください。");
  const data=remove?{operation:"delete",id,expectedRevision:rev}:{operation:"upsert",expectedRevision:rev,challenge:valid()};
  if(!remove&&!data.challenge)return null;
  return "【日本史】暗記討伐「先生からの挑戦」を下記の内容で公開してください。history-quiz-v3/teacher-challenges.json の該当IDのみを更新し、他の先生の挑戦は変更しないでください。expectedRevision が現在の更新番号と異なる場合は更新せず確認してください。公開手順に従ってください。"+(C.inlineImageSize(data.challenge)>0?" 添付の画像（data:image/...;base64）はデコードし、history-quiz-v3/challenge-images/ に内容ハッシュ付きの画像ファイルとして登録してください。公開JSONの image は challenge-images/ファイル名 に置換し、問題データと画像を同時コミットしてください。既存画像は削除せず、画像の公開反映も確認してください。":"")+"\n\n"+JSON.stringify(data,null,2)
 }
 $("#deleteDeck").onclick=()=>{const d=draft();if(d&&publicDecks.some(p=>p.id===current)&&confirm("この挑戦を削除しますか？ 公開依頼を送るまでは生徒画面に反映されません。")){d.pendingDelete=true;dirty();show(current)}};
 A.register("challenge",{target:()=>{const d=draft();return "先生からの挑戦"+(d?.teacher.trim()?"｜"+C.teacherName(d.teacher)+"からの挑戦":"")+(d?.pendingDelete?"（削除予定）":"")},canPublish:()=>{const d=draft();return ready&&!!d&&!!(d.changed!==false||d.baseRevision===0)&&d.baseRevision===(publicDecks.find(p=>p.id===d.id)?.revision||0)},needsFile:()=>{const d=draft();return !!d&&!d.pendingDelete&&C.inlineImageSize(d)>0},prepare,preview});
 $("#discardDraft").onclick=()=>{if(!draft()||!confirm("この端末の未公開の変更を取り消しますか？"))return;const id=current;delete drafts[id];persist();show(publicDecks.some(p=>p.id===id)?id:Object.keys(drafts)[0]||publicDecks[0]?.id||null)};
 $("#newDeck").disabled=true;$("#newExamDeck").disabled=true;$("#deckSelect").disabled=true;
 loadPublished().then(()=>{for(const [id,d] of Object.entries(drafts))if(d.pendingDelete&&!publicDecks.some(p=>p.id===id)){delete drafts[id];persist()}ready=true;$("#newDeck").disabled=false;$("#newExamDeck").disabled=false;let last;try{last=localStorage.getItem(KEY+":selected")}catch{}show(last&&(drafts[last]||publicDecks.some(p=>p.id===last))?last:Object.keys(drafts)[0]||publicDecks[0]?.id||null)}).catch(e=>{$("#publishedStatus").textContent=e.message+" 再読み込みしてください。";$("#newDeck").disabled=true;$("#newExamDeck").disabled=true})
})();
