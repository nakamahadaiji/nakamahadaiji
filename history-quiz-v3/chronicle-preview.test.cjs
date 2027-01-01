"use strict";
const assert=require("node:assert/strict"),D=require("./chronicle-lessons.js");
let slots=0;
for(const lesson of D.lessons.filter(l=>l.number<=96)){
 let earlier="",ids=[];
 for(const s of lesson.sections){
  assert.ok(!s.title.includes("詳細知識"));
  earlier+="\n"+s.title+"\n";
  for(const p of s.paragraphs){
   for(const x of p){
    if(typeof x==="string"){earlier+=x;continue}
    const group=lesson.previewGroups?.[x.id]??[x.id];ids.push(...group);slots++;
    for(const id of group){
     const q=D.byId[id];assert.ok(q);assert.equal(q.section,s.title);
     // One-character terms can naturally occur inside unrelated compounds
     // (e.g. 氏, 郷, 金); those require contextual human review.
     for(const term of [q.answer,...q.aliases].map(a=>a.replace(/[『』]/g,"")).filter(a=>a.length>=2)){
      assert.ok(!earlier.includes(term),id+" leaks before initial blank: "+term);
     }
    }
    earlier+="　";
   }
   earlier+="\n";
  }
 }
 assert.deepEqual(ids.sort(),lesson.questions.map(q=>q.id).sort());
}
assert.equal(slots,5637);
assert.deepEqual(D.byNumber[13].previewGroups["p13-027"],["p13-027","p13-062"]);
const vegetation=D.byNumber[1].sections.find(s=>s.title.includes("温暖化")).paragraphs[0];
assert.ok(vegetation.some(p=>p.id==="p01-023")&&vegetation.some(p=>p.id==="p01-024"));
console.log("PASS: initial cloze, aliases, topical placement, 5638 IDs / 5637 preview blanks");
let withReading=0,kanaOnly=0;
for(const l of D.lessons){
 for(const q of l.questions)assert.equal("reading" in q,false,"Battle data must not carry preview ruby: "+q.id);
 for(const p of l.sections.flatMap(s=>s.paragraphs.flat()).filter(x=>typeof x!=="string")){
  assert.match(p.reading,/^[ぁ-ゖー・|\-]+$/u,p.id);
  const parts=p.answer.match(/^(.+?)（(.+?)）$/)?.slice(1)??[p.answer],readings=p.reading.split("|");
  assert.equal(parts.length,readings.length,p.id);
  parts.forEach((s,i)=>{if(/\p{Script=Han}/u.test(s)&&!D.isCalendarAnswer(s))assert.notEqual(readings[i],"-",p.id)});
  if(D.isCalendarAnswer(p.answer))assert.equal(p.reading,"-",p.id+" numeric dates must not carry ruby");
  if(p.reading==="-")kanaOnly++;else withReading++;
 }
}
assert.equal(withReading,5449);assert.equal(kanaOnly,188);
const byPreviewId=Object.fromEntries(D.lessons.flatMap(l=>l.sections.flatMap(s=>s.paragraphs.flat().filter(x=>typeof x!=="string").map(x=>[x.id,x]))));
for(const [id,yomi] of Object.entries({"p08-037":"かみ","p08-038":"すけ","p08-039":"じょう","p08-040":"さかん","p12-015":"りょうげのかん","p03-017":"すいしょう","p07-011":"はくすきのえのたたかい","p11-059":"らでんしたんのごげんびわ","p16-021":"こくめんのしょう"}))
 assert.equal(byPreviewId[id].reading,yomi);
console.log("PASS: preview-only furigana on all 5449 reading-bearing blanks, 188 no-ruby blanks, stable IDs");

// 0.2.6: representative readings checked against dictionaries/museums.
for(const [id,yomi] of Object.entries({"p06-026":"くせかんのんぞう","p06-037":"ししかりもんようきん","p07-040":"あすかのきよみはらのみや","p08-028":"にそくにわ","p11-026":"きちじょうてんぞう","p11-058":"とりげりつじょのびょうぶ","p13-060":"こんごうちょうぎょう","p18-011":"ほうし","p19-019":"いんし"}))
 assert.equal(byPreviewId[id].reading,yomi);
console.log("PASS: nine audited readings");

