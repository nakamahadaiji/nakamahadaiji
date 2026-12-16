"use strict";
const $=s=>document.querySelector(s),data=window.PRINT_DATA;
let quests=[],index=-1,selected=new Set(),ready=false;
const dateInput=s=>{const d=new Date(s);return s&&Number.isFinite(+d)?new Date(+d+9*3600000).toISOString().slice(0,16):""};
const dateISO=s=>{if(!s)return null;const t=Date.parse(s+":00+09:00");return Number.isFinite(t)?new Date(t).toISOString():null};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const unique=data.filter((x,i)=>data.findIndex(y=>y.name===x.name)===i);
const status=(msg,tone="")=>{$("#status").textContent=msg;$("#status").dataset.tone=tone};
function state(q){if(!q?.enabled)return ["停止中","off"];const now=Date.now(),start=Date.parse(q.start),end=Date.parse(q.end);if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end)return ["期間未設定","off"];if(now<start)return ["開催予定","scheduled"];if(now>=end)return ["終了","off"];return ["開催中","on"]}
function statePreview(){const [label,kind]=state({enabled:$("#enabled").checked,start:dateISO($("#start").value),end:dateISO($("#end").value)});$("#questState").textContent=label;$("#questState").dataset.state=kind}
function selectList(){ $("#questSelect").innerHTML=quests.length?quests.map((q,i)=>'<option value="'+i+'">'+esc(q.title||"名称未設定")+'（'+state(q)[0]+'）</option>').join(""):'<option value="-1">クエストなし</option>';$("#questSelect").value=index;$("#questSelect").disabled=!ready||!quests.length; }
function show(){const q=quests[index];$("#editArea").hidden=!q;$("#qid").value=q?.id||"";$("#title").value=q?.title||"";$("#start").value=dateInput(q?.start);$("#end").value=dateInput(q?.end);$("#enabled").checked=!!q?.enabled;selected=new Set(q?.ids||[]);$("#filter").value="";$("#kind").value="";statePreview();list();selectList()}
function filtered(){const s=$("#filter").value.trim(),kind=$("#kind").value;return unique.map(d=>data.find(x=>x.name===d.name&&selected.has(x.id))||d).filter(d=>(!kind||d.kind===kind)&&(!s||[d.name,d.note,d.reading,d.prefecture,d.section].join(" ").includes(s)))}
function list(){const rows=filtered();$("#list").innerHTML=rows.length?rows.map(d=>'<label><input type="checkbox" value="'+d.id+'" '+(selected.has(d.id)?"checked":"")+'><span>'+esc(d.name)+'<small>'+esc(d.section)+'</small></span></label>').join(""):'<p class="teacher-list-empty">該当する語句がありません</p>';$("#selectedCount").textContent=selected.size+"問選択中"}
function write(){ $("#json").value=JSON.stringify({quests},null,2); }
function commitCurrent(){if(index<0)return true;const title=$("#title").value.trim(),start=dateISO($("#start").value),end=dateISO($("#end").value);if(!title||!start||!end||Date.parse(start)>=Date.parse(end)||(!selected.size&&$("#enabled").checked)){status("クエスト名・開始/終了日時・出題する語句を確認してください。","error");alert("クエスト名、開催期間、出題する語句を正しく設定してください。");return false}quests[index]={...quests[index],id:quests[index].id,title,enabled:$("#enabled").checked,start,end,ids:[...selected]};return true}
function dirty(){status("未公開の変更があります。公開データをコピーしてGitHubで確定してください。")}
function choose(id){const name=data.find(d=>d.id===id)?.name;if(!name)return;for(const prior of selected)if(data.find(d=>d.id===prior)?.name===name)selected.delete(prior);selected.add(id)}
$("#list").onchange=e=>{if(e.target.type==="checkbox"){const id=Number(e.target.value);if(e.target.checked)choose(id);else selected.delete(id);$("#selectedCount").textContent=selected.size+"問選択中";dirty()}};
$("#filter").oninput=list;$("#kind").onchange=list;
$("#all").onclick=()=>{filtered().forEach(d=>choose(d.id));list();dirty()};
$("#none").onclick=()=>{selected.clear();list();dirty()};
["title","start","end","enabled"].forEach(k=>$("#"+k).addEventListener("input",()=>{statePreview();dirty()}));
$("#questSelect").onchange=e=>{const next=+e.target.value;if(commitCurrent()){index=next;show()}else selectList()};
$("#newQuest").onclick=()=>{if(!commitCurrent())return;const now=Date.now();quests.push({id:"quest-"+now.toString(36),title:"新しいクエスト",enabled:false,start:new Date(now).toISOString(),end:new Date(now+86400000).toISOString(),ids:[]});index=quests.length-1;show();dirty();$("#title").focus()};
$("#deleteQuest").onclick=()=>{if(index>=0&&confirm("このクエストを公開データから削除しますか？")){quests.splice(index,1);index=quests.length?0:-1;show();write();dirty()}};
$("#generate").onclick=()=>{if(commitCurrent()){write();selectList();status("公開データを作成しました。まだ公開されていません。","success")}};
$("#copyJson").onclick=async()=>{if(!ready||!commitCurrent())return;write();selectList();try{await navigator.clipboard.writeText($("#json").value);status("コピーしました。次にGitHubで貼り替えて保存してください。","success")}catch{$("#jsonDetails").open=true;$("#json").select();status("表示された内容をコピーしてGitHubで貼り替えてください。","error")}};
$("#newQuest").disabled=true;$("#copyJson").disabled=true;$("#generate").disabled=true;$("#questSelect").disabled=true;
fetch("quests.json?"+Date.now(),{cache:"no-store"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(r=>{quests=Array.isArray(r.quests)?r.quests:[];index=quests.length?0:-1;ready=true;show();write();$("#newQuest").disabled=false;$("#copyJson").disabled=false;$("#generate").disabled=false;const n=quests.filter(q=>state(q)[1]==="on"&&q.ids?.length).length;$("#liveStatus").textContent="現在公開中："+n+"件 ／ 登録済み："+quests.length+"件"}).catch(()=>{$("#liveStatus").textContent="公開データを取得できません";status("ページを再読み込みしてください。","error")});
