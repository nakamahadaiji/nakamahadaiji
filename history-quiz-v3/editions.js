"use strict";
// Add another entry when a new printed chapter is prepared. Each edition has an independent save.
window.ANKI_EDITIONS = [
  {id:"sites-temples", title:"遺跡・古墳・寺院編", path:"sites-temples.html", total:115, storageKey:"anki-tobatsu-v3:sites-temples", legacyKey:"anki-tobatsu-v2", legacyV1Key:"anki-tobatsu-v1", theme:"standard",questFile:"quests.json",challengeEnemy:{title:"史跡守護王",art:"site-guardian",cardTitles:{oni60:"史跡への挑戦者",oni80:"守護王を追い詰めし者",oni90:"守護王を凌ぐ者",oni100:"史跡守護王討伐者"}},reviewCharacter:{name:"菅原道真",epithet:"天智学聖",art:"michizane",secretTitle:"梅雷天神",intro:"宇多天皇のもとで894年に遣唐使の停止を建議し、901年に大宰府へ左遷された。"}},
  {id:"prime-ministers",title:"歴代内閣総理大臣編",path:"prime-ministers.html",total:84,storageKey:"anki-tobatsu-v3:prime-ministers",theme:"prime",questFile:"prime-quests.json",
    mobEnemies:{
      easy:[{name:"文書こぞう",art:"scroll"},{name:"投票箱ミミック",art:"ballot"},{name:"新聞フクロウ",art:"news-owl"}],
      normal:[{name:"インクの使い魔",art:"ink"},{name:"議会の衛兵",art:"guard"},{name:"時計塔の番人",art:"clock"}],
      hard:[{name:"鋼鉄の書記官",art:"clerk"},{name:"議場の魔像",art:"chamber"},{name:"黒幕の魔人",art:"shadow"}]
    },
    mobCardTitles:{easy:"新聞フクロウ討伐者",normal:"時計塔の突破者",hard:"黒幕を暴く者"},challengeEnemy:{title:"政界覇王",art:"statesman",cardTitles:{oni60:"政界への挑戦者",oni80:"覇王を追い詰めし者",oni90:"覇王を凌ぐ者",oni100:"政界覇王討伐者"}},reviewCharacter:{name:"原敬",epithet:"政道学聖",art:"hara",secretTitle:"国政開明王",intro:"初の本格的政党内閣（平民宰相・政友会）。"}},
  {id:"prefectures",title:"都道府県編",path:"prefectures.html",total:134,storageKey:"anki-tobatsu-v3:prefectures",theme:"forest",basic:"geo",noOni:true,noPrint:true,questFile:"prefecture-quests.json",
    ranges:[["all","全部mix"],["current","都道府県"],["old","旧国名・歴史的呼称"]],
    mobEnemies:{easy:[{name:"若葉スライム",art:"forest-slime"},{name:"どんぐりこぞう",art:"forest-acorn"},{name:"きのこ兵",art:"forest-mushroom"}],normal:[{name:"道しるべのフクロウ",art:"forest-owl"},{name:"森のタヌキ",art:"forest-raccoon"},{name:"苔のゴーレム",art:"forest-rock"}],hard:[{name:"地図のカメ",art:"forest-turtle"},{name:"深緑の樹人",art:"forest-tree"},{name:"森王のシカ",art:"forest-stag"}]},
    mobCardTitles:{easy:"若葉の探検者",normal:"森の道しるべ",hard:"緑の地理王"},reviewCharacter:{name:"伊能忠敬",epithet:"天地測量神",art:"ino",intro:"全国を測量し、死後の1821年に『大日本沿海輿地全図』が完成した。"}},
  {id:"eras",title:"時代区分編",path:"eras.html",total:90,storageKey:"anki-tobatsu-v3:eras",theme:"forest-time",basic:"era",noOni:true,noPrint:true,questFile:"era-quests.json",
    ranges:[["all","全部mix"],["early","原始・古代"],["middle","中世・近世"],["modern","近代・現代"]],
    mobEnemies:{easy:[{name:"砂時計スライム",art:"time-slime"},{name:"木の実時計",art:"time-acorn"},{name:"時の蝶",art:"time-butterfly"}],normal:[{name:"古い巻物の精",art:"time-scroll"},{name:"歯車ハチ",art:"time-bee"},{name:"時読みのキツネ",art:"time-fox"}],hard:[{name:"年代の番人",art:"time-clock"},{name:"時の大樹",art:"time-tree"},{name:"琥珀の森竜",art:"time-dragon"}]},
    mobCardTitles:{easy:"時の芽吹き",normal:"時の探究者",hard:"悠久の森王"},reviewCharacter:{name:"新井白石",epithet:"歴史開明聖",art:"hakuseki",intro:"江戸時代の儒学者。『読史余論』で日本の政治史を論じた。"}}
];
window.ANKI_EDITION = window.ANKI_EDITIONS.find(e=>e.id===document.body.dataset.edition)||window.ANKI_EDITIONS[0];