// 0.2.7: align representative readings with the Yamakawa Japanese history dictionary.
for (const [id,reading] of Object.entries({"p05-012":"きねんさい","p05-015":"くかたち","p05-016":"しせいせいど","p06-033":"みなぶちのしょうあん","p12-038":"るいじゅうさんだいきゃく","p13-032":"るいじゅうこくし","p16-024":"かいはつりょうしゅ"})) assert.equal(byPreviewId[id].reading, reading);
console.log("PASS: six audited readings plus the restored reading");
assert.equal(byPreviewId['p35-096'].reading,'とうつねより');
assert.equal(byPreviewId['p36-017'].reading,'とうつねより');
assert.equal(byPreviewId['p73-015'].reading,'たいやてつざん');
console.log('PASS: reading normalization based on Yamakawa dictionary');
for(const [id,yomi] of Object.entries({'p92-029':'ぱく・ちょんひ','p75-018':'へいみんしゅぎ|へいみんてきおうかしゅぎ','p75-022':'しがしげたか','p75-049':'きむらひさし','p75-051':'たなかだてあいきつ','p50-024':'りょうちあてがいじょう'}))assert.equal(byPreviewId[id].reading,yomi);
assert.equal(D.byNumber[75].questions.length,91);
assert.deepEqual(D.byNumber[75].sections.map(s=>s.title),['思想・宗教','教育制度','科学の発達','新聞・雑誌']);
console.log('PASS: newly verified readings and No.75 full topical sections');

for(const [id,yomi] of Object.entries({"p15-067":"こうちき","p15-068":"てんだいしゅう","p15-069":"しんごんしゅう","p15-070":"すいかん","p15-071":"こそで"}))assert.equal(byPreviewId[id].reading,yomi);
console.log("PASS: No.15 updated readings and four new blanks");

for(const [id,yomi] of Object.entries({"p16-006":"おわりのくにぐんじひゃくせいらげ","p16-024":"かいはつりょうしゅ","p16-028":"こくし","p16-029":"あずかりどころ","p16-030":"かのこぎのしょう","p16-031":"かせだのしょう","p16-032":"るすどころ","p16-033":"げし"}))assert.equal(byPreviewId[id].reading,yomi);
console.log("PASS: No.16 verified readings and six new blanks");

for(const [id,yomi] of Object.entries({"p17-028":"きよはらうじ","p17-036":"たちざむらい","p17-038":"あべうじ","p18-011":"ほうし","p18-007":"みょうしゅ","p19-028":"こうやもうで","p20-041":"じとう","p21-005":"ふきじおおどう","p21-018":"ふじわらのためつね"}))assert.equal(byPreviewId[id].reading,yomi);
console.log("PASS: No.17–21 representative audited readings");

