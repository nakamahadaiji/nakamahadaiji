"use strict";
// No network access in ordinary play. A versioned, account-free local backup format.
window.AnkiSave=(()=>{
 const base=new URL(document.currentScript.src,location.href);
 const editions=window.ANKI_EDITIONS,format="anki-tobatsu-save",schema=1;
 const journalKey="anki-tobatsu-v3:local-transfer-journal";
 const stocks=["easy","normal","hard"],fields=["best","records","hardCleared","challengeBest","challengeRun","history","cards","reviewMemory","cardWallet"];
 const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
 const num=v=>typeof v==="number"&&Number.isFinite(v);
 const integer=v=>Number.isSafeInteger(v)&&v>=0;
 const stamp=v=>num(v)&&v>=0&&v<8640000000000000-32400000;
 const str=v=>typeof v==="string";
 const assert=(condition,message="保存データの形式が正しくありません。")=>{if(!condition)throw Error(message)};
 const parse=s=>JSON.parse(s);
 // Reject prototype keys and markup in untrusted JSON; no evaluated code, URLs, or account fields
 // are executed. Limit depth/size before passing data into the existing game renderers.
 function safeTree(v,depth=0){
  assert(depth<=24);
  if(v===null||typeof v==="boolean"||num(v))return;
  if(str(v)){assert(v.length<=20000&&!/[<>\u0000]/.test(v));return}
  assert(Array.isArray(v)||plain(v));
  assert(Object.keys(v).length<=30000);
  for(const [k,x] of Object.entries(v)){
   assert(!["__proto__","constructor","prototype"].includes(k)&&!/[<>\u0000]/.test(k)&&k.length<=250);
   safeTree(x,depth+1);
  }
 }
 function result(r,e){
  assert(plain(r)&&str(r.id)&&r.id.length>0&&stamp(r.at)&&integer(r.correct)&&integer(r.total)&&r.total>0&&r.correct<=r.total&&integer(r.score));
  assert(str(r.mode)&&(!r.edition||r.edition===e.title));
  for(const k of ["hintUses","continues"])if(r[k]!==undefined)assert(integer(r[k]));
  if(r.wrongQuestions!==undefined)assert(Array.isArray(r.wrongQuestions)&&r.wrongQuestions.every(q=>plain(q)&&integer(q.id)&&str(q.t)));
 }
 function run(r){
  if(r==null)return;
  assert(plain(r)&&r.version===3&&r.challenge===true&&!r.finished&&!r.quest&&!r.review&&["easy","normal","hard"].includes(r.diff));
  assert(Array.isArray(r.deck)&&r.deck.every(q=>plain(q)&&integer(q.id)&&str(q.t)));
  assert(Array.isArray(r.results)&&r.results.every(q=>plain(q)&&integer(q.id)&&str(q.t)&&typeof q.correct==="boolean"));
  for(const k of ["stage","hp","maxLives","lives","score","streak","correct","attempts","qNumber"])assert(integer(r[k]));
  for(const k of ["continues","hintUses","reviewTotal"])if(r[k]!==undefined)assert(integer(r[k]));
  assert(r.stage<=2&&r.correct<=r.attempts&&plain(r.q)&&plain(r.q.d)&&integer(r.q.d.id)&&str(r.q.prompt)&&str(r.q.t)&&Array.isArray(r.q.opts)&&r.q.opts.length>0&&r.q.opts.every(o=>plain(o)&&str(o.text)&&typeof o.correct==="boolean"));
 }
 function clean(raw,e){
  assert(plain(raw));safeTree(raw);
  const data=Object.fromEntries(fields.filter(k=>Object.hasOwn(raw,k)).map(k=>[k,raw[k]]));
  for(const k of ["best","challengeBest"])if(data[k]!==undefined)assert(integer(data[k]));
  if(data.hardCleared!==undefined)assert(typeof data.hardCleared==="boolean");
  if(data.history!==undefined){assert(Array.isArray(data.history));data.history.forEach(r=>result(r,e))}
  if(data.cards!==undefined){
   assert(plain(data.cards));
   for(const [id,c] of Object.entries(data.cards)){
    assert(plain(c));result(c.record,e);
    if(c.earnedAt!==undefined)assert(stamp(c.earnedAt));
    if(c.definition!==undefined&&c.definition!==null){
     const d=c.definition;assert(plain(d)&&d.id===id&&d.mode==="quest"&&str(d.title)&&["銅","銀","金","白金","虹"].includes(d.rank)&&str(d.level)&&str(d.condition)&&integer(d.enemy));
    }
   }
  }
  if(data.records!==undefined){
   assert(plain(data.records));
   for(const [k,r] of Object.entries(data.records)){
    assert(/^\d+$/.test(k)&&plain(r));
    for(const n of ["right","wrong"])if(r[n]!==undefined)assert(integer(r[n]));
    if(r.updatedAt!==undefined)assert(stamp(r.updatedAt));
    if(r.mastered!==undefined)assert(typeof r.mastered==="boolean");
    if(r.lastMiss!=null)assert(plain(r.lastMiss)&&str(r.lastMiss.t)&&stamp(r.lastMiss.at));
   }
  }
  if(data.reviewMemory!==undefined)assert(plain(data.reviewMemory));
  if(data.cardWallet!=null){
   assert(plain(data.cardWallet));
   for(const k of stocks){
    const w=data.cardWallet[k];if(w===undefined)continue;
    assert(plain(w)&&Array.isArray(w.earned)&&Array.isArray(w.spent)&&[...w.earned,...w.spent].every(t=>str(t)&&t.length>0&&t.length<=120)&&typeof w.cleared==="boolean");
   }
  }
  // Very old local profiles may contain a pre-V3 run; the existing V3 migration ignores it.
  if(data.challengeRun?.version===3)run(data.challengeRun);
  return V2.sanitize(data,e);
 }
 const hasProgress=p=>!!(p.best||p.challengeBest||p.hardCleared||p.challengeRun||p.history.length||Object.keys(p.cards).length||Object.keys(p.records).length||Object.keys(p.reviewMemory).length||Object.values(p.cardWallet).some(w=>w.earned.length||w.spent.length||w.cleared));
 const read=(e,key=e.storageKey)=>{
  let raw=localStorage.getItem(key);
  if(raw===null&&key===e.storageKey)for(const old of [e.legacyKey,e.legacyV1Key])if(old&&(raw=localStorage.getItem(old))!==null)break;
  return raw===null?V2.defaultStats():clean(parse(raw),e);
 };
 function merge(a,b,e){
  // Keep an interrupted run from either source. Never discard a different interrupted run silently.
  if(a.challengeRun&&b.challengeRun&&JSON.stringify(a.challengeRun)!==JSON.stringify(b.challengeRun)){
   // Same in-progress challenge saved at different moments: use the later snapshot only when its results share a prefix.
   const x=a.challengeRun,y=b.challengeRun;
   const same=JSON.stringify(x.deck)===JSON.stringify(y.deck)&&x.results.slice(0,Math.min(x.results.length,y.results.length)).every((r,i)=>JSON.stringify(r)===JSON.stringify(y.results[i]));
   assert(same,"両方に別の中断中の鬼バトルがあります。現在のバトルを終了してから引き継いでください。");
   const newer=x.attempts===y.attempts?(x.qNumber>=y.qNumber?x:y):x.attempts>y.attempts?x:y;
   return {...V2.merge(a,b,e),challengeRun:newer};
  }
  return {...V2.merge(a,b,e),challengeRun:a.challengeRun||b.challengeRun||null};
 }
 function envelope(profiles){return {format,schema,editions:profiles}}
 function decode(raw){
  assert(plain(raw)&&raw.format===format&&raw.schema===schema&&plain(raw.editions));
  assert(Object.keys(raw.editions).length>0&&Object.keys(raw.editions).every(k=>editions.some(e=>e.id===k)));
  const out={};for(const e of editions)if(Object.hasOwn(raw.editions,e.id))out[e.id]=clean(raw.editions[e.id],e);
  return out;
 }
 function current(){return Object.fromEntries(editions.map(e=>[e.id,read(e)]))}
 function plan(incoming){
  const changes=[],summary=[];
  for(const e of editions){
   if(!Object.hasOwn(incoming,e.id))continue;
   const before=localStorage.getItem(e.storageKey),a=read(e),b=incoming[e.id],after=merge(a,b,e);
   const counts=p=>stocks.map(k=>V2.stockCount(p,k)).join(" / ");
   summary.push(e.title+"：所持（易 / 普 / 難） "+counts(a)+" ＋ 引継 "+counts(b)+" → "+counts(after)+"、称号 "+Object.keys(after.cards).length+"種");
   changes.push({key:e.storageKey,before,after:JSON.stringify(after)});
  }
  return {changes,summary};
 }
 function recover(){
  const raw=localStorage.getItem(journalKey);if(!raw)return;
  const j=parse(raw);
  assert(Array.isArray(j)&&j.length<=editions.length&&j.every(x=>plain(x)&&editions.some(e=>e.storageKey===x.key)&&(x.before===null||str(x.before))&&str(x.after)),"前回の保存処理を確認できません。");
  if(!j.every(x=>localStorage.getItem(x.key)===x.after)){
   for(const x of j)if(localStorage.getItem(x.key)===x.after){
    if(x.before===null)localStorage.removeItem(x.key);else localStorage.setItem(x.key,x.before);
   }
  }
  localStorage.removeItem(journalKey);
 }
 function commit(changes){
  recover();
  assert(changes.every(x=>localStorage.getItem(x.key)===x.before),"別の画面で保存内容が変わりました。もう一度お試しください。");
  // Write the recovery journal before touching any existing edition. On quota failure or
  // interruption the previous bytes are recoverable, and old account/cloud data is untouched.
  localStorage.setItem(journalKey,JSON.stringify(changes));
  try{
   for(const x of changes){assert(localStorage.getItem(x.key)===x.before);localStorage.setItem(x.key,x.after)}
   assert(changes.every(x=>localStorage.getItem(x.key)===x.after));
  }catch(error){try{recover()}catch{}throw error}
  localStorage.removeItem(journalKey);
 }
 let recoveryError=false;
 try{recover()}catch{recoveryError=true}
 function backup(){
  assert(!recoveryError,"保存状態を確認できません。ブラウザの容量を確認してください。");
  const blob=new Blob([JSON.stringify(envelope(current()))],{type:"application/json"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="暗記討伐-セーブ-"+new Date().toISOString().slice(0,10)+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 function restore(profiles,source){
  assert(!recoveryError,"保存状態を確認できません。ブラウザの容量を確認してください。");
  assert(Object.values(profiles).some(hasProgress),"引き継げる学習データがありません。");
  const p=plan(profiles);
  if(!confirm(source+"をこの端末に追加しますか？\n自分のデータだけを読み込んでください。別のタブで開いている暗記討伐は閉じてください。\n同じ獲得記録（初回共通カードを含む）は重複せず、使用済みのカードは復活しません。成績履歴は新しい30件を残します。\n\n"+p.summary.join("\n")) )return false;
  commit(p.changes);return true;
 }
 const about='<details class="title-about"><summary>本アプリについて</summary><div class="title-info"><p>本アプリは、日本史の学習支援を目的として個人で開発・運営している学習教材です。</p><p>特定の学校、教育委員会、出版社等が公式に提供するものではありません。</p><p>本アプリの独自制作部分について、権利者の許可なく複製・転載・再配布することを禁止します。</p><hr><p>本アプリでは、氏名やメールアドレスなどの個人情報の登録を必要としません。</p><p>獲得したカードや学習の進行状況は、原則として利用者の端末内に保存されます。</p><p>端末の変更やブラウザの保存データの削除により、保存内容が失われる場合があります。</p><p>通常のプレイでは学習データを外部に送信せず、アクセス解析や利用者の追跡を目的とする機能を使用しません。公開サービスのGitHub Pagesでは通信時のIPアドレスがセキュリティ目的で記録されます。地図の航空写真の取得時は国土地理院の配信先と通信します。</p><p>旧Google連携データの引き継ぎを希望する場合に限り、Google・Firebaseによる認証と既存データの読み取りを行います。認証時の情報は各サービスで処理されます。</p><p><a href="https://docs.github.com/ja/pages/getting-started-with-github-pages/what-is-github-pages#data-collection" target="_blank" rel="noopener noreferrer">GitHub Pagesのデータ収集</a> ／ <a href="https://firebase.google.com/support/privacy?hl=ja" target="_blank" rel="noopener noreferrer">Firebaseのプライバシー</a></p></div></details>';
 const markup=()=>'<details class="title-save"><summary>保存データ・引き継ぎ</summary><div class="title-info"><p>カード・学習データをこの端末に保存します。機種変更の前に書き出してください。</p><div class="save-actions"><button type="button" class="secondary" data-local-save="export">書き出す</button><button type="button" class="secondary" data-local-save="import">読み込む</button></div><input type="file" data-save-file accept=".json,application/json" hidden><hr><p>以前Google連携していた方のみ</p><button type="button" class="secondary" data-local-save="prepare">旧データを引き継ぐ</button><p data-save-message role="status" aria-live="polite"></p></div></details>';
 let busy=false,migration=null;
 function message(s){const n=document.querySelector("[data-save-message]");if(n)n.textContent=s}
 function setBusy(v){busy=v;document.querySelectorAll("[data-local-save]").forEach(n=>n.disabled=v)}
 function done(){alert("端末に保存しました。保存データの書き出しもおすすめします。");location.reload()}
 async function click(e){
  const b=e.target.closest?.("[data-local-save]");if(!b||busy||window.AnkiMaintenance?.blocked())return;
  try{
   if(b.dataset.localSave==="export"){backup();message("保存ファイルを書き出しました。")}
   if(b.dataset.localSave==="import")document.querySelector("[data-save-file]").click();
   if(b.dataset.localSave==="prepare"){
    if(!confirm("以前このアプリでGoogle連携していた方だけが利用できます。\n当時と同じGoogleアカウントを使ってください。初めての方は不要です。別アカウントで認証するとFirebase側にアカウントが作成されることがあります。\nGoogle・Firebaseと通信しますが、学習データの送信・削除は行いません。続けますか？"))return;
    setBusy(true);message("引き継ぎ機能を準備しています…");
    migration=await import(new URL("migration.js?v=4.42",base).href);await migration.prepare();
    b.dataset.localSave="migrate";b.textContent="Googleで旧データを確認";message("準備できました。上のボタンから当時のアカウントを確認してください。");
   }else if(b.dataset.localSave==="migrate"){
    setBusy(true);message("旧データを確認しています…");
    const {profiles,uid}=await migration.fetchOld(editions);
    if(window.AnkiMaintenance?.blocked())throw Error("メンテナンス中です。解除後に再試行してください。");
    // Merge only the authenticated account's cached copies, never another person's account.
    for(const e of editions){
     const key=e.storageKey+":"+uid;
     if(localStorage.getItem(key)!==null)profiles[e.id]=merge(read(e,key),profiles[e.id]||V2.defaultStats(),e);
    }
    if(restore(profiles,"旧連携データ"))done();else message("引き継ぎは行っていません。");
   }
  }catch(err){message(err?.code?"認証または通信ができませんでした。別のブラウザで再試行してください。":err.message||"保存処理に失敗しました。");}
  finally{if(b.dataset.localSave==="migrate"&&migration&&!migration.ready()){b.dataset.localSave="prepare";b.textContent="旧データを引き継ぐ"}setBusy(false)}
 }
 async function onFile(e){
  if(!e.target.matches?.("[data-save-file]"))return;
  const f=e.target.files?.[0];e.target.value="";if(!f||busy||window.AnkiMaintenance?.blocked())return;
  setBusy(true);
  try{assert(f.size<=8*1024*1024,"保存ファイルが大きすぎます。");const profiles=decode(parse(await f.text()));if(window.AnkiMaintenance?.blocked())throw Error("メンテナンス中です。");if(restore(profiles,"保存ファイル"))done();else message("読み込みは行っていません。")}
  catch(err){message("読み込みできませんでした。"+(err instanceof SyntaxError?"保存ファイルを確認してください。":err.message))}
  finally{setBusy(false)}
 }
 document.addEventListener("click",click);document.addEventListener("change",onFile);
 return {markup,about,clean,decode,envelope,current,plan,commit,merge,recover,get recoveryError(){return recoveryError}};
})();
