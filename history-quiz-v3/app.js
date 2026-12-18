"use strict";
const DATA=window.PRINT_DATA;
const BASIC=window.ANKI_EDITION.basic||"";
const NO_ONI=!!window.ANKI_EDITION.noOni,NO_PRINT=!!window.ANKI_EDITION.noPrint;
const IS_PM=window.ANKI_EDITION.id==="prime-ministers";
const PM_RANGES=[["all","全部mix"],["meiji","明治"],["prewar","大正・昭和戦前"],["postwar","戦後・現代"]];
const $=s=>document.querySelector(s);
const app=$("#app");
const STAGES=[
 {name:"石の番人",hp:3,body:"#738c80",light:"#a9c2a3",dark:"#465b53",eye:"#f3be52"},
 {name:"青銅の魔像",hp:4,body:"#629798",light:"#a2c3b2",dark:"#35595d",eye:"#efc463"},
 {name:"歴史の魔王",hp:5,body:"#94534e",light:"#d98b68",dark:"#613d41",eye:"#ffe48b"}
];
const ENEMIES={
 easy:[
  {name:"小さな石像",body:"#87a991",light:"#c4e4af",dark:"#4e755a",eye:"#f9d477"},
  {name:"土の小人",body:"#c19769",light:"#f0cb8e",dark:"#865c3b",eye:"#fff0a8"},
  {name:"森の番人",body:"#609662",light:"#a8d88b",dark:"#315c41",eye:"#f7d674"}
 ],
 normal:STAGES,
 hard:[
  {name:"黒鉄の戦士",body:"#69717e",light:"#b1b9c9",dark:"#363d50",eye:"#ffbd5a"},
  {name:"雷の魔獣",body:"#8c699e",light:"#c9a8e9",dark:"#47375f",eye:"#ffe476"},
  {name:"古代の龍",body:"#a54441",light:"#f39865",dark:"#602b36",eye:"#ffc955"}
 ]
};
const challengeEnemyFor=(edition=window.ANKI_EDITION)=>({name:"前岡先生",title:"歴史の魔王",art:"scholar",body:"#aa7e32",light:"#f7d77a",dark:"#72501e",eye:"#fff5bb",...edition.challengeEnemy});
const CHALLENGE_ENEMY=challengeEnemyFor();
const enemiesFor=(edition=window.ANKI_EDITION)=>edition.mobEnemies||ENEMIES;
const stagesFor=(d,edition=window.ANKI_EDITION)=>enemiesFor(edition)[d].map((enemy,i)=>({...enemy,hp:STAGES[i].hp}));
const DIFF={easy:{label:"易しい",stars:3,lives:5,sub:"★★★のみ・ふりがな"},normal:{label:"ふつう",stars:2,lives:4,sub:"★★以上・ヒント可"},hard:{label:"難しい",stars:1,lives:3,sub:"すべて・ヒントなし"}};
const TYPES=BASIC==="geo"?{map:"地図"}:BASIC==="era"?{name:"人物・用語",feature:"出来事",period:"時代区分",order:"順序"}:IS_PM?{name:"人物",feature:"出来事",order:"内閣の順序",eventOrder:"出来事の順序"}:{name:"名称",pref:"所在地",period:"時期",feature:"特徴"};
const TYPE_KEYS=Object.keys(TYPES);
const formatsFor=(d,difficulty)=>QuestionPolicy.format(d,difficulty,window.ANKI_EDITION);
const nextFormat=(d,t,difficulty)=>{const allowed=formatsFor(d,difficulty);return allowed.includes(t)?t:shuffle(allowed)[0]};
const regularDeck=rows=>QuestionPolicy.weighted(rows)||shuffle(rows);
const ambiguousName=d=>DATA.filter(x=>x.name===d.name).length>1;
// Challenge uses one entry per distinct printed term, including one random row for a name listed twice.
const CHALLENGE_GROUPS=new Map();
for(const d of DATA){
 if(!CHALLENGE_GROUPS.has(d.name))CHALLENGE_GROUPS.set(d.name,[]);
 CHALLENGE_GROUPS.get(d.name).push(d);
}
const challengeTotal=CHALLENGE_GROUPS.size;
const storeKey=window.ANKI_EDITION.storageKey;
const titlePage=document.body.dataset.page==="title";
let activeStoreKey=storeKey;
const previewOnly=location.pathname.endsWith("/card-preview.html");
let stats=previewOnly||titlePage?V2.defaultStats():V2.readStats(activeStoreKey);
let deviceSaved=true,lastSaveKey=activeStoreKey,lastSaveValue=null;
try{lastSaveValue=localStorage.getItem(activeStoreKey)}catch{deviceSaved=false}
const save=()=>{
 try{
  // A different tab may have saved a newer card-spend or grade. Merge it instead of replacing it.
  const current=localStorage.getItem(activeStoreKey);
  if(lastSaveKey===activeStoreKey&&current&&current!==lastSaveValue)stats=V2.merge(stats,JSON.parse(current));
  const payload=JSON.stringify(stats);localStorage.setItem(activeStoreKey,payload);
  lastSaveKey=activeStoreKey;lastSaveValue=payload;deviceSaved=true;
 }catch{deviceSaved=false}
 syncHeader();return deviceSaved;
};
const saveChallenge=()=>{if(game?.challenge&&!game.finished)stats.challengeRun={...game,source:undefined,version:3};save()};
const missed=()=>DATA.filter(d=>stats.records[d.id]?.wrong>0&&!stats.records[d.id]?.mastered);
const syncHeader=()=>{const best=$("#best"),miss=$("#missCount");if(best)best.textContent=stats.best;if(miss){const n=missed().length;miss.textContent=n;miss.hidden=!n}};
let view=titlePage?"title":"home",range="all",diff="easy",libraryRange="all",search="",starFilter=0,game=null;
const maintenanceBlocked=()=>!!window.AnkiMaintenance?.blocked();
const pauseKey=storeKey+":maintenance-resume";
let lastPausedJSON="",restoringMaintenance=false;
function checkpointMaintenance(){
 if(titlePage||view!=="battle"||!game||game.finished)return true;
 if(game.cardBusy)return false;
 try{
  // Only in this browser tab. Account and edition must match before restoring.
  const {source,...g}=game;
  const snapshot=JSON.stringify({schema:1,profileKey:activeStoreKey,range,diff,sourceIds:source.map(x=>x.id),game:g});
  if(snapshot!==lastPausedJSON){
   if(game.challenge)saveChallenge();else save();
   sessionStorage.setItem(pauseKey,snapshot);
   lastPausedJSON=snapshot;V2.queueCloud();
  }
  return true;
 }catch{return "unsaved"}
}
async function resumeMaintenanceBattle(){
 if(titlePage||maintenanceBlocked()||restoringMaintenance||cloudAccountPending())return;
 let saved;
 try{saved=JSON.parse(sessionStorage.getItem(pauseKey)||"null")}catch{return}
 if(!saved||saved.profileKey!==activeStoreKey)return;
 if(view==="battle"&&game){try{sessionStorage.removeItem(pauseKey)}catch{}lastPausedJSON="";if(game.quest&&!V2.questStillOpen(game.quest)){V2.cancelQuest();return}render();return}
 if(view!=="home"||game)return;
 restoringMaintenance=true;
 try{
  const g=saved.game,byId=new Map(DATA.map(d=>[d.id,d]));
  if(saved.schema!==1||!g||g.finished||!Array.isArray(g.deck)||!Array.isArray(saved.sourceIds)||!saved.sourceIds.length||saved.sourceIds.some(id=>!byId.has(id))||!byId.has(g.q?.d?.id)||!Array.isArray(g.q?.opts)||!g.q.opts.length||g.deck.some(x=>!byId.has(x?.id)))throw Error("checkpoint");
  if(g.quest){
   if(!await V2.refreshQuests()||!V2.questStillOpen(g.quest))throw Error("quest expired");
   if(maintenanceBlocked()||view!=="home"||game)return;
  }
  game={...g,source:saved.sourceIds.map(id=>byId.get(id)),deck:g.challenge||g.quest||g.review?g.deck:g.deck.map(x=>byId.get(x.id)),cardBusy:false,cardError:""};
  game.q={...game.q,d:byId.get(game.q.d.id)};
  if(!game.answered&&game.q.policy!==QuestionPolicy.version){
   game.q={...makeQuestion(game.q.d,game.q.t),policy:QuestionPolicy.version};
   if(game.paidHint&&!game.q.map)game.q.opts=twoChoices(game.q.opts);
   game.selected=-1;game.mapSelections=[];game.mapSelection=-1;game.hint=false;
  }
  range=saved.range||"all";diff=saved.diff||g.diff;view="battle";
  try{sessionStorage.removeItem(pauseKey)}catch{}lastPausedJSON="";
  if(game.challenge)saveChallenge();render();window.scrollTo({top:0,behavior:"instant"});
 }catch{
  // Recorded answers and already-earned cards remain in normal storage.
  game=null;try{sessionStorage.removeItem(pauseKey)}catch{};lastPausedJSON="";
  view="home";render();alert("更新前のバトルを再開できませんでした。保存済みの学習記録は残っています。");
 }finally{restoringMaintenance=false}
}
window.resumeMaintenanceBattle=resumeMaintenanceBattle;
const esc=(v)=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
// Original, school-friendly boss banter: separate random decks for opening and each final grade.
const BOSS_DIALOGUE=Object.freeze({
 opening:Object.freeze([
  "さて、私を倒す準備はできたかな？",
  "おや、また挑戦に来たのか。",
  "今日は何問、私から奪えるかな？",
  "その自信、本物か見せてもらおう。",
  "まさか手加減を期待していないよね？",
  "よし、知識で勝負といこうか。",
  "私の体力、どこまで削れるかな？",
  "今回も簡単には倒されないぞ。",
  "その勢いが最後まで続くかな？",
  "覚えてきた分だけ力を見せてみろ。",
  "お手並み拝見といこう。",
  "今日は私が焦る番かな？",
  "私を倒せると思って来たんだね？",
  "さあ、歴史の知識を試してみよう。",
  "今日の君はどこまで強くなった？",
  "油断したら私の勝ちだよ。",
  "その一問一問が私への攻撃だ。",
  "知識の剣は研いできたかな？",
  "いよいよ本気の勝負だね。",
  "問題は変わる。覚悟はいいかな？",
  "まぐれだけでは倒せないよ。",
  "私の余裕を崩してみなさい。",
  "最後まで集中できるかな？",
  "今回は何点まで伸びるかな？",
  "前の自分を超えてみせてくれ。",
  "ふむ、なかなかいい顔だね。",
  "さあ、どこからでもかかっておいで。",
  "今日は私から勝利を奪えるかな？",
  "最初の一問から気を抜かないこと。",
  "私もそろそろ本気を出そうかな。",
  "やる気だけでは勝てないぞ。",
  "その知識、ちゃんと使えるかな？",
  "一問ずつ、私を追い詰めてみろ。",
  "教科書の力を見せてもらおう。",
  "今日は何を覚えてきたんだい？",
  "勝負は最後まで分からないぞ。",
  "自信があるなら、証明してみなさい。",
  "では、覚えているか確かめよう。",
  "私の体力、今日は持ちこたえるかな？",
  "手強い問題も混ざっているよ。",
  "暗記の成果、見せてもらおう。",
  "今日は私が勝つ予定なんだけどね。",
  "一度覚えたくらいで安心するなよ。",
  "ここからが本当の腕試しだ。",
  "よく来た。歓迎してあげよう。",
  "あとは知識で語ってもらおうか。",
  "早さより正確さ。分かっているね？",
  "難しいからこそ面白いんだ。",
  "私はまだ余裕だけどね。",
  "さあ、余裕の顔を崩してみろ。",
  "君の一撃を待っているよ。",
  "これはただの運試しじゃないぞ。",
  "問題に負けず、私に勝ってみろ。",
  "知っているだけでは終わらせないよ。",
  "最後の一問まで気を抜くな。",
  "前より強い君に期待しているよ。",
  "私が驚く結果を見せてくれ。",
  "今日はどちらに軍配が上がるかな？",
  "さて、知識の勝負を始めよう。",
  "おや、歴史に強くなった顔だね。"
]),
 result0:Object.freeze([
  "今回は私の勝ちだね。",
  "ふふ、まだ余裕があるぞ。",
  "私の城はまだ落ちないな。",
  "ここは私が一歩リードだ。",
  "まだ私の本気は見せていないよ。",
  "まずは私の弱点を探してみなさい。",
  "今日は私が逃げ切ったね。",
  "おっと、まだ余力が残っているぞ。",
  "私の勝ちだ。でも次は分からない。",
  "君の逆転劇を楽しみにしているよ。",
  "まずは覚え直しだね。",
  "間違えた問題が次の武器になるぞ。",
  "ふむ、次の勝負に期待しよう。",
  "今は私が強いみたいだね。",
  "まだ城門を開けるには早いな。",
  "私を倒すには、もう一工夫だね。",
  "今日はここまで。復習しておいで。",
  "今度はもっと追い詰めてくれ。",
  "勝負はこれで終わりじゃないよ。",
  "次の一撃はもっと強くなりそうだ。",
  "ここから伸びる余地は十分だぞ。",
  "私の体力はまだ残っているね。",
  "今日は知識を持ち帰る戦いだ。",
  "一問でも覚え直せば前進だ。",
  "この余裕、いつまで続くかな。",
  "次は私をもう少し慌てさせてくれ。",
  "まずは今日の誤答からだよ。",
  "惜しい問題、拾い直しておいで。",
  "私の記録に傷をつけてみなさい。",
  "今回は私に軍配が上がったね。",
  "まだ終わりじゃない。作戦を練ろう。",
  "ここで諦めたら私が得するぞ。",
  "まずは一つずつ取り返そうか。",
  "今日の負けを次の一勝につなげよう。",
  "問題を見直すと私が困るんだよ。",
  "復習という手が残っているぞ。",
  "私の余裕は次回までかな？",
  "今日は私の守りが固かったね。",
  "次はその知識を武器にしてこい。",
  "ふふ、油断してはいられないな。"
]),
 result1:Object.freeze([
  "おや、少し効いてきたぞ。",
  "思ったより攻めてくるじゃないか。",
  "ふむ、なかなかやるね。",
  "少し私の体力が気になってきた。",
  "油断すると危ない相手だな。",
  "この調子なら油断できないね。",
  "私も少し構え直そうかな。",
  "ほう、ちゃんと覚えているね。",
  "これは意外と長い戦いになった。",
  "一撃ずつ確実に効いているぞ。",
  "まだ押し切られてはいないよ。",
  "私の守りに穴を開けたね。",
  "いい攻めだ。だが私は立っている。",
  "覚えた知識は確かな武器だね。",
  "私の余裕が少し減ってきたぞ。",
  "次はもっと深く切り込めそうだ。",
  "まだ城の中には入れないよ。",
  "四方から攻めてくるつもりか。",
  "受けて立つには十分な実力だね。",
  "さっきの正解、なかなか鋭かった。",
  "これは次の勝負が気になるね。",
  "惜しい一問がいくつかあったね。",
  "まだ私の勝ち。油断は禁物だ。",
  "私の方も対策が必要かな。",
  "いい勝負になってきたぞ。",
  "次は今日の誤答を武器にしなさい。",
  "思わず身構えてしまったよ。",
  "少しずつ追い付いてきたね。",
  "覚え直した分、私が不利になるぞ。",
  "私の守りも永久ではないね。",
  "君の攻め、見過ごせないな。",
  "よし、次はその先を狙ってみよう。",
  "手応えはあったんじゃないかな。",
  "その集中力、悪くないぞ。",
  "私が勝ったが、安心はできないな。",
  "おっと、一段強くなりそうだ。",
  "まだ私の城は半分残っているよ。",
  "次は守り切れるか不安だね。",
  "知識の矢がちゃんと届いているぞ。",
  "ふむ、次は本気で警戒しよう。"
]),
 result2:Object.freeze([
  "手ごわいな。少し汗が出てきた。",
  "私の余裕、どこへ行った？",
  "おっと、これは予想外だ。",
  "なかなかの攻めだね。",
  "もう軽くは相手にできないな。",
  "私の守りが崩れ始めているぞ。",
  "ここまで来るとは想定外だ。",
  "待て待て、まだ勝負は終わってない。",
  "思った以上に知識を蓄えているね。",
  "おや、私の体力が心配だぞ。",
  "これ以上の正解は困るんだけどな。",
  "ずいぶん追い詰められたね。",
  "私も本気を出すしかないようだ。",
  "そろそろ余裕の顔はやめようかな。",
  "危うく守りを破られるところだった。",
  "その実力、紙でも試してみないか？",
  "私の作戦が読まれているのかな。",
  "君は手強い相手になってきたね。",
  "残りの誤答、覚え直さないでくれよ。",
  "ちょっと待って、体力が減りすぎだ。",
  "ふむ、認めざるを得ないな。",
  "私の城壁に大きな穴が開いたぞ。",
  "これは笑っていられない戦いだ。",
  "君の攻めを止めるのが難しいな。",
  "まだ倒れてはいない。まだね。",
  "一問ずつ追い込む作戦か。",
  "いい知識だ。私には痛いけどね。",
  "その調子だと次が怖いな。",
  "私の勝利もそろそろ危ういぞ。",
  "苦手をつぶされたら困るなあ。",
  "この結果、予想以上だよ。",
  "まだ私が勝っているはずだよね？",
  "次の一手が怖くなってきたな。",
  "気付けば私が追い込まれている。",
  "君の復習が怖くなってきたぞ。",
  "守りに回るとは思わなかったよ。",
  "あとは間違えた問題だけか。",
  "私の計画が少し狂ってきたね。",
  "紙で答えられるなら、さらに強いぞ。",
  "この勝負、本当に危なくなってきた。"
]),
 result3:Object.freeze([
  "まずい、私が追い詰められている。",
  "ちょっと待て。強すぎないか？",
  "私の守りがもうほとんどないぞ。",
  "まさかここまで削られるとは。",
  "うっ、これは笑えないぞ。",
  "いい腕だ。私には困った話だけど。",
  "体力が……予想より少ないな。",
  "余裕なんて言わなければよかった。",
  "私の城、もうだいぶ崩れている。",
  "次は負ける気がしてきたぞ。",
  "ここまで来たなら立派な挑戦者だ。",
  "あとは私の弱点を突くだけか。",
  "君が強いのはもう認めよう。",
  "私も復習が必要みたいだな。",
  "うむ、攻撃が痛すぎるぞ。",
  "これは手加減どころじゃないね。",
  "もう少しで私の負けだったな。",
  "うかうかしていられないぞ。",
  "その正答率、私には脅威だ。",
  "私の笑顔、引きつっていないかな？",
  "まずいな、城門が開きそうだ。",
  "まだ立っているぞ。なんとかね。",
  "その知識を紙でも使えたら困るな。",
  "今日の私はよく耐えたと思うよ。",
  "次の復習が怖いんだけどな。",
  "読み違えた。君は強かった。",
  "これ以上、正解数を伸ばす気か？",
  "冗談じゃない。もう余力がないぞ。",
  "ふむ、敗北が見えてきたな。",
  "少しくらい手加減してくれないか？",
  "しまった。私の見通しが甘かった。",
  "攻めすぎだよ。私が困っているぞ。",
  "ぎりぎり守り切ったな。",
  "私の勝ちとは言いにくいね。",
  "まさか私が心配される側になるとは。",
  "その一撃一撃が重かったぞ。",
  "この城を守るのも大変だな。",
  "今日は帰って作戦を練り直すか。",
  "私が逆に試されている気がする。",
  "次に会う時はさらに手強そうだ。"
]),
 result4:Object.freeze([
  "あ、危なかった。今のは本当に。",
  "待ってくれ、あと少しで負けるぞ。",
  "私の体力、残っているよね？",
  "これはもう勝った気がしないな。",
  "最後まで生き残っただけだよ。",
  "あぶないあぶない。恐るべし。",
  "私の余裕は完全に消えたぞ。",
  "あと一歩……よく耐えた、私。",
  "もう私の城は満身創痍だ。",
  "少し休ませてもらっていいかな？",
  "君の知識、私には強すぎるぞ。",
  "今回は紙一重だったな。",
  "あと少しのところで助かったよ。",
  "笑顔でいられる状況じゃないね。",
  "まずい。弱点がバレているぞ。",
  "私の作戦、ほぼ崩壊したな。",
  "待て待て。最後の力が残っている。",
  "これは次が本気で怖いな。",
  "負けた？　いや、まだ立っているぞ。",
  "うむ、なんとか魔王を名乗れそうだ。",
  "君の勝利がすぐそこまで来たね。",
  "あと少しの誤答に救われたよ。",
  "これ以上復習されたら終わりだね。",
  "今日は命拾いしたなあ。",
  "私の強さより君の強さが目立つぞ。",
  "気付いたら壁が全部なくなっていた。",
  "攻撃が鋭すぎて参ったよ。",
  "今日はなんとか逃げ切ったぞ。",
  "もう堂々とは立っていられないな。",
  "勝負は終わり？　助かったよ。",
  "君、かなり本気だったね。",
  "次は私が負けても不思議じゃない。",
  "ここまで削るとは見事だね。",
  "本気で焦ってしまったぞ。",
  "私の完敗が見えかけていたよ。",
  "勝ったんじゃない、耐えただけだ。",
  "その実力、紙でも確かめてみろ。",
  "ふう、あと少しで討伐されるところだ。",
  "これはもう先生の出番がないな。",
  "あと一歩。私はその一歩に救われた。"
]),
 result5:Object.freeze([
  "ま、参りました……。",
  "完敗だ。文句のつけようがないね。",
  "くっ、全問正解とは見事だ。",
  "今日の勝者は君だ。",
  "私の体力、きれいにゼロだね。",
  "お見事。前岡先生は倒れました。",
  "ちょっと強すぎましたね。",
  "私の城、完全に落とされたぞ。",
  "その知識、認めるしかないな。",
  "私の負け。ここまでとはね。",
  "魔王の座を明け渡す時が来たか。",
  "一問も逃さないとは恐れ入った。",
  "討伐成功だ。おめでとう。",
  "私の余裕は一体何だったんだ。",
  "完璧すぎて言葉が出ないよ。",
  "うむ、今日だけは降参だ。",
  "その実力、受験でも見せてくれ。",
  "全問正解。ぐうの音も出ないね。",
  "見事だ。次は紙でも勝負だね。",
  "今日の歴史は君が作ったな。",
  "先生もびっくりの結果だよ。",
  "これは私の作戦負けだ。",
  "まさか一問も落とさないとは。",
  "私の体力を全部持っていったね。",
  "なんという知識量だ。降参しよう。",
  "ここまで強いとは予想外だった。",
  "今日は君を歴史の勇者と呼ぼう。",
  "悔しいけれど、見事な勝利だ。",
  "余裕の顔はどこかに消えました。",
  "参った。選択肢なしでも挑戦だね。",
  "よく覚えたね。素晴らしい一戦だ。",
  "もう私から教わるだけじゃないな。",
  "この結果、胸を張っていいぞ。",
  "私の守りが全部破られた。",
  "ここまで正解したのは見事だね。",
  "今日は君に軍配を上げよう。",
  "全問正解とは、先生も嬉しいよ。",
  "ふむ、次は記憶の定着も見せてくれ。",
  "今の知識、忘れずに持っておくんだ。",
  "見事だ。今日はゆっくり休んでいいぞ。"
]),
});
const bossBags=new Map();
function pickBossDialogue(kind){
 const pool=BOSS_DIALOGUE[kind],key="anki-tobatsu:boss-dialogue:v1:"+kind;
 if(!pool?.length)return "";
 let bag=bossBags.get(kind);
 if(!bag){try{bag=JSON.parse(localStorage.getItem(key)||"null")}catch{}}
 const remaining=Array.isArray(bag?.remaining)?bag.remaining.filter(i=>Number.isInteger(i)&&i>=0&&i<pool.length):[];
 let queue=[...new Set(remaining)],last=bag?.last;
 if(!queue.length){
  queue=shuffle(pool.map((_,i)=>i));
  // Prevent an identical line even when the randomized deck is exhausted.
  if(queue.length>1&&queue[0]===last)[queue[0],queue[1]]=[queue[1],queue[0]];
 }
 const index=queue.shift(),next={remaining:queue,last:index};
 bossBags.set(kind,next);
 try{localStorage.setItem(key,JSON.stringify(next))}catch{}
 return pool[index];
}
function challengeDeck(){
 const groups=shuffle([...CHALLENGE_GROUPS.values()]);
 let formats=[];
 return groups.map(rows=>{
   if(!formats.length)formats=shuffle(TYPE_KEYS);
   const d=rows[Math.floor(Math.random()*rows.length)];
   return {id:d.id,t:nextFormat(d,formats.shift(),"hard")};
 });
}
const unique=(a,key)=>[...new Map(a.map(o=>[key(o),o])).values()];
const category=(d)=>BASIC?d.kind:IS_PM?d.section:d.kind==="寺院"?"寺院":d.name.includes("古墳")||d.name==="吉見百穴"?"古墳":"遺跡";
const inRange=(d,r)=>r==="all"||BASIC==="geo"&&(r==="current"&&d.kind==="都道府県"||r==="old"&&d.kind==="旧国名")||BASIC==="era"&&(r==="early"&&["原始","古代"].includes(d.section)||r==="middle"&&["中世","近世"].includes(d.section)||r==="modern"&&["近代","近現代","現代"].includes(d.section))||IS_PM&&(r==="meiji"&&d.section==="明治"||r==="prewar"&&d.section==="大正・昭和戦前"||r==="postwar"&&d.section==="戦後・現代"||r==="review"&&missed().some(x=>x.id===d.id))||r==="temple"&&d.kind==="寺院"||r==="site"&&d.kind==="遺跡・古墳"||r==="arch"&&category(d)==="遺跡"||r==="tomb"&&category(d)==="古墳"||r==="review"&&missed().some(x=>x.id===d.id);
const pool=()=>diff==="oni"?DATA:DATA.filter(d=>inRange(d,range)&&d.stars>=DIFF[diff].stars);
const stars=d=>"★".repeat(d.stars)+"☆".repeat(3-d.stars);
const periodText=d=>BASIC?d.period:IS_PM?d.period:d.kind==="寺院"?d.period:d.section+(d.period==="旧石器"?"":"・"+d.period.replace("※",""));
const quizPeriod=d=>game.diff==="easy"&&d.kind!=="寺院"?d.section:periodText(d);
const showReading=()=>game?.diff==="easy"||game?.hint;
const niceName=(d,reading=false)=>esc(d.name)+(reading?'<span class="reading">'+esc(d.reading)+'</span>':"");
function syncNav(){const target=["battle","result","quests"].includes(view)?"home":["library","review","history","prints"].includes(view)?"library":view;document.querySelectorAll(".nav").forEach(b=>{const selected=b.dataset.view===target;b.classList.toggle("active",selected);b.setAttribute("aria-current",selected?"page":"false")})}
function changeView(v){
  if(maintenanceBlocked()||v===view||game?.cardBusy)return;
  if(view==="battle"&&game&&!game.finished&&v!=="battle"&&!confirm(game.challenge?"中断しますか？ 続きから再開できます。":"バトルを中断しますか？"))return;
  if(view==="battle"&&game&&!game.finished&&v!=="battle"){
   if(game.challenge){saveChallenge();V2.queueCloud()}
   else if(!game.quest&&game.attempts>0){
    game.win=game.review?game.attempts===game.reviewTotal&&game.correct===game.reviewTotal:game.hp===0&&game.stage===2;
    if(!game.review){stats.best=Math.max(stats.best,game.score);if(game.win&&game.diff==="hard")stats.hardCleared=true;}
    V2.recordFinish(game);save();
   }
  }
  view=v;game=v==="battle"?game:null;
  syncNav();
  render();window.scrollTo({top:0,behavior:"instant"});
}
function seg(key,items,value,locked=false){return '<div class="seg '+(items.length===3?'three':items.length===4?'four':'five')+(locked?' locked':'')+'">'+items.map(([id,label,sub])=>'<button data-setting="'+key+'" data-value="'+id+'" class="'+(value===id?'selected':'')+'" aria-pressed="'+(value===id)+'" '+(locked?'disabled':'')+'>'+esc(label)+(sub?'<span class="segsub">'+esc(sub)+'</span>':'')+'</button>').join("")+'</div>'}
function challengeArena(preview=false){
 const total=challengeTotal,g=preview?(stats.challengeRun||{hp:total,attempts:0,qNumber:0,score:0,streak:0}):game,pct=100*g.hp/total;
 return '<aside class="arena difficulty-challenge" id="arena"><div class="arenahead"><span class="label">難易度：鬼</span><span class="stagecounter">'+(preview?(g.attempts?'<b>'+g.attempts+'</b> / '+total+' 問':'全 <b>'+total+'</b> 問'):'<b>'+g.qNumber+'</b> / '+total+' 問')+'</span></div><div class="enemybox" id="enemybox"><canvas class="enemycanvas" id="enemy" width="48" height="48" aria-label="'+CHALLENGE_ENEMY.title+CHALLENGE_ENEMY.name+'"></canvas></div><div class="enemytag boss-title">'+CHALLENGE_ENEMY.title+'</div><div class="enemyname">'+CHALLENGE_ENEMY.name+'</div><div class="hpblock"><div class="hp-label"><span>敵の体力</span><strong>'+g.hp+' / '+total+'</strong></div><div class="hp challenge-hp"><span style="width:'+pct+'%"></span></div></div>'+(!preview&&g.qNumber===1&&BOSS_DIALOGUE.opening.includes(g.bossOpening)?'<p class="boss-opening">「'+esc(g.bossOpening)+'」</p>':"")+'<div class="arena-foot"><div class="small-stat">残り問題<strong>'+(total-g.attempts)+'</strong></div><div class="score-area"><div class="small-stat">得点<strong>'+g.score+'</strong></div><div class="small-stat">連続正解<strong>'+g.streak+'</strong></div></div></div></aside>';
}
function arena(stage=0,hp=STAGES[stage].hp,preview=false){
  if(!preview&&game?.quest)return V2.questArena(game);
  if(!preview&&game?.challenge)return challengeArena();
  if(!preview&&game?.review)return reviewArena(game);
  const difficulty=preview?diff:game?.diff||diff,stages=stagesFor(difficulty),st=stages[stage],lives=preview?DIFF[diff].lives:game?.lives??DIFF[diff].lives,max=preview?lives:game?.maxLives??lives;
  return '<aside class="arena difficulty-'+difficulty+'" id="arena"><div class="arenahead"><span class="label">討伐ミッション</span><span class="stagecounter">第 <b>'+(stage+1)+'</b> / 3 戦</span></div><div class="enemybox" id="enemybox"><canvas class="enemycanvas" id="enemy" width="32" height="32" aria-label="'+esc(st.name)+'"></canvas></div><div class="enemytag">'+(stage===2?"最終ボス":"敵")+'</div><div class="enemyname">'+esc(st.name)+'</div><div class="hpblock"><div class="hp-label"><span>敵の体力</span><strong>'+hp+' / '+st.hp+'</strong></div><div class="hp">'+Array.from({length:st.hp},(_,i)=>'<span class="'+(i<hp?'full':'')+'"></span>').join("")+'</div></div><div class="stages">'+stages.map((s,i)=>'<div class="stage '+(i<stage?'done':i===stage?'current':'')+'"><span>第'+(i+1)+'戦</span><strong>'+(i<stage?'撃破':esc(s.name))+'</strong></div>').join("")+'</div><div class="arena-foot"><div><span class="small-stat">自分の体力</span><span class="hearts" aria-label="残り'+lives+'">'+Array.from({length:max},(_,i)=>'<span class="'+(i>=lives?'lost':'')+'">♥</span>').join("")+'</span></div><div class="score-area"><div class="small-stat">得点<strong>'+(game?.score||0)+'</strong></div><div class="small-stat">連続正解<strong>'+(game?.streak||0)+'</strong></div></div></div></aside>';
}
function reviewArena(g){
 const character=window.ANKI_EDITION.reviewCharacter;
 const form=Review.current(stats),name=character?.name||"記憶の番人",title=form?.title||Review.defs(window.ANKI_EDITION)[0]?.title||"復習",total=g.reviewTotal;
 return '<aside class="arena difficulty-hard" id="arena"><div class="arenahead"><span class="label">復習バトル</span><span class="stagecounter"><b>'+g.qNumber+'</b> / '+total+' 問</span></div><div class="enemybox" id="enemybox"><canvas id="enemy" class="enemycanvas" width="64" height="64" aria-label="'+esc(name)+'"></canvas></div><div class="enemytag">'+esc(title)+'</div><div class="enemyname">'+esc(name)+'</div><div class="hpblock"><div class="hp-label"><span>敵の体力</span><strong>'+g.hp+' / '+total+'</strong></div><div class="hp challenge-hp"><span style="width:'+(g.hp/total*100)+'%"></span></div></div><div class="arena-foot"><div class="small-stat">得点<strong>'+g.score+'</strong></div><div class="small-stat">連続正解<strong>'+g.streak+'</strong></div></div></aside>';
}
function drawBattleEnemy(g){
 if(g.review&&window.ANKI_EDITION.reviewCharacter){Review.draw($("#enemy"),Review.current(stats)?.tier??0);return}
 drawEnemy(g.stage);
}
function drawEnemy(n,difficulty=game?.challenge?"challenge":game?.diff||diff,canvas=$("#enemy"),edition=window.ANKI_EDITION){
 if(!canvas)return;const c=canvas.getContext("2d");c.imageSmoothingEnabled=false;c.clearRect(0,0,canvas.width,canvas.height);const s=difficulty==="challenge"?challengeEnemyFor(edition):enemiesFor(edition)[difficulty][n];
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 if(difficulty==="challenge"){
  if(s.art==="statesman"){drawStatesmanSprite(canvas);return}
  if(s.art==="site-guardian"){drawSiteGuardianSprite(canvas);return}
  // Original 48px teacher-boss character. Gold-trimmed academic robe, crown, red bow tie and book.
  const O="#16171e",G="#d3a440",GL="#ffe29a",GD="#8d5c22",HAIR="#24232c",HAIRL="#41404a",SKIN="#e4a875",SKINL="#ffcf9f",SKIND="#ad6e53",CAPE="#7f2639",CAPEL="#b3414b",COAT="#30303d",COATL="#555464",WHITE="#f5e9d1";
  // Golden rays behind the teacher.
  rect(22,0,4,3,GL);rect(6,7,3,3,G);rect(39,7,3,3,G);rect(1,22,3,3,GL);rect(44,22,3,3,GL);rect(6,36,3,3,G);rect(39,36,3,3,G);
  // Sweeping robe and stepped gold borders.
  rect(12,23,24,17,O);rect(8,27,32,15,O);rect(5,33,38,10,O);rect(3,39,42,4,O);
  rect(13,24,22,16,CAPE);rect(9,28,30,13,CAPE);rect(6,34,36,8,CAPE);rect(4,40,40,2,GD);
  rect(10,28,2,10,CAPEL);rect(36,28,2,10,CAPEL);rect(6,34,2,7,G);rect(40,34,2,7,G);
  rect(16,37,7,9,O);rect(25,37,7,9,O);rect(17,38,5,6,COAT);rect(26,38,5,6,COAT);
  rect(14,44,9,3,O);rect(25,44,9,3,O);rect(15,44,7,1,COATL);rect(26,44,7,1,COATL);
  // Human face and hairstyle, intentionally stylized rather than an actual likeness.
  rect(16,7,16,17,O);rect(14,10,20,11,O);rect(17,8,14,15,SKIN);rect(15,12,2,8,SKIND);rect(31,12,2,8,SKIND);
  rect(18,10,12,10,SKINL);rect(18,20,12,2,SKIN);rect(20,22,8,3,SKIND);
  rect(15,7,18,7,HAIR);rect(17,5,14,3,HAIR);rect(15,8,4,9,HAIR);rect(29,8,4,8,HAIR);
  rect(18,7,10,2,HAIRL);rect(19,9,7,2,HAIR);rect(19,11,3,2,HAIR);
  // Golden crown, bold eyes, an amused expression.
  rect(16,2,16,5,O);rect(15,1,3,5,O);rect(22,0,4,6,O);rect(30,1,3,5,O);
  rect(16,3,16,3,G);rect(16,2,2,3,GL);rect(23,1,2,4,GL);rect(30,2,2,3,GL);rect(22,4,4,2,"#be3748");
  rect(19,14,4,1,O);rect(25,14,4,1,O);rect(19,16,3,2,O);rect(26,16,3,2,O);rect(20,16,1,1,WHITE);rect(27,16,1,1,WHITE);
  rect(23,17,2,3,SKIND);rect(21,20,6,1,O);rect(22,21,4,1,WHITE);
  // Gold-trimmed formal jacket and academic collar.
  rect(14,25,20,13,O);rect(15,26,18,11,COAT);rect(17,26,14,3,COATL);
  rect(18,25,12,4,WHITE);rect(20,28,8,6,WHITE);rect(21,29,6,2,CAPEL);rect(23,30,2,8,CAPE);
  rect(15,26,2,11,G);rect(31,26,2,11,G);rect(17,35,14,1,GD);rect(23,33,2,2,GL);
  // Left hand holding an open book; right hand raised, as though conducting a lesson.
  rect(8,29,9,9,O);rect(9,30,7,7,COATL);rect(8,31,4,5,SKIN);
  rect(4,29,12,11,O);rect(5,30,10,9,GD);rect(5,30,5,7,WHITE);rect(10,31,5,7,WHITE);
  rect(9,31,1,7,G);rect(6,32,3,1,GD);rect(11,33,3,1,GD);rect(6,34,2,1,GD);rect(11,35,3,1,GD);
  rect(33,26,6,10,O);rect(34,27,4,8,COATL);rect(37,22,5,9,O);rect(38,23,3,7,SKINL);rect(39,19,2,5,SKINL);rect(35,26,3,3,SKIN);
  rect(33,29,4,2,G);return;
 }
 if(edition.mobEnemies&&s.art){if(/^(forest|time)-/.test(s.art)){window.ForestArt?.mob(canvas,s.art);return}drawPrimeMob(canvas,s.art);return}
 // Original 32x32 stone guardians: layered pixel silhouettes, stepped armour, no borrowed characters.
 const outline="#11191a";
 const body=(x,y,w,h)=>{rect(x-1,y,w+2,h,outline);rect(x,y-1,w,h+2,outline);rect(x,y,w,h,s.body);rect(x+1,y+1,w-2,2,s.light);rect(x,y+h-2,w,2,s.dark)};
 // Separate silhouettes for each level: small creatures, stone guardians and armoured monsters.
 const eye=(x,y,w=2)=>{rect(x,y,w,2,outline);rect(x,y,w-1||1,1,s.eye)};
 if(difficulty==="easy"){
  if(n===0){
   // A squat, friendly little stone creature.
   body(10,10,12,12);body(7,15,4,6);body(21,15,4,6);body(10,22,4,4);body(18,22,4,4);
   rect(13,7,6,4,s.light);rect(12,13,2,3,outline);rect(18,13,2,3,outline);rect(12,13,1,1,s.eye);rect(18,13,1,1,s.eye);
   rect(14,18,4,1,s.dark);rect(12,20,2,1,s.light);
  }else if(n===1){
   // A round clay figure with a broad cap and short feet.
   body(9,11,14,11);body(6,7,20,5);body(11,4,10,4);body(5,16,4,5);body(23,16,4,5);body(10,22,5,5);body(17,22,5,5);
   eye(12,14);eye(18,14);rect(14,18,4,1,s.dark);rect(8,9,16,1,s.eye);
  }else{
   // Leaf-crowned woodland guardian, rounded shoulders and wooden trunk.
   body(9,11,14,12);body(6,16,4,6);body(22,16,4,6);body(9,23,5,5);body(18,23,5,5);
   body(9,6,6,7);body(17,6,6,7);body(13,3,6,7);rect(15,2,2,4,s.light);
   eye(12,14);eye(18,14);rect(14,19,4,1,s.dark);rect(15,21,2,5,s.dark);
  }
  return;
 }
 if(difficulty==="hard"){
  if(n===0){
   // Shield, spear and full-face helmet.
   body(10,4,12,11);body(9,15,14,11);body(11,26,4,4);body(18,26,4,4);body(22,16,5,9);
   rect(15,1,2,5,s.light);rect(11,8,10,4,outline);rect(12,9,3,1,s.eye);rect(17,9,3,1,s.eye);rect(15,12,2,3,s.light);
   body(3,15,8,10);rect(4,17,6,5,s.dark);rect(6,16,2,8,s.light);rect(4,19,6,2,s.light);
   rect(28,2,2,28,outline);rect(28,6,1,22,s.light);rect(26,3,5,3,s.light);rect(28,0,2,4,s.eye);
   rect(12,17,8,2,s.light);rect(14,19,4,5,s.dark);
  }else if(n===1){
   // Four-legged storm beast with a jagged mane and lightning tail.
   body(5,13,20,10);body(7,9,10,10);body(5,22,5,6);body(13,22,4,6);body(20,22,5,6);
   body(3,7,5,8);body(10,5,5,6);body(16,8,5,5);rect(3,4,2,5,s.eye);rect(14,2,2,5,s.eye);
   rect(6,13,7,3,outline);rect(7,14,2,1,s.eye);rect(11,14,1,1,s.eye);rect(4,17,6,3,s.light);rect(5,19,3,1,outline);
   rect(24,13,4,4,outline);rect(26,9,3,7,s.body);rect(28,5,3,4,s.eye);rect(25,8,4,3,s.eye);rect(26,10,2,4,s.eye);
   rect(14,14,3,6,s.light);rect(12,17,7,2,s.light);
  }else{
   // Winged dragon: horns, articulated wings and winding tail.
   rect(1,8,3,12,outline);rect(3,5,3,13,outline);rect(6,8,3,13,outline);rect(9,12,4,10,outline);
   rect(2,8,2,10,s.dark);rect(4,6,2,9,s.body);rect(6,9,3,10,s.dark);rect(8,12,4,7,s.body);
   rect(28,8,3,12,outline);rect(26,5,3,13,outline);rect(23,8,3,13,outline);rect(19,12,4,10,outline);
   rect(28,8,2,10,s.dark);rect(26,6,2,9,s.body);rect(23,9,3,10,s.dark);rect(20,12,4,7,s.body);
   body(11,12,10,11);body(10,7,12,8);body(8,12,8,5);body(10,22,5,5);body(18,22,5,5);
   rect(10,3,3,5,s.light);rect(20,3,3,5,s.light);rect(11,9,4,3,outline);rect(17,9,4,3,outline);rect(12,10,2,1,s.eye);rect(18,10,2,1,s.eye);
   rect(9,14,6,1,outline);rect(12,15,2,2,s.eye);rect(13,17,6,5,s.light);rect(15,18,2,3,s.dark);
   rect(23,21,3,5,outline);rect(23,25,6,3,outline);rect(27,23,4,4,outline);rect(29,20,2,5,s.light);rect(24,22,2,4,s.body);rect(24,26,5,1,s.body);
  }
  return;
 }
 if(n===0){
  body(10,4,12,11);body(8,15,16,10);body(4,16,4,9);body(24,16,4,9);body(9,25,5,4);body(18,25,5,4);
  rect(13,8,2,2,outline);rect(17,8,2,2,outline);rect(13,8,1,1,s.eye);rect(17,8,1,1,s.eye);rect(14,12,4,1,s.dark);rect(15,17,2,5,s.dark);rect(14,19,4,1,s.light);
 }else if(n===1){
  body(9,5,14,10);body(6,15,20,11);body(3,14,5,11);body(24,14,5,11);body(8,26,6,3);body(18,26,6,3);
  rect(12,2,8,3,s.light);rect(8,5,3,3,s.dark);rect(21,5,3,3,s.dark);rect(11,9,4,2,outline);rect(17,9,4,2,outline);rect(12,9,2,1,s.eye);rect(18,9,2,1,s.eye);rect(12,18,8,5,s.dark);rect(15,19,2,3,s.eye);rect(4,18,3,1,s.light);rect(25,18,3,1,s.light);
 }else{
  body(8,5,16,10);body(6,15,20,11);body(2,15,5,12);body(25,15,5,12);body(7,26,7,4);body(18,26,7,4);
  rect(7,2,3,5,s.light);rect(5,1,3,4,s.dark);rect(22,2,3,5,s.light);rect(24,1,3,4,s.dark);rect(12,3,8,2,s.light);
  rect(10,8,5,3,outline);rect(17,8,5,3,outline);rect(11,9,3,1,s.eye);rect(18,9,3,1,s.eye);rect(13,13,6,1,outline);
  rect(11,17,10,7,s.dark);rect(14,18,4,5,s.eye);rect(15,19,2,3,"#fff2bf");rect(3,16,3,2,s.light);rect(26,16,3,2,s.light);
 }
}
// Nine original 32px chapter-specific minor enemies. Furniture, books, machinery and
// political-fantasy uniforms distinguish the modern-history chapter from the ancient one.
function drawPrimeMob(canvas,art){
 if(!canvas)return;
 const c=canvas.getContext("2d");c.imageSmoothingEnabled=false;c.clearRect(0,0,canvas.width,canvas.height);
 const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const O="#19202c",P="#f6e5b9",PL="#fff6d9",PD="#b18b56",G="#c69d52",GL="#f9dd91",GD="#8f6335",R="#a84342",RL="#df7363",N="#293d55",B="#486780",BL="#8ba5b7",D="#252b3f",S="#afbec4",SL="#e1ebdf",SD="#586977",V="#49435f",VL="#887aa2",VD="#292538",W="#fff6d9";
 const block=(x,y,w,h,color,light,dark)=>{r(x-1,y,w+2,h,O);r(x,y-1,w,h+2,O);r(x,y,w,h,color);r(x+1,y,w-2,2,light);r(x,y+h-2,w,2,dark)};
 const face=(x,y,eye=W)=>{r(x,y,3,3,O);r(x+7,y,3,3,O);r(x+1,y,1,1,eye);r(x+8,y,1,1,eye);r(x+3,y+5,4,1,O)};
 const feet=(x,y,col,light,dark)=>{block(x,y,5,4,col,light,dark);block(x+9,y,5,4,col,light,dark)};
 if(art==="scroll"){
  // A rolled, walking parchment, complete with a little red seal.
  block(6,13,5,5,PD,GL,GD);block(21,12,5,5,PD,GL,GD);feet(9,25,PD,GL,GD);
  block(9,6,14,18,P,PL,PD);
  block(7,5,18,4,PD,PL,GD);r(8,6,3,2,GD);r(20,6,4,2,PL);
  block(8,23,16,4,PD,PL,GD);r(9,24,4,1,PL);
  r(12,11,8,1,PD);face(11,14);r(12,20,3,1,PD);r(20,19,3,3,R);r(21,19,1,1,RL);return;
 }
 if(art==="ballot"){
  // A wooden ballot box with a paper ballot sticking out at the top.
  block(6,14,4,9,GD,G,GD);block(22,14,4,9,GD,G,GD);feet(9,25,GD,G,GD);
  block(7,12,18,13,GD,G,"#563e35");r(8,14,16,8,"#b18552");r(8,14,2,8,G);r(22,14,2,9,GD);
  block(6,9,20,5,G,GL,GD);r(11,10,10,2,O);
  r(13,4,7,7,O);r(14,4,5,6,PL);r(15,6,3,1,PD);r(15,8,2,1,PD);
  face(11,16,GL);r(10,22,12,1,GD);r(13,22,6,3,GD);r(14,22,4,1,GL);return;
 }
 if(art==="news-owl"){
  // Newsprint owl: wings are folded newspaper pages, not ordinary feathers.
  r(10,5,4,4,O);r(18,5,4,4,O);r(11,6,2,3,PD);r(19,6,2,3,PD);
  block(8,8,16,15,P,PL,PD);block(3,13,7,12,P,PL,PD);block(22,13,7,12,P,PL,PD);
  r(5,15,3,1,PD);r(5,17,3,1,PD);r(5,19,4,1,PD);r(23,15,5,1,PD);r(24,17,3,1,PD);r(23,19,4,1,PD);
  r(10,10,6,7,O);r(16,10,6,7,O);r(11,11,4,5,PL);r(17,11,4,5,PL);r(12,12,2,3,O);r(18,12,2,3,O);
  r(15,16,2,3,G);r(12,20,8,1,PD);r(14,22,4,4,GD);
  feet(9,25,GD,G,GD);return;
 }
 if(art==="ink"){
  // Inky blue bottle monster, quill raised behind its cork.
  r(23,3,3,9,O);r(25,1,4,7,O);r(23,4,2,8,PL);r(25,2,3,5,PL);r(26,3,1,3,PD);r(22,10,2,5,GD);r(22,9,2,1,GL);
  block(11,4,10,5,GD,G,"#513b2b");block(10,9,12,5,B,BL,N);
  block(6,13,20,13,N,B,D);r(7,15,18,8,B);r(8,16,2,6,BL);r(10,22,12,2,N);r(15,25,4,1,BL);
  block(3,17,4,6,N,B,D);block(25,17,4,6,N,B,D);feet(9,26,N,BL,D);
  face(11,17,"#c9eaf1");r(14,22,4,1,BL);return;
 }
 if(art==="guard"){
  // A ceremonial parliamentary guard in a dark-green uniform with a badge and shield.
  const U="#32594e",UL="#71927a",UD="#203b38";
  feet(9,25,U,UL,UD);block(8,15,16,12,U,UL,UD);block(24,16,5,8,U,UL,UD);
  block(10,6,12,10,PD,PL,GD);r(11,8,10,7,P);r(11,7,3,2,O);r(19,7,2,3,O);
  block(8,4,16,5,U,UL,UD);r(6,8,20,2,O);r(7,8,18,1,UD);r(15,5,2,2,GL);
  r(13,10,2,2,O);r(18,10,2,2,O);r(15,13,3,1,O);r(12,15,8,3,PL);r(15,17,2,8,R);
  r(10,16,2,7,G);r(21,16,2,7,G);r(18,19,2,2,GL);r(10,23,13,2,GD);r(15,23,3,2,GL);
  block(2,17,9,11,N,BL,D);r(3,19,7,6,B);r(6,19,2,5,G);r(4,21,6,1,G);return;
 }
 if(art==="clock"){
  // Clock-tower automaton: stepped copper roof, readable clock dial and piston legs.
  block(4,17,5,9,GD,G,GD);block(23,17,5,9,GD,G,GD);feet(9,27,GD,G,GD);
  block(8,11,16,16,GD,G,"#563e35");r(10,25,12,1,GL);
  r(7,8,18,4,O);r(9,5,14,4,O);r(12,2,8,4,O);
  r(9,8,14,3,N);r(11,5,10,3,B);r(13,3,6,2,GL);r(15,1,2,2,G);
  r(10,12,12,10,O);r(11,11,10,12,O);r(12,13,8,8,PL);r(13,12,6,10,PL);r(15,14,2,4,GD);r(16,17,4,1,GD);r(16,17,1,1,R);
  r(12,23,3,2,O);r(17,23,3,2,O);r(13,23,1,1,GL);r(18,23,1,1,GL);return;
 }
 if(art==="clerk"){
  // Steel clerk with brass joints, glowing goggles, a thick file and a sealing stamp.
  feet(9,25,SD,S,O);block(7,14,18,12,SD,S,O);block(4,16,5,8,SD,S,O);block(24,15,5,8,SD,S,O);
  block(9,5,14,10,SD,SL,O);r(11,4,10,3,G);r(13,2,6,3,N);
  r(10,8,12,5,O);r(11,9,4,3,GL);r(17,9,4,3,GL);r(12,9,1,2,W);r(18,9,1,2,W);
  r(12,15,8,8,N);r(13,16,6,6,S);r(15,16,2,6,G);r(9,18,2,3,GL);r(21,18,2,3,GL);
  block(1,19,10,9,GD,GL,GD);r(2,20,8,6,P);r(4,21,5,1,PD);r(4,23,5,1,PD);r(7,25,2,2,R);
  r(26,7,3,9,O);r(27,8,1,7,G);block(24,5,6,4,GD,GL,GD);return;
 }
 if(art==="chamber"){
  // Monumental parliamentary-building golem: a pediment, cornices, column arms and masonry face.
  block(3,15,7,13,SD,SL,O);block(22,15,7,13,SD,SL,O);feet(9,27,SD,S,O);
  block(8,13,16,14,S,SL,SD);
  r(3,11,26,4,O);r(5,9,22,3,O);r(8,7,16,3,O);r(12,4,8,4,O);
  r(5,11,22,2,SL);r(8,9,16,2,S);r(12,6,8,3,S);r(15,6,2,2,GL);
  r(10,15,12,6,O);r(11,16,4,2,GL);r(17,16,4,2,GL);r(12,16,1,1,W);r(18,16,1,1,W);r(14,19,4,1,GL);
  for(const x of [4,7,24,27]){r(x,17,1,8,SL);r(x+1,17,1,8,SD)}
  r(2,26,9,3,O);r(21,26,9,3,O);r(3,26,7,1,SL);r(22,26,7,1,SL);r(12,23,8,2,GD);r(14,24,4,2,GL);return;
 }
 if(art==="shadow"){
  // Mysterious fictional mastermind. A dark mask, high collar and floating documents.
  r(12,2,8,3,O);r(9,4,14,6,O);r(7,8,18,8,O);r(8,13,16,10,O);r(5,18,22,7,O);r(3,24,26,5,O);r(1,28,30,3,O);
  r(13,3,6,2,V);r(10,5,12,6,V);r(8,9,16,6,VD);r(10,8,12,3,VL);
  r(11,10,10,9,O);r(12,11,8,6,D);r(12,12,3,2,GL);r(17,12,3,2,GL);r(13,15,6,1,R);
  r(9,17,14,6,V);r(6,20,20,7,V);r(4,25,24,3,VD);r(2,28,28,2,VD);
  r(6,20,2,6,VL);r(24,20,2,6,VL);r(9,18,5,3,RL);r(18,18,5,3,RL);r(14,20,4,5,GD);r(15,21,2,3,GL);
  r(11,26,10,1,GD);r(5,27,4,1,GD);r(23,27,4,1,GD);
  for(const [x,y] of [[1,12],[26,10]]){r(x,y,5,7,O);r(x+1,y+1,3,5,P);r(x+1,y+2,3,1,PD);r(x+1,y+4,3,1,PD)}
  for(const [x,y] of [[2,5],[28,4]]){r(x,y+1,3,1,VL);r(x+1,y,1,3,GL)}return;
 }
}
function home(){
 const oni=!NO_ONI&&diff==="oni",count=oni?challengeTotal:pool().length,resume=oni&&!!stats.challengeRun;
 const difficulties=[...Object.entries(DIFF).map(([k,x])=>[k,x.label,x.sub]),...(!NO_ONI?[["oni","鬼","全"+challengeTotal+"問・前岡先生"]]:[])];
 const dropText=oni?"":!stats.cardWallet?.[diff]?.cleared?"初回クリアでカード1枚":diff==="hard"?"クリアでカード1枚":"カード獲得率 "+(diff==="easy"?"1/3":"1/2");
 const counter=resume?'<strong>'+stats.challengeRun.attempts+'</strong> / '+challengeTotal+' 問':'<strong>'+count+'</strong> '+(oni?'問':'項目');
 app.innerHTML='<div class="shell">'+(oni?challengeArena(true):arena(0,3,true))+'<section class="panel"><h2>チャレンジ設定</h2><div class="formgroup"><h3>出題範囲</h3>'+seg("range",BASIC?window.ANKI_EDITION.ranges:IS_PM?PM_RANGES:[["all","全部mix"],["temple","寺院のみ"],["site","遺跡・古墳"]],oni?"all":range,oni)+'</div><div class="formgroup"><h3>難易度</h3>'+seg("diff",difficulties,diff)+'</div><div class="startline"><div class="countline">'+counter+(dropText?'<small class="card-drop-note">'+dropText+'</small>':"")+'</div><button class="primary" id="start" '+(!count?"disabled":"")+'>'+(resume?"再開する":"挑戦する")+'</button></div><div class="quest-entry"><button class="quest-home" data-view="quests"><span class="quest-entry-title">緊急クエスト</span><span class="quest-entry-right"><span class="quest-state">開催情報を確認中</span><span class="quest-arrow" aria-hidden="true">›</span></span></button></div></section></div>';
 drawEnemy(oni?2:0,oni?"challenge":diff);window.paintChapterScene?.(oni?"challenge":diff,0,stats,window.ANKI_EDITION);V2.homeExtras();
}
function distractors(d,t,correct){
 const all=DATA.filter(x=>x.id!==d.id&&(game.review||x.stars>=DIFF[game.diff].stars));
 const within=all.filter(x=>x.kind===d.kind);
 const val=x=>t==="name"?x.name:t==="pref"?x.prefecture:t==="period"?quizPeriod(x):t==="feature"?QuestionPolicy.note(x):x.reading;
 // A distractor must be a distinct printed value and cannot be another row for the same named place.
 const valid=x=>x.name!==d.name&&val(x)!==correct&&!(t==="period"&&QuestionPolicy.periodOverlap(d,x));
 let near=within.filter(x=>x.section===d.section&&valid(x)),rest=within.filter(valid),everyone=all.filter(valid);
 let candidates;
 if(game.diff==="hard")candidates=[...shuffle(near),...shuffle(rest),...shuffle(everyone)];
 else if(game.diff==="easy")candidates=[...shuffle(within.filter(x=>x.section!==d.section&&valid(x))),...shuffle(rest),...shuffle(everyone)];
 else candidates=[...shuffle(near),...shuffle(rest),...shuffle(everyone)];
 if(t==="period"&&d.kind!=="寺院"&&game.diff!=="easy"){
   // Use precise worksheet labels plus the era, not ambiguous overlapping choices in isolation.
   candidates=[...shuffle(near),...candidates];
 }
 return unique(candidates,val).slice(0,3).map(x=>({text:val(x),reading:t==="name"?x.reading:"",id:x.id}));
}
function questionSpec(d,t,difficulty){
 if(IS_PM)return window.PrimeQuiz.make(d,t,difficulty,DATA,{range:"all"});
 // Rows that share one site name span two periods; include the relevant printed feature if asking period.
 let label="",prompt="",answer="";
 if(t==="name"){label="この特徴に当てはまる名称は？";prompt=QuestionPolicy.note(d);answer=d.name}
 if(t==="pref"){label="この場所がある都道府県は？";prompt=d.name;answer=d.prefecture}
 if(t==="period"){const simple=difficulty==="easy"&&d.kind!=="寺院";label=simple?"この遺跡・古墳が分類される時代は？":"この場所の時期・文化は？";prompt=ambiguousName(d)?d.name+"： "+QuestionPolicy.note(d):d.name;answer=simple?d.section:periodText(d)}
 if(t==="feature"){label="この名称に対応する特徴は？";prompt=ambiguousName(d)?d.name+"（"+d.section+"）":d.name;answer=QuestionPolicy.note(d)}
 if(t==="reading"){label="この名称の読み方は？";prompt=d.name;answer=d.reading}
 return {label,prompt,answer};
}
function makeQuestion(d,t){
 t=nextFormat(d,t,game.diff);
 if(BASIC)return window.BasicQuiz.make(d,t,game.diff,DATA,game.review?[]:game.source);
 if(IS_PM){const chosen=game.quest?DATA.filter(x=>game.quest.ids.includes(x.id)):game.review?null:game.source;if(game.quest&&chosen.length<4&&(t==="order"||t==="eventOrder"))t=shuffle(["name","feature"])[0];return window.PrimeQuiz.make(d,t,game.diff,DATA,{range:game.range,source:chosen,challenge:game.challenge});}
 const {label,prompt,answer}=questionSpec(d,t,game.diff);
 const ds=distractors(d,t,answer);
 if(ds.length<3)throw Error("not enough answers");
 const opts=shuffle([{text:answer,reading:t==="name"?d.reading:"",id:d.id,correct:true},...ds.map(x=>({...x,correct:false}))]);
 return {d,t,label,prompt,answer,opts};
}
function nextQuestion(){
 const g=game;let d,t;
 if(g.challenge||g.quest||g.review){
   const pair=g.deck.shift();if(!pair){finish();return}d=DATA.find(x=>x.id===pair.id);t=pair.t;
 }else{
   if(!g.deck.length)g.deck=regularDeck(g.source);
   d=g.deck.shift();
   if(!g.typeDeck.length)g.typeDeck=shuffle(TYPE_KEYS);
   t=g.typeDeck.shift();
 }
 g.q={...makeQuestion(d,t),policy:QuestionPolicy.version};g.answered=false;g.selected=-1;g.mapSelection=-1;g.mapSelections=[];g.mapView=null;g.mapZoom="all";g.hint=false;g.paidHint=false;g.cardChoice=null;g.cardSelection=null;g.cardError="";g.qNumber++;
 if(g.challenge)saveChallenge();
 render();
}
function cloudAccountPending(){try{return !!window.ankiCloud?.loadingProfile||sessionStorage.getItem("anki-tobatsu-v3:cloud-session")==="1"&&!window.ankiCloud?.ready}catch{return false}}
function startGame(review=false,challenge=!review&&diff==="oni"){
 if(maintenanceBlocked()||restoringMaintenance)return;
 if(cloudAccountPending()){alert("保存データを確認中です。少し待ってから挑戦してください。");return}
 if(NO_ONI){challenge=false;if(diff==="oni")diff="hard"}
 if(challenge)diff="oni";
 if(challenge&&stats.challengeRun){
   game={...stats.challengeRun,source:DATA,cardChoice:null,cardSelection:null,cardBusy:false,cardError:""};
   if(game.qNumber===1&&!BOSS_DIALOGUE.opening.includes(game.bossOpening)){game.bossOpening=pickBossDialogue("opening");saveChallenge()}
   if(!game.answered&&game.q?.policy!==QuestionPolicy.version){const d=DATA.find(x=>x.id===game.q?.d?.id);if(d){game.q={...makeQuestion(d,game.q.t),policy:QuestionPolicy.version};if(game.paidHint)game.q.opts=twoChoices(game.q.opts);game.selected=-1;game.hint=false;saveChallenge()}}
   view="battle";document.querySelectorAll(".nav").forEach(x=>x.classList.toggle("active",x.dataset.view==="home"));render();window.scrollTo({top:0,behavior:"instant"});return;
 }
 const reviewDeck=review?Review.deck(stats):null;
 const source=challenge?DATA:review?reviewDeck.map(x=>DATA.find(d=>d.id===x.id)):pool();
 if(!source.length)return;
 const dd=challenge?"hard":review?"normal":diff;
 // Each challenge independently shuffles the terms and selects one randomized format per term.
 const deck=challenge?challengeDeck():review?reviewDeck:regularDeck(source);
 game={source,deck,typeDeck:[],diff:dd,range:challenge?"all":review?"review":range,review,challenge,reviewTotal:review?deck.length:0,stage:challenge?2:review?2:0,hp:challenge?challengeTotal:review?deck.length:STAGES[0].hp,maxLives:DIFF[dd].lives,lives:DIFF[dd].lives,continues:0,hintUses:0,score:0,streak:0,correct:0,attempts:0,qNumber:0,finished:false,results:[],hint:false};
 if(challenge)game.bossOpening=pickBossDialogue("opening");
 view="battle";document.querySelectorAll(".nav").forEach(x=>x.classList.toggle("active",x.dataset.view==="home"));nextQuestion();window.scrollTo({top:0,behavior:"instant"});
}
const CONTINUE_LIMIT=1,HINT_LIMIT=3;
const twoChoices=opts=>shuffle([opts.find(x=>x.correct),shuffle(opts.filter(x=>!x.correct))[0]]);
const canContinue=g=>!!g&&!g.challenge&&!g.review&&g.answered&&g.lives===0&&(g.continues||0)<CONTINUE_LIMIT&&(!g.quest||g.attempts<g.quest.total);
const canPaidHint=g=>!!g&&g.challenge&&!g.answered&&!g.paidHint&&g.q?.opts?.length===4&&(g.hintUses||0)<HINT_LIMIT;
function openCardChoice(kind){
 const g=game;if(maintenanceBlocked()||view!=="battle"||!g||g.cardBusy||g.cardChoice)return;
 if(kind==="continue"?!canContinue(g):kind==="hint"?!canPaidHint(g):true)return;
 if(g.quest&&!V2.questStillOpen(g.quest)){V2.cancelQuest();return}
 g.cardChoice=kind;g.cardSelection=null;g.cardError="";battle();$("#card-choice-title")?.focus?.();
}
function cardChoiceMarkup(g){
 if(!g.cardChoice)return "";
 const revive=g.cardChoice==="continue",available=V2.spendable(stats);
 const selected=available.some(d=>d.id===g.cardSelection);
 return '<div class="card-use-overlay"><section class="card-use-dialog" role="dialog" aria-modal="true" aria-labelledby="card-choice-title"><header><h2 id="card-choice-title" tabindex="-1">'+(revive?"コンティニュー":"2択ヒント")+'</h2><p>'+(revive?'<strong class="revive-heart">♥</strong> 体力を1つ回復':"選択肢を2つに絞る")+'</p></header>'+
 '<div class="card-use-choices">'+(available.length?available.map(d=>'<button class="card-use-choice '+d.id+(d.id===g.cardSelection?' selected':'')+'" data-use-card="'+d.id+'" aria-pressed="'+(d.id===g.cardSelection)+'" '+(g.cardBusy?'disabled':'')+'><canvas id="spend-'+d.id+'" width="32" height="32" aria-hidden="true"></canvas><span><small>'+esc(d.level)+'</small><strong>'+esc(d.title)+'</strong></span><b>'+V2.stockCount(stats,d.id)+'枚</b></button>').join(""):'<p class="card-use-empty">使えるカードがありません。</p>')+'</div>'+
 (g.cardError?'<p class="card-use-error" role="status">'+esc(g.cardError)+'</p>':'')+
 '<div class="card-use-actions"><button class="primary" id="card-use-confirm" '+(!selected||g.cardBusy?'disabled':'')+'>'+(g.cardBusy?"確認中…":"1枚使う")+'</button><button class="secondary" id="card-use-cancel" '+(g.cardBusy?'disabled':'')+'>'+(revive?"終了する":"戻る")+'</button></div></section></div>';
}
function drawCardChoices(g){
 if(!g.cardChoice)return;
 for(const d of V2.spendable(stats)){const canvas=$("#spend-"+d.id);if(canvas)drawEnemy(2,d.mode,canvas)}
}
function chooseCard(k){
 const g=game;if(maintenanceBlocked()||!g?.cardChoice||g.cardBusy||!V2.spendable(stats).some(d=>d.id===k))return;
 g.cardSelection=k;g.cardError="";battle();
 $("#card-use-confirm")?.focus?.();
}
function cancelCardChoice(){
 const g=game;if(maintenanceBlocked()||!g?.cardChoice||g.cardBusy)return;
 const revive=g.cardChoice==="continue";g.cardChoice=null;g.cardSelection=null;g.cardError="";
 if(revive)finish();else{battle();$("#card-hint")?.focus?.()}
}
async function useCard(){
 const g=game,kind=g?.cardChoice,k=g?.cardSelection;
 if(maintenanceBlocked()||view!=="battle"||!g||g.cardBusy||!k||!V2.spendable(stats).some(d=>d.id===k))return false;
 if(kind==="continue"?!canContinue(g):kind==="hint"?!canPaidHint(g):true)return false;
 if(g.quest&&!V2.questStillOpen(g.quest)){V2.cancelQuest();return false}
 g.cardBusy=true;battle();
 let ok=false;
 try{
  if(window.ankiCloud?.user){ok=await window.ankiCloud.spendCard?.(k,()=>game===g&&view==="battle"&&(!g.quest||V2.questStillOpen(g.quest)))===true}
  else{
   try{const saved=JSON.parse(localStorage.getItem(activeStoreKey)||"null");if(saved)stats=V2.merge(stats,saved)}catch{}
   ok=V2.spendCard(stats,k);
  }
 }catch{}
 if(game!==g)return false;
 g.cardBusy=false;
 if(!ok){if(g.quest&&!V2.questStillOpen(g.quest)){V2.cancelQuest();return false}g.cardSelection=null;g.cardError=window.ankiCloud?.user?"カードの残数または通信状態を確認してください。":"カードがありません。";battle();window.AnkiMaintenance?.settled();return false}
 g.cardChoice=null;g.cardSelection=null;g.cardError="";
 if(kind==="continue"){
  g.lives=1;g.continues=(g.continues||0)+1;save();V2.queueCloud();if(maintenanceBlocked())battle();else advance()
 }else{
  g.q={...g.q,opts:twoChoices(g.q.opts)};g.paidHint=true;g.hintUses=(g.hintUses||0)+1;
  saveChallenge();V2.queueCloud();battle();
 }
 window.AnkiMaintenance?.settled();return true;
}
function battle(){
 document.querySelector(".game-header")?.toggleAttribute?.("inert",!!game?.cardChoice);
 const g=game,q=g.q,d=q.d,show=showReading(),ending=g.quest?g.attempts===g.quest.total||g.lives===0:g.challenge?g.attempts===challengeTotal:g.review?g.attempts===g.reviewTotal:g.lives===0||g.hp===0&&g.stage===2;
 if(q.map){
  const mode=g.quest?"緊急":g.review?"復習":DIFF[g.diff].label;
  const prompt='<div class="map-prompt"><div class="map-prompt-main"><div class="map-question-label">'+esc(q.label)+'</div><div class="map-question-name">'+esc(q.prompt)+(show?'<span class="map-reading">'+esc(d.reading)+'</span>':'')+'</div></div><div class="map-prompt-side"><span class="map-question-number">問題 '+String(g.qNumber).padStart(2,"0")+' ／ '+esc(mode)+'</span>'+(g.diff==="normal"&&!g.answered&&!g.hint?'<button class="hint" id="hint">ふりがな</button>':'')+'</div></div>';
  const next=canContinue(g)?"コンティニュー":ending?"結果を見る":!g.quest&&!g.review&&g.hp===0?"次の敵へ":"次の問題";
  const footer=g.answered?'<div class="map-action map-result"><div class="map-result-text"><strong class="'+(g.lastCorrect?"map-success":"map-failure")+'">'+(g.lastCorrect?"正解！":"不正解")+'</strong><span>'+esc(d.kind==="都道府県"?d.region:q.answer)+'</span>'+(d.kind!=="都道府県"?'<small>'+esc(d.location)+'</small>':'')+'</div><button class="primary" id="next">'+next+'</button></div>':'<div class="map-action"><button class="linkbtn" id="quit">終了</button><span id="map-count" aria-live="polite">'+(g.mapSelections?.length||0)+' / '+q.required+' 選択</span><button class="primary" id="map-confirm" '+((g.mapSelections?.length||0)!==q.required?'disabled':'')+'>決定</button></div>';
  app.innerHTML='<div class="shell map-battle"'+(g.cardChoice?' inert':'')+'>'+arena(g.stage,g.hp)+'<section class="panel map-panel">'+prompt+window.JapanTouch.render(q,g)+footer+'</section></div>'+cardChoiceMarkup(g);
  drawBattleEnemy(g);window.paintChapterScene?.(g.quest?"quest":g.review?"review":g.diff,g.stage,stats,window.ANKI_EDITION);window.JapanTouch.bind(g);drawCardChoices(g);return;
 }
 const showNameReading=show&&!q.orderItems&&q.t!=="name"&&q.t!=="reading";
 const question=q.orderItems?q.orderItems.map((item,i)=>'<div class="order-item"><span class="order-letter">'+String.fromCharCode(65+i)+'</span><span>'+esc(item.text)+(show&&item.reading?'<span class="reading">'+esc(item.reading)+'</span>':"")+(item.detail?'<span class="order-detail">'+esc(item.detail)+'</span>':"")+'</span></div>').join(""):esc(q.prompt)+(showNameReading?'<span class="reading">'+esc(d.reading)+'</span>':'')+(q.contextCue?'<span class="question-cue">'+esc(q.contextCue)+'</span>':'');
 const options=q.opts.map((a,i)=>{
  let cl=g.answered?(a.correct?" correct":i===g.selected?" wrong":" dim"):"";
  return '<button class="answer '+(q.t==="feature"?"small":"")+cl+'" data-answer="'+i+'" '+(g.answered?"disabled":"")+'><span class="num">'+(i+1)+'</span><span class="ansbody">'+esc(a.text)+(q.t==="name"&&show&&a.reading?'<span class="reading">'+esc(a.reading)+'</span>':'')+'</span></button>'
 }).join("");
 const feedback=g.answered?'<div class="feedback"><div class="feedbackhead"><span class="resultmark '+(g.lastCorrect?'':'fail')+'">'+(g.lastCorrect?(g.hp===0?"撃破！":"正解！　1ダメージ"):(g.challenge||g.review?"不正解":"不正解　体力 −1"))+'</span></div><div class="fact">'+((IS_PM||BASIC)&&q.orderItems?'<strong>正しい順序</strong><br>'+esc(q.context):'<strong>'+niceName(d,false)+'</strong>　'+esc(d.reading)+'<br>'+(IS_PM||BASIC?esc(BASIC==="era"?d.period+" ／ "+d.note:d.note):esc(d.prefecture)+' ／ '+esc(periodText(d))+'<br>'+esc(d.note)))+'</div><div class="footline"><span class="tag">'+(g.attempts?Math.round(g.correct/g.attempts*100):0)+'% 正答率</span><button class="primary" id="next">'+(canContinue(g)?"コンティニュー":ending?"結果を見る":!g.challenge&&!g.quest&&!g.review&&g.hp===0?"次の敵へ":"次の問題")+'</button></div></div>':'<div class="game-toolbar"><button id="quit" class="linkbtn">'+(g.challenge?"中断する":"バトルを終了")+'</button></div>';
 app.innerHTML='<div class="shell"'+(g.cardChoice?' inert':'')+'>'+arena(g.stage,g.hp)+'<section class="panel"><div class="quizhead"><div class="questnum">問題 <strong>'+String(g.qNumber).padStart(2,"0")+'</strong></div><div><span class="tag">'+esc(q.map?"地図":q.orderItems&&BASIC==="era"?"順序":category(d))+'</span><span class="tag">'+esc(g.quest?"緊急":g.challenge?"鬼":g.review?"復習":DIFF[g.diff].label)+'</span></div></div><div class="qtype">'+esc(q.label)+'</div><div class="question '+(q.prompt.length>25?'small':'')+'">'+question+'</div><div class="hint-row">'+(g.challenge?(g.paidHint?'<span class="muted">2択ヒント使用</span>':!g.answered&&canPaidHint(g)?'<button class="hint paid-hint" id="card-hint">2択ヒント <small>'+(HINT_LIMIT-(g.hintUses||0))+'回</small></button>':""):g.diff==="normal"&&!g.answered&&q.t!=="reading"&&q.t!=="eventOrder"&&!g.hint?'<button class="hint" id="hint">ふりがなヒント</button>':g.hint?'<span class="muted">ヒント表示中</span>':'')+'</div>'+(q.map?window.JapanTouch.render(q,g):'<div class="options">'+options+'</div>')+feedback+'</section></div>'+cardChoiceMarkup(g);
 drawBattleEnemy(g);window.paintChapterScene?.(g.quest?"quest":g.challenge?"challenge":g.review?"review":g.diff,g.stage,stats,window.ANKI_EDITION);drawCardChoices(g);
}
function answer(i){
 const g=game;if(maintenanceBlocked()||view!=="battle"||!g||g.answered||g.cardChoice||g.cardBusy)return;
 const q=g.q;
 let correct,selected;
 if(q.map){
  selected=Array.isArray(i)?[...new Set(i)]:[i];
  if(selected.length!==q.required||selected.some(idx=>!Number.isInteger(idx)||!q.opts[idx]))return;
  correct=selected.every(idx=>q.opts[idx].correct);
 }else{
  if(!q.opts[i])return;
  correct=q.opts[i].correct;selected=[i];
 }
 if(g.quest&&!V2.questStillOpen(g.quest)){V2.cancelQuest();return}
 g.answered=true;g.selected=selected[0];if(q.map)g.mapSelections=selected;g.attempts++;g.lastCorrect=correct;
 const rec=stats.records[q.d.id]||{right:0,wrong:0,mastered:false};
 if(correct){g.correct++;g.streak++;g.score+=100+Math.min(g.streak-1,5)*20;g.hp--;rec.right++;if(g.review)rec.mastered=true}
 else{g.streak=0;if(!g.challenge&&!g.review)g.lives=Math.max(0,g.lives-1);rec.wrong++;rec.mastered=false;rec.lastMiss={t:q.t,diff:g.diff,at:Date.now(),...(IS_PM?{spec:window.PrimeQuiz.snapshot(q)}:{})}}
 rec.updatedAt=Date.now();stats.records[q.d.id]=rec;if(!correct||(!g.hint&&!g.paidHint))Review.record(stats,q.d,q.t,correct,g.review&&!g.hint,rec.updatedAt);g.results.push({id:q.d.id,t:q.t,correct,...(g.paidHint?{hinted:true}:{}),...(IS_PM?{spec:window.PrimeQuiz.snapshot(q)}:{})});if(g.challenge)saveChallenge();else save();render();
 if(correct){const box=$("#enemybox");box.classList.add(g.hp===0?"defeat":"hit");const hit=document.createElement("span");hit.className="damage";hit.textContent="−1";box.appendChild(hit)}
 else $("#arena").classList.add("shake");
 $("#next")?.focus({preventScroll:true});
}
function advance(){
 if(maintenanceBlocked()||!game||!game.answered||game.cardChoice||game.cardBusy)return;
 if(game.quest){if(!V2.questStillOpen(game.quest)){V2.cancelQuest();return}if(game.attempts===game.quest.total){finish();return}if(game.lives===0){if(canContinue(game))openCardChoice("continue");else finish();return}nextQuestion();return}
 if(game.challenge){if(game.attempts===challengeTotal){finish();return}nextQuestion();return}
 if(game.review){if(game.attempts===game.reviewTotal){finish();return}nextQuestion();return}
 if(game.lives===0){if(canContinue(game))openCardChoice("continue");else finish();return}
 if(game.hp===0&&game.stage===2){finish();return}
 if(game.hp===0){game.stage++;game.hp=STAGES[game.stage].hp}
 nextQuestion();
}
function finish(){
 const g=game;if(g.quest){if(!V2.questStillOpen(g.quest)){V2.cancelQuest();return}g.finished=true;g.win=g.attempts===g.quest.total&&g.correct/g.attempts>=.8;V2.recordFinish(g);save();view="result";render();window.scrollTo({top:0,behavior:"instant"});return}g.finished=true;g.win=g.review?g.attempts===g.reviewTotal&&g.correct===g.reviewTotal:g.hp===0&&g.stage===2;g.newlyUnlocked=!NO_ONI&&!g.challenge&&!g.review&&g.diff==="hard"&&g.win&&!stats.hardCleared;
 if(!g.challenge&&!g.review&&g.diff==="hard"&&g.win)stats.hardCleared=true;
 if(g.challenge){stats.challengeRun=null;g.newBest=g.attempts===challengeTotal&&g.score>stats.challengeBest;if(g.newBest)stats.challengeBest=g.score}
 else if(!g.review){g.newBest=g.score>stats.best;if(g.newBest)stats.best=g.score}
 V2.recordFinish(g);save();view="result";render();window.scrollTo({top:0,behavior:"instant"});
}
const CHALLENGE_RESULTS=[
 {min:0,status:"まだ勝てない",line:"まだまだだね。",accent:"#a4c0b5",dark:"#263b34",label:"#cfe6dc",ink:"#24433a"},
 {min:.4,status:"健闘",line:"なかなかやるね。",accent:"#a6c5d2",dark:"#25363f",label:"#def2fb",ink:"#284b60"},
 {min:.6,status:"前岡先生を追い詰めた",line:"手ごわいな…",accent:"#f1c46d",dark:"#3e3225",label:"#fae3bc",ink:"#8a5c12"},
 {min:.8,status:"前岡先生、大ピンチ",line:"まずい、やられる…",accent:"#f4a268",dark:"#4b2c2a",label:"#ffddbb",ink:"#9d4b28"},
 {min:.9,status:"討伐まであと一歩",line:"あ、危なかった…",accent:"#fb8276",dark:"#46252b",label:"#ffe2dd",ink:"#9f363b"},
 {min:1,status:"前岡先生の討伐に成功",line:"ま、参りました…",accent:"#f6d77c",dark:"#252321",label:"#fff3ce",ink:"#876019"}
];
function challengeGrade(g){
 const fraction=g.correct/challengeTotal;
 let tier=0;
 CHALLENGE_RESULTS.forEach((r,i)=>{if(fraction>=r.min)tier=i});
 const kind="result"+tier;if(!BOSS_DIALOGUE[kind].includes(g.bossResult))g.bossResult=pickBossDialogue(kind);
 return {...CHALLENGE_RESULTS[tier],line:g.bossResult,tier,percent:String(Math.round(fraction*1000)/10),correct:g.correct,wrong:challengeTotal-g.correct,total:challengeTotal,score:g.score.toLocaleString("ja-JP"),perfect:g.correct===challengeTotal};
}
// The original 48px archaeological guardian: bronze mirror, jade pendant,
// gilt crown, tiered temple-roof staff, and stone-and-jade ceremonial robes.
// This is a fictional game character, not a reconstruction of an historical person.
function drawSiteGuardianSprite(canvas,tier=0){
 if(!canvas)return;
 const c=canvas.getContext("2d");c.imageSmoothingEnabled=false;c.clearRect(0,0,canvas.width,canvas.height);
 const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 // Integer scanlines keep diagonals deliberately pixel-stepped rather than antialiased.
 const poly=(col,points)=>{
  for(let y=Math.min(...points.map(p=>p[1]));y<Math.max(...points.map(p=>p[1]));y++){
   const xs=[];for(let i=0;i<points.length;i++){const [x1,y1]=points[i],[x2,y2]=points[(i+1)%points.length];if((y1<=y+.5&&y2>y+.5)||(y2<=y+.5&&y1>y+.5))xs.push(x1+(y+.5-y1)*(x2-x1)/(y2-y1))}
   xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const a=Math.ceil(xs[i]-.5),b=Math.ceil(xs[i+1]-.5);if(b>a)r(a,y,b-a,1,col)}
  }
 };
 const O="#151e25",D="#203e41",J="#34706b",JL="#56a49a",JD="#2d555b",G="#b88838",GL="#f4d27d",GD="#745024",B="#8eae9e",BL="#ccddc2",BD="#4c6663",R="#812e38",RL="#b84f4b",RD="#4e2934",S="#e0a778",SL="#f7cc9f",SD="#a96d57",H="#27303a",HL="#53616a",W="#fff3d9",M="#88e1bf",MD="#348f81";
 const spark=(x,y)=>{r(x+1,y,1,5,GL);r(x-1,y+2,5,1,GL);r(x+1,y+2,1,1,W)};
 // Small bronze-gold ritual sparks around the undefeated silhouette.
 if(tier===0){spark(3,6);spark(42,3);spark(2,18);spark(45,26);r(11,4,2,2,G);r(44,37,2,2,G)}
 // Wide, stepped ceremonial robe with crimson lining and weathered stone-green borders.
 poly(O,[[13,22],[34,22],[38,29],[41,39],[45,43],[39,45],[9,45],[3,43],[8,39],[10,28]]);
 poly(RD,[[14,24],[33,24],[36,30],[40,40],[43,43],[35,44],[13,44],[5,43],[9,40],[12,30]]);
 poly(R,[[13,25],[17,25],[13,40],[7,42],[9,35]]);
 poly(R,[[31,25],[35,25],[38,35],[41,42],[35,40]]);
 poly(JD,[[16,22],[32,22],[35,30],[33,39],[30,44],[18,44],[14,39],[13,30]]);
 poly(J,[[17,23],[31,23],[33,30],[31,38],[28,43],[19,43],[16,38],[15,30]]);
 r(16,28,2,10,JL);r(30,28,2,10,D);r(18,40,12,2,D);
 // Stepped stone shoulder plates evoke tiled eaves; gold-riveted lamellar edges.
 poly(O,[[10,23],[19,22],[21,25],[18,29],[8,29],[7,27]]);
 poly(BD,[[11,24],[19,23],[19,25],[17,28],[9,28],[9,26]]);
 r(11,24,7,1,BL);r(9,26,9,1,B);r(9,28,8,1,G);
 poly(O,[[29,22],[38,23],[41,27],[40,29],[30,29],[27,25]]);
 poly(BD,[[29,23],[37,24],[39,26],[39,28],[31,28],[29,25]]);
 r(30,24,7,1,BL);r(30,26,9,1,B);r(31,28,8,1,G);
 // Collar and necklace: stone-cloth edging, central curved magatama.
 poly(O,[[17,23],[22,24],[26,24],[31,23],[30,28],[24,31],[18,28]]);
 r(18,24,4,2,BL);r(26,24,4,2,BL);r(21,26,6,2,B);r(20,28,8,1,GD);
 r(22,28,4,1,MD);r(21,29,2,3,MD);r(22,29,3,2,M);r(24,30,2,2,M);r(23,32,2,1,MD);
 r(24,29,1,1,W);r(22,30,1,1,D);
 // Gold-trimmed obi with a small, clearly defined keyhole-tomb emblem.
 r(16,34,16,8,O);r(17,35,14,6,D);r(17,35,14,1,G);r(17,40,14,1,G);
 r(18,36,2,4,JD);r(28,36,2,4,JD);r(23,35,2,1,GL);r(22,36,4,2,GL);
 r(23,38,2,1,G);r(22,39,4,1,G);r(21,40,6,1,GL);
 // Dark cloth shoes, restrained rim light.
 r(15,43,8,5,O);r(25,43,8,5,O);r(16,44,6,3,D);r(26,44,6,3,D);r(16,44,4,1,B);r(26,44,4,1,B);
 // Familiar human face, dark swept hair and ears.
 r(16,7,16,17,O);r(14,11,20,10,O);r(15,12,2,8,SD);r(31,12,2,8,SD);
 r(17,8,14,15,S);r(18,10,11,11,SL);r(20,22,8,2,SD);
 r(16,7,16,6,H);r(16,10,3,6,H);r(29,10,3,6,H);r(18,7,10,2,HL);r(19,9,7,2,H);r(19,11,2,2,H);
 // Fictitious gilt-bronze crown with winglike profiles and a jade bead.
 if(tier<4){
  poly(O,[[12,10],[12,4],[16,6],[16,1],[20,4],[23,0],[26,0],[29,4],[33,1],[33,6],[37,4],[37,10],[32,11],[16,11]]);
  poly(GD,[[13,9],[13,6],[17,8],[17,3],[20,6],[24,1],[28,6],[32,3],[32,8],[36,6],[36,9],[31,10],[17,10]]);
  r(17,8,15,2,G);r(17,8,15,1,GL);r(18,4,1,4,GL);r(30,4,1,4,GL);
  r(23,2,2,5,GL);r(21,6,6,3,G);r(23,6,3,3,MD);r(24,6,1,2,M);r(15,6,1,2,GL);r(34,6,1,2,GL);
 }else{r(17,6,13,3,H);r(19,6,9,1,HL)}
 // Score-dependent expressions stay recognisable even in tiny card art.
 const eye=(x)=>{r(x,15,3,2,O);r(x+1,15,1,1,W)};
 if(tier===0){r(19,13,4,1,O);r(25,13,4,1,O);eye(19);eye(26);r(21,20,6,1,O);r(22,21,4,1,W)}
 else if(tier===1){r(19,13,4,1,O);r(25,13,4,1,O);eye(19);eye(26);r(22,20,5,1,O)}
 else if(tier===2){r(19,14,3,1,O);r(22,13,1,1,O);r(25,13,1,1,O);r(26,14,3,1,O);eye(19);eye(26);r(21,21,6,1,O)}
 else if(tier<5){r(18,15,5,3,W);r(25,15,5,3,W);r(20,16,2,2,O);r(26,16,2,2,O);r(19,13,4,1,O);r(25,13,4,1,O);r(22,19,4,3,O);r(23,21,2,1,RL)}
 else {for(const x of [19,26]){r(x,14,1,1,O);r(x+2,14,1,1,O);r(x+1,15,1,1,O);r(x,16,1,1,O);r(x+2,16,1,1,O)}r(22,19,4,3,O);r(23,21,2,1,RL)}
 r(23,17,2,2,SD);
 if(tier>0&&tier<5){r(32,13,2,4,"#6fcce4");r(33,14,1,2,"#def9ff");if(tier>=3){r(14,15,2,4,"#6fcce4");r(15,16,1,2,"#def9ff")}}
 // Left hand and a decorated bronze mirror: oxidised rim, concentric ring, central boss.
 r(11,29,7,9,O);r(12,30,5,7,J);r(12,31,3,4,S);
 poly(O,[[4,25],[12,25],[16,29],[16,36],[12,40],[4,40],[0,36],[0,29]]);
 poly(GD,[[5,26],[11,26],[15,30],[15,35],[11,39],[5,39],[1,35],[1,30]]);
 poly(BD,[[5,27],[11,27],[14,30],[14,35],[11,38],[5,38],[2,35],[2,30]]);
 poly(B,[[5,28],[10,28],[13,31],[13,34],[10,37],[5,37],[3,34],[3,31]]);
 poly(JD,[[6,30],[10,30],[12,32],[12,34],[10,36],[6,36],[4,34],[4,32]]);
 for(const [x,y] of [[5,28],[10,28],[3,31],[12,31],[3,35],[12,35],[5,37],[10,37]])r(x,y,1,1,GL);
 r(7,31,3,3,GD);r(7,31,2,2,GL);r(8,33,1,1,G);r(2,30,1,4,BL);
 // Right sleeve and hand. The staff's finial repeats the stepped roofs of a pagoda.
 r(33,27,7,10,O);r(34,28,5,8,J);r(34,29,5,1,BL);r(37,28,4,5,SL);
 if(tier<5){
  r(40,16,3,28,O);r(41,17,1,26,G);r(40,26,2,1,GL);
  r(40,6,3,11,O);r(41,7,1,10,GL);r(41,3,1,3,GL);r(40,5,3,2,G);
  for(const [y,w] of [[8,5],[12,7],[16,11]]){
   const x=41-Math.floor(w/2);poly(O,[[41,y-2],[x,y+1],[x+w,y+1],[41,y-2]]);
   r(x,y,w,2,GD);r(x+1,y,w-2,1,GL);r(x+1,y+2,w-2,1,JD);
  }
  r(39,28,4,3,SL);r(40,31,2,1,S);
 }
}
function drawSiteGuardianResult(canvas,tier){
 if(!canvas)return;
 const base=document.createElement("canvas");base.width=48;base.height=48;drawSiteGuardianSprite(base,tier);
 const c=canvas.getContext("2d");c.imageSmoothingEnabled=false;c.clearRect(0,0,canvas.width,canvas.height);
 const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const star=(x,y,col)=>{r(x+2,y,2,6,col);r(x,y+2,6,2,col);r(x+2,y+2,2,2,"#fff3d9")};
 const pose=[{x:32,y:32,a:0},{x:32,y:33,a:0},{x:33,y:34,a:-.07},{x:33,y:35,a:-.18},{x:34,y:35,a:-.34},{x:32,y:37,a:-Math.PI/2}][Math.max(0,Math.min(5,tier))];
 r(10,58,44,3,"#141b20");r(15,61,34,1,"#141b20");
 c.save();c.translate(pose.x,pose.y);c.rotate(pose.a);c.drawImage(base,-24,-24);c.restore();
 if(tier===0){star(3,11,"#efcd7b");star(53,9,"#efcd7b")}
 if(tier===1){r(50,13,2,4,"#6fcce4")}
 if(tier===2||tier===3){r(49,7,2,5,"#edc77b");r(53,12,3,2,"#edc77b");if(tier===3)r(50,16,2,4,"#edc77b")}
 if(tier>=4){
  // Fallen bronze crown and dizzy stars; no injury or blood.
  r(4,54,17,6,"#151e25");r(5,55,15,4,"#b88838");r(6,51,2,5,"#f4d27d");r(11,49,3,7,"#f4d27d");r(17,51,2,5,"#f4d27d");r(11,55,4,3,"#348f81");r(12,55,1,2,"#88e1bf");
  star(5,10,"#efcd7b");star(16,6,"#efcd7b");
 }
 if(tier===5){
  star(28,10,"#efcd7b");r(39,13,3,2,"#efcd7b");
  // Staff has fallen beside the guardian.
  r(42,55,19,3,"#151e25");r(43,56,17,1,"#b88838");
  r(57,52,4,8,"#151e25");r(58,53,2,6,"#34706b");r(60,54,2,4,"#f4d27d");
 }
}