for(const [id,yomi] of Object.entries({"p22-008":"ふじがわのたたかい","p23-009":"うこのえたいしょう","p25-013":"ほうじがっせん","p23-017":"だいぼんさんかじょう","p24-014":"くぎょう","p26-037":"とさみなと","p26-053":"さいふ","p26-054":"かしあげ","p26-059":"いもじ","p26-060":"こうや","p26-061":"ちょうさん"}))assert.equal(byPreviewId[id].reading,yomi);
console.log("PASS: No.22–26 representative audited readings");
for(const [id,yomi] of Object.entries({"p23-009":"うこのえたいしょう","p27-051":"とうじひゃくごうもんじょ","p27-052":"けんえいのほうなん|しょうげんのほうなん","p28-082":"むじゃく・せしんぞう","p28-124":"たかしなたかかね","p28-125":"ほうげんえんい","p29-026":"おんしょうかた","p30-032":"からかされんぱん","p31-055":"どうなんじゅうにたて"}))assert.equal(byPreviewId[id].reading,yomi);
console.log("PASS: corrected right-general reading and No.27–31 audited readings");
for(const [id,yomi] of Object.entries({"p32-016":"にんぽーのらん","p32-020":"ふざんぽ","p33-027":"こうがぐんちゅうそう","p33-036":"じつごきしゅうい","p33-039":"がちぎょうじ","p35-021":"きゅうぜい","p35-091":"たてはな","p35-109":"ほっすいいん","p35-110":"ちょうおんどう","p35-111":"くっきょうちょう","p36-048":"きゅうぜい","p36-049":"けいざんじょうきん","p36-050":"かんざんえげん"}))assert.equal(byPreviewId[id].reading,yomi);
assert.equal(byPreviewId["p33-036"].answer,"実悟記拾遺");
console.log("PASS: No.32–36 audited readings and corrected source title");
for(const [id,yomi] of Object.entries({"p07-044":"ゆめたがいかんのんぞう","p37-052":"あしかがよしき|あしかがよしたね","p38-045":"ちょうしゅ","p38-047":"ちょうどしより","p38-052":"みだいがわ","p39-044":"なんぽぶんし","p39-045":"やいたきんべえ","p39-046":"-","p40-045":"おうしゅうしおき","p40-072":"あづちさんげちょうちゅうおきてがき","p41-029":"かいぞくちょうじれい","p41-041":"さくあい","p41-044":"そうよしとし"}))assert.equal(byPreviewId[id].reading,yomi,id);
console.log("PASS: No.37–41 representative readings, No.07 user-preferred reading");
for(const [id,r] of Object.entries({"p42-039":"きたのおおちゃのゆ","p42-041":"つだそうぎゅう","p42-051":"たかさぶりゅうたつ","p42-063":"じょあん","p43-039":"たいせんけんぞうのきん","p44-047":"きんりこばん","p45-033":"たなかしょうすけ","p45-052":"にほんまち","p45-056":"てらざわかたたか","p46-016":"あきないばちぎょうせい","p46-042":"さだめだかぼうえきほう"}))assert.equal(byPreviewId[id].reading,r,id);
for(const [id,r] of Object.entries({"p47-013":"ふなばしまきえすずりばこ","p47-021":"はちじょうのみやとしひとしんのう","p48-007":"ざいごうちょう","p48-017":"ほんとものなり","p48-036":"けいあんのふれがき","p49-026":"がちぎょうじ","p49-037":"きそやま","p50-007":"まつごようしのきん","p50-026":"すいかしんとう","p51-022":"かいはくごししんれい|しょうとくながさきしんれい","p51-032":"きらよしなか","p51-033":"おおいしよしお|おおいしくらのすけ"}))assert.equal(byPreviewId[id].reading,r,id);
console.log("PASS: No.47–51 audited readings and initial blank ordering");
for(const [id,r] of Object.entries({"p52-002":"せんごくどおし","p52-007":"しめかす","p52-047":"りゅうこつしゃ","p53-034":"だいこくじょうぜ","p54-054":"たつまつはちろべえ","p54-080":"はつびさんぽう","p55-042":"おふれがきかんぽうしゅうせい","p56-037":"かいつうしょうこう","p56-057":"なかざわどうに"}))assert.equal(byPreviewId[id].reading,r,id);
console.log("PASS: No.52–56 representative audited ruby");
for(const [id,r] of Object.entries({"p52-033":"つぎひきゃく","p55-029":"ほうりゃくじけん","p55-057":"たけのうちしきぶ","p56-051":"たけのうちしきぶ","p54-097":"しゅしがく","p54-098":"ようめいがく","p54-100":"ほんぞうがく","p55-059":"けみほう"}))assert.equal(byPreviewId[id].reading,r,id);
for(const [id,r] of Object.entries({"p57-054":"ふじょにんそうじゅっぽん","p57-058":"しのばずのいけず","p58-008":"しちぶつみきん","p58-023":"たかだやかへえ","p58-040":"ほくさぶんりゃく","p59-015":"あげちれい","p59-038":"ぼじゅつゆめものがたり","p60-079":"りゅうろぐんきんずびょうぶ","p60-082":"さんにんきちさくるわのはつがい","p61-047":"しんみまさおき"}))assert.equal(byPreviewId[id].reading,r,id);
console.log("PASS: No.57–61 representative audited readings");

for(const [key,reading] of Object.entries({"p57-070":"いっちゅうぶし","p60-090":"いっそうひゃくたい","p62-037":"おおはらしげとみ","p66-060":"やまぐちますか","p66-046":"みんやくやっかい","p66-045":"じゆうのことわり"}))assert.equal(byPreviewId[key].reading,reading,key);
console.log("PASS: No.57–66 additional ruby and initial blank ordering");

