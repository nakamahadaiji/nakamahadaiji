"use strict";
// Add another entry when a new printed chapter is prepared. Each edition has an independent save.
window.ANKI_EDITIONS = [
  {id:"sites-temples", title:"遺跡・古墳・寺院編", path:"sites-temples.html", total:115, storageKey:"anki-tobatsu-v3:sites-temples", legacyKey:"anki-tobatsu-v2", legacyV1Key:"anki-tobatsu-v1", theme:"standard",questFile:"quests.json", reviewCharacter:{name:"菅原道真",epithet:"天智学聖",art:"michizane",secretTitle:"梅雷天神",intro:"宇多天皇のもとで894年に遣唐使の停止を建議し、901年に大宰府へ左遷された。"}},
  {id:"prime-ministers",title:"歴代内閣総理大臣編",path:"prime-ministers.html",total:84,storageKey:"anki-tobatsu-v3:prime-ministers",theme:"prime",questFile:"prime-quests.json",
    mobEnemies:{
      easy:[{name:"文書こぞう",art:"scroll"},{name:"投票箱ミミック",art:"ballot"},{name:"新聞フクロウ",art:"news-owl"}],
      normal:[{name:"インクの使い魔",art:"ink"},{name:"議会の衛兵",art:"guard"},{name:"時計塔の番人",art:"clock"}],
      hard:[{name:"鋼鉄の書記官",art:"clerk"},{name:"議場の魔像",art:"chamber"},{name:"黒幕の魔人",art:"shadow"}]
    },
    mobCardTitles:{easy:"新聞フクロウ討伐者",normal:"時計塔の突破者",hard:"黒幕を暴く者"},challengeEnemy:{title:"政界覇王",art:"statesman",cardTitles:{oni60:"政界への挑戦者",oni80:"覇王を追い詰めし者",oni90:"覇王を凌ぐ者",oni100:"政界覇王討伐者"}},reviewCharacter:{name:"原敬",epithet:"政道学聖",art:"hara",secretTitle:"国政開明王",intro:"初の本格的政党内閣（平民宰相・政友会）。"}}
];
window.ANKI_EDITION = window.ANKI_EDITIONS.find(e=>e.id===document.body.dataset.edition)||window.ANKI_EDITIONS[0];
