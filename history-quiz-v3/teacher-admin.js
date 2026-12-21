"use strict";
(()=>{
 const $=s=>document.querySelector(s), modes=["quest","challenge"], handlers={},messages={},chatKey="anki-tobatsu-v3:teacher-chat-url";
 let mode="quest", busy=false,requestFileUrl="";
 function setStatus(key,message,tone=""){messages[key]={message,tone};if(key===mode){$("#publishStatus").textContent=message;$("#publishStatus").dataset.tone=tone}}
 function clearRequest(){if(requestFileUrl)URL.revokeObjectURL(requestFileUrl);requestFileUrl="";$("#requestDownload").hidden=true;$("#requestDownload").removeAttribute("href");$("#requestText").hidden=false;$("#requestText").value="";$("#requestDetails").open=false;$("#requestSummary").textContent="公開依頼文を表示"}
 function invalidate(key){if(key===mode)clearRequest()}
 function update(){const h=handlers[mode],status=messages[mode];$("#publishTarget").textContent=h?.target()|| (mode==="quest"?"緊急クエスト":"先生からの挑戦");$("#publishPreview").disabled=busy||!h?.canPublish();$("#publishCopy").disabled=busy||!h?.canPublish();$("#publishCopy").textContent=h?.needsFile?.()?"画像付き依頼を保存":"公開依頼をコピー";$("#publishStatus").textContent=status?.message||"公開状況を確認中…";$("#publishStatus").dataset.tone=status?.tone||""}
 function select(next,writeHash=true){if(!modes.includes(next))return;mode=next;document.body.dataset.mode=mode;$("#questPanel").hidden=mode!=="quest";$("#challengePanel").hidden=mode!=="challenge";document.querySelectorAll("[data-mode-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.modeTab===mode)));invalidate(mode);update();if(writeHash){const h=mode==="quest"?"quest-"+$("#editionSelect").value:"challenge";history.replaceState(null,"","#"+h)}}
 function preview(html){$("#previewContent").innerHTML=html;$("#adminPreview").showModal()}
 async function copy(){if(busy)return;const key=mode,h=handlers[key];if(!h?.canPublish())return;busy=true;const originalTarget=h.target();update();try{const message=await h.prepare();if(!message)return;if(mode!==key||h.target()!==originalTarget){setStatus(key,"編集先が変更されたためコピーを中止しました。","error");return}clearRequest();
 if(h.needsFile?.()){
  const file=new Blob([message],{type:"text/plain;charset=utf-8"});requestFileUrl=URL.createObjectURL(file);const a=$("#requestDownload");a.href=requestFileUrl;a.download="anki-challenge-publish-"+Date.now()+".txt";a.hidden=false;$("#requestText").hidden=true;$("#requestSummary").textContent="画像付き公開依頼ファイル";$("#requestDetails").open=true;a.click();setStatus(key,"公開依頼ファイルを保存しました。このチャットにファイルを添付して送信してください。","success");return
 }
 $("#requestText").value=message;$("#requestDetails").open=true;try{await navigator.clipboard.writeText(message);setStatus(key,"コピーしました。このチャットへ貼り付けて送信してください。","success")}catch{$("#requestText").focus();$("#requestText").select();setStatus(key,"表示した依頼文をコピーして、このチャットへ送信してください。","success")}}catch(e){setStatus(key,e.message||"公開状況の確認に失敗しました。","error")}finally{busy=false;update()}}
 $("#publishCopy").onclick=copy;$("#publishPreview").onclick=()=>{const h=handlers[mode];if(h?.canPublish())h.preview()};$("#closePreview").onclick=()=>$("#adminPreview").close();
 document.querySelectorAll("[data-mode-tab]").forEach(b=>b.onclick=()=>select(b.dataset.modeTab));
 function validChat(raw){try{const u=new URL(String(raw).trim());return u.protocol==="https:"&&["chatgpt.com","www.chatgpt.com"].includes(u.hostname)&&!u.username&&!u.password&&!u.port&&/^\/(?:g\/[^/]+\/)?c\/[a-zA-Z0-9-]+\/?$/.test(u.pathname)?"https://chatgpt.com"+u.pathname.replace(/\/$/,""):""}catch{return ""}}
 function setChat(raw){const url=validChat(raw);$("#chatUrl").value=url;$("#chatSummary").textContent=url?"チャットURLを変更":"チャットURLを登録";if(url)$("#openChat").href=url;else $("#openChat").removeAttribute("href");return url}
 function chatStatus(message,error=false){$("#chatStatus").textContent=message;$("#chatStatus").dataset.tone=error?"error":"success"}
 let saved="";try{saved=localStorage.getItem(chatKey)||""}catch{}setChat(saved);
 $("#saveChat").onclick=()=>{const url=validChat($("#chatUrl").value);if(!url){chatStatus("このチャットのURLを入力してください。共有リンクは使用できません。",true);return}setChat(url);try{localStorage.setItem(chatKey,url);$("#chatDetails").open=false;chatStatus("登録しました。")}catch{chatStatus("端末に保存できませんでした。今回の画面内で使用します。",true)}};
 $("#openChat").onclick=e=>{if(!$("#openChat").getAttribute("href")){e.preventDefault();$("#chatDetails").open=true;$("#chatUrl").focus();chatStatus("最初にこのチャットのURLを登録してください。",true)}};$("#openChat").onkeydown=e=>{if(e.key==="Enter"&&!$("#openChat").getAttribute("href"))$("#openChat").click()};
 function applyHash(){const hash=location.hash.slice(1);if(hash==="challenge")select("challenge",false);else{const id=hash.replace(/^quest-/,"");if([...$("#editionSelect").options].some(o=>o.value===id)&&$("#editionSelect").value!==id){$("#editionSelect").value=id;$("#editionSelect").dispatchEvent(new Event("change"))}select("quest",false)}}
 window.addEventListener("hashchange",applyHash);
 window.TeacherAdmin={register:(key,h)=>{handlers[key]=h;update()},setStatus,invalidate,update,preview,mode:()=>mode};
 applyHash();
})();