for(const [key,reading] of Object.entries({"p67-056":"ふくちげんいちろう","p67-055":"きおいざかのへん","p67-061":"しぎけんぽうあん","p67-063":"いつかいちけんぽうそうあん","p69-034":"とみいまさあきら","p70-030":"さいもっぽじょうやく","p70-038":"ほうとうおきかいせん","p71-027":"しょうわいないかく","p71-050":"とみずひろんど","p71-051":"しちはくしいけんしょ"}))assert.equal(byPreviewId[key].reading,reading,key);
console.log("PASS: No.67–71 representative dictionary readings and initial blank order");

for(const [key,reading] of Object.entries({"p72-051":"ちほうかいりょううんどう","p74-028":"にしかわみつじろう","p75-068":"えびなだんじょう","p76-063":"すえひろてっちょう","p76-075":"きたむらとうこく","p76-097":"だんきくさ","p76-105":"はしもとがほう","p76-109":"おおはらごこう","p76-117":"ととうのゆうぐれ"}))assert.equal(byPreviewId[key].reading,reading,key);
console.log("PASS: No.72–76 representative readings and initial blank ordering");

for(const [key,reading] of Object.entries({"p76-073":"ろまんしゅぎ","p77-030":"うえはらゆうさく","p79-040":"やまもとごんべえ","p79-042":"きようらけいご","p80-027":"にっぽんほうそうきょうかい","p80-116":"やすだゆきひこ","p80-127":"ひらくしでんちゅう","p81-005":"かたおかなおはる","p81-012":"よんいちろくじけん"}))assert.equal(byPreviewId[key].reading,reading,key);
console.log("PASS: No.76 user-requested reading, No.77–81 representative audited readings");

const calendarIds=Object.values(byPreviewId).filter(p=>D.isCalendarAnswer(p.answer)).map(p=>p.id);
assert.deepEqual(calendarIds.sort(),["p01-017","p05-028","p05-029","p08-010","p09-030","p13-050","p13-052","p18-014","p64-045","p69-053","p69-054","p72-054","p74-034","p75-073","p77-040","p77-048","p81-043","p82-045","p83-054","p86-047","p86-048","p89-026","p90-028","p92-026","p87-042","p87-043","p89-041","p90-050","p92-052","p95-036","p95-048","p95-051","p96-070","p96-075"].sort());
for(const key of ["p92-009","p96-021","p77-043","p08-028"]){assert.equal(D.isCalendarAnswer(byPreviewId[key].answer),false);assert.notEqual(byPreviewId[key].reading,"-");}
for(const [key,yomi] of Object.entries({"p82-019":"たんくーていせんきょうてい","p82-032":"いしはらかんじ","p83-007":"あいかわよしすけ","p83-009":"のぐちしたがう","p83-040":"たきかわゆきとき","p83-033":"じきょくきょうきゅうじぎょう","p84-019":"きとうぼうきょうじちせいふ","p85-010":"にほんろうまんは","p86-005":"さいとうたかお"}))assert.equal(byPreviewId[key].reading,yomi,key);
console.log("PASS: all 34 numerical dates/periods omit ruby; named terms retain ruby; No.82–86 representative readings");

for(const [key,reading] of Object.entries({"p87-029":"たいめんてつどう","p87-048":"しんぷうとくべつこうげきたい","p88-010":"ひがしくにのみやなるひこ","p88-047":"さんべつかいぎ","p89-007":"まつもとじょうじ","p90-038":"しもやまじけん","p90-039":"みたかじけん","p90-040":"まつかわじけん","p91-027":"あいざわただひろ","p91-041":"かわしまたけよし"}))assert.equal(byPreviewId[key].reading,reading,key);
console.log("PASS: No.87–91 dictionary-checked readings");

for(const [key,reading] of Object.entries({"p92-036":"しいなえつさぶろう","p92-040":"うちなだとうそう","p92-046":"いしばしたんざん","p93-014":"みいけそうぎ","p94-008":"ともながしんいちろう","p94-009":"えさきれおな","p94-044":"たかはしかずみ","p95-043":"どこうとしお","p96-015":"ほそかわもりひろ","p96-016":"はたつとむ","p96-024":"きむじょんいる","p96-030":"かんなおと"}))assert.equal(byPreviewId[key].reading,reading,key);
console.log("PASS: No.92–96 representative readings, all 34 calendar answers without ruby");