// The prime-minister chapter has its own 48px original pixel-art teacher.
// A Meiji-inspired statesman in a formal tailcoat, silk hat, sash and seal.
function drawStatesmanSprite(canvas,tier=0){
 if(!canvas)return;
 const c=canvas.getContext("2d");c.imageSmoothingEnabled=false;c.clearRect(0,0,canvas.width,canvas.height);
 const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const O="#141a29",N="#24364e",B="#385977",L="#65829d",D="#1b2639",G="#c89646",GL="#ffdf95",GD="#976326",R="#912b39",RL="#d25b4e",RD="#541e30",S="#e4a875",SL="#ffcf9f",SD="#b97857",H="#262532",HL="#55515b",W="#fff5df";
 // Golden sparks frame the tall silhouette without obscuring the face.
 if(tier===0){for(const [x,y] of [[5,12],[42,9],[3,24],[43,20],[5,43],[42,43]]){r(x,y+1,5,1,G);r(x+2,y-1,1,5,GL);r(x+2,y+1,1,1,W)}}
 // Sweeping tailcoat, broad epaulettes, shadow, polished shoes.
 r(13,25,22,17,O);r(10,28,28,12,O);r(9,39,30,5,O);
 r(14,27,20,12,N);r(11,29,26,9,N);r(10,39,28,4,D);
 r(11,33,3,8,B);r(34,33,3,9,G);r(13,41,6,2,GD);r(29,41,7,2,GD);
 r(17,36,14,9,O);r(18,37,5,7,N);r(25,37,5,7,N);r(18,38,1,5,L);r(25,38,1,5,L);
 r(15,44,9,3,O);r(25,44,9,3,O);r(16,44,7,1,L);r(26,44,7,1,L);
 // Hair, face, ears and warm highlights. Same stylized face as the original teacher.
 r(16,12,16,14,O);r(14,15,20,9,O);r(15,15,3,7,SD);r(30,15,3,7,SD);r(17,13,14,12,S);
 r(18,15,11,8,SL);r(20,23,8,2,S);r(20,25,8,2,SD);
 r(16,12,16,5,H);r(16,15,3,5,H);r(29,15,3,4,H);r(17,12,11,2,HL);r(18,14,6,2,H);r(19,16,2,1,H);
 // Silk top hat, tilted gold band and red rosette.
 if(tier<4){
  r(15,1,18,12,O);r(16,2,16,10,D);r(18,2,4,8,B);r(22,3,1,6,L);
  r(15,9,18,3,G);r(16,9,15,1,GL);r(29,8,3,3,R);r(30,8,1,1,RL);
  r(11,12,26,3,O);r(12,12,24,1,L);r(15,13,18,1,N);
 }else{
  // The hat has been knocked loose; the hair silhouette stays intact.
  r(16,10,16,4,O);r(18,9,11,3,H);r(17,11,11,1,HL);
 }
 // Eyes, eyebrows and expressions by score.
 const eye=(x,y=18)=>{r(x,y,3,2,O);r(x+1,y,1,1,W)};
 if(tier===0){r(19,16,4,1,O);r(25,16,4,1,O);eye(19);eye(26);r(21,22,6,1,O);r(22,23,4,1,W)}
 else if(tier===1){r(19,16,4,1,O);r(25,16,4,1,O);eye(19);eye(26);r(22,22,4,1,O)}
 else if(tier===2){r(19,17,3,1,O);r(22,16,1,1,O);r(25,16,1,1,O);r(26,17,3,1,O);eye(19);eye(26);r(21,22,6,1,O)}
 else if(tier<5){r(18,17,5,3,W);r(25,17,5,3,W);r(20,18,2,2,O);r(26,18,2,2,O);r(19,16,3,1,O);r(26,16,3,1,O);r(22,21,4,3,O);r(23,23,2,1,RL)}
 else {for(const x of [19,26]){r(x,17,1,1,O);r(x+2,17,1,1,O);r(x+1,18,1,1,O);r(x,19,1,1,O);r(x+2,19,1,1,O)}r(22,21,4,3,O);r(23,23,2,1,RL)}
 r(23,19,2,2,SD);
 if(tier>0&&tier<5){r(32,15,2,4,"#83d8ed");r(33,15,1,2,"#e1f9ff");if(tier>=3){r(14,18,2,4,"#83d8ed");r(15,18,1,2,"#e1f9ff")}}
 // Gold-trimmed formal collar, shirt, bow tie, sash and buttons.
 r(13,25,22,12,O);r(14,26,20,11,N);r(16,26,16,2,L);
 r(10,27,8,3,O);r(11,27,7,2,G);r(11,27,6,1,GL);r(30,27,8,3,O);r(30,27,7,2,G);r(31,27,6,1,GL);
 r(19,26,10,4,W);r(21,29,6,8,W);r(20,28,8,2,RD);r(20,28,3,1,RL);r(25,28,3,1,RL);
 r(15,26,3,11,G);r(30,26,3,11,G);r(16,27,1,7,GL);r(31,27,1,7,GL);
 // Crimson diagonal sash and gold edging.
 for(let i=0;i<10;i++){const x=29-i,y=29+i;r(x,y,4,1,GD);r(x+1,y,2,1,RL)}
 r(24,34,3,3,G);r(25,34,1,2,GL);r(19,35,1,1,GL);
 // A closed portfolio with a fictitious gold seal; raised ceremonial cane.
 r(10,29,7,10,O);r(11,30,5,8,B);r(9,32,4,4,S);
 r(4,29,10,13,O);r(5,30,8,11,"#9c673a");r(6,30,6,10,"#e3c28a");r(6,31,1,9,GD);r(8,32,3,1,GD);r(8,34,3,1,GD);r(9,37,3,3,R);r(10,37,1,1,GL);
 r(34,30,6,8,O);r(35,31,4,6,B);r(36,31,4,2,GL);r(38,27,4,6,SL);
 r(40,24,3,20,O);r(41,25,1,17,G);r(38,22,7,4,O);r(39,22,5,3,G);r(40,22,3,1,GL);
 if(tier>=3){r(12,39,2,2,RD);r(33,34,2,1,RD)}
}
function drawStatesmanResult(canvas,tier){
 const base=document.createElement("canvas");base.width=48;base.height=48;drawStatesmanSprite(base,tier);
 const c=canvas.getContext("2d");c.imageSmoothingEnabled=false;c.clearRect(0,0,64,64);
 const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const star=(x,y,col)=>{r(x+2,y,2,2,col);r(x,y+2,6,2,col);r(x+2,y+4,2,2,col)};
 const pose=[{x:32,y:32,angle:0},{x:32,y:33,angle:0},{x:33,y:34,angle:-.06},{x:34,y:36,angle:-.17},{x:35,y:38,angle:-.38},{x:33,y:39,angle:-Math.PI/2}][tier];
 r(10,57,44,3,"#15181b");r(15,60,34,1,"#15181b");
 c.save();c.translate(pose.x,pose.y);c.rotate(pose.angle);c.drawImage(base,-24,-24);c.restore();
 if(tier===0){star(3,11,"#ffdf95");star(54,9,"#ffdf95")}
 if(tier===2||tier===3){r(48,7,2,6,"#f0c77b");r(53,12,2,2,"#f0c77b")}
 if(tier>=4){
  // Fallen silk hat and dizzy stars. Both card and saved result use this pose.
  r(5,49,15,10,"#141a29");r(6,50,12,7,"#24364e");r(8,50,3,5,"#65829d");r(6,55,12,2,"#c89646");r(2,57,20,3,"#141a29");r(3,57,18,1,"#65829d");
  star(7,10,"#ffdf95");star(17,6,"#ffdf95");
 }
 if(tier===5){star(28,10,"#ffdf95");r(39,13,3,2,"#ffdf95")}
}
function drawResultBoss(canvas,tier,edition=window.ANKI_EDITION){
 if(!canvas)return;
 if(challengeEnemyFor(edition).art==="statesman"){drawStatesmanResult(canvas,tier);return}
 if(challengeEnemyFor(edition).art==="site-guardian"){drawSiteGuardianResult(canvas,tier);return}
 // Draw recognizably the same teacher, then modify expression and posture at each result tier.
 const base=document.createElement("canvas");base.width=48;base.height=48;
 drawEnemy(2,"challenge",base,edition);
 const b=base.getContext("2d"),rect=(x,y,w,h,color)=>{b.fillStyle=color;b.fillRect(x,y,w,h)};
 const O="#16171e",SKINL="#ffcf9f",SKIN="#e4a875",WHITE="#f5e9d1",BLUE="#81d5ee",BLUEL="#e0f9ff",CAPE="#7f2639";
 if(tier>0){
  for(const [x,y,w,h] of [[1,22,3,3],[44,22,3,3],[6,7,3,3],[39,7,3,3],[6,36,3,3],[39,36,3,3],[22,0,4,3]])b.clearRect(x,y,w,h);
  // Brows, mouth, sweat and robe marks become more pronounced as the boss loses HP.
  rect(18,14,12,4,SKINL);
  if(tier===1){rect(19,14,4,1,O);rect(25,14,4,1,O);rect(19,16,3,2,O);rect(26,16,3,2,O);rect(20,16,1,1,WHITE);rect(27,16,1,1,WHITE);rect(20,20,8,2,SKINL);rect(22,20,5,1,O);rect(32,15,2,3,BLUE)}
  if(tier===2){rect(19,14,3,1,O);rect(22,15,1,1,O);rect(26,15,1,1,O);rect(27,14,3,1,O);rect(19,16,3,2,O);rect(27,16,3,2,O);rect(20,20,8,3,SKINL);rect(21,21,6,1,O);rect(32,13,2,4,BLUE);rect(33,14,1,1,BLUEL);rect(36,34,2,2,"#53232e")}
  if(tier===3){rect(19,14,4,1,O);rect(26,14,4,1,O);rect(19,16,3,2,WHITE);rect(26,16,3,2,WHITE);rect(20,16,1,2,O);rect(27,16,1,2,O);rect(22,19,4,3,O);rect(23,21,2,1,"#b96461");rect(32,12,2,5,BLUE);rect(33,14,1,2,BLUEL);rect(16,17,2,3,BLUE);rect(12,34,3,2,"#53232e")}
  if(tier===4){rect(19,15,4,1,O);rect(20,16,2,1,O);rect(26,15,4,1,O);rect(27,16,2,1,O);rect(21,19,6,3,O);rect(22,19,4,1,WHITE);rect(33,12,2,5,BLUE);rect(16,13,2,4,BLUE);rect(12,34,3,2,"#53232e");rect(36,36,3,2,"#53232e");b.clearRect(15,0,18,6)}
  if(tier===5){
    // Dazed X-shaped eyes and open mouth: a cartoon knockout, with no injury detail.
    for(const off of [19,26]){rect(off,14,1,1,O);rect(off+2,14,1,1,O);rect(off+1,15,1,1,O);rect(off,16,1,1,O);rect(off+2,16,1,1,O)}
    rect(22,19,4,3,O);rect(23,21,2,1,"#b96461");b.clearRect(15,0,18,6);rect(12,34,3,2,"#53232e");rect(36,35,3,2,"#53232e");
  }
 }
 const c=canvas.getContext("2d");c.imageSmoothingEnabled=false;c.clearRect(0,0,64,64);
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const star=(x,y,color)=>{r(x+2,y,2,2,color);r(x,y+2,6,2,color);r(x+2,y+4,2,2,color)};
 // All poses remain visible, including the defeated pose (no opacity fade).
 const pose=[{x:32,y:32,angle:0},{x:32,y:33,angle:0},{x:33,y:35,angle:-.07},{x:34,y:37,angle:-.22},{x:35,y:39,angle:-.44},{x:32,y:39,angle:-Math.PI/2}][tier];
 r(10,57,44,3,"#15181b");r(15,60,34,1,"#15181b");
 c.save();c.translate(pose.x,pose.y);c.rotate(pose.angle);c.drawImage(base,-24,-24);c.restore();
 if(tier===0){star(4,12,"#f6d77c");star(53,10,"#f6d77c")}
 if(tier===1){r(50,14,2,5,"#82d6e8")}
 if(tier===2){r(47,6,2,5,"#f0c77b");r(51,10,2,2,"#f0c77b")}
 if(tier===3){r(47,7,2,4,"#ffce87");r(52,12,3,2,"#ffce87");r(48,16,2,4,"#ffce87")}
 if(tier>=4){
   // Crown separated from the head.
   r(5,49,13,6,"#16171e");r(6,50,11,4,"#d3a440");r(6,47,2,5,"#ffe29a");r(10,46,3,6,"#ffe29a");r(15,47,2,5,"#ffe29a");r(10,51,3,2,"#be3748");
   star(7,11,"#f6d77c");star(17,7,"#f6d77c");
 }
 if(tier===5){star(28,10,"#f6d77c");r(39,13,3,2,"#f6d77c")}
}
function challengeResult(g){
 const v=challengeGrade(g);
 const theme='--result-accent:'+v.accent+';--result-dark:'+v.dark+';--result-label:'+v.label+';--result-ink:'+v.ink;
 app.innerHTML='<section class="challenge-result-screen"><article class="result-receipt '+(v.perfect?'perfect':'')+'" style="'+theme+'" aria-label="チャレンジ成績"><header class="receipt-head"><span class="receipt-brand">【日本史】暗記討伐<span class="receipt-edition">～'+esc(window.ANKI_EDITION.title)+'～</span></span><strong>チャレンジ成績</strong></header><div class="receipt-boss"><div class="receipt-title">'+v.status+'</div><div class="receipt-bossname">'+esc(CHALLENGE_ENEMY.title+" "+CHALLENGE_ENEMY.name)+'</div><canvas id="resultBoss" width="64" height="64" aria-label="'+v.status+'の前岡先生のドット絵"></canvas><div class="receipt-dialogue">「'+esc(v.line)+'」</div></div><div class="receipt-score">'+(v.perfect?'<div class="perfect-label">全問正解</div>':'')+'<div class="receipt-number"><b>'+v.correct+'</b><span> / '+v.total+' 問正解</span></div><div class="receipt-metrics"><div><span>正答率</span><strong>'+v.percent+'<small>%</small></strong></div><div><span>不正解</span><strong>'+v.wrong+'<small>問</small></strong></div><div><span>得点</span><strong>'+v.score+'</strong></div></div>'+'<div class="receipt-hints">ヒント使用 '+(g.hintUses||0)+' 回</div>'+(g.newBest?'<div class="receipt-best">最高得点更新</div>':'')+'</div></article><div class="receipt-actions"><button class="primary" id="saveResult">成績画像を保存</button><div class="receipt-nav"><button class="secondary" id="again">もう一度挑戦</button><button class="secondary" id="toReview">間違いを復習</button><button class="secondary" id="backHome">設定に戻る</button></div></div></section>';
 drawResultBoss($("#resultBoss"),v.tier);
}
function saveResultImage(){
 if(!game?.challenge||!game.finished)return;
 const v=challengeGrade(game),canvas=document.createElement("canvas");canvas.width=720;canvas.height=910;
 const c=canvas.getContext("2d");if(!c)return;
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const text=(value,x,y,size,color,weight=900,align="center")=>{c.fillStyle=color;c.textAlign=align;c.textBaseline="middle";c.font=weight+' '+size+'px "Noto Sans JP", sans-serif';c.fillText(value,x,y)};
 r(0,0,720,910,"#f7f4ee");r(0,0,720,75,"#202528");r(0,75,720,391,v.dark);r(0,75,720,7,v.accent);
 text("【日本史】暗記討伐",28,24,23,"#f4f0e6",900,"left");
 text("～"+window.ANKI_EDITION.title+"～",28,51,19,"#e4e1d7",700,"left");
 text("チャレンジ成績",692,38,27,"#fff",900,"right");
 text(v.status,360,125,35,v.label);text(CHALLENGE_ENEMY.title+" "+CHALLENGE_ENEMY.name,360,169,22,v.accent,700);
 c.imageSmoothingEnabled=false;c.drawImage($("#resultBoss"),232,184,256,256);
 r(28,438,664,83,"#fcf8f0");r(28,438,5,83,v.accent);
 text("「"+v.line+"」",360,479,29,"#262523");
 if(v.perfect)text("全問正解",360,566,29,v.ink);
 text(String(v.correct),326,635,100,v.ink,900,"right");text("/ "+v.total+" 問正解",345,655,34,"#202528",900,"left");
 r(28,713,664,2,"#d0cdc4");r(251,739,2,98,"#d0cdc4");r(474,739,2,98,"#d0cdc4");
 for(const [label,value,x] of [["正答率",v.percent+"%",140],["不正解",v.wrong+"問",363],["得点",v.score,585]]){
  text(label,x,755,24,"#696861",700);text(value,x,805,41,"#202528");
 }
 text("ヒント使用 "+(game.hintUses||0)+" 回",game.newBest?185:360,868,22,v.ink);
 if(game.newBest)text("最高得点更新",530,868,22,v.ink);
 r(0,0,5,910,v.accent);r(715,0,5,910,v.accent);r(0,905,720,5,v.accent);
 try{const a=document.createElement("a");a.download="nihonshi-challenge-"+v.correct+"of"+v.total+".png";a.href=canvas.toDataURL("image/png");document.body.appendChild(a);a.click();a.remove()}catch{alert("画像を保存できませんでした。スクリーンショットをご利用ください。")}
}
function result(){
 if(game.quest){V2.questResult(game);return}
 if(game.challenge){challengeResult(game);V2.resultAwards();return}
 const g=game,cleared=g.stage+(g.hp===0?1:0),rate=g.attempts?Math.round(g.correct/g.attempts*100):0;
 const title=g.review?(g.win?"完全撃破！":"復習終了"):g.challenge?(g.win?"完全制覇":g.attempts===challengeTotal?"全問終了":"チャレンジ終了"):(g.win?"完全撃破！":"討伐終了");
 const unlocked=!NO_ONI&&!g.challenge&&!g.review&&g.diff==="hard"&&g.win;
 const challengeLink=unlocked?'<button class="challenge-button" id="startChallenge"><strong>鬼に挑戦</strong><span>全 '+challengeTotal+' 問</span><span aria-hidden="true">→</span></button>':'';
 app.innerHTML='<div class="shell">'+arena(g.stage,g.hp)+'<section class="panel"><div class="summary"><div class="overline"><span class="rule"></span>'+ (g.challenge?"チャレンジ結果":"討伐結果")+'</div><h2>'+title+'</h2>'+(g.newBest?'<span class="newbest">最高得点を更新</span>':'')+'<div class="metrics"><div class="metric"><span>'+(g.challenge||g.review?"解答":"撃破")+'</span><b>'+(g.challenge?g.attempts+"/"+challengeTotal:g.review?g.attempts+"/"+g.reviewTotal:cleared+"/3")+'</b></div><div class="metric"><span>正答率</span><b>'+rate+'%</b></div><div class="metric"><span>得点</span><b>'+g.score+'</b></div></div><p class="intro">正解 '+g.correct+'問 ／ 解答 '+g.attempts+'問</p>'+challengeLink+'<div class="btnrow"><button class="primary" id="again">もう一度挑戦</button><button class="secondary" id="toReview">間違いを復習</button><button class="secondary" id="backHome">設定に戻る</button></div></div></section></div>';drawBattleEnemy(g);window.paintChapterScene?.(g.review?"review":g.diff,g.stage,stats,window.ANKI_EDITION);if(g.evolution&&g.review)$("#enemybox").classList.add("evolved");if(g.win&&!g.evolution)$("#enemybox").classList.add("defeat");V2.resultAwards();
}
function record(d,review=false){
 const rec=stats.records[d.id];
 return '<article class="record"><div class="meta"><span>'+esc(category(d))+'</span><span>'+esc(periodText(d))+'</span><span>'+esc(BASIC==="geo"?(d.kind==="都道府県"?d.capital:d.prefecture):BASIC==="era"?d.section:IS_PM?"第"+d.number+"代":d.prefecture)+'</span><span class="stars">'+stars(d)+'</span></div><h3>'+niceName(d,true)+'</h3><p>'+esc(d.note)+'</p>'+(review?'<div class="recbottom"><span class="muted">誤答 '+(rec?.wrong||0)+'回</span><button data-mastered="'+d.id+'">覚えた</button></div>':'')+'</article>';
}
function studyTabs(active){
 const items=[["library","覚えること"],["review","間違い復習"],["history","成績"],...(!NO_PRINT?[["prints","プリントPDF"]]:[])];
 return '<div class="study-tabs" aria-label="学習メニュー">'+items.map(([id,label])=>'<button data-view="'+id+'" class="'+(active===id?"selected":"")+'" aria-current="'+(active===id?"page":"false")+'">'+label+'</button>').join("")+'</div>';
}
function prints(){
 if(NO_PRINT){view="library";library();return}
 if(IS_PM){app.innerHTML=studyTabs("prints")+'<section class="pagebox v2-page"><div class="pagehead"><div><h2>プリントPDF</h2><p>歴代内閣総理大臣編</p></div></div>'+window.Worksheet.entry(missed().length)+'<div class="study-print-list"><a class="study-print-link" href="'+(window.ANKI_ASSET_BASE||"")+'materials/prime-ministers.pdf?v=4.3" target="_blank" rel="noopener noreferrer"><span class="study-print-icon">PDF</span><strong>歴代内閣総理大臣一覧</strong><span class="study-print-arrow">›</span></a></div></section>';return}
 app.innerHTML=studyTabs("prints")+'<section class="pagebox v2-page"><div class="pagehead"><div><h2>プリントPDF</h2><p>遺跡・古墳・寺院編</p></div></div>'+window.Worksheet.entry(missed().length)+'<div class="study-print-list"><a class="study-print-link" href="'+(window.ANKI_ASSET_BASE||"")+'materials/sites-and-tombs.pdf" target="_blank" rel="noopener noreferrer"><span class="study-print-icon">PDF</span><strong>遺跡・古墳一覧</strong><span class="study-print-arrow" aria-hidden="true">›</span></a><a class="study-print-link" href="'+(window.ANKI_ASSET_BASE||"")+'materials/temples.pdf" target="_blank" rel="noopener noreferrer"><span class="study-print-icon">PDF</span><strong>寺院一覧</strong><span class="study-print-arrow" aria-hidden="true">›</span></a></div></section>';
}
function reviewStartCopy(schedule){
 return '<span class="review-start-title">復習バトル</span><span class="review-start-copy">'+(schedule.due?'定着確認できる語句 <strong>'+schedule.due+'件</strong>':schedule.available?'学習した語句を復習':'学習後に挑戦')+'</span>';
}
function refreshReviewStart(){
 if(view!=="review"||maintenanceBlocked())return;
 const button=app.querySelector("#reviewStart");if(!button)return;
 const schedule=Review.summary(stats);button.disabled=!schedule.available;
 button.classList.toggle("review-due",schedule.due>0);
 const content=reviewStartCopy(schedule);if(button.innerHTML!==content)button.innerHTML=content;
}
function review(){
 const list=missed(),schedule=Review.summary(stats),canReview=schedule.available>0;app.innerHTML=studyTabs('review')+'<div class="pagebox"><div class="pagehead review-pagehead"><div><h2>間違い復習</h2><p>誤答 '+list.length+'件</p></div><button class="primary review-start'+(schedule.due?' review-due':'')+'" id="reviewStart" '+(!canReview?"disabled":"")+'>'+reviewStartCopy(schedule)+'</button></div>'+(!NO_PRINT&&window.Worksheet?window.Worksheet.entry(list.length):"")+(list.length?'<div class="cards">'+list.map(x=>record(x,true)).join("")+'</div>':'<div class="empty"><strong>誤答なし</strong>'+(canReview?"正解した問題も復習できます。":"バトルで間違えた問題がここに表示されます。")+'</div>')+'</div>';
}
function library(){
 app.innerHTML=studyTabs('library')+'<div class="pagebox"><div class="pagehead"><div><h2>覚えること</h2></div><strong id="shownCount"></strong></div><div class="list-controls"><input id="search" type="search" placeholder="'+(BASIC==="geo"?"都道府県名・旧国名で検索":BASIC==="era"?"人名・時代・出来事で検索":IS_PM?"首相名・出来事で検索":"寺院・遺跡名、都道府県、特徴で検索")+'" value="'+esc(search)+'"><div class="chips">'+(BASIC?window.ANKI_EDITION.ranges:IS_PM?PM_RANGES:[["all","すべて"],["temple","寺院"],["arch","遺跡"],["tomb","古墳"]]).map(([k,v])=>'<button data-lib-range="'+k+'" aria-pressed="'+(libraryRange===k)+'" class="'+(libraryRange===k?"selected":"")+'">'+v+'</button>').join("")+'</div><div class="chips">'+[[0,"全重要度"],[3,"★★★"],[2,"★★以上"]].map(([k,v])=>'<button data-lib-star="'+k+'" aria-pressed="'+(starFilter===k)+'" class="'+(starFilter===k?"selected":"")+'">'+v+'</button>').join("")+'</div></div><div id="records" class="cards"></div></div>';updateList();
}
function updateList(){
 const s=search.trim().toLowerCase();
 const list=DATA.filter(d=>inRange(d,libraryRange)&&d.stars>=starFilter&&(!s||[d.name,d.reading,d.note,d.prefecture,periodText(d)].join(" ").toLowerCase().includes(s)));
 $("#shownCount").textContent=list.length+"項目";
 $("#records").innerHTML=list.length?list.map(d=>record(d)).join(""):'<div class="empty"><strong>該当する項目がありません</strong></div>';
}
function render(){document.querySelector(".game-header")?.toggleAttribute?.("inert",view==="battle"&&!!game?.cardChoice);app.dataset.screen=view;syncHeader();syncNav();if(view==="title")V2.titleHome();else if(view==="allcards")V2.allCollection();else if(view==="home")home();else if(view==="battle")battle();else if(view==="result")result();else if(view==="review")review();else if(view==="history")V2.history();else if(view==="prints")prints();else if(view==="collection")V2.collection();else if(view==="quests")V2.quests();else library()}
document.addEventListener("click",e=>{
 if(maintenanceBlocked())return;
 const b=e.target.closest("button");if(!b||b.disabled)return;
 if(game?.cardChoice){
  if(b.dataset.useCard)chooseCard(b.dataset.useCard);
  else if(b.id==="card-use-confirm")useCard();
  else if(b.id==="card-use-cancel")cancelCardChoice();
  return;
 }
 if(b.id==="card-hint"){openCardChoice("hint");return}
 if(b.id==="map-confirm"&&game?.q?.map){answer(game.mapSelections);return}
 if(b.dataset.mapAction&&game?.q?.map){window.JapanTouch.control(b.dataset.mapAction,game);return}
 if(b.dataset.view){changeView(b.dataset.view);return}
 if(window.Worksheet?.click(b))return;
 if(V2.click(b))return;
 if(b.dataset.setting){const k=b.dataset.setting,v=b.dataset.value;if(k==="range")range=v;else if(k==="diff")diff=v;home();return}
 if(b.id==="start")startGame();
 if(b.id==="startChallenge")startGame(false,true);
 if(b.id==="reviewStart")startGame(true);
 if(b.dataset.answer!==undefined)answer(Number(b.dataset.answer));
 if(b.id==="next")advance();
 if(b.id==="hint"){game.hint=true;battle()}
 if(b.id==="quit"){if(game?.quest){changeView("quests");return}if(game?.challenge){if(confirm("中断しますか？ 続きから再開できます。")){saveChallenge();V2.queueCloud();view="home";game=null;render();window.scrollTo({top:0,behavior:"instant"})}}else if(confirm("バトルを終了しますか？"))finish()}
 if(b.id==="saveResult")saveResultImage();
 if(b.id==="again"){if(game?.quest){const id=game.quest.id;V2.startQuest(id)}else startGame(!!game?.review,!!game?.challenge)}
 if(b.id==="toReview")changeView("review");
 if(b.id==="backHome")changeView("home");
 if(b.dataset.mastered){stats.records[b.dataset.mastered].mastered=true;stats.records[b.dataset.mastered].updatedAt=Date.now();save();V2.queueCloud();review()}
 if(b.dataset.libRange){libraryRange=b.dataset.libRange;library()}
 if(b.dataset.libStar!==undefined){starFilter=Number(b.dataset.libStar);library()}
});
document.addEventListener("input",e=>{if(e.target.id==="search"){search=e.target.value;updateList()}});
document.addEventListener("keydown",e=>{
 if(maintenanceBlocked()||view!=="battle"||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 if(game?.cardChoice){if(e.key==="Escape"&&!game.cardBusy&&game.cardChoice==="hint"){e.preventDefault();cancelCardChoice()}return}
 if(game?.q?.map&&!game.answered){if((e.key==="Enter"||e.code==="Space")&&e.target.dataset?.mapCode){e.preventDefault();window.JapanTouch.select(Number(e.target.dataset.mapCode),game)}return}
 if(!game?.q?.map&&e.key>="1"&&e.key<="4"){e.preventDefault();answer(Number(e.key)-1)}
 if(game?.answered&&e.code==="Space"&&document.activeElement?.id!=="next"){e.preventDefault();advance()}
});
if(!previewOnly){
 render();
 if(!titlePage){
  V2.init();
  // Refresh an open review screen when the seven-day boundary passes, without resetting the page.
  setInterval(refreshReviewStart,60000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshReviewStart()});
 }
 window.AnkiMaintenance?.attach({pause:checkpointMaintenance,resume:resumeMaintenanceBattle})
}
