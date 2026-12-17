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
    ranges:[["all","全部ミックス"],["current","都道府県"],["old","旧国名・歴史的呼称"]],
    mobEnemies:{easy:[{name:"若葉スライム",art:"forest-slime"},{name:"どんぐりこぞう",art:"forest-acorn"},{name:"きのこ兵",art:"forest-mushroom"}],normal:[{name:"道しるべのフクロウ",art:"forest-owl"},{name:"森のタヌキ",art:"forest-raccoon"},{name:"苔のゴーレム",art:"forest-rock"}],hard:[{name:"地図のカメ",art:"forest-turtle"},{name:"深緑の樹人",art:"forest-tree"},{name:"森王のシカ",art:"forest-stag"}]},
    mobCardTitles:{easy:"若葉の探検者",normal:"森の道しるべ",hard:"緑の地理王"},reviewCharacter:{name:"伊能忠敬",epithet:"天地測量神",art:"ino",intro:"全国を測量し、死後の1821年に『大日本沿海輿地全図』が完成した。"}},
  {id:"eras",title:"時代区分編",path:"eras.html",total:90,storageKey:"anki-tobatsu-v3:eras",theme:"forest-time",basic:"era",noOni:true,noPrint:true,questFile:"era-quests.json",
    ranges:[["all","全部ミックス"],["early","原始・古代"],["middle","中世・近世"],["modern","近代・現代"]],
    mobEnemies:{easy:[{name:"砂時計スライム",art:"time-slime"},{name:"木の実時計",art:"time-acorn"},{name:"時の蝶",art:"time-butterfly"}],normal:[{name:"古い巻物の精",art:"time-scroll"},{name:"歯車ハチ",art:"time-bee"},{name:"時読みのキツネ",art:"time-fox"}],hard:[{name:"年代の番人",art:"time-clock"},{name:"時の大樹",art:"time-tree"},{name:"琥珀の森竜",art:"time-dragon"}]},
    mobCardTitles:{easy:"時の芽吹き",normal:"時の探究者",hard:"悠久の森王"},reviewCharacter:{name:"新井白石",epithet:"歴史開明聖",art:"hakuseki",intro:"江戸時代の儒学者。『読史余論』で日本の政治史を論じた。"}}
];
window.ANKI_EDITION = window.ANKI_EDITIONS.find(e=>e.id===document.body.dataset.edition)||window.ANKI_EDITIONS[0];