// 0.2.51: newly covered print and figure terms appear at their first relevant occurrence.
for(const [id,reading] of Object.entries({"p02-027":"しゃこうきどぐう","p03-051":"たてぎね","p03-057":"かんのわのなのこくおう","p04-031":"ばかん","p04-032":"しんかん","p04-033":"たかまつづかこふん","p04-034":"きとらこふん","p05-047":"からかぬちべ","p05-053":"おおおみ","p05-054":"おおむらじ","p05-055":"しなべ"}))assert.equal(byPreviewId[id].reading,reading,id);
console.log("PASS: No.01–05 second review, supplemental terms and representative readings");

// 0.2.52: supplement each handout in its related passage.
for(const [id,reading] of Object.entries({"p06-038":"さんぞう","p07-051":"きいじょう","p07-052":"おうみりょう","p08-068":"りちょう","p08-070":"ごうこ","p11-078":"とうだいわじょうとうせいでん","p12-040":"たかののにいがさ","p13-068":"じんごじやくしにょらいぞう","p15-074":"ふんやのやすひで","p15-077":"おおしこうちのみつね","p16-034":"みよしのきよゆき","p17-045":"くりやがわのさく"}))assert.equal(byPreviewId[id].reading,reading);
console.log("PASS: 69 appended terms and checked representative readings");

// 0.2.53: newly covered notes and diagrams in No.21–25.
for(const [id,reading] of Object.entries({"p21-031":"さんじゅうさんげんどう","p21-032":"しらびょうし","p21-033":"なつやましげき","p21-034":"こうさんじ","p22-028":"みなもとのゆきいえ","p22-029":"おおばかげちか","p22-030":"あわ","p22-031":"たいらのこれもり","p22-032":"すのまたがわのたたかい","p22-033":"みずしまのたたかい","p23-039":"かまくらどの","p23-040":"くにじとう","p23-041":"ざいちょうかんじん","p23-042":"あまのとおかげ","p23-043":"おうしゅうそうぶぎょう","p23-044":"かさいきよしげ","p23-045":"かんとうおんくじ","p23-046":"くもんじょ","p24-034":"みうらよしずみ","p24-035":"いちまん","p24-036":"はたけやましげただ","p24-037":"ひらがともまさ","p24-038":"まきしのへん","p24-039":"うだいじん","p24-040":"ごたかくらいん","p24-041":"ほんぽじとう","p25-040":"ほうじょうつねとき","p25-041":"あだちかげもり","p25-042":"もんちゅうじょ","p25-043":"しょうさく・ようさく","p25-044":"げにん","p25-045":"じとう","p25-046":"かちょうまい","p25-047":"ちんぜいたんだい"}))assert.equal(byPreviewId[id].reading,reading,id);
console.log("PASS: No.21–25 34 appended preview readings and first blanks");

// 0.2.54: 43 supplemental terms and their preview readings.
for(const [id,reading] of Object.entries({"p26-064":"りんあん","p26-065":"しょうにつねすけ","p26-066":"かねさわさねまさ","p26-067":"ぞくじょうもんぶんか","p26-068":"おおやまざきあぶらじんにん","p26-069":"てつせいのうぐ","p27-054":"ばいとくあんどじょう","p27-055":"えしんに","p27-056":"かくしんに","p27-057":"おおたにびょうどう","p27-058":"いず","p27-059":"さど","p27-060":"にょじょう","p27-061":"けいざんじょうきん","p27-062":"そうじじ","p28-126":"ごくらくじ","p28-127":"ふじわらのいえたか","p28-128":"おぐらひゃくにんいっしゅ","p28-129":"むねたかしんのう","p28-130":"ろくはらみつじ","p28-131":"めいげついん","p28-132":"こうとくいん","p28-133":"おいえりゅう","p29-041":"ひのすけとも","p29-042":"ひのとしもと","p29-043":"かさぎやま","p29-044":"ちはやじょう","p29-045":"あかさかじょう","p29-046":"なわながとし","p29-047":"せんじょうさん","p29-048":"せいいたいしょうぐん","p29-049":"ちてんのきみ","p29-050":"ふしみてんのう","p29-051":"ごふしみてんのう","p29-052":"ごうだてんのう","p29-053":"ごにじょうてんのう","p29-054":"はなぞのてんのう","p30-036":"おだじょう","p30-037":"じんのうしょうとうき","p30-038":"しょくげんしょう","p30-039":"あしかがただふゆ","p30-040":"すこうてんのう","p30-041":"しょうへいいっとう"}))assert.equal(byPreviewId[id].reading,reading,id);
console.log("PASS: No.26–30 43 appended readings and first blanks");