// Question-only wording. The original material, learning list, IDs and saved grades stay intact.
window.QuestionPolicy=(()=>{
 const siteNotes={
  2:"ナウマンゾウの化石・打製石器・骨器が出土。",
  5:"沖縄県で化石人骨が出土。",
  13:"長野県の縄文中期の集落跡・竪穴住居跡。",
  15:"円形に石を並べたストーンサークル。",
  17:"遮光器土偶が出土。晩期の特徴的な土器。",
  18:"福岡県の水田跡。初期の水稲耕作を示す。",
  19:"佐賀県の日本最古級の水田跡。",
  20:"夜臼式土器、水田・環濠集落。",
  27:"環濠集落と方形周溝墓が確認された。",
  31:"兵庫県で銅鐸・銅戈が出土。",
  33:"「漢委奴国王」の銘を持つ遺物が1784年に発見された場所。",
  34:"1884年に壺形土器が発見され、時代区分の命名の由来となった。",
  35:"方形周溝墓。大型内行花文鏡などの鏡。",
  51:"和歌山県の群集墳。横穴式石室など。",
  59:"蘇我馬子（588年造営開始）。鞍作鳥による大仏。",
  60:"聖徳太子創建と伝わる大阪府の寺院。",
  66:"仏頭が興福寺に所蔵されている寺院跡。",
  67:"天武天皇発願。東塔（730年頃）。",
  79:"816年、空海が開創した真言密教の拠点。",
  97:"銅造阿弥陀如来坐像で知られる寺院。",
  98:"1274年日蓮が入山。日蓮宗総本山。",
  101:"時宗の開祖・一遍の生誕地。",
  103:"足利尊氏・夢窓疎石。曹源池庭園。",
  105:"足利義満の山荘。寝殿風・武家風・禅宗様を組み合わせた建築。",
  106:"足利義政。東求堂同仁斎（書院造）。"
 };
 const eraNotes={
  3003:"縄目の文様などが特徴の土器",
  3013:"中臣鎌足と乙巳の変を起こした皇子",
  3058:"1800年から全国を測量し、日本の地図の作成に取り組んだ",
  3087:"2012年に再び内閣を組織した",
  3090:"令和に日本で開催された夏季の国際スポーツ大会"
 };
 // Names embedded in event labels remain in the original handout.
 // Only use equivalent supplied wording, or another event from that same cabinet.
 const primeReword=new Map([
  ["隈板内閣（初の政党内閣、憲政党）","初の政党内閣（憲政党）"],
  ["近衛声明（「国民政府を対手とせず」）","「国民政府を対手とせず」と表明"]
 ]);
 const omit=new Set(["松隈内閣","福田ドクトリン","村山談話","アベノミクス"]);
 const note=d=>siteNotes[d.id]??eraNotes[d.id]??d.note;
 const events=(d,priority=false)=>{
  const convert=a=>a.filter(e=>!omit.has(e)).map(e=>primeReword.get(e)||e);
  const preferred=convert(priority?d.priority:d.events);
  return preferred.length?preferred:convert(d.events);
 };
 const stem=s=>(s||"").replace(/時代$/,"");
 // For dates and explicit chronological labels, use content rather than numerical sorting.
 const noYears=s=>s.replace(/[（(]\d{4}年(?:\d{1,2}月(?:\d{1,2}日)?)?[）)]/g,"").replace(/\d{4}年(?:\d{1,2}月(?:\d{1,2}日)?)?(?:に|から)?/g,"").replace(/^[、・\s]+|[、・\s]+$/g,"");
 const eventOrderCue=s=>noYears(s).replace(/（(?:18|19|20)\d{2}[^）]*）/g,"").replace(/、(?:18|19|20)\d{2}(?=）)/g,"").replace(/(?:18|19|20)\d{2}(?=[、）])/g,"");
 const orderCue=d=>{
  if(d.id===3088)return "大規模な震災";
  if(d.id===3089)return "元号が改められた";
  if(d.id===3090)return "日本で開催された夏季の国際スポーツ大会";
  return noYears(periodNotes[d.id]||note(d));
 };
 const periodNotes={3002:"日本列島の石器文化の存在を示した遺跡",3004:"青森県にある大規模な定住集落跡",3023:"794年に都を移した天皇",3032:"1192年に征夷大将軍となった",3048:"1576年に築城を始めた",3052:"1603年に幕府を開いた",3067:"殖産興業などを推進した政府の中心人物",3090:"日本で開催された夏季の国際スポーツ大会"};
 const periodCue=d=>{
  if(periodNotes[d.id])return periodNotes[d.id];
  const cue=note(d),p=stem(d.period);
  // If an explicit era is already named in a clue, simply present the person/term.
  // No date/era is hidden in answer choices; names that themselves state the era use another format.
  return cue.includes(p)?"":cue;
 };
 const format=(d,difficulty="hard",edition=window.ANKI_EDITION)=>{
  if(edition.basic==="geo")return ["map"];
  if(edition.basic==="era"){
   return ["name","feature",...(!d.name.includes(stem(d.period))?["period"]:[]),...(d.stars===3&&!d.name.includes(stem(d.period))?["order"]:[])];
  }
  if(edition.id==="prime-ministers")return ["name","feature",...(d.stars>=2?["order"]:[]),...(d.stars===3?["eventOrder"]:[])];
  const period=d.kind==="寺院"?d.period:difficulty==="easy"?d.section:d.section+"・"+d.period;
  const direct=d.kind==="寺院"?d.name.includes(stem(period)):difficulty==="easy"&&(
   d.section==="古墳時代"&&d.name.includes("古墳")||d.name.includes(stem(d.section)));
  // The narrower time labels and less important sites' locations are not tested in isolation.
  // A location question must not have its prefecture in its name.
  return ["name","feature",...(d.stars>=2?["pref"]:[]),...(d.stars===3&&!direct&&d.id!==33?["period"]:[])];
 };
 // Keep all terms eligible, but tend to see important terms first in a short regular battle.
 // The full oni / temporary / review decks retain their distinct scheduling rules.
 const weighted=(rows,edition=window.ANKI_EDITION)=>edition.basic==="geo"?null:
  [...rows].map(d=>({d,key:-Math.log(Math.max(Number.MIN_VALUE,Math.random()))/([0,1,2,4][d.stars]||1)})).sort((a,b)=>a.key-b.key).map(x=>x.d);
 // Exclude overlapping chronological labels from incorrect choices.
 // E.g. 中期 and 中期頃, 前〜中期 and 中期, 院政期 and 平安後期.
 const sitePhases=["移行","草創","早","前","中","後","晩","終末"];
 const culturePhases={"飛鳥":["asuka"],"白鳳":["hakuho"],"白鳳〜天平":["hakuho","tempyo"],"天平":["tempyo"],
  "弘仁・貞観":["heian-early"],"平安":["heian-early","heian-mid","heian-late"],"国風":["heian-mid","heian-late"],"平安後期":["heian-late"],"院政期":["heian-late"],"平安末〜鎌倉":["heian-late","kamakura"],"鎌倉":["kamakura"],
  "鎌倉〜室町":["kamakura","nanboku","muromachi-kita","muromachi-higashi"],"鎌倉末〜室町":["kamakura","nanboku","muromachi-kita","muromachi-higashi"],
  "南北朝":["nanboku"],"室町":["nanboku","muromachi-kita","muromachi-higashi"],"北山文化":["muromachi-kita"],"東山文化":["muromachi-higashi"],"安土・桃山":["momoyama"],"桃山〜江戸":["momoyama","edo"],"桃山文化":["momoyama"],"江戸":["edo"]};
 const span=d=>{
  if(d.kind==="寺院")return culturePhases[d.period]||[d.period];
  if(d.period==="旧石器")return ["旧石器"];
  const ends=d.period.replace(/[※頃期]/g,"").split("〜").map(p=>sitePhases.indexOf(p));
  if(ends.some(i=>i<0))return [d.section+"："+d.period];
  return sitePhases.slice(Math.min(...ends),Math.max(...ends)+1).map(x=>d.section+"："+x);
 };
 const periodOverlap=(a,b)=>a.kind===b.kind&&span(a).some(p=>span(b).includes(p));
 const snapshotSafe=(spec,t)=>{
  if(!spec||typeof spec.prompt!=="string"||typeof spec.answer!=="string")return false;
  if(spec.policy===1||spec.policy===2)return true;
  const text=spec.prompt+" "+spec.answer;
  if([...omit,...primeReword.keys()].some(e=>text.includes(e)))return false;
  return t!=="eventOrder";
 };
 return {version:2,note,events,format,weighted,periodCue,orderCue,eventOrderCue,noYears,snapshotSafe,periodOverlap};
})();
