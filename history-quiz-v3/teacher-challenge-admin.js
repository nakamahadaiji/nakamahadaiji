"use strict";
(()=>{
 const C=window.TeacherChallenge,$=s=>document.querySelector(s),esc=C.esc,KEY="anki-tobatsu-v3:teacher-challenge-drafts",A=window.TeacherAdmin;
 const blank=()=>({question:"",choices:["","","",""],correct:0,explanation:""});
 let publicDecks=[],drafts=Object.create(null),current=null,ready=false;
 try{const s=JSON.parse(localStorage.getItem(KEY)||"{}");if(s&&typeof s==="object"&&!Array.isArray(s))drafts=Object.assign(Object.create(null),s)}catch{}
 const status=(s,tone="")=>A.setStatus("challenge",s,tone);
 const draft=()=>current&&drafts[current];
 const fresh=()=>({id:"challenge-"+(crypto.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,9)),baseRevision:0,changed:true,teacher:"",title:"",enabled:true,questions:[blank()]});
 const editable=d=>({id:d.id,baseRevision:d.revision,changed:false,teacher:d.teacher,title:d.title,enabled:d.enabled,questions:d.questions.map(q=>({...q,choices:[...q.choices,...Array(4-q.choices.length).fill("")]}))});
 function persist(){try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(Object.entries(drafts).filter(([,d])=>d.changed!==false||d.baseRevision===0))));return true}catch{status("この端末に下書きを保存できません。画面を閉じる前に依頼文をコピーしてください。","error");return false}}
 function dirty(){if(!draft())return;draft().changed=true;const saved=persist();list();$("#draftStatus").textContent="下書き";A.invalidate("challenge");A.update();if(saved)status("未公開の変更があります。")}
 function display(){const d=draft();if(!d)return;$("#displayName").textContent=d.teacher.trim()?C.teacherName(d.teacher)+"からの挑戦":"先生名を入れると挑戦名が表示されます。";$("#questionCount").textContent=d.questions.length+" / "+C.MAX_QUESTIONS+" 問";$("#addQuestion").disabled=d.questions.length>=C.MAX_QUESTIONS}
 function list(){
  const ids=[...new Set([...publicDecks.map(d=>d.id),...Object.keys(drafts)])];
  $("#deckSelect").innerHTML=ids.length?ids.map(id=>{const p=publicDecks.find(d=>d.id===id),d=drafts[id]||p;return '<option value="'+esc(id)+'">'+esc(d.teacher?C.teacherName(d.teacher)+"からの挑戦":"名称未設定")+(d.title?"｜"+esc(d.title):"")+(drafts[id]?.pendingDelete?"（削除予定）":drafts[id]&&(drafts[id].changed!==false||drafts[id].baseRevision===0)?"（下書き）":p?.enabled?"（公開中）":"（非公開）")+'</option>'}).join(""):'<option value="">未登録</option>';
  $("#deckSelect").value=current||"";$("#deckSelect").disabled=!ready||!ids.length
 }
 function questionRows(open=-1){
  const d=draft();if(!d)return;
  $("#questionEditor").innerHTML=d.questions.map((q,i)=>'<details class="challenge-question-edit" data-q="'+i+'" '+(i===open?"open":"")+'><summary><span>第'+(i+1)+'問</span><span class="challenge-question-summary">'+esc(q.question||"問題文を入力")+'</span></summary><div class="challenge-q-fields"><label>問題文<textarea maxlength="500" rows="2" data-field="question">'+esc(q.question)+'</textarea></label><div class="challenge-edit-choices">'+q.choices.map((x,j)=>'<label>選択肢 '+String.fromCharCode(65+j)+(j>=2?"（任意）":"")+'<input type="text" maxlength="200" data-choice="'+j+'" value="'+esc(x)+'"></label>').join("")+'</div><label>正解<select data-field="correct">'+q.choices.map((_,j)=>'<option value="'+j+'" '+(q.correct===j?"selected":"")+'>'+String.fromCharCode(65+j)+'</option>').join("")+'</select></label><label>解説（任意）<textarea maxlength="500" rows="2" data-field="explanation">'+esc(q.explanation)+'</textarea></label><button type="button" class="teacher-danger" data-remove="'+i+'" '+(d.questions.length===1?"disabled":"")+'>この問題を削除</button></div></details>').join("");
  display()
 }
 function show(id){
  current=id;try{localStorage.setItem(KEY+":selected",current||"")}catch{}const p=publicDecks.find(d=>d.id===id);
  if(id&&!drafts[id]&&p)drafts[id]=editable(p);
  if(p&&drafts[id]&&drafts[id].baseRevision!==p.revision){
   const check=C.validate({...drafts[id],revision:p.revision});
   if(!drafts[id].pendingDelete&&check.ok&&JSON.stringify(check.deck)===JSON.stringify(p)){drafts[id]=editable(p);persist()}
  }
  const d=draft();$("#challengeEdit").hidden=!d;$("#challengeEmpty").hidden=!!d;list();A.invalidate("challenge");A.update();if(!d){status("新規作成から問題を登録できます。");return}
  $("#teacherName").value=d.teacher;$("#challengeTheme").value=d.title;$("#challengeEnabled").checked=d.enabled;
  $("#bulkInput").value="";$("#draftStatus").textContent=p&&d.changed===false?"公開版":"下書き";$("#deleteDeck").disabled=!p||!!d.pendingDelete;$("#challengeEdit").dataset.delete=String(!!d.pendingDelete);$("#deleteNotice").hidden=!d.pendingDelete;questionRows(0);
  status(d.baseRevision!==(p?.revision||0)?"公開版が更新されています。下書きを取り消してから編集してください。":d.pendingDelete?"削除予定です。公開依頼を送ると生徒画面から消えます。":"この端末に下書きが保存されます。",d.baseRevision!==(p?.revision||0)?"error":"");A.update()
 }
 async function loadPublished(){
  const r=await fetch((window.ANKI_ASSET_BASE||"")+"teacher-challenges.json?check="+Date.now(),{cache:"no-store"});if(!r.ok)throw Error("公開データを取得できません。");
  const c=C.catalog(await r.json());if(c.invalid.length)throw Error("公開データに不正な項目があります。修正が必要です。");
  publicDecks=c.decks;$("#publishedStatus").textContent="公開中 "+publicDecks.filter(d=>d.enabled).length+"件 ／ 登録 "+publicDecks.length+"件";return publicDecks
 }
 function valid(){
  const d=draft();if(!d)return null;
  const v=C.validate({...d,revision:d.baseRevision+1});
  if(!v.ok){status(v.errors[0]+"（未入力・重複・正解を確認）","error");const m=v.errors[0].match(/^(\d+)問目/);if(m){const row=$('[data-q="'+(Number(m[1])-1)+'"]');if(row){row.open=true;row.scrollIntoView({block:"center",behavior:"smooth"})}}return null}
  return v.deck
 }
 $("#newDeck").onclick=()=>{const d=fresh();drafts[d.id]=d;persist();show(d.id);$("#teacherName").focus()};
 $("#deckSelect").onchange=e=>show(e.target.value);
 $("#teacherName").oninput=e=>{draft().teacher=e.target.value;dirty();display();A.update()};
 $("#challengeTheme").oninput=e=>{draft().title=e.target.value;dirty()};
 $("#challengeEnabled").onchange=e=>{draft().enabled=e.target.checked;dirty()};
 $("#questionEditor").addEventListener("input",e=>{const row=e.target.closest("[data-q]");if(!row||!draft())return;const q=draft().questions[Number(row.dataset.q)];if(e.target.dataset.choice!==undefined)q.choices[Number(e.target.dataset.choice)]=e.target.value;else if(e.target.dataset.field){const f=e.target.dataset.field;q[f]=f==="correct"?Number(e.target.value):e.target.value}if(e.target.dataset.field==="question")row.querySelector(".challenge-question-summary").textContent=q.question||"問題文を入力";dirty()});
 $("#questionEditor").addEventListener("change",e=>{if(e.target.dataset.field==="correct"){draft().questions[Number(e.target.closest("[data-q]").dataset.q)].correct=Number(e.target.value);dirty()}});
 $("#questionEditor").addEventListener("click",e=>{const b=e.target.closest("[data-remove]");if(!b||!draft()||draft().questions.length<=1)return;if(confirm("この問題を削除しますか？")){draft().questions.splice(Number(b.dataset.remove),1);dirty();questionRows(Math.max(0,Number(b.dataset.remove)-1))}});
 $("#addQuestion").onclick=()=>{if(draft().questions.length>=C.MAX_QUESTIONS)return;draft().questions.push(blank());dirty();questionRows(draft().questions.length-1);$("#questionEditor").lastElementChild.scrollIntoView({block:"nearest",behavior:"smooth"})};
 $("#bulkApply").onclick=()=>{try{const questions=C.fromTSV($("#bulkInput").value);if(draft().questions.some(q=>q.question||q.choices.some(Boolean))&&!confirm("現在の問題を貼り付けた内容で置き換えますか？"))return;draft().questions=questions;dirty();questionRows(0);status(questions.length+"問を入力しました。正解と問題文を確認してください。","success")}catch(e){status(e.message,"error")}};
 function preview(){
  const d=draft();if(!d)return;if(d.pendingDelete){A.preview("<h3>先生からの挑戦</h3><p>削除： "+esc(C.teacherName(d.teacher)+"からの挑戦")+"</p>");return}
  const v=valid();if(!v)return;A.preview('<h3>'+esc(C.teacherName(v.teacher)+"からの挑戦")+'</h3>'+(v.title?'<p>'+esc(v.title)+'</p>':'')+'<p>'+(v.enabled?"公開する":"非公開にする")+' ／ '+v.questions.length+'問</p>'+v.questions.map((q,i)=>'<article><strong>第'+(i+1)+'問　'+esc(q.question)+'</strong><ol>'+q.choices.map((x,j)=>'<li class="'+(q.correct===j?"preview-correct":"")+'">'+esc(x)+(q.correct===j?"（正解）":"")+'</li>').join("")+'</ol>'+(q.explanation?'<p>'+esc(q.explanation)+'</p>':'')+'</article>').join(""))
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
  return "【日本史】暗記討伐「先生からの挑戦」を下記の内容で公開してください。history-quiz-v3/teacher-challenges.json の該当IDのみを更新し、他の先生の挑戦は変更しないでください。expectedRevision が現在の更新番号と異なる場合は更新せず確認してください。公開手順に従ってください。\n\n"+JSON.stringify(data,null,2)
 }
 $("#deleteDeck").onclick=()=>{const d=draft();if(d&&publicDecks.some(p=>p.id===current)&&confirm("この挑戦を削除しますか？ 公開依頼を送るまでは生徒画面に反映されません。")){d.pendingDelete=true;dirty();show(current)}};
 A.register("challenge",{target:()=>{const d=draft();return "先生からの挑戦"+(d?.teacher.trim()?"｜"+C.teacherName(d.teacher)+"からの挑戦":"")+(d?.pendingDelete?"（削除予定）":"")},canPublish:()=>{const d=draft();return ready&&!!d&&!!(d.changed!==false||d.baseRevision===0)&&d.baseRevision===(publicDecks.find(p=>p.id===d.id)?.revision||0)},prepare,preview});
 $("#discardDraft").onclick=()=>{if(!draft()||!confirm("この端末の未公開の変更を取り消しますか？"))return;const id=current;delete drafts[id];persist();show(publicDecks.some(p=>p.id===id)?id:Object.keys(drafts)[0]||publicDecks[0]?.id||null)};
 $("#newDeck").disabled=true;$("#deckSelect").disabled=true;
 loadPublished().then(()=>{for(const [id,d] of Object.entries(drafts))if(d.pendingDelete&&!publicDecks.some(p=>p.id===id)){delete drafts[id];persist()}ready=true;$("#newDeck").disabled=false;let last;try{last=localStorage.getItem(KEY+":selected")}catch{}show(last&&(drafts[last]||publicDecks.some(p=>p.id===last))?last:Object.keys(drafts)[0]||publicDecks[0]?.id||null)}).catch(e=>{$("#publishedStatus").textContent=e.message+" 再読み込みしてください。";$("#newDeck").disabled=true})
})();