// 0.2.55: adjacent alternate accepted spellings appear only inside the revealed blank.
for(const [id,answer,reading] of [
 ["p26-014","防塁（石築地）","ぼうるい|いしついじ"],
 ["p27-052","建永の法難（承元の法難）","けんえいのほうなん|しょうげんのほうなん"],
 ["p28-002","貞慶（解脱）","じょうけい|げだつ"],
 ["p28-004","明恵（高弁）","みょうえ|こうべん"],
 ["p28-007","叡尊（思円）","えいぞん|しえん"],
 ["p28-009","忍性（良観）","にんしょう|りょうかん"],
 ["p28-014","反本地垂迹説（神本仏迹説）","はんほんじすいじゃくせつ|しんぽんぶつじゃくせつ"],
 ["p28-065","大仏様（天竺様）","だいぶつよう|てんじくよう"],
 ["p28-068","禅宗様（唐様）","ぜんしゅうよう|からよう"]
]){assert.equal(byPreviewId[id].answer,answer,id);assert.equal(byPreviewId[id].reading,reading,id);}
for(const l of D.lessons.filter(l=>l.number>=26&&l.number<=30))for(const p of l.sections.flatMap(s=>s.paragraphs))for(let i=0;i<p.length-1;i++){
 const q=p[i],after=p[i+1];if(typeof q==="string"||typeof after!=="string")continue;
 for(const a of [D.byId[q.id].answer,...D.byId[q.id].aliases].filter(a=>a.length>=2))assert.ok(!after.includes(a),q.id+" exposes "+a+" after blank");
}
console.log("PASS: No.26–30 immediately following blank text hides accepted answers; 9 paired alternate readings");

// 0.2.56: supplemental preview readings and adjacent answer leakage.
for(const [id,reading] of Object.entries({"p31-063":"あしかがよしあきら","p31-062":"きくちたけみつ","p31-064":"ほそかわよりゆき","p31-065":"こうりゃくのせいへん","p31-066":"しばよしゆき","p31-067":"もんちゅうじょ","p31-068":"しょうえん","p31-069":"だいにしょうし","p31-070":"まつまえよしひろ","p32-062":"けんぶんてい","p32-063":"えいらくてい","p32-064":"けんどうそうせつ","p32-065":"らんこうずいさ","p32-066":"そうそけい","p32-067":"せいそう","p32-068":"そうさだもり","p32-069":"さいけんせん","p33-041":"あしかがしげうじ","p33-042":"うえすぎのりただ","p33-043":"きょうとくのらん","p33-044":"こがくぼう","p33-045":"あしかがまさとも","p33-046":"ほりごえくぼう","p33-049":"ごりょうがっせん","p33-047":"はたけやまもちとみ","p33-048":"はたけやまもちくに","p33-050":"とがしやすたか","p34-054":"うるし","p34-055":"ちゃ","p34-056":"こめば","p34-057":"よどのうおいち","p34-058":"えごまあぶら","p34-059":"あくせん","p34-060":"せいせん","p35-114":"ささきどうよ","p35-115":"えいほうじかんのんどう","p35-116":"みょうしんじたいぞういん","p35-117":"くうげしゅう","p35-118":"しょうけんこう","p35-119":"かんぜざ","p35-120":"かきょう","p35-121":"ちょうおんかく","p35-122":"しんくうでん","p35-123":"つけしょいん","p35-124":"ちがいだな","p35-125":"のうあみ","p35-126":"げいあみ","p35-127":"そうあみ","p35-128":"ろっかくどう"}))assert.equal(byPreviewId[id].reading,reading,id);
for(const l of D.lessons.slice(30,35))for(const s of l.sections)for(const p of s.paragraphs)for(let i=0;i<p.length-1;i++){
 const x=p[i],next=p[i+1];if(typeof x==="string"||typeof next!=="string")continue;
 for(const t of [D.byId[x.id].answer,...D.byId[x.id].aliases].filter(t=>t.length>=2))assert.ok(!next.includes(t),x.id+" adjacent answer leaks: "+t);
}
console.log("PASS: No.31–35 49 supplemental readings, adjacent answer leakage");

