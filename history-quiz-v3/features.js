"use strict";
const V2=(()=>{
 const ACTIVE=window.ANKI_EDITION;
 const EDITION=ACTIVE.title;
 const defs=[
  {id:"easy",title:"石像の征服者",rank:"銅",mode:"easy",level:"易しい",condition:"易しいを完全撃破",enemy:2},
  {id:"normal",title:"青銅の勇者",rank:"銀",mode:"normal",level:"ふつう",condition:"ふつうを完全撃破",enemy:2},
  {id:"hard",title:"古代龍の討伐者",rank:"金",mode:"hard",level:"難しい",condition:"難しいを完全撃破",enemy:2},
  {id:"oni60",title:"魔王への挑戦者",rank:"銀",mode:"oni",level:"鬼",condition:"鬼で正答率60%以上",tier:2,threshold:.6},
  {id:"oni80",title:"魔王を追い詰めし者",rank:"金",mode:"oni",level:"鬼",condition:"鬼で正答率80%以上",tier:3,threshold:.8},
  {id:"oni90",title:"魔王を凌ぐ者",rank:"白金",mode:"oni",level:"鬼",condition:"鬼で正答率90%以上",tier:4,threshold:.9},
  {id:"oni100",title:"魔王討伐者",rank:"虹",mode:"oni",level:"鬼",condition:"鬼で全問正解",tier:5,threshold:1}
 ];
 const cardDefs=edition=>Array.isArray(edition.cardDefs)?edition.cardDefs:defs.filter(d=>!edition.noOni||d.mode!=="oni").map(d=>{const title=edition.mobCardTitles?.[d.id]||edition.challengeEnemy?.cardTitles?.[d.id];return title?{...d,title}:d});
 const stockIds=["easy","normal","hard"];
 const stockRates={easy:1/3,normal:1/2,hard:1};
 const emptyWallet=()=>Object.fromEntries(stockIds.map(k=>[k,{earned:[],spent:[],cleared:false}]));
 const cleanTokens=a=>[...new Set((Array.isArray(a)?a:[]).filter(v=>typeof v==="string"&&v.length>0&&v.length<=120))].sort();
 const cleanWallet=w=>Object.fromEntries(stockIds.map(k=>[k,{earned:cleanTokens(w?.[k]?.earned),spent:cleanTokens(w?.[k]?.spent),cleared:w?.[k]?.cleared===true}]));
 const mergeWallet=(a,b)=>Object.fromEntries(stockIds.map(k=>[k,{earned:cleanTokens([...a[k].earned,...b[k].earned]),spent:cleanTokens([...a[k].spent,...b[k].spent]),cleared:a[k].cleared||b[k].cleared}]));
 const stockTokens=(p,k)=>{if(!stockIds.includes(k))return [];const w=p.cardWallet?.[k],used=new Set(w?.spent||[]);return (w?.earned||[]).filter(t=>!used.has(t))};
 const stockCount=(p,k)=>stockTokens(p,k).length;
 const spendable=(p,edition=ACTIVE)=>cardDefs(edition).filter(d=>stockIds.includes(d.id)&&stockCount(p,d.id)>0);
 function spendCard(p,k){
  const token=stockTokens(p,k)[0];if(!token)return false;
  p.cardWallet[k].spent=cleanTokens([...p.cardWallet[k].spent,token]);
  if(!stockCount(p,k))delete p.cards[k];
  return true;
 }
 const sameEdition=(r,edition)=>!r?.edition||r.edition===edition.title;
 const defaultStats=()=>({best:0,records:{},hardCleared:false,challengeBest:0,challengeRun:null,history:[],cards:{},reviewMemory:{},cardWallet:emptyWallet()});
 const date=t=>new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}).format(new Date(t));
 const rate=r=>r.total?Math.round(r.correct/r.total*1000)/10:0;
 const id=()=>globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);
 const byDate=(a,b)=>b.at-a.at||String(b.id).localeCompare(String(a.id));
 const good=(a,b)=>!b||a.correct/a.total>b.correct/b.total||a.correct/a.total===b.correct/b.total&&(a.score>b.score||a.score===b.score&&a.at>b.at);
 const earnedStandard=(r,edition=ACTIVE)=>{
  if(!r||!sameEdition(r,edition)||!r.total||!r.full)return [];
  const catalog=cardDefs(edition);
  const level=r.mode==="oni"?catalog.reduce((n,d,i)=>d.mode==="oni"&&r.correct/r.total>=d.threshold?i:n,-1):r.win?catalog.findIndex(d=>d.id===r.mode):-1;
  return level<0?[]:catalog.slice(0,level+1);
 };
 const putCard=(cards,d,r)=>{
  const old=cards[d.id];
  if(!old||good(r,old.record)){cards[d.id]={record:r,earnedAt:old?.earnedAt||r.at,definition:d.mode==="quest"?d:undefined};return !old}
  return false;
 };
 function expandStandardCards(d,edition=ACTIVE){
  // Rebuild permanent awards from past achievements. Stock, unlike a permanent award, is never rebuilt from history.
  const candidates=[...d.history,...Object.values(d.cards).map(c=>c?.record)].filter(Boolean).sort((a,b)=>a.at-b.at);
  const legacy=!d.cardWallet;
  for(const r of candidates)for(const def of [...earnedStandard(r,edition),...Review.earned(r,edition)]){
   if(!stockIds.includes(def.id)||legacy||stockCount(d,def.id)&&!d.cards[def.id])putCard(d.cards,def,r);
  }
  if(legacy){
   d.cardWallet=emptyWallet();
   for(const k of stockIds){
    if(d.cards[k]?.record)d.cardWallet[k].earned=["initial:"+k];
    d.cardWallet[k].cleared=candidates.some(r=>r.mode===k&&r.full&&r.win&&sameEdition(r,edition));
   }
  }
  for(const k of stockIds)if(!stockCount(d,k))delete d.cards[k];
  grantSecret(d,edition);
  return d;
 }
 function grantSecret(profile,edition=ACTIVE){
  const def=Review.secretDef(edition),rec=Review.secretRecord(profile,edition);
  return def&&rec&&putCard(profile.cards,def,rec)?def:null;
 }
 const uniqHistory=rows=>[...new Map(rows.filter(x=>x&&typeof x.id==="string"&&Number.isFinite(x.at)&&x.total>0&&x.correct>=0&&x.correct<=x.total).map(x=>[x.id,x])).values()].sort(byDate).slice(0,30);
 function sanitize(raw,edition=ACTIVE){
  const d=defaultStats();if(!raw||typeof raw!=="object")return d;
  d.best=Math.max(0,Number(raw.best)||0);d.challengeBest=Math.max(0,Number(raw.challengeBest)||0);d.hardCleared=!!raw.hardCleared;
  d.records=raw.records&&typeof raw.records==="object"&&!Array.isArray(raw.records)?raw.records:{};
  d.challengeRun=raw.challengeRun?.version===3?raw.challengeRun:null;
  d.reviewMemory=Review.clean(raw.reviewMemory);
  d.cardWallet=raw.cardWallet&&typeof raw.cardWallet==="object"&&!Array.isArray(raw.cardWallet)?cleanWallet(raw.cardWallet):null;
  d.history=uniqHistory((Array.isArray(raw.history)?raw.history:[]).filter(r=>sameEdition(r,edition)));d.cards=raw.cards&&typeof raw.cards==="object"&&!Array.isArray(raw.cards)?Object.fromEntries(Object.entries(raw.cards).filter(([,c])=>c?.record&&sameEdition(c.record,edition))):{};
  return expandStandardCards(d,edition);
 }
 function readStats(key,edition=ACTIVE){try{
  const raw=localStorage.getItem(key);
  if(raw){const d=sanitize(JSON.parse(raw),edition);try{localStorage.setItem(key,JSON.stringify(d))}catch{}return d}
  // Copy V2 once into the corresponding V3 chapter. Never modify a previous version.
  if(key===edition.storageKey){
   const legacy=edition.legacyKey?localStorage.getItem(edition.legacyKey):null;
   const earlier=!legacy&&edition.legacyV1Key?localStorage.getItem(edition.legacyV1Key):null;
   const d=sanitize(JSON.parse(legacy||earlier||"null"),edition);
   try{localStorage.setItem(key,JSON.stringify(d))}catch{}return d;
  }
 }catch{}return defaultStats()}
 function merge(local,remote,edition=ACTIVE){
  const a=sanitize(local,edition),b=sanitize(remote,edition),out={...a,best:Math.max(a.best,b.best),challengeBest:Math.max(a.challengeBest,b.challengeBest),hardCleared:a.hardCleared||b.hardCleared,history:uniqHistory([...a.history,...b.history]),cards:{...a.cards},records:{...a.records},reviewMemory:Review.mergeMemory(a.reviewMemory,b.reviewMemory),cardWallet:mergeWallet(a.cardWallet,b.cardWallet)};
  Object.entries(b.cards).forEach(([k,v])=>{if(v?.record&&good(v.record,out.cards[k]?.record))out.cards[k]=v});
  Object.entries(b.records).forEach(([k,v])=>{const old=out.records[k];if(!old)out.records[k]=v;else out.records[k]={right:Math.max(old.right||0,v.right||0),wrong:Math.max(old.wrong||0,v.wrong||0),mastered:(v.updatedAt||0)>(old.updatedAt||0)?!!v.mastered:!!old.mastered,updatedAt:Math.max(v.updatedAt||0,old.updatedAt||0),lastMiss:(v.lastMiss?.at||0)>(old.lastMiss?.at||0)?v.lastMiss:old.lastMiss}});
  return expandStandardCards(out,edition);
 }
 const cardDef=(r)=>({id:"quest:"+r.questId,title:"緊急討伐・"+r.title,rank:"金",mode:"quest",level:"限定",condition:"クエスト80%以上",enemy:2});
 function recordFinish(g){
  if(g.attempts<=0||g.savedV2)return;g.savedV2=true;
  const full=g.quest?g.attempts===g.quest.total:g.challenge?g.attempts===challengeTotal:g.review?g.attempts===g.reviewTotal:g.win||g.lives===0;
  const r={id:id(),at:Date.now(),mode:g.quest?"quest":g.challenge?"oni":g.review?"review":g.diff,title:g.quest?g.quest.title:g.challenge?"鬼":g.review?"復習":DIFF[g.diff].label,range:g.range,score:g.score,correct:g.correct,total:g.attempts,win:!!g.win,full:!!full,questId:g.quest?.id||"",edition:EDITION,hintUses:g.hintUses||0,continues:g.continues||0,wrongQuestions:(g.results||[]).filter(x=>!x.correct).map(x=>({id:x.id,t:x.t,diff:g.diff,...(x.spec?{spec:x.spec}:{})}))};
  stats.history=uniqHistory([r,...stats.history]);g.awards=[];
  const previous=Review.current(stats,ACTIVE);
  const earned=g.quest?(g.win&&full?[cardDef(r)]:[]):g.review?[]:earnedStandard(r);
  const direct=stockIds.includes(r.mode)&&r.win&&r.full;
  if(direct){
   const w=stats.cardWallet[r.mode],first=!w.cleared;
   w.cleared=true;g.cardDrop=first||Math.random()<stockRates[r.mode];
   if(g.cardDrop)w.earned=cleanTokens([...w.earned,"run:"+r.id]);
  }
  for(const d of earned){
   if(stockIds.includes(d.id)){
    const w=stats.cardWallet[d.id];
    if(direct&&d.id===r.mode){
     if(g.cardDrop){putCard(stats.cards,d,r);g.awards.push(d.title+" ×1")}
    }else if(w.earned.length===0){
     // The first upper achievement also unlocks unowned lower titles exactly once.
     w.earned=["initial:"+d.id];putCard(stats.cards,d,r);g.awards.push(d.title+" ×1");
    }
   }else if(putCard(stats.cards,d,r))g.awards.push(d.title)
  }
  if(g.review&&ACTIVE.reviewCharacter){
   const memory={id:r.id+":memory",at:r.at,mode:"memory",title:"復習",edition:EDITION,range:"review",score:0,correct:Review.count(stats,ACTIVE),total:ACTIVE.total,win:true,full:true};
   for(const d of Review.earned(memory,ACTIVE))if(putCard(stats.cards,d,memory))g.awards.push(d.title);
  }
  const secret=grantSecret(stats,ACTIVE);
  if(secret)g.awards.push(secret.title);
  const evolved=Review.current(stats,ACTIVE);
  if(evolved&&evolved.id!==previous?.id)g.evolution=evolved;
  queueCloud();
 }
 function queueCloud(){window.ankiCloud?.queue?.()}
 function resultAwards(){
  const g=game;if(!g?.savedV2)return;
  const root=app.querySelector(".receipt-actions")||app.querySelector(".summary")||app.querySelector(".quest-result");
  if(!root)return;
  const wrap=document.createElement("div");wrap.className="result-awards";
  const e=g.evolution;
  if(e){
   wrap.classList.add("evolution-award");
   wrap.innerHTML='<div class="evolution-message">'+(!g.review?'<canvas class="evolution-pixel" width="64" height="64" aria-hidden="true"></canvas>':'')+'<div><span class="award-label">'+(e.secret?"秘められた姿が覚醒":"進化達成")+'</span><strong>'+esc(e.title+" "+e.character.name)+'</strong>'+rarityMarkup(e)+'</div></div><button class="secondary" data-view="collection">カードを見る</button>';
   if(!g.review)Review.draw(wrap.querySelector(".evolution-pixel"),e.tier,e.character);
  }else wrap.innerHTML=(g.awards?.length?'<span class="award-label">新しいカード獲得</span><strong>'+g.awards.map(esc).join(" ／ ")+'</strong>':(g.cardDrop===false?'<span>今回はカード獲得なし</span>':(typeof deviceSaved!=="undefined"&&!deviceSaved&&!window.ankiCloud?.user?'<span>端末に保存できませんでした</span>':'<span>成績を保存しました</span>')))+'<button class="secondary" data-view="collection">カードを見る</button>';
  const count=!ACTIVE.noPrint?window.Worksheet?.fromResult(g).length||0:0;
  if(count){const button=document.createElement("button");button.className="personal-print-action result-print";button.dataset.worksheet="result";button.innerHTML="<span><strong>個人別復習プリント</strong><small>今回間違えた "+count+"問</small></span><span aria-hidden=\"true\">›</span>";root.appendChild(button)}
  root.appendChild(wrap);
  if(window.ankiCloud?.user||typeof deviceSaved!=="undefined"&&!deviceSaved){
   const status=document.createElement("small");status.className="result-save-status";status.dataset.cloudSaveStatus="";
   status.setAttribute?.("role","status");status.textContent=window.ankiCloud?.user?window.ankiCloud.status:"端末に保存できませんでした。";root.appendChild(status);
  }
 }
 const cloudPanel=()=>{
  const c=window.ankiCloud;if(!c?.enabled)return '<div class="sync-controls" data-cloud-panel><small class="save-note">'+(typeof deviceSaved!=="undefined"&&!deviceSaved?"端末に保存できませんでした。":"この端末に保存中")+'</small></div>';
  const disabled=!c.ready||c.busy?' disabled':'';
  return '<div class="sync-controls" data-cloud-panel><small class="save-note" role="status">'+esc(!c.user&&typeof deviceSaved!=="undefined"&&!deviceSaved?"端末に保存できませんでした。":c.status||"この端末に保存中")+'</small>'+(!c.user?'<button class="secondary" data-cloud="login"'+disabled+'>Googleで連携</button>':'<button class="secondary" data-cloud="sync"'+(c.syncing?' disabled':'')+disabled+'>同期</button><button class="secondary" data-cloud="logout"'+disabled+'>ログアウト</button>')+'</div>';
 };
 function history(){
  const rows=stats.history;
  app.innerHTML=studyTabs('history')+'<section class="pagebox v2-page"><div class="pagehead"><div><h2>成績記録</h2><p>最新 '+rows.length+' / 30 件</p></div>'+cloudPanel()+'</div><div class="history-best"><span>通常バトル最高得点 <strong>'+stats.best.toLocaleString("ja-JP")+' 点</strong></span>'+(!ACTIVE.noOni?'<span>鬼 最高得点 <strong>'+stats.challengeBest.toLocaleString("ja-JP")+' 点</strong></span>':'')+'</div><div class="history-list">'+(rows.length?rows.map(r=>'<article class="history-row"><div class="history-info"><span class="hist-edition">'+esc(r.edition)+'</span><strong>'+esc(r.title)+'</strong><small>'+esc(date(r.at))+'　'+(r.full?(r.win?"クリア":"終了"):"中断")+(r.mode==="oni"?"　ヒント "+(r.hintUses||0)+"回":r.continues?"　コンティニュー "+r.continues+"回":"")+'</small></div><div class="hist-correct"><strong>'+r.correct+'<small> / '+r.total+'問</small></strong><span>'+esc(rate(r))+'%</span></div><div class="hist-score"><small>得点</small><strong>'+Number(r.score).toLocaleString("ja-JP")+'</strong></div>'+(!ACTIVE.noPrint&&window.Worksheet?.fromHistory(r).length?'<button class="history-print" data-worksheet="history" data-history-id="'+esc(r.id)+'">復習プリント</button>':'')+'</article>').join(""):'<div class="empty"><strong>まだ成績記録がありません</strong>バトルを終了すると記録されます。</div>')+'</div></section>';
 }
 const rankClass={"銅":"bronze","銀":"silver","金":"gold","白金":"platinum","虹":"rainbow"};
 // Render all rarities on the same five-star scale without changing saved card IDs, ranks or requirements.
 const rankStars={"銅":1,"銀":2,"金":3,"白金":4,"虹":5};
 function rarityMarkup(d){
  const n=rankStars[d.rank]||3;
  return '<span class="collect-rank" role="img" aria-label="レア度 '+n+' / 5">'+
   '<span class="rarity-filled" aria-hidden="true">'+'★'.repeat(n)+'</span>'+
   '<span class="rarity-empty" aria-hidden="true">'+'☆'.repeat(5-n)+'</span></span>';
 }
 function renderCard(d,r,i,sample=false,edition=ACTIVE,options={}){
  const locked=!r,rank=rankClass[d.rank]||"gold";
  const source=r&&r.mode!==d.mode?(r.mode==="oni"?"鬼":r.title):"";
  const scope=({meiji:"明治",prewar:"大正・昭和戦前",postwar:"戦後・現代"}[r?.range])|| (r?.range==="temple"?"寺院のみ":r?.range==="site"?"遺跡・古墳のみ":"");
  const memory=d.mode==="memory",concealed=memory&&locked&&d.tier>0&&!sample;
  const enemyName=memory?d.character.name:d.mode==="oni"?challengeEnemyFor(edition).title+" "+challengeEnemyFor(edition).name:enemiesFor(edition)[d.mode==="quest"?"hard":d.mode]?.[d.enemy||2]?.name||"";
  const name=concealed?"？？？":d.title;
  const state=options.current?"現在の姿":options.next?"次の姿":d.secret?"秘伝":d.level;
  const record=r?'<div class="collect-percent">'+rate(r)+'<small>%</small></div><div class="collect-meta"><span>'+r.correct+' / '+r.total+' '+(memory?"語定着":"問正解")+'</span>'+(memory?'':'<b>'+r.score.toLocaleString("ja-JP")+' 点</b>')+'</div><div class="collect-date">'+(source?esc(source)+"で獲得　":"")+(scope?esc(scope)+"　":"")+(sample?"見本":esc(date(r.at).split(" ")[0]))+'</div>'+(options.stock>0?'<div class="collect-stock">所持 <b>'+options.stock+'</b> 枚</div>':''):'<div class="collect-condition">'+esc(d.condition)+'</div><span class="collect-date">—</span>';
  return '<article class="collect-card '+rank+(memory?" memory-card":"")+(d.secret?" secret-card":"")+(options.current?" evolution-current":"")+(options.next?" evolution-next":"")+(locked?" card-locked":"")+(sample?" card-sample":"")+'"><div class="collect-top"><span>'+esc(state)+'</span>'+rarityMarkup(d)+'</div><div class="collect-edition">'+esc(r?.edition||edition.title)+'</div><h3>'+esc(name)+'</h3><div class="collect-enemy">'+esc(enemyName)+'</div><div class="collect-art"><span class="art-orbit"></span><canvas class="collect-pixel" id="collect-'+i+'" width="'+((d.mode==="oni"||memory)?64:32)+'" height="'+((d.mode==="oni"||memory)?64:32)+'" aria-label="'+esc(concealed?"未獲得の進化姿":enemyName)+'のドット絵"></canvas>'+(locked?'<span class="lock-label">未獲得</span>':'<span class="art-seal">'+(d.secret?"秘":memory?"学":"討")+'</span>')+'</div><div class="collect-record">'+record+'</div>'+(memory&&r&&d.character.intro?'<p class="review-card-intro">'+esc(d.character.intro)+'</p>':"")+(sample?'<span class="sample-stamp">見本</span>':'')+'</article>';
 }
 function drawCard(d,i,concealed=false,edition=ACTIVE){
  const canvas=$("#collect-"+i);
  if(d.mode==="oni")drawResultBoss(canvas,d.tier,edition);
  else if(d.mode==="memory")Review.draw(canvas,concealed?0:d.tier,d.character);
  else drawEnemy(d.enemy||2,d.mode==="quest"?"hard":d.mode,canvas,edition);
 }
 function catalogFor(edition,profile){
  const standard=cardDefs(edition);
  const review=Review.defs(edition);
  const secret=Review.secretDef(edition);
  if(secret&&profile.cards[secret.id]?.record)review.push(secret);
  const special=Object.values(profile.cards).filter(c=>c?.definition?.mode==="quest"&&sameEdition(c.record,edition)).map(c=>c.definition);
  const catalog=[...review,...standard,...special],got=catalog.filter(d=>profile.cards[d.id]?.record&&sameEdition(profile.cards[d.id].record,edition)).length;
  return {edition,profile,catalog,review,standard,special,got};
 }
 // Shared layout for chapter and archive; the current evolution is marked, not a new menu.
 function cardGroups(g,drawings){
  const render=(d,options={})=>{
   const n=drawings.length,r=g.profile.cards[d.id]?.record;
   drawings.push([d,n,!r&&d.mode==="memory"&&d.tier>0,g.edition]);
   return renderCard(d,r,n,false,g.edition,{...options,stock:stockIds.includes(d.id)?stockCount(g.profile,d.id):0});
  };
  const current=Review.current(g.profile,g.edition),next=g.review.find(d=>!d.secret&&!g.profile.cards[d.id]);
  const count=Review.count(g.profile,g.edition);
  const memory=g.review.length?'<section class="card-group evolution-group"><div class="card-group-head"><h3>復習進化 <small>'+esc(g.edition.reviewCharacter.name)+'</small></h3><span class="memory-count">定着 <span class="memory-help-wrap"><button type="button" class="memory-help" aria-label="定着の基準" aria-describedby="memory-tip-'+esc(g.edition.id)+'" aria-expanded="false">?</button><span class="memory-tip" id="memory-tip-'+esc(g.edition.id)+'" role="tooltip">ヒントなしで正解し、7日以上後の復習でも正解すると定着。間違えると未定着に戻ります。</span></span> <b>'+count+'</b> / '+g.edition.total+'語</span></div><div class="evolution-track" role="progressbar" aria-label="定着した語句" aria-valuemin="0" aria-valuemax="'+g.edition.total+'" aria-valuenow="'+count+'"><span style="width:'+Math.min(100,100*count/g.edition.total)+'%"></span></div><div class="collect-grid evolution-grid">'+g.review.map(d=>render(d,{current:current?.id===d.id,next:next?.id===d.id})).join("")+'</div></section>':'';
  const group=(title,cards)=>cards.length?'<section class="card-group"><div class="card-group-head"><h3>'+title+'</h3></div><div class="collect-grid">'+cards.map(d=>render(d)).join("")+'</div></section>':'';
  return memory+group("討伐カード",g.standard)+group("限定カード",g.special);
 }
 function collection(){
  const g=catalogFor(ACTIVE,stats),drawings=[];
  app.innerHTML='<section class="pagebox v2-page collection-page"><div class="pagehead"><div><h2>称号コレクション</h2><p>'+esc(EDITION)+'</p></div><div class="collection-counter"><strong>'+g.got+' / '+g.catalog.length+'</strong><span>枚獲得</span></div></div>'+cardGroups(g,drawings)+'</section>';
  drawings.forEach(([d,n,concealed,edition])=>drawCard(d,n,concealed,edition));
 }
 function allGroups(){return [...window.ANKI_EDITIONS].sort((a,b)=>Number(!!b.basic)-Number(!!a.basic)).map(e=>catalogFor(e,readStats(e.storageKey+(window.ankiCloud?.user?.uid?":"+window.ankiCloud.user.uid:""),e)))}
 // Original pixel-art backdrop for the game's opening screen.
 function titleLandscape(canvas){
  if(!canvas)return;
  const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
  const fill=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b)};
  const poly=(color,points)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
  const sky=["#171728","#201b31","#2e213b","#46273b","#65303f","#873943","#af4d46","#c96f50"];
  sky.forEach((col,i)=>fill(col,0,i*14,w,14));
  // A stepped sun and layered mountain silhouettes. All art is original.
  for(let y=-33;y<=33;y++){const half=Math.floor(Math.sqrt(33*33-y*y));fill(y<8?"#ffd98d":"#efac5b",225-half,43+y,half*2+1,1)}
  poly("#7a454c",[[0,93],[0,81],[28,67],[52,75],[80,56],[109,80],[130,59],[157,75],[191,56],[211,71],[244,53],[288,79],[288,140],[0,140]]);
  poly("#4e3448",[[0,97],[43,69],[75,91],[101,80],[140,100],[168,76],[194,96],[218,83],[255,103],[288,72],[288,140],[0,140]]);
  poly("#2f293b",[[0,103],[30,87],[60,107],[86,92],[116,110],[154,96],[192,109],[226,94],[250,104],[288,89],[288,140],[0,140]]);
  // Distant pagoda, foreground ridge and floating sparks.
  for(let level=0;level<5;level++){const y=49+level*11,half=5+level*2;
   fill("#262333",266-half+2,y+3,half*2-3,10);poly("#262333",[[266-half-3,y+3],[266-half,y+1],[266-3,y],[266-2,y-3],[269,y-3],[270,y],[266+half,y+1],[266+half+3,y+3],[266+half+3,y+5],[266-half-3,y+5]]);
  }
  fill("#262333",266,42,2,8);
  poly("#1a1b29",[[0,119],[20,115],[44,117],[68,113],[100,118],[130,113],[171,116],[198,119],[231,115],[264,113],[288,119],[288,140],[0,140]]);
  for(let i=0;i<40;i++){let x=(i*47+19)%w,y=(i*31+7)%113;fill(i%3===0?"#f9c76b":"#cf7350",x,y,i%3===0?2:1,i%3===0?2:1)}
 }
 function chronicleLink(collection=false){
  const path="chronicle.html"+(collection?"#cards":"");
  const href=esc(window.AnkiMaintenance?.studentUrl(path)||path);
  return '<a class="edition-tile theme-chronicle'+(collection?' chronicle-collection-link':'')+'" href="'+href+'"><div class="edition-tile-copy"><span class="chronicle-opening-date">2027年4月公開予定</span><h3>'+(collection?'通史編　カード':'通史編')+'</h3><span>'+(collection?'全96枚・1プリント1枚':'全96プリント・全96カード')+'</span></div><span class="chronicle-tile-book" aria-hidden="true"><i></i><i></i></span><span class="edition-go">見る <b aria-hidden="true">›</b></span></a>';
 }
 function titleHome(){
  const groups=allGroups(),got=groups.reduce((n,g)=>n+g.got,0),total=groups.reduce((n,g)=>n+g.catalog.length,0);
  app.innerHTML='<div class="title-wrap"><header class="title-hero"><canvas class="title-landscape" id="title-landscape" width="288" height="140" aria-hidden="true"></canvas><div class="title-hero-copy"><span class="title-mark" aria-hidden="true">討</span><h1><span>【日本史】</span>暗記討伐</h1><p>覚えた知識で、魔王に挑め。</p></div><div class="title-characters"><div class="title-sunburst" aria-hidden="true"></div><canvas class="title-minion" id="title-minion" width="32" height="32" aria-hidden="true"></canvas><canvas id="title-boss" width="48" height="48" aria-label="'+esc(challengeEnemyFor(window.ANKI_EDITIONS[0]).title+" "+challengeEnemyFor(window.ANKI_EDITIONS[0]).name)+'"></canvas><canvas class="title-dragon" id="title-dragon" width="32" height="32" aria-hidden="true"></canvas></div></header><section class="edition-select"><h2>編を選ぶ</h2><div class="edition-grid">'+chronicleLink()+groups.map(g=>'<a class="edition-tile theme-'+esc(g.edition.theme)+'" data-world-edition="'+esc(g.edition.id)+'" href="'+esc(window.AnkiMaintenance?.studentUrl(g.edition.path)||g.edition.path)+'"><div class="edition-tile-copy"><h3>'+esc(g.edition.title)+'</h3><span>'+(g.edition.noOni?'初心者の森：全'+g.edition.total+'項目':'鬼：全'+g.edition.total+'問')+'　　称号 '+g.got+'/'+g.catalog.length+'</span></div><span class="edition-go">挑戦する <b aria-hidden="true">›</b></span></a>').join("")+'<a class="edition-tile theme-teacher-challenge" href="'+esc(window.AnkiMaintenance?.studentUrl("challenge.html")||"challenge.html")+'"><div class="edition-tile-copy"><h3>先生からの挑戦</h3><span>先生のオリジナル問題</span></div><span class="edition-go">挑戦する <b aria-hidden="true">›</b></span></a></div></section><button class="all-titles-button" data-view="allcards"><span class="title-card-symbol" aria-hidden="true"><i>討</i></span><span class="title-card-copy"><strong>すべての称号</strong><small>獲得 '+got+' / '+total+' 枚</small><span class="title-progress" aria-hidden="true"><i style="width:'+(total?100*got/total:0)+'%"></i></span></span><span class="title-card-go" aria-hidden="true">›</span></button><div class="title-cloud">'+cloudPanel()+'</div><p class="title-playtime">推奨プレイ時間10分</p></div>';
  titleLandscape($("#title-landscape"));drawEnemy(0,"easy",$("#title-minion"));drawEnemy(2,"hard",$("#title-dragon"));drawEnemy(2,"challenge",$("#title-boss"));window.WorldScene?.paintTiles(groups);
 }
 function allCollection(){
  const groups=allGroups(),total=groups.reduce((n,g)=>n+g.catalog.length,0),got=groups.reduce((n,g)=>n+g.got,0),drawings=[];
  app.innerHTML='<div class="all-collection"><div class="all-collection-head"><button class="secondary" data-view="title">タイトルへ</button><div><h1>すべての称号</h1><p>獲得 '+got+' / '+total+' 枚</p></div></div>'+chronicleLink(true)+groups.map(g=>'<section class="pagebox collection-page global-edition"><div class="pagehead"><h2>'+esc(g.edition.title)+'</h2><strong>'+g.got+' / '+g.catalog.length+' 枚</strong></div>'+cardGroups(g,drawings)+'</section>').join("")+'</div>';
  drawings.forEach(([d,n,concealed,edition])=>drawCard(d,n,concealed,edition));
 }
 function previewRainbow(){
  if(new URLSearchParams(location.search).get("review")==="1"&&ACTIVE.reviewCharacter){
   const cards=Review.defs(ACTIVE),secret=Review.secretDef(ACTIVE);
   if(secret&&new URLSearchParams(location.search).get("secret")==="1")cards.push({...secret,threshold:1});
   app.innerHTML='<section class="pagebox collection-page review-sample"><div class="pagehead"><h2>'+esc(ACTIVE.reviewCharacter.name+"　進化の姿")+'</h2></div><div class="collect-grid evolution-grid">'+cards.map((d,i)=>renderCard(d,{mode:"memory",title:"復習",edition:EDITION,score:0,correct:Math.ceil(ACTIVE.total*d.threshold),total:ACTIVE.total},i,true,ACTIVE)).join("")+'</div></section>';
   cards.forEach((d,i)=>drawCard(d,i));return;
  }
  const d=cardDefs(ACTIVE).at(-1),r={mode:"oni",title:"鬼",edition:EDITION,score:22700,correct:ACTIVE.total,total:ACTIVE.total};
  app.innerHTML='<div class="card-demo"><h2>星5カードの見本</h2>'+renderCard(d,r,0,true)+'</div>';
  drawCard(d,0);
 }
 let available=[],loaded=false,questError=false;
 const active=q=>q&&q.enabled===true&&Number.isFinite(Date.parse(q.start))&&Number.isFinite(Date.parse(q.end))&&Date.now()>=Date.parse(q.start)&&Date.now()<Date.parse(q.end);
 function normalizeQuests(raw){
  return (Array.isArray(raw?.quests)?raw.quests:[]).filter(q=>q&&typeof q.id==="string"&&/^[a-zA-Z0-9_-]{1,60}$/.test(q.id)&&typeof q.title==="string"&&q.title.trim()&&q.title.length<=60&&active(q)).map(q=>{
   const valid=[...new Set(Array.isArray(q.ids)?q.ids:[])].filter(id=>DATA.some(d=>d.id===id));
   const seen=new Set();const ids=valid.filter(id=>{const name=DATA.find(d=>d.id===id).name;if(seen.has(name))return false;seen.add(name);return true});
   return {id:q.id,title:q.title,enabled:true,start:q.start,end:q.end,ids,total:ids.length};
  }).filter(q=>q.total>0);
 }
 let fetching=null;
 async function refreshQuests(){
  if(fetching)return fetching;
  fetching=(async()=>{try{
   const response=await fetch((window.ANKI_ASSET_BASE||"")+(ACTIVE.questFile||"quests.json")+"?check="+Math.floor(Date.now()/15000),{cache:"no-store"});if(!response.ok)throw Error("quest");const raw=await response.json();
   available=normalizeQuests(raw);loaded=true;questError=false;
  }catch{questError=true}
  finally{fetching=null}
  if(view==="quests")quests();
  if(view==="home")homeExtras();
  if(!maintenanceBlocked()&&game?.quest&&!game.finished&&!game.cardBusy&&!questError&&!questStillOpen(game.quest))cancelQuest();
  return !questError})();
  return fetching;
 }
 function questStillOpen(q){return Date.now()<Date.parse(q.end)&&available.some(a=>a.id===q.id&&a.start===q.start&&a.end===q.end&&a.title===q.title&&a.ids.join(",")===q.ids.join(","))}
 function homeExtras(){
  const button=app.querySelector(".quest-home");if(!button)return;
  const activeList=available.filter(active);
  const state=questError?"開催情報を取得できません":!loaded?"開催情報を確認中":activeList.length?activeList.length+"件 開催中":"開催中のクエストなし";
  const label=button.querySelector(".quest-state");
  if(label&&label.textContent!==state)label.textContent=state;
  button.classList.toggle("quest-open",activeList.length>0&&!questError);
 }
 function quests(){
  const list=available.filter(active);
  app.innerHTML='<section class="pagebox v2-page"><div class="pagehead"><div><h2>緊急クエスト</h2><p>'+(!loaded&&!questError?"確認中":list.length+" 件開催中")+'</p></div><button class="secondary" data-quest-refresh="1">更新</button></div>'+(questError?'<p class="quest-warning">最新の開催情報を取得できません。通信状況を確認してください。</p>':'')+(list.length?'<div class="quest-list">'+list.map(q=>'<article class="quest-item"><div class="quest-banner">期間限定</div><h3>'+esc(q.title)+'</h3><p>'+q.total+'問 ／ 80%以上で限定カード獲得</p><p class="muted">終了：'+esc(date(Date.parse(q.end)))+'</p><button class="primary" data-quest-start="'+esc(q.id)+'" '+(questError?"disabled":"")+'>挑戦する</button></article>').join("")+'</div>':'<div class="empty"><strong>'+(!loaded&&!questError?"開催情報を確認しています":"現在開催中のクエストはありません")+'</strong></div>')+'</section>';
 }
 async function startQuest(qid){
  if(maintenanceBlocked()||restoringMaintenance)return;
  if(cloudAccountPending()){alert("保存データを確認中です。少し待ってから挑戦してください。");return}
  const before=view;if(!await refreshQuests()||view!==before||cloudAccountPending()||maintenanceBlocked()||restoringMaintenance)return;
  const q=available.find(q=>q.id===qid&&active(q));if(!q){if(view==="quests")quests();return}
  const formats=[];const deck=shuffle(q.ids).map(id=>{if(!formats.length)formats.push(...shuffle(TYPE_KEYS));return {id,t:nextFormat(DATA.find(d=>d.id===id),formats.shift(),"hard")}});
  game={source:DATA,deck,typeDeck:[],diff:"hard",range:"all",review:false,challenge:false,quest:{...q},stage:2,hp:q.total,maxLives:3,lives:3,continues:0,hintUses:0,score:0,streak:0,correct:0,attempts:0,qNumber:0,finished:false,results:[],hint:false};
  view="battle";document.querySelectorAll(".nav").forEach(x=>x.classList.toggle("active",x.dataset.view==="home"));nextQuestion();window.scrollTo({top:0,behavior:"instant"});
 }
 function cancelQuest(){game=null;view="quests";document.querySelectorAll(".nav").forEach(x=>x.classList.toggle("active",x.dataset.view==="quests"));render();alert("この緊急クエストは終了または変更されました。");}
 function questArena(g){
  return '<aside class="arena difficulty-hard" id="arena"><div class="arenahead"><span class="label">緊急クエスト</span><span class="stagecounter"><b>'+g.qNumber+'</b> / '+g.quest.total+' 問</span></div><div class="enemybox" id="enemybox"><canvas id="enemy" class="enemycanvas" width="32" height="32"></canvas></div><div class="enemytag">期間限定</div><div class="enemyname">'+esc(g.quest.title)+'</div><div class="hpblock"><div class="hp-label"><span>残り問題</span><strong>'+(g.quest.total-g.attempts)+' / '+g.quest.total+'</strong></div><div class="hp challenge-hp"><span style="width:'+((g.quest.total-g.attempts)/g.quest.total*100)+'%"></span></div></div><div class="arena-foot"><div><span class="small-stat">自分の体力</span><span class="hearts" aria-label="残り'+g.lives+'">'+Array.from({length:g.maxLives},(_,i)=>'<span class="'+(i>=g.lives?'lost':'')+'">♥</span>').join("")+'</span></div><div class="score-area"><div class="small-stat">得点<strong>'+g.score+'</strong></div><div class="small-stat">連続正解<strong>'+g.streak+'</strong></div></div></div></aside>';
 }
 function questResult(g){
  const r=g.attempts?g.correct/g.attempts:0;
  app.innerHTML='<section class="pagebox quest-result"><div class="pagehead"><div><h2>'+esc(g.quest.title)+'</h2><p>緊急クエスト成績</p></div></div><div class="quest-finish-art"><canvas id="quest-result-enemy" width="32" height="32"></canvas><h2>'+(g.win?"クエスト達成！":"クエスト終了")+'</h2></div><div class="metrics"><div class="metric"><span>正解数</span><b>'+g.correct+'/'+g.attempts+'</b></div><div class="metric"><span>正答率</span><b>'+Math.round(r*1000)/10+'%</b></div><div class="metric"><span>得点</span><b>'+g.score+'</b></div></div><div class="btnrow"><button class="primary" id="again">もう一度挑戦</button><button class="secondary" data-view="quests">クエストへ</button></div></section>';drawEnemy(2,"hard",$("#quest-result-enemy"));resultAwards();
 }
 function click(b){
  if(b.dataset.questRefresh){refreshQuests();return true}
  if(b.dataset.questStart){startQuest(b.dataset.questStart);return true}
  if(b.dataset.cloud){window.ankiCloud?.[b.dataset.cloud]?.();return true}
  return false;
 }
 // Show the definition only for the duration of a pointer or keyboard press.
 let heldHelp=null;
 function releaseHelp(){
  if(!heldHelp)return;
  heldHelp.classList.remove("is-held");heldHelp.setAttribute("aria-expanded","false");heldHelp=null;
 }
 function holdHelp(b){releaseHelp();heldHelp=b;b.classList.add("is-held");b.setAttribute("aria-expanded","true")}
 document.addEventListener("pointerdown",e=>{
  const b=e.target.closest?.(".memory-help");
  if(!b||e.button!==0||e.isPrimary===false)return;
  holdHelp(b);try{b.setPointerCapture(e.pointerId)}catch{}
 });
 for(const type of ["pointerup","pointercancel","lostpointercapture"])document.addEventListener(type,releaseHelp);
 document.addEventListener("contextmenu",e=>{if(e.target.closest?.(".memory-help"))e.preventDefault()});
 document.addEventListener("keydown",e=>{
  const b=e.target.closest?.(".memory-help");
  if(b&&(e.key===" "||e.key==="Enter")){e.preventDefault();if(!e.repeat)holdHelp(b)}
  if(e.key==="Escape")releaseHelp();
 });
 document.addEventListener("keyup",e=>{if(e.key===" "||e.key==="Enter")releaseHelp()});
 document.addEventListener("focusout",e=>{if(e.target===heldHelp)releaseHelp()});
 document.addEventListener("visibilitychange",()=>{if(document.hidden)releaseHelp()});
 window.addEventListener?.("blur",releaseHelp);
 function init(){refreshQuests();setInterval(refreshQuests,30000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshQuests()})}
 return {readStats,sanitize,merge,defaultStats,stockCount,spendable,spendCard,cloudPanel,recordFinish,previewRainbow,titleHome,allCollection,queueCloud,resultAwards,history,collection,quests,questStillOpen,refreshQuests,cancelQuest,startQuest,questArena,questResult,homeExtras,click,init};
})();
