"use strict";
const $=s=>document.querySelector(s),data=window.PRINT_DATA;
let quests=[],index=-1,selected=new Set();
const dateInput=s=>{const d=new Date(s);return Number.isFinite(+d)?new Date(+d+9*3600000).toISOString().slice(0,16):""};
const dateISO=s=>s?new Date(s+":00+09:00").toISOString():null;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function selectList(){ $("#questSelect").innerHTML=quests.map((q,i)=>'<option value="'+i+'">'+esc(q.title||"名称未設定")+'</option>').join("");$("#questSelect").value=index; }
function show(){const q=quests[index];$("#qid").value=q?.id||"";$("#title").value=q?.title||"";$("#start").value=dateInput(q?.start);$("#end").value=dateInput(q?.end);$("#enabled").checked=!!q?.enabled;selected=new Set(q?.ids||[]);list();selectList()}
function list(){const s=$("#filter").value.trim(),unique=data.filter((x,i)=>data.findIndex(y=>y.name===x.name)===i||selected.has(x.id));$("#list").innerHTML=unique.filter(d=>!s||[d.name,d.note,d.reading,d.prefecture].join(" ").includes(s)).map(d=>'<label><input type="checkbox" value="'+d.id+'" '+(selected.has(d.id)?"checked":"")+'>'+esc(d.name)+' <small>'+esc(d.section)+'</small></label>').join("");$("#selectedCount").textContent=selected.size+"問選択中"}
function write(){ $("#json").value=JSON.stringify({quests},null,2); }
function commitCurrent(){if(index<0)return true;const title=$("#title").value.trim(),start=dateISO($("#start").value),end=dateISO($("#end").value);if(!title||!start||!end||Date.parse(start)>=Date.parse(end)||(!selected.size&&$("#enabled").checked)){alert("名称、公開期間、問題を正しく設定してください。");return false}quests[index]={id:quests[index].id,title,enabled:$("#enabled").checked,start,end,ids:[...selected]};return true}
$("#list").onchange=e=>{if(e.target.type==="checkbox"){const id=Number(e.target.value);if(e.target.checked){const name=data.find(d=>d.id===id).name;for(const prior of selected)if(data.find(d=>d.id===prior)?.name===name)selected.delete(prior);selected.add(id)}else selected.delete(id);list()}};
$("#filter").oninput=list;
$("#all").onclick=()=>{const s=$("#filter").value.trim();for(const d of data.filter((x,i)=>data.findIndex(y=>y.name===x.name)===i)){if(!s||[d.name,d.note,d.reading,d.prefecture].join(" ").includes(s))selected.add(d.id)}list()};
$("#none").onclick=()=>{selected.clear();list()};
$("#questSelect").onchange=e=>{const next=+e.target.value;if(commitCurrent()){index=next;show()}else selectList()};
$("#newQuest").onclick=()=>{if(!commitCurrent())return;const now=Date.now();quests.push({id:"quest-"+now.toString(36),title:"新しいクエスト",enabled:false,start:new Date(now).toISOString(),end:new Date(now+86400000).toISOString(),ids:[]});index=quests.length-1;show()};
$("#deleteQuest").onclick=()=>{if(index>=0&&confirm("このクエストを公開データから削除しますか？")){quests.splice(index,1);index=quests.length?0:-1;show();write()}};
$("#generate").onclick=()=>{if(commitCurrent()){write();selectList();$("#status").textContent="公開データを作成しました。GitHubで公開してください。"}};
$("#copyJson").onclick=async()=>{if(!commitCurrent())return;write();try{await navigator.clipboard.writeText($("#json").value);$("#status").textContent="コピーしました"}catch{$("#json").select();$("#status").textContent="選択された内容をコピーしてください"}};
fetch("quests.json?"+Date.now(),{cache:"no-store"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(r=>{quests=Array.isArray(r.quests)?r.quests:[];index=quests.length?0:-1;show();write()}).catch(()=>{$("#status").textContent="公開データを取得できません。再読込してください。";document.querySelectorAll("button,input,select").forEach(x=>x.disabled=true)});