// 0.2.57: supplemental preview readings and adjacent answer leakage.
for(const [id,reading] of Object.entries({"p36-051":"いなわしろけんさい","p36-052":"しょうはく","p36-053":"そうちょう","p36-054":"ばいかむじんぞう","p36-055":"りっしょうちこくろん","p36-056":"やましなほんがんじ","p36-057":"いしやまごぼう","p37-057":"あしかがよしずみ","p37-058":"ほそかわはるもと","p37-059":"えぐちのたたかい","p37-060":"たけだのぶとら","p37-061":"こうそうすんさんごくどうめい","p37-062":"あまごつねひさ","p37-063":"あまごはるひさ","p37-064":"だてはるむね","p37-065":"てんぶんのらん","p38-054":"いわみぎんざん","p38-055":"はいふきほう","p38-056":"かみやじゅてい","p38-057":"こうしゅうきん","p38-058":"かんのんじじょう","p38-059":"やまほこ","p39-049":"おうちょく","p39-050":"ねごろ","p39-051":"よこせうら","p39-052":"くちのつ","p39-053":"-","p39-054":"-","p39-055":"にっぽじしょ","p40-073":"あしかがよしてる","p40-074":"えいろくのへん","p40-075":"あしかがよしひで","p40-076":"みよしさんにんしゅう","p40-077":"みかたがはらのたたかい","p40-078":"おだのぶただ","p40-079":"びっちゅうたかまつじょう","p40-080":"しみずむねはる","p40-081":"このえさきひさ","p40-082":"とよとみひでなが","p40-083":"なぐるみじょう"}))assert.equal(byPreviewId[id].reading,reading,id);
for(const [id,answer,reading] of [
 ["p37-052","足利義材（足利義稙）","あしかがよしき|あしかがよしたね"],
 ["p37-022","上杉謙信（長尾景虎）","うえすぎけんしん|ながおかげとら"],
 ["p39-046","ヤジロー／アンジロー","-"],
 ["p40-071","三法師（織田秀信）","さんぽうし|おだひでのぶ"]
]){assert.equal(byPreviewId[id].answer,answer,id);assert.equal(byPreviewId[id].reading,reading,id);}
for(const l of D.lessons.slice(35,40))for(const s of l.sections)for(const p of s.paragraphs)for(let i=0;i<p.length-1;i++){
 const x=p[i],next=p[i+1];if(typeof x==="string"||typeof next!=="string")continue;
 for(const t of [D.byId[x.id].answer,...D.byId[x.id].aliases].filter(t=>t.length>=2))assert.ok(!next.includes(t),x.id+" adjacent answer leaks: "+t);
}
console.log("PASS: No.36–40 40 supplemental readings, four hidden alternate names, adjacent answer leakage");

// 0.2.58: second review, alternative names within a single blank.
for(const [id,answer,reading] of [["p42-042","織田有楽斎（織田長益）","おだうらくさい|おだながます"],["p43-046","真田信繁（真田幸村）","さなだのぶしげ|さなだゆきむら"],["p45-007","天草四郎時貞（益田時貞）","あまくさしろうときさだ|ますだときさだ"],["p45-029","ヤン＝ヨーステン（耶揚子）","-|やようす"],["p45-030","ウィリアム＝アダムズ（三浦按針）","-|みうらあんじん"]]){assert.equal(byPreviewId[id].answer,answer);assert.equal(byPreviewId[id].reading,reading);}
console.log("PASS: 0.2.58 alternative names inside initial cloze");
for(const l of D.lessons.slice(40,45))for(const s of l.sections)for(const p of s.paragraphs)for(let i=0;i<p.length-1;i++){
 const x=p[i],next=p[i+1];if(typeof x==="string"||typeof next!=="string")continue;
 for(const t of [D.byId[x.id].answer,...D.byId[x.id].aliases].filter(t=>t.length>=2))assert.ok(!next.includes(t),x.id+" adjacent answer leaks: "+t);
}
console.log("PASS: No.41–45 adjacent answer leakage");

