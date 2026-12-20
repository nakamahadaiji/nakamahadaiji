"use strict";
(()=>{
 const $=s=>document.querySelector(s),A=window.TeacherAdmin,C=window.TeacherChallenge,esc=C.esc;
 const meta={
  "sites-temples":{title:"遺跡・古墳・寺院編",file:"quests.json",field:"kind"},
  "prime-ministers":{title:"歴代内閣総理大臣編",file:"prime-quests.json",field:"section"},
  "prefectures":{title:"都道府県編",file:"prefecture-quests.json",field:"kind"},
  "eras":{title:"時代区分編",file:"era-quests.json",field:"section"}
 };
 const key="anki-tobatsu-v3:teacher-quest-drafts:";
 const states={};let edition=$("#editionSelect").value,loadToken=0,loading=true;
 const st=()=>states[edition],q=()=>st()?.quests.find(x=>x.id===st().selectedId);
 const clone=v=>JSON.parse(JSON.stringify(v));
 const canon=v=>Array.isArray(v)?v.map(canon):v&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):v;
 const equal=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
 const dateInput=s=>{const d=new Date(s);return s&&Number.isFinite(+d)?new Date(+d+9*3600000).toISOString().slice(0,16):""};
 const dateISO=s=>{if(!s)return null;const t=Date.parse(s+":00+09:00");return Number.isFinite(t)?new Date(t).toISOString():null};
 const status=(s,tone="")=>A.setStatus("quest",s,tone);
 function state(x){if(!x?.enabled)return ["停止中","off"];const now=Date.now(),a=Date.parse(x.start),b=Date.parse(x.end);return !(a<b)?["期間未設定","off"]:now<a?["開催予定","scheduled"]:now>=b?["終了","off"]:["開催中","on"]}
 const data=()=>window.TEACHER_DATA[edition]||[];
 function validRows(rows){return Array.isArray(rows)&&rows.every(x=>x&&typeof x.id==="string"&&typeof x.title==="string"&&Array.isArray(x.ids))&&new Set(rows.map(x=>x.id)).size===rows.length}
 async function fetchRows(id){const r=await fetch((window.ANKI_ASSET_BASE||"")+meta[id].file+"?check="+Date.now(),{cache:"no-store"});if(!r.ok)throw Error("公開データを取得できません。");const raw=await r.json();if(!validRows(raw.quests))throw Error("公開データの形式が不正です。");return raw.quests}
 function save(id=edition){const s=states[id];try{if(s&&s.changed)localStorage.setItem(key+id,JSON.stringify({base:s.base,quests:s.quests,selectedId:s.selectedId}));else localStorage.removeItem(key+id);return true}catch{return false}}
 function statePreview(){const [label,kind]=state(q());$("#questState").textContent=q()&&!equal(q(),st()?.base.find(x=>x.id===q().id))?"設定："+label:label;$("#questState").dataset.state=kind}
 function selectList(){const s=st(),rows=s?.quests||[];$("#questSelect").innerHTML=rows.length?rows.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title||"名称未設定")+'（'+(!equal(x,s.base.find(y=>y.id===x.id))?"下書き":state(x)[0])+'）</option>').join(""):'<option value="">クエストなし</option>';$("#questSelect").value=s?.selectedId||"";$("#questSelect").disabled=!s||!rows.length}
 function filtered(){const a=data(),s=$("#filter").value.trim(),kind=$("#kind").value,sel=new Set(q()?.ids||[]);return a.filter((d,i)=>a.findIndex(y=>y.name===d.name)===i).map(d=>a.find(x=>x.name===d.name&&sel.has(x.id))||d).filter(d=>(!kind||d[meta[edition].field]===kind)&&(!s||[d.name,d.note,d.reading,d.prefecture,d.section].join(" ").includes(s)))}
 function list(){const rows=filtered(),sel=new Set(q()?.ids||[]);$("#list").innerHTML=rows.length?rows.map(d=>'<label><input type="checkbox" value="'+esc(d.id)+'" '+(sel.has(d.id)?"checked":"")+'><span>'+esc(d.name)+'<small>'+esc(d.section)+'</small></span></label>').join(""):'<p class="teacher-list-empty">該当する語句がありません</p>';$("#selectedCount").textContent=sel.size+"問選択中"}
 function render(resetFilter=true){const s=st(),x=q();$("#newQuest").disabled=!s;$("#questEmpty").hidden=!s||!!x;$("#editArea").hidden=!x;$("#questReset").hidden=!s?.changed;selectList();if(x){$("#title").value=x.title;$("#qid").value=x.id;$("#start").value=dateInput(x.start);$("#end").value=dateInput(x.end);$("#enabled").checked=x.enabled===true;if(resetFilter){$("#filter").value="";$("#kind").innerHTML='<option value="">すべて</option>'+[...new Set(data().map(d=>d[meta[edition].field]).filter(Boolean))].map(k=>'<option value="'+esc(k)+'">'+esc(k)+'</option>').join("")}statePreview();list()}
  if(s){const n=s.live.filter(x=>state(x)[1]==="on"&&x.ids.length).length;$("#liveStatus").textContent="開催中 "+n+"件 ／ 登録 "+s.live.length+"件"+(s.changed?" ／ 下書きあり":"");status(s.conflict?"公開版が変更されています。下書きを取り消してから編集してください。":s.changed?"未公開の変更があります。":"新しいクエストの作成・編集ができます。",s.conflict?"error":"")}
  A.invalidate("quest");A.update()
 }
 function dirty(){const s=st();if(!s)return;s.changed=!equal(s.base,s.quests);const ok=save();$("#questReset").hidden=!s.changed;$("#liveStatus").textContent="開催中 "+s.live.filter(x=>state(x)[1]==="on"&&x.ids.length).length+"件 ／ 登録 "+s.live.length+"件"+(s.changed?" ／ 下書きあり":"");selectList();statePreview();A.invalidate("quest");A.update();status(!ok?"端末に下書きを保存できません。画面を閉じる前に公開依頼文をコピーしてください。":s.conflict?"公開版が変更されています。下書きを取り消してください。":s.changed?"未公開の変更があります。":"公開版と同じ内容です。",!ok||s.conflict?"error":"")}
 async function load(id){const token=++loadToken;loading=true;edition=id;$("#editArea").hidden=true;$("#newQuest").disabled=true;$("#questSelect").disabled=true;$("#questEmpty").hidden=true;$("#questReset").hidden=true;$("#liveStatus").textContent="公開状況を確認中…";status("公開状況を確認中…");A.invalidate("quest");A.update();
  try{const live=await fetchRows(id);if(token!==loadToken)return;let saved=states[id];if(!saved){try{saved=JSON.parse(localStorage.getItem(key+id)||"null")}catch{}}
   const hasDraft=saved&&validRows(saved.base)&&validRows(saved.quests)&&!equal(saved.base,saved.quests)&&!equal(saved.quests,live);
   const base=hasDraft?clone(saved.base):clone(live),quests=hasDraft?clone(saved.quests):clone(live);
   states[id]={base,quests,live,selectedId:quests.some(x=>x.id===saved?.selectedId)?saved.selectedId:quests[0]?.id||"",changed:!!hasDraft,conflict:!!hasDraft&&!equal(live,base)};save(id);loading=false;render()
  }catch(e){if(token!==loadToken)return;loading=false;delete states[id];$("#liveStatus").textContent=e.message;status("再読み込みするか、対象の編を選び直してください。","error");A.update()}
 }
 function choose(id){const x=q(),d=data().find(x=>x.id===id);if(!x||!d)return;x.ids=x.ids.filter(i=>data().find(y=>y.id===i)?.name!==d.name);x.ids.push(id)}
 $("#editionSelect").onchange=e=>{edition=e.target.value;if(A.mode()==="quest")history.replaceState(null,"","#quest-"+edition);load(edition)};
 $("#questSelect").onchange=e=>{if(st()){st().selectedId=e.target.value;save();render()}};
 $("#newQuest").onclick=()=>{const s=st();if(!s)return;const now=Date.now();const id="quest-"+(crypto.randomUUID?.()||now.toString(36));s.quests.push({id,title:"新しいクエスト",enabled:false,start:new Date(now).toISOString(),end:new Date(now+86400000).toISOString(),ids:[]});s.selectedId=id;dirty();render();$("#title").focus()};
 $("#deleteQuest").onclick=()=>{const s=st(),x=q();if(!s||!x||!confirm("このクエストを削除しますか？ 公開依頼を送るまでは生徒画面に反映されません。"))return;s.quests=s.quests.filter(y=>y.id!==x.id);s.selectedId=s.quests[0]?.id||"";dirty();render()};
 $("#discardQuest").onclick=()=>{const s=st();if(!s||!confirm("この編の未公開の変更をすべて取り消しますか？"))return;s.base=clone(s.live);s.quests=clone(s.live);s.changed=false;s.conflict=false;s.selectedId=s.quests[0]?.id||"";save();render()};
 $("#list").onchange=e=>{const x=q();if(x&&e.target.type==="checkbox"){const id=Number(e.target.value);if(e.target.checked)choose(id);else x.ids=x.ids.filter(i=>i!==id);$("#selectedCount").textContent=x.ids.length+"問選択中";dirty()}};
 $("#filter").oninput=list;$("#kind").onchange=list;$("#all").onclick=()=>{filtered().forEach(d=>choose(d.id));list();dirty()};$("#none").onclick=()=>{if(q()){q().ids=[];list();dirty()}};
 ["title","start","end","enabled"].forEach(k=>$("#"+k).addEventListener("input",()=>{const x=q();if(!x)return;x[k]=k==="enabled"?$("#"+k).checked:k==="title"?$("#"+k).value:dateISO($("#"+k).value);dirty()}));
 function validate(){const s=st();if(!s?.changed||s.conflict)return false;for(const x of s.quests){if(!x.title.trim()||x.title.trim().length>60||!x.start||!x.end||!(Date.parse(x.start)<Date.parse(x.end))||(x.enabled&&!x.ids.length)||x.ids.some(id=>!data().some(d=>d.id===id))){status("「"+(x.title||"名称未設定")+"」のクエスト名・開催期間・出題語句を確認してください。","error");s.selectedId=x.id;render();status("クエスト名・開始/終了日時・出題する語句を確認してください。","error");return false}}return true}
 const when=s=>dateInput(s).replace("T"," ");
 function preview(){if(!validate())return;const s=st();const changed=s.quests.filter(x=>!equal(x,s.base.find(y=>y.id===x.id)));const deleted=s.base.filter(x=>!s.quests.some(y=>y.id===x.id));A.preview('<h3>緊急クエスト｜'+esc(meta[edition].title)+'</h3><ul class="admin-preview-quest-list">'+changed.map(x=>'<li><strong>'+esc(x.title)+'（'+esc(state(x)[0])+'）</strong><p>'+esc(when(x.start))+' ～ '+esc(when(x.end))+'</p><p>'+x.ids.length+'問</p><p class="preview-terms">'+esc(x.ids.map(id=>data().find(d=>d.id===id)?.name||id).join("・"))+'</p></li>').join("")+deleted.map(x=>'<li><strong>削除：'+esc(x.title)+'</strong></li>').join("")+'</ul><p>変更するクエスト '+changed.length+'件 ／ 削除 '+deleted.length+'件</p>')}
 async function prepare(){if(!validate())return null;const id=edition,s=st(),snapshot=clone(s.quests),base=clone(s.base),live=await fetchRows(id);if(edition!==id||st()!==s||!equal(snapshot,s.quests))throw Error("編または編集内容が変更されました。もう一度作成してください。");if(!equal(live,base)){s.live=live;s.conflict=true;A.update();throw Error("公開版が変更されています。下書きを取り消して最新の内容から編集してください。")}
  const output=snapshot.map(x=>({...x,title:x.title.trim()}));return "【日本史】暗記討伐の緊急クエストを下記の設定で更新・公開してください。"+meta[id].title+"の history-quiz-v3/"+meta[id].file+" のみが対象です。公開中の quests と expectedQuests が一致することを確認し、一致する場合のみ quests へ置き換えてください。不一致の場合は更新せず確認してください。他の編・バージョン・問題データは変更せず、公開手順に従ってください。\n\n"+JSON.stringify({expectedQuests:base,quests:output},null,2)}
 A.register("quest",{target:()=>"緊急クエスト｜"+meta[edition].title,canPublish:()=>!loading&&!!st()?.changed&&!st()?.conflict,preview,prepare});load(edition)
})();