// 0.2.59: second review of No.46–50.
for(const [id,answer,reading] of [["p49-005","店借（借家）","たながり|しゃくや"],["p50-003","牢人（浪人）","ろうにん|ろうにん"],["p50-005","由井正雪の乱（慶安の変）","ゆいしょうせつのらん|けいあんのへん"]]){assert.equal(byPreviewId[id].answer,answer);assert.equal(byPreviewId[id].reading,reading);}
for(const l of D.lessons.slice(45,50))for(const s of l.sections)for(const p of s.paragraphs)for(let i=0;i<p.length-1;i++){const x=p[i],next=p[i+1];if(typeof x==="string"||typeof next!=="string")continue;for(const t of [D.byId[x.id].answer,...D.byId[x.id].aliases].filter(t=>t.length>=2))assert.ok(!next.includes(t),x.id+" adjacent answer leaks: "+t);}
console.log("PASS: No.46–50 paired aliases and adjacent answer leakage");

// 0.2.60: all additions and paired spellings, adjacency.
for(const [id,reading] of Object.entries({"p51-039":"きのしたじゅんあん","p51-042":"いぬくぼう","p51-041":"きんりごりょう","p51-040":"かもまつり","p51-043":"めいれきのたいか","p51-044":"にほんこくたいくん","p51-045":"あめのもりほうしゅう","p51-046":"きょうほうこばん","p52-065":"あぶらかす","p52-066":"かりしき","p52-067":"くわ","p52-068":"うるし","p52-069":"こうぞ","p52-070":"あさ","p52-071":"あいだま","p52-072":"くろざとう","p52-073":"こんぶ","p52-074":"きんらん","p52-075":"どんす","p52-076":"ほうしょがみ","p52-077":"とりのこがみ","p52-078":"あらい","p52-079":"うすい","p52-080":"くりはし","p53-040":"こばん","p53-041":"いちぶきん","p53-042":"ちょうぎん","p53-043":"まめいたぎん","p53-044":"もんめ","p53-045":"てんのうじや","p53-046":"ひらのや","p53-047":"こうのいけや","p53-048":"えちごや","p54-102":"ぎだゆうぶし","p54-103":"とよたけわかたゆう","p54-104":"とよたけざ","p54-105":"おくにかぶき","p54-106":"おんなかぶき","p54-107":"わかしゅかぶき","p54-108":"やろうかぶき","p54-111":"せいようきぶん","p54-109":"ほりかわがくは","p54-110":"ようじょうくん","p54-112":"いろえふじばなもんちゃつぼ","p54-113":"こうけい","p55-062":"げんぶんきんぎん","p55-063":"じょうびけし","p55-061":"いろはぐみ","p55-064":"おがわしょうせん","p55-066":"とくがわむねたけ","p55-067":"とくがわむねただ","p55-065":"とくがわいえしげ","p55-068":"とくがわしげよし","p55-069":"ぎみん","p55-070":"ぜんぱんいっき","p55-071":"ただかすけ","p55-073":"あさまやま","p55-072":"めいわごもんめぎん","p55-074":"さのまさこと"}))assert.equal(byPreviewId[id].reading,reading,id);
for(const [id,answer,reading] of [["p51-007","林鳳岡（林信篤）","はやしほうこう|はやしのぶあつ"],["p51-022","海舶互市新例（正徳長崎新例）","かいはくごししんれい|しょうとくながさきしんれい"],["p52-054","有田焼（伊万里焼）","ありたやき|いまりやき"],["p54-026","渋川春海（安井算哲）","しぶかわはるみ|やすいさんてつ"],["p55-048","甘藷（サツマイモ）","かんしょ|-"]]){assert.equal(byPreviewId[id].answer,answer,id);assert.equal(byPreviewId[id].reading,reading,id);}
for(const l of D.lessons.slice(50,55))for(const s of l.sections)for(const p of s.paragraphs)for(let i=0;i<p.length-1;i++){const x=p[i],next=p[i+1];if(typeof x==="string"||typeof next!=="string")continue;for(const t of [D.byId[x.id].answer,...D.byId[x.id].aliases].filter(t=>t.length>=2))assert.ok(!next.includes(t),x.id+" adjacent answer leaks: "+t);}
console.log("PASS: No.51–55 additions, paired aliases, adjacent answer leakage");
