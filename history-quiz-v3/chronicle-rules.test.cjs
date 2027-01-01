"use strict";
const assert=require("node:assert/strict");
const D=require("./chronicle-lessons.js"),R=require("./chronicle-rules.js"),P=require("./chronicle-progress.js"),C=require("./chronicle-catalog.js");
assert.equal(D.lessons.length,96);assert.equal(C.slots.length,96);assert.equal(C.slots.filter(s=>s.state==="draft").length,96);
const all=D.lessons.flatMap(l=>l.questions);assert.equal(all.length,5638);assert.equal(Object.keys(D.byId).length,all.length);
for(const l of D.lessons){
 const deck=R.deck(l);assert.equal(deck.length,l.questions.length);assert.equal(new Set(deck).size,l.questions.length);
 for(const q of l.questions){
  assert.ok(q.prompt.includes("（　　）"));assert.ok(q.context.includes(q.answer));
  for(const a of [q.answer,...q.aliases])assert.ok(R.correct(q,a));
  for(const n of [3,4]){const opts=R.choices(q,all,n);assert.equal(opts.length,n);assert.equal(opts.filter(x=>R.correct(q,x)).length,1);assert.equal(new Set(opts.map(R.normalize)).size,n)}
  if(R.variants[q.id]){const v=R.question(q,"review");assert.notEqual(v.prompt,q.prompt);assert.equal(v.answer,q.answer);assert.equal(v.id,q.id);assert.equal(R.choices(v,all,4).filter(x=>R.correct(q,x)).length,1)}
 }
}
const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},p=P.create(storage),id=D.lessons[0].questions[0].id;
assert.equal(p.stars(1),0);p.clear(1,"hard");assert.equal(p.stars(1),4);p.preview(1);assert.equal(p.stars(1),5);assert.equal(P.create(storage).stars(1),5);
p.record(1,id,false,1000);assert.equal(R.review(D,p,1000).length,1);p.record(1,id,true,1000);assert.equal(R.review(D,p,1000).length,1);p.record(1,id,true,2000);assert.equal(R.review(D,p,2000).length,0);assert.equal(R.review(D,p,2000+3*86400000).length,1);
assert.equal(Object.keys(R.variants).length,920);
for(const [id,v] of Object.entries(R.variants)){assert.ok(D.byId[id]);assert.ok(v.prompt.includes("（　　）"));assert.equal(v.distractors.length,3);assert.ok(v.distractors.every(a=>!R.correct(D.byId[id],a)))}
const l=D.lessons[0],oldIds=l.questions.slice(0,16).map(q=>q.id);
const resumed=R.resumeSession({diff:"easy",ids:oldIds,index:5,right:3},l,"easy");
assert.deepEqual(resumed.ids.slice(0,16),oldIds);assert.equal(resumed.index,5);assert.equal(resumed.right,3);assert.equal(new Set(resumed.ids).size,33);
assert.deepEqual(R.resumeSession(resumed,l,"easy"),resumed);
assert.equal(R.resumeSession({diff:"easy",ids:[oldIds[0],oldIds[0]],index:1,right:1},l,"easy").index,0);
assert.ok(R.passed(8,10));assert.ok(!R.passed(7,10));
assert.equal(Object.keys(R.truth).length,611);
assert.equal(Object.keys(R.order).length,213);
for(const [id,t] of Object.entries(R.truth)){
 const q=D.byId[id];assert.ok(q);assert.ok(t.explanation);
 for(const r of [0.1,0.9]){
  const v=R.question(q,"normal",()=>r);assert.equal(v.type,"truth");assert.equal(v.id,id);assert.equal(v.answer,q.answer);
  assert.equal(v.prompt.includes(r<.5?t.yes:t.no),true);
  assert.ok(R.evaluate(v,r<.5?"正しい":"誤り"));assert.ok(!R.evaluate(v,r<.5?"誤り":"正しい"));
 }
 assert.notEqual(R.question(q,"easy").type,"truth");
}
for(const [id,o] of Object.entries(R.order)){
 const q=D.byId[id];assert.ok(q);assert.equal(new Set(o.items).size,o.items.length);assert.equal(o.items.length,o.dates.length);
 const v=R.question(q,"hard",()=>.1);assert.equal(v.type,"order");assert.equal(v.id,id);
 assert.deepEqual([...v.items].sort(),[...o.items].sort());assert.ok(R.evaluate(v,o.items));
 assert.ok(!R.evaluate(v,[...o.items].reverse()));assert.ok(!R.evaluate(v,o.items.slice(1)));assert.ok(!R.evaluate(v,Array(o.items.length).fill(o.items[0])));assert.equal(R.answerText(v),o.items.join(" → "));
}
for(const l of D.lessons){
 for(const diff of ["easy","normal","hard"]){
  const deck=R.resumeSession(null,l,diff);
  assert.equal(deck.ids.length,l.questions.length);assert.equal(new Set(deck.ids).size,l.questions.length);
  assert.ok(deck.ids.every(id=>R.question(D.byId[id],diff).id===id));
 }
}
// A correct cloze answer must not clear a weakness in chronological order.
const specialId="p03-021";
p.record(3,specialId,false,1000,"order");
p.record(3,specialId,true,2000,"cloze");p.record(3,specialId,true,3000,"cloze");
let weak=R.review(D,P.create(storage),3000).find(r=>r.id===specialId);
assert.ok(weak);assert.equal(R.weakFormat(weak),"order");assert.equal(R.reviewQuestion(weak).type,"order");assert.match(R.weakExplanation(weak),/57年/);
p.record(3,specialId,true,4000,"order");assert.ok(R.review(D,p,4000).some(r=>r.id===specialId));
p.record(3,specialId,true,5000,"order");assert.ok(!R.review(D,p,5000).some(r=>r.id===specialId));
const truthId="p03-019";p.record(3,truthId,false,1000,"truth");
weak=R.review(D,P.create(storage),1000).find(r=>r.id===truthId);
assert.equal(R.reviewQuestion(weak).type,"truth");
console.log("PASS: 96 lessons, 5638 prompts, 611 true/false, 213 order, all difficulties, 920 alternate prompts, stars, storage migration, review");


for(const q of all)if(q.answer.length>=2){assert.ok(!q.prompt.includes(q.answer),q.id+' exact answer exposed');if(R.variants[q.id])assert.ok(!R.variants[q.id].prompt.includes(q.answer),q.id+' alternate exact answer exposed');}
assert.ok(R.correct(D.byId['p75-018'],'平民的欧化主義'));
for(const [id,answers] of Object.entries({'p74-022':['15人','10人','20人','30人'],'p74-023':['12歳','10歳','14歳','16歳'],'p74-024':['12時間','8時間','10時間','14時間']})){
 assert.deepEqual(R.choices(D.byId[id],all,4).sort(),answers.sort());
}
console.log('PASS: stand-alone prompts and consistent units for 工場法 distractors');
// Repeated immediate answers must not extend the next review interval.
const DDAY=86400000,t=1000000000,clockMap=new Map(),clockStorage={getItem:k=>clockMap.get(k),setItem:(k,v)=>clockMap.set(k,v)},clock=P.create(clockStorage),testId="p08-060";
assert.equal(clock.record(8,testId,true,t).due,t+DDAY);
for(let i=0;i<10;i++)assert.equal(clock.record(8,testId,true,t+1000*(i+1)).due,t+DDAY);
assert.ok(clock.review(8,t+DDAY).some(r=>r.id===testId));
assert.equal(clock.record(8,testId,true,t+DDAY).due,t+4*DDAY);
assert.equal(clock.record(8,testId,true,t+DDAY+1000).due,t+4*DDAY);
assert.equal(clock.record(8,testId,true,t+4*DDAY).due,t+11*DDAY);
assert.equal(clock.record(8,testId,false,t+4*DDAY+1,"input").intervalStep,0);
assert.equal(clock.record(8,testId,true,t+4*DDAY+2,"choice").due,t+5*DDAY+2);
clock.record(8,testId,true,t+4*DDAY+3,"choice");
let inputWeak=R.review(D,clock,t+4*DDAY+4).find(r=>r.id===testId);
assert.equal(R.weakFormat(inputWeak),"input");assert.equal(R.isWeak(inputWeak),true);
assert.equal(R.reviewQuestion(inputWeak).type,undefined);
clock.record(8,testId,true,t+4*DDAY+5,"input");
assert.ok(R.review(D,clock,t+4*DDAY+6).some(r=>r.id===testId));
clock.record(8,testId,true,t+4*DDAY+7,"input");
assert.ok(!R.review(D,clock,t+4*DDAY+8).some(r=>r.id===testId));
const legacyMap=new Map([["anki-chronicle-progress-v1",JSON.stringify({8:{preview:true,clears:{hard:true},records:{[testId]:{right:5,wrong:0,streak:5,due:t+30*DDAY}}}})]]);
const legacy=P.create({getItem:k=>legacyMap.get(k),setItem:(k,v)=>legacyMap.set(k,v)});
assert.equal(legacy.stars(8),5);assert.equal(legacy.record(8,testId,true,t+1).due,t+30*DDAY);
const rows=["a","b","c","d","e"].map(id=>({id})),round=R.resumeReviewSession(null,rows);
round.index=2;round.right=1;
assert.deepEqual(R.resumeReviewSession(round,rows),round);
assert.deepEqual(R.resumeReviewSession(round,["a","c","e","f"].map(id=>({id}))),{diff:"review",ids:["a","b","c","e","f"],index:2,right:1});
assert.deepEqual(R.resumeReviewSession(round,["a","b"].map(id=>({id}))),{diff:"review",ids:["a","b"],index:0,right:0});
assert.equal(R.resumeReviewSession({diff:"review",ids:["a","a"],index:1,right:0},rows).index,0);
assert.ok(R.correct(D.byId[testId],"6"));assert.ok(!R.correct(D.byId[testId],"7"));assert.ok(R.correct(D.byId["p08-062"],"2/3"));assert.ok(R.correct(D.byId["p79-030"],"満25歳以上の男性"));assert.ok(!R.correct(D.byId["p79-030"],"25歳"));
const numericCases={"p01-017": ["250万年前", "30万年前", "400万年前"], "p05-028": ["522年", "552年", "587年"], "p05-029": ["522年", "538年", "587年"], "p08-010": ["3年", "10年", "12年"], "p08-028": ["1束2把", "2束5把", "3束2把"], "p08-060": ["5歳", "7歳", "10歳"], "p08-061": ["1段", "3段", "4段"], "p08-062": ["2分の1", "3分の1", "4分の3"], "p09-030": ["701年", "710年", "713年"], "p13-050": ["6年", "10年", "18年"], "p13-051": ["2割", "4割", "5割"], "p13-052": ["20日", "40日", "60日"], "p18-014": ["1027年", "1051年", "1068年"], "p41-002": ["240歩", "360歩", "600歩"], "p41-003": ["6尺", "6尺5寸", "7尺"], "p41-004": ["1斗", "100斗", "5斗"], "p69-020": ["3円", "10円", "5円"], "p69-027": ["20歳", "18歳", "30歳"], "p74-022": ["10人", "20人", "30人"], "p74-023": ["10歳", "14歳", "16歳"], "p74-024": ["8時間", "10時間", "14時間"], "p78-024": ["5円", "10円", "15円"], "p79-030": ["20歳以上の男子", "25歳以上の男女", "30歳以上の男子"], "p89-026": ["1946年11月3日", "1947年11月3日", "1948年5月3日"], "p90-022": ["308円", "300円", "400円"], "p90-028": ["1951年9月8日", "1952年5月3日", "1952年8月15日"], "p92-009": ["大政翼賛体制", "政党内閣制", "超然主義"], "p92-026": ["1952年", "1955年", "1960年"], "p93-026": ["五電力体制", "国家管理体制", "一社独占体制"], "p94-005": ["三種の神器", "新生活運動", "三大工業地帯"], "p96-037": ["3％", "8％", "10％"]};
for(const [id,distractors] of Object.entries(numericCases)){
 const q=D.byId[id],expected=[q.answer,...distractors].sort();
 for(const variant of [q,R.question(q,"review")]){
  assert.deepEqual(R.choices(variant,all,4).sort(),expected,id);
  const three=R.choices(variant,all,3);assert.equal(three.length,3);assert.ok(three.every(x=>expected.includes(x)),id);
 }
}
console.log("PASS: spaced review, input weakness, migrated data, review resume, 31 comparable numerical choice sets");

// Every question in the first thirty-one units must use its individually reviewed set, not the general fallback.
assert.equal(Object.keys(R.curatedChoices).length,5626);
for(const q of all.filter(q=>q.number<=31)){
 const fixed=R.curatedChoices[q.id]||numericCases[q.id];assert.ok(fixed,q.id);
 for(const form of [q,R.question(q,"review")]){const opts=R.choices(form,all,4);assert.deepEqual(new Set(opts),new Set([q.answer,...fixed]),q.id+" "+form.prompt);assert.ok(fixed.every(x=>!form.prompt.includes(x)),q.id);}
}
console.log("PASS: all 1457 items in No.01–31 have reviewed distractor sets");

// Preserved answer IDs; unrelated questions still use the existing fallback.
assert.equal(R.correct(D.byId["p08-046"],"老丁"),true);assert.ok(!R.curatedChoices["p08-046"].includes("老丁"));
assert.equal(R.curatedChoices["p10-004"].includes("藤原房前"),true);
assert.ok(R.order["p09-033"].items.includes("渟足柵の設置"));

assert.ok(R.correct(D.byId['p11-059'],'螺鈿紫檀五絃琵琶'));
assert.ok(R.correct(D.byId['p11-059'],'五絃琵琶'));
assert.match(D.byId['p12-021'].context,/弘仁・貞観・延喜/);
assert.match(D.byId['p13-056'].context,/渡唐を拒み/);
assert.match(D.byId['p13-057'].context,/渡唐を拒み/);
assert.ok(!D.byId['p12-014'].context.includes('816年に'));

// 0.2.28: reviewed No.01 ranks, accepted variant spellings, and revised formats.
assert.deepEqual(D.byNumber[1].questions.slice(0,27).reduce((a,q)=>(a[q.importance]=(a[q.importance]||0)+1,a),{}),{1:2,2:2,3:23});
assert.ok(R.correct(D.byId["p01-012"],"相澤忠洋"));
assert.ok(R.correct(D.byId["p01-019"],"山下町第一洞穴人"));
assert.ok(R.correct(D.byId["p01-022"],"オオツノシカ"));
assert.deepEqual(R.choices(D.byId["p01-017"],all,4).sort(),["700万年前","250万年前","30万年前","400万年前"].sort());
assert.equal(R.question(D.byId["p01-010"],"normal").type,"truth");
assert.equal(R.question(D.byId["p01-001"],"hard").type,"order");
console.log("PASS: reviewed No.01 difficulty, rank and accepted variants");
// 0.2.29: No.01 野焼き and No.02 individual review.
assert.equal(D.byId["p01-026"].importance,1);
assert.deepEqual(D.byNumber[2].questions.slice(0,22).reduce((a,q)=>(a[q.importance]=(a[q.importance]||0)+1,a),{}),{2:9,3:13});
for (const id of ["p02-005","p02-008","p02-014","p02-020"])assert.deepEqual(R.variants[id].distractors,R.curatedChoices[id]);
assert.equal(R.question(D.byId["p02-017"],"normal").type,"truth");
assert.ok(R.correct(D.byId["p02-003"],"丸木船"));
assert.ok(R.correct(D.byId["p02-006"],"竪穴式住居"));
assert.ok(R.correct(D.byId["p02-018"],"モールス"));
console.log("PASS: No.01 野焼き, No.02 ranks, choice variants, truth and spellings");

// 0.2.30: user-reviewed No.02 rank corrections.
for(const id of ["p02-002","p02-016","p02-020","p02-021","p02-022"])assert.equal(D.byId[id].importance,2);
console.log("PASS: No.02 five user-specified importance changes");

assert.equal(D.byNumber[14].questions.length,54);
assert.match(D.byId["p14-003"].context,/866年に政務の摂行/);
assert.equal(R.question(D.byId["p14-046"],"hard").type,"order");
console.log("PASS: No.14 individual questions and added recall formats");

assert.equal(D.byNumber[15].questions.length,79);
for(const id of ["p15-068","p15-069","p15-070","p15-071"])assert.ok(D.byId[id]);
assert.ok(R.correct(D.byId["p15-025"],"三蹟"));
assert.ok(R.correct(D.byId["p15-066"],"十二単"));
const old15=D.byNumber[15].questions.slice(0,67).map(q=>q.id);const res15=R.resumeSession({diff:"hard",ids:old15,index:10,right:8},D.byNumber[15],"hard");assert.deepEqual(res15.ids.slice(0,67),old15);assert.equal(res15.ids.length,79);assert.equal(res15.index,10);assert.equal(res15.right,8);
console.log("PASS: No.15 new handout questions, accepted spellings, resumed previous session");

assert.equal(D.byNumber[16].questions.length,35);
for(const id of ["p16-028","p16-029","p16-030","p16-031","p16-032","p16-033"])assert.ok(D.byId[id]);
assert.ok(R.correct(D.byId["p16-002"],"意見十二箇条"));
assert.ok(R.correct(D.byId["p16-006"],"尾張国解文"));
const old16=D.byNumber[16].questions.slice(0,27).map(q=>q.id);const res16=R.resumeSession({diff:"hard",ids:old16,index:10,right:8},D.byNumber[16],"hard");assert.deepEqual(res16.ids.slice(0,27),old16);assert.equal(res16.ids.length,35);assert.equal(res16.index,10);assert.equal(res16.right,8);
console.log("PASS: No.16 six new handout questions, accepted spellings, resumed previous session");

for(const [n,old,count] of [[17,33,45],[18,22,29],[19,26,33],[20,34,44],[21,30,34]]) {const l=D.byNumber[n];assert.equal(l.questions.length,count);const ids=l.questions.slice(0,old).map(q=>q.id);const r=R.resumeSession({diff:"hard",ids,index:10,right:8},l,"hard");assert.deepEqual(r.ids.slice(0,old),ids);assert.equal(r.ids.length,count);assert.equal(r.index,10);assert.equal(r.right,8);}
assert.ok(R.correct(D.byId["p21-002"],"千体千手観音立像"));assert.ok(R.correct(D.byId["p18-027"],"国衙領"));
console.log("PASS: five unit counts, prior active session compatibility, accepted aliases");

// 0.2.35: coverage and resumed saved sessions for No.22–26.
for(const [n,count,prior] of [[22,33,24],[23,46,35],[24,41,31],[25,47,36],[26,69,55]]){
 const l=D.byNumber[n];assert.equal(l.questions.length,count);const ids=l.questions.slice(0,prior).map(q=>q.id),saved={diff:"hard",ids,index:3,right:2};const resumed=R.resumeSession(saved,l,"hard");assert.equal(resumed.ids.length,count);assert.deepEqual(resumed.ids.slice(0,prior),ids);assert.equal(resumed.index,3);assert.equal(resumed.right,2);
}
assert.ok(R.correct(D.byId["p22-025"],"南都焼打"));assert.ok(R.correct(D.byId["p25-037"],"九条頼嗣"));
assert.match(D.byId["p22-016"].context,/東海・東山両道/);assert.match(D.byId["p26-015"].context,/1276年/);assert.match(D.byId["p26-015"].context,/1279年/);
console.log("PASS: No.22–26 counts, saved session migration");

// 0.2.36: No.27–31, preserve original IDs and active sessions.
for(const [n,prior,count] of [[27,50,62],[28,122,133],[29,37,54],[30,32,41],[31,59,70]]){
 const l=D.byNumber[n];assert.equal(l.questions.length,count);const ids=l.questions.slice(0,prior).map(q=>q.id);
 for(const diff of ["easy","normal","hard"]){const res=R.resumeSession({diff,ids,index:3,right:2},l,diff);assert.deepEqual(res.ids.slice(0,prior),ids);assert.equal(res.ids.length,count);assert.equal(res.index,3);assert.equal(res.right,2);}
}
assert.ok(R.correct(D.byId["p27-052"],"承元の法難"));
assert.ok(R.correct(D.byId["p28-065"],"天竺様"));
assert.match(D.byId["p29-008"].context,/全面的合意は成立せず/);
console.log("PASS: No.27–31 counts; compatible active sessions");

// 0.2.37: No.32–36, all original IDs retained and new IDs included in resumed sessions.
for(const [n,prior,count] of [[32,55,69],[33,36,50],[34,47,60],[35,108,128],[36,47,57]]){
 const l=D.byNumber[n];assert.equal(l.questions.length,count);const ids=l.questions.slice(0,prior).map(q=>q.id);
 for(const diff of ["easy","normal","hard"]){const x=R.resumeSession({diff,ids,index:3,right:2},l,diff);assert.deepEqual(x.ids.slice(0,prior),ids);assert.equal(x.ids.length,count);assert.equal(x.index,3);assert.equal(x.right,2);}
 for(const q of l.questions){const fixed=R.curatedChoices[q.id];assert.equal(fixed.length,3,q.id);for(const form of [q,R.question(q,"review")]){assert.deepEqual(new Set(R.choices(form,all,4)),new Set([q.answer,...fixed]),q.id);assert.ok(fixed.every(a=>!form.prompt.includes(a)),q.id+" "+form.prompt);}}
}
assert.equal(D.byId["p33-036"].answer,"実悟記拾遺");
assert.ok(!R.correct(D.byId["p33-036"],"実語記拾遺"));
assert.ok(R.correct(D.byId["p35-113"],"大和四座"));
console.log("PASS: No.32–36 317 individually reviewed questions; 24 new IDs; fixed choices and saved session compatibility");
for(const [n,prior,count] of [[37,51,65],[38,50,59],[39,43,55],[40,68,83],[41,37,51]]){
 const l=D.byNumber[n];assert.equal(l.questions.length,count);const ids=l.questions.slice(0,prior).map(q=>q.id);
 for(const diff of ["easy","normal","hard"]){const x=R.resumeSession({diff,ids,index:3,right:2},l,diff);assert.deepEqual(x.ids.slice(0,prior),ids);assert.equal(x.ids.length,count);assert.equal(x.index,3);assert.equal(x.right,2);}
 for(const q of l.questions){const fixed=R.curatedChoices[q.id];assert.equal(fixed.length,3,q.id);for(const form of [q,R.question(q,"review")]){assert.deepEqual(new Set(R.choices(form,all,4)),new Set([q.answer,...fixed]),q.id);assert.ok(fixed.every(a=>!form.prompt.includes(a)),q.id+" "+form.prompt);}}
}
assert.match(D.byId["p37-010"].context,/1498年/);
assert.match(D.byId["p39-040"].context,/有馬晴信と大村純忠/);
assert.ok(R.correct(D.byId["p37-052"],"足利義稙"));
assert.ok(R.correct(D.byId["p39-046"],"アンジロー"));
assert.ok(R.correct(D.byId["p41-042"],"フランチェスコ会"));
console.log("PASS: No.37–41 273 individually reviewed questions, 24 added IDs, fixed choices and saved sessions");
for(const [n,prior,count] of [[42,61,74],[43,40,50],[44,43,57],[45,54,68],[46,25,51]]){
 const l=D.byNumber[n];assert.equal(l.questions.length,count);const ids=l.questions.slice(0,prior).map(q=>q.id);
 for(const diff of ["easy","normal","hard"]){const x=R.resumeSession({diff,ids,index:3,right:2},l,diff);assert.deepEqual(x.ids.slice(0,prior),ids);assert.equal(x.ids.length,count);assert.equal(x.index,3);assert.equal(x.right,2);}
 for(const q of l.questions){const fixed=R.curatedChoices[q.id];assert.equal(fixed.length,3,q.id);for(const form of [q,R.question(q,"review")]){assert.deepEqual(new Set(R.choices(form,all,4)),new Set([q.answer,...fixed]),q.id);assert.ok(fixed.every(a=>!form.prompt.includes(a)),q.id+" "+form.prompt);}}
}
assert.match(D.byId["p46-009"].context,/1689年/);assert.ok(R.correct(D.byId["p45-020"],"萬福寺"));
console.log("PASS: No.42–46 259 individually reviewed questions, 36 additional IDs, stable saved sessions and fixed choices");
for(const [n,prior,count] of [[47,27,42],[48,28,42],[49,29,53],[50,25,39],[51,30,46]]){
 const l=D.byNumber[n];assert.equal(l.questions.length,count);const ids=l.questions.slice(0,prior).map(q=>q.id);
 for(const diff of ["easy","normal","hard"]){const x=R.resumeSession({diff,ids,index:3,right:2},l,diff);assert.deepEqual(x.ids.slice(0,prior),ids);assert.equal(x.ids.length,count);assert.equal(x.index,3);assert.equal(x.right,2);}
 for(const q of l.questions){const fixed=R.curatedChoices[q.id];assert.equal(fixed.length,3,q.id);for(const form of [q,R.question(q,"review")]){assert.deepEqual(new Set(R.choices(form,all,4)),new Set([q.answer,...fixed]),q.id);assert.ok(fixed.every(a=>!form.prompt.includes(a)),q.id+" "+form.prompt);}}
}
assert.deepEqual(D.lessons.filter(l=>l.era==="momoyama").map(l=>l.number),[40,41,42]);
assert.equal(new Set(D.lessons.map(l=>l.era)).size,10);
assert.match(D.byId["p48-036"].context,/疑問/);
assert.ok(R.correct(D.byId["p50-005"],"慶安の変"));
assert.ok(R.correct(D.byId["p51-022"],"正徳長崎新例"));
console.log("PASS: No.47–51 222 reviewed items, 83 new IDs, preserved saved sessions, ten eras");
for(const [n,prior,count] of [[52,45,80],[53,32,48],[54,44,113],[55,36,74],[56,36,57]]){
 const l=D.byNumber[n];assert.equal(l.questions.length,count);const ids=l.questions.slice(0,prior).map(q=>q.id);
 for(const diff of ["easy","normal","hard"]){const x=R.resumeSession({diff,ids,index:3,right:2},l,diff);assert.deepEqual(x.ids.slice(0,prior),ids);assert.equal(x.ids.length,count);assert.equal(x.index,3);assert.equal(x.right,2);}
 for(const q of l.questions){const fixed=R.curatedChoices[q.id];assert.equal(fixed.length,3,q.id);for(const form of [q,R.question(q,"review")]){assert.deepEqual(new Set(R.choices(form,all,4)),new Set([q.answer,...fixed]),q.id);assert.ok(fixed.every(a=>!form.prompt.includes(a)),q.id+" "+form.prompt);}}
}
assert.match(D.byId["p54-095"].context,/1709年/);assert.match(D.byId["p54-095"].context,/1692年/);
assert.equal(D.byId["p56-057"].answer,"中沢道二");
console.log("PASS: No.52–56 372 reviewed items, 179 new IDs, saved-session compatibility");
for(const [n,oldCount,total] of [[57,31,75],[58,27,47],[59,31,52],[60,42,93],[61,36,57]]){
 const l=D.byNumber[n];assert.equal(l.questions.length,total);
 const oldIds=l.questions.slice(0,oldCount).map(q=>q.id);const resumed=R.resumeSession({diff:"hard",ids:oldIds,index:5,right:3},l,"hard");assert.deepEqual(resumed.ids.slice(0,oldCount),oldIds);assert.equal(resumed.ids.length,total);assert.equal(resumed.index,5);assert.equal(resumed.right,3);
 for(const q of l.questions)for(const f of [q,R.question(q,"review")]){
  const fixed=R.curatedChoices[q.id];assert.equal(fixed.length,3);assert.ok(fixed.every(x=>!f.prompt.includes(x)),q.id+" leaked choice");
  assert.deepEqual(new Set(R.choices(f,all,4)),new Set([q.answer,...fixed]),q.id);
 }
}
assert.match(D.byId["p57-058"].context,/小田野直武/);
assert.match(D.byId["p58-009"].context,/古い借金/);
assert.match(D.byId["p60-036"].context,/1821年/);
assert.match(D.byId["p61-014"].context,/1855年/);
console.log("PASS: No.57–61 324 curated items including residual additions, compatible active sessions");

for(const [n,prior,total] of [[62,31,50],[63,31,67],[64,29,50],[65,42,62],[66,41,66]]){
 const l=D.byNumber[n];assert.equal(l.questions.length,total);const ids=l.questions.slice(0,prior).map(q=>q.id);
 for(const diff of ["easy","normal","hard"]){const resume=R.resumeSession({diff,ids,index:5,right:3},l,diff);assert.deepEqual(resume.ids.slice(0,prior),ids);assert.equal(resume.ids.length,total);assert.equal(resume.index,5);assert.equal(resume.right,3);}
 for(const q of l.questions)for(const form of [q,R.question(q,"review")]){
  const fixed=R.curatedChoices[q.id];assert.equal(fixed.length,3,q.id);assert.ok(fixed.every(x=>!form.prompt.includes(x)&&!R.correct(q,x)),q.id);
  assert.deepEqual(new Set(R.choices(form,all,4)),new Set([q.answer,...fixed]),q.id);
  for(const a of [q.answer,...q.aliases].filter(a=>a.length>=2))assert.ok(!form.prompt.includes(a),q.id+" answer exposed");
 }
}
assert.equal(D.byId["p62-047"].answer,"改税約書");
assert.match(D.byId["p66-029"].context,/1878年/);
assert.equal(D.byId["p65-047"].answer,"2.5％");
console.log("PASS: No.62–66 295 reviewed items, 121 new IDs; all difficulties, saved sessions and unique choices");

for(const [n,prior,total] of [[67,42,72],[68,38,55],[69,30,61],[70,27,51],[71,28,59]]){
 const l=D.byNumber[n];assert.equal(l.questions.length,total);const ids=l.questions.slice(0,prior).map(q=>q.id);
 for(const diff of ["easy","normal","hard"]){const resume=R.resumeSession({diff,ids,index:5,right:3},l,diff);assert.deepEqual(resume.ids.slice(0,prior),ids);assert.equal(resume.ids.length,total);assert.equal(resume.index,5);assert.equal(resume.right,3);}
 for(const q of l.questions)for(const form of [q,R.question(q,"review")]){
  const fixed=R.curatedChoices[q.id];assert.equal(fixed.length,3,q.id);assert.ok(fixed.every(x=>!form.prompt.includes(x)&&!R.correct(q,x)),q.id);
  assert.deepEqual(new Set(R.choices(form,all,4)),new Set([q.answer,...fixed]),q.id);
  for(const a of [q.answer,...q.aliases].filter(a=>a.length>=2))assert.ok(!form.prompt.includes(a),q.id+" answer exposed");
 }
}
console.log("PASS: No.67–71 298 reviewed items, 133 new IDs; all difficulties, prior sessions and unique choices");

for(const [n,prior,total] of [[72,38,56],[73,29,54],[74,27,35],[75,63,91],[76,58,126]]){
 const l=D.byNumber[n];assert.equal(l.questions.length,total);const ids=l.questions.slice(0,prior).map(q=>q.id);
 for(const diff of ["easy","normal","hard"]){const resume=R.resumeSession({diff,ids,index:5,right:3},l,diff);assert.deepEqual(resume.ids.slice(0,prior),ids);assert.equal(resume.ids.length,total);assert.equal(resume.index,5);assert.equal(resume.right,3);}
 for(const q of l.questions)for(const form of [q,R.question(q,"review")]){
  const fixed=R.curatedChoices[q.id];assert.equal(fixed.length,3,q.id);assert.ok(fixed.every(x=>!form.prompt.includes(x)&&!R.correct(q,x)),q.id);
  assert.deepEqual(new Set(R.choices(form,all,4)),new Set([q.answer,...fixed]),q.id);
  for(const a of [q.answer,...q.aliases].filter(a=>a.length>=2))assert.ok(!form.prompt.includes(a),q.id+" answer exposed");
 }
}
assert.match(D.byId["p74-024"].prompt,/第3条の原則/);assert.equal(D.byId["p76-117"].answer,"渡頭の夕暮");
console.log("PASS: No.72–76 362 reviewed items, 147 new IDs; all difficulties, prior sessions and unique choices");
for(const [n,prior,total] of [[77,26,49],[78,27,52],[79,35,66],[80,38,130],[81,29,56]]){
 const l=D.byNumber[n];assert.equal(l.questions.length,total);const ids=l.questions.slice(0,prior).map(q=>q.id);
 for(const diff of ["easy","normal","hard"]){const resume=R.resumeSession({diff,ids,index:5,right:3},l,diff);assert.deepEqual(resume.ids.slice(0,prior),ids);assert.equal(resume.ids.length,total);assert.equal(resume.index,5);assert.equal(resume.right,3);}
 for(const q of l.questions)for(const form of [q,R.question(q,"review")]){
  const fixed=R.curatedChoices[q.id];assert.equal(fixed.length,3,q.id);assert.ok(fixed.every(x=>!form.prompt.includes(x)&&!R.correct(q,x)),q.id);
  assert.deepEqual(new Set(R.choices(form,all,4)),new Set([q.answer,...fixed]),q.id);
  for(const a of [q.answer,...q.aliases].filter(a=>a.length>=2))assert.ok(!form.prompt.includes(a),q.id+" answer exposed");
 }
}

console.log("PASS: No.77–81 353 reviewed items, 198 new IDs; all difficulties, prior sessions and unique choices");

for(const [n,prior,total] of [[82,22,47],[83,28,56],[84,24,47],[85,34,48],[86,29,51]]){
 const l=D.byNumber[n];assert.equal(l.questions.length,total);const ids=l.questions.slice(0,prior).map(q=>q.id);
 for(const diff of ["easy","normal","hard"]){const resume=R.resumeSession({diff,ids,index:5,right:3},l,diff);assert.deepEqual(resume.ids.slice(0,prior),ids);assert.equal(resume.ids.length,total);assert.equal(resume.index,5);assert.equal(resume.right,3);}
 for(const q of l.questions)for(const form of [q,R.question(q,"review")]){
  const fixed=R.curatedChoices[q.id];assert.equal(fixed.length,3,q.id);assert.ok(fixed.every(x=>!form.prompt.includes(x)&&!R.correct(q,x)),q.id);
  assert.deepEqual(new Set(R.choices(form,all,4)),new Set([q.answer,...fixed]),q.id);
  for(const a of [q.answer,...q.aliases].filter(a=>a.length>=2))assert.ok(!form.prompt.includes(a),q.id+" answer exposed");
 }
}
console.log("PASS: No.82–86 249 reviewed items, 112 additions, prior sessions, all difficulties and unique choices");

for(const [number,count] of Object.entries({87:51,88:52,89:59,90:52,91:73})){const l=D.byNumber[number];assert.equal(l.questions.length,count);for(const q of l.questions){assert.ok(R.curatedChoices[q.id],q.id);assert.equal(R.curatedChoices[q.id].length,3,q.id);assert.ok(R.curatedChoices[q.id].every(x=>!R.correct(q,x)),q.id);}}
console.log("PASS: No.87–91 287 reviewed prompts and curated distractors");
for(const [number,oldCount] of Object.entries({87:24,88:36,89:37,90:29,91:49})){
 const l=D.byNumber[number],oldIds=l.questions.slice(0,oldCount).map(q=>q.id);
 for(const diff of ['easy','normal','hard']){
  const resumed=R.resumeSession({diff,ids:oldIds,index:3,right:2},l,diff);
  assert.deepEqual(resumed.ids.slice(0,oldCount),oldIds);
  assert.equal(resumed.ids.length,l.questions.length);
  assert.equal(resumed.index,3);assert.equal(resumed.right,2);
 }
 for(const q of l.questions)for(const v of [q,R.question(q,'review')]){
  const opts=R.choices(v,all,4);
  assert.equal(opts.filter(a=>R.correct(q,a)).length,1,q.id);
  assert.ok(opts.filter(a=>!R.correct(q,a)).every(a=>!v.prompt.includes(a)),q.id);
  assert.ok([q.answer,...q.aliases].filter(a=>a.length>=2).every(a=>!v.prompt.includes(a)),q.id);
 }
}
console.log("PASS: No.87–91 saved sessions resume with old IDs and all four-choice questions have unique, unexposed answers");

for(const [number,oldCount,newCount] of [[92,36,56],[93,33,47],[94,33,56],[95,33,53],[96,42,75]]){
 const l=D.byNumber[number],oldIds=l.questions.slice(0,oldCount).map(q=>q.id);
 assert.equal(l.questions.length,newCount);
 for(const diff of ['easy','normal','hard']){
  const resumed=R.resumeSession({diff,ids:oldIds,index:3,right:2},l,diff);
  assert.deepEqual(resumed.ids.slice(0,oldCount),oldIds);
  assert.equal(resumed.ids.length,newCount);
  assert.equal(resumed.index,3);assert.equal(resumed.right,2);
 }
 for(const q of l.questions)for(const v of [q,R.question(q,'review')]){
  const fixed=R.curatedChoices[q.id],opts=R.choices(v,all,4);
  assert.equal(fixed.length,3,q.id);
  assert.equal(opts.filter(a=>R.correct(q,a)).length,1,q.id);
  assert.ok(opts.filter(a=>!R.correct(q,a)).every(a=>!v.prompt.includes(a)),q.id);
  assert.ok([q.answer,...q.aliases].filter(a=>a.length>=2).every(a=>!v.prompt.includes(a)),q.id);
 }
}
console.log("PASS: No.92–96 287 individually reviewed questions, 110 added, prior sessions, all difficulties and unique choices");

// 0.2.51: preserve original IDs and in-progress positions; append supplemental questions.
for(const [n,oldCount,newCount] of [[1,27,33],[2,22,27],[3,49,62],[4,30,36],[5,46,60]]){
 const lesson=D.byNumber[n];assert.equal(lesson.questions.length,newCount);
 const ids=lesson.questions.slice(0,oldCount).map(q=>q.id);
 for(const diff of ["easy","normal","hard"]){
  const s=R.resumeSession({diff,ids,index:5,right:4},lesson,diff);
  assert.deepEqual(s.ids.slice(0,oldCount),ids);assert.equal(s.index,5);assert.equal(s.right,4);assert.equal(s.ids.length,newCount);assert.equal(new Set(s.ids).size,newCount);
 }
 assert.ok(lesson.questions.some(q=>R.order[q.id]));assert.ok(lesson.questions.some(q=>R.truth[q.id]));
}
console.log("PASS: No.01–05 218 second-reviewed questions, 44 appended IDs, all three difficulty sessions retain prior progress");

// 0.2.52: no accepted multi-character answer may be exposed in any cloze stem,
// including alternate spellings/aliases. Every unit now has a chronological item.
for(const q of all)for(const form of [q,R.variants[q.id]].filter(Boolean))for(const term of [q.answer,...q.aliases].filter(x=>x.length>=2))assert.ok(!form.prompt.includes(term),q.id+" exposed accepted answer: "+term);
for(const l of D.lessons)assert.ok(l.questions.some(q=>R.order[q.id]),"Missing chronology: "+l.number);
for(const [n,prior,count] of [[6,37,41],[7,47,55],[8,67,72],[9,41,46],[10,34,38],[11,73,80],[12,39,44],[13,62,69],[14,50,54],[15,71,79],[16,33,35],[17,41,45],[18,27,29],[19,30,33],[20,43,44]]){
 const l=D.byNumber[n];assert.equal(l.questions.length,count);const ids=l.questions.slice(0,prior).map(q=>q.id);
 for(const d of ["easy","normal","hard"]){const s=R.resumeSession({diff:d,ids,index:8,right:6},l,d);assert.deepEqual(s.ids.slice(0,prior),ids);assert.equal(s.ids.length,count);assert.equal(s.index,8);assert.equal(s.right,6);}
}
console.log("PASS: all accepted answers hidden in cloze prompts, chronology in all 96 units, legacy sessions No.06–20");

// 0.2.53: all prior No.21–25 sessions, supplement IDs, and choices.
for(const [n,prior,count] of [[21,30,34],[22,27,33],[23,38,46],[24,33,41],[25,39,47]]){
 const l=D.byNumber[n],ids=l.questions.slice(0,prior).map(q=>q.id);
 assert.equal(l.questions.length,count);
 for(const d of ["easy","normal","hard"]){const s=R.resumeSession({diff:d,ids,index:8,right:6},l,d);assert.deepEqual(s.ids.slice(0,prior),ids);assert.equal(s.ids.length,count);assert.equal(s.index,8);assert.equal(s.right,6);}
 for(const q of l.questions)for(const v of [q,R.variants[q.id]].filter(Boolean)){
  assert.equal(R.curatedChoices[q.id].length,3);
  const choices=R.choices({...q,...v},all,4);assert.equal(choices.length,4);
  assert.equal(choices.filter(a=>R.correct(q,a)).length,1);
  assert.ok(choices.filter(a=>!R.correct(q,a)).every(a=>!v.prompt.includes(a)),q.id);
 }
}
assert.ok(R.correct(D.byId["p23-043"],"奥州総奉行"));
assert.ok(R.correct(D.byId["p23-045"],"関東公事"));
assert.ok(R.correct(D.byId["p25-043"],"用作・正作"));
assert.match(R.truth["p24-001"].yes,/1199年.*1202年/);
assert.match(R.truth["p24-023"].yes,/自ら土佐/);
assert.match(R.truth["p25-034"].yes,/一律に適用されたものではない/);
console.log("PASS: No.21–25 201 items, 34 appended, all difficulties and compatibility");

// 0.2.54: verify prior session migration and the expanded No.26–30 decks.
for(const [n,prior,count] of [[26,63,69],[27,53,62],[28,125,133],[29,40,54],[30,35,41]]){
 const l=D.byNumber[n],ids=l.questions.slice(0,prior).map(q=>q.id);
 assert.equal(l.questions.length,count);
 for(const d of ["easy","normal","hard"]){const s=R.resumeSession({diff:d,ids,index:8,right:6},l,d);assert.deepEqual(s.ids.slice(0,prior),ids);assert.equal(s.ids.length,count);assert.equal(s.index,8);assert.equal(s.right,6);}
 for(const q of l.questions)for(const v of [q,R.variants[q.id]].filter(Boolean)){
  assert.equal(R.curatedChoices[q.id].length,3);
  const choices=R.choices({...q,...v},all,4);assert.equal(choices.length,4);
  assert.equal(choices.filter(a=>R.correct(q,a)).length,1);
  assert.ok(choices.filter(a=>!R.correct(q,a)).every(a=>!v.prompt.includes(a)),q.id);
 }
}
assert.ok(R.correct(D.byId["p26-066"],"北条実政"));
assert.ok(R.correct(D.byId["p27-060"],"天童如浄"));
assert.ok(R.correct(D.byId["p29-045"],"下赤坂城"));
assert.match(R.truth["p30-041"].yes,/1351年.*翌年/);
assert.ok(all.every(q=>["t","l","p","d","s"].includes(q.category)));
console.log("PASS: No.26–30 359 items, 43 appended, all difficulties and compatibility");

// 0.2.56: second review, including saved sessions of the immediately preceding version.
for(const [n,prior,count] of [[31,61,70],[32,61,69],[33,40,50],[34,53,60],[35,113,128]]){
 const l=D.byNumber[n],ids=l.questions.slice(0,prior).map(q=>q.id);
 assert.equal(l.questions.length,count);
 for(const d of ["easy","normal","hard"]){const s=R.resumeSession({diff:d,ids,index:8,right:6},l,d);assert.deepEqual(s.ids.slice(0,prior),ids);assert.equal(s.ids.length,count);assert.equal(s.index,8);assert.equal(s.right,6);}
 for(const q of l.questions)for(const v of [q,R.variants[q.id]].filter(Boolean)){
  assert.equal(R.curatedChoices[q.id].length,3);
  const choices=R.choices({...q,...v},all,4);assert.equal(choices.length,4);
  assert.equal(choices.filter(a=>R.correct(q,a)).length,1);
  assert.ok(choices.filter(a=>!R.correct(q,a)).every(a=>!v.prompt.includes(a)),q.id);
 }
}
assert.ok(R.correct(D.byId["p31-070"],"松前慶広"));
assert.ok(R.correct(D.byId["p32-064"],"宗設謙道"));
assert.ok(R.correct(D.byId["p35-114"],"京極道誉"));
assert.ok(R.correct(D.byId["p35-128"],"頂法寺"));
console.log("PASS: No.31–35 377 items, 49 appended, all difficulties and compatibility");
// 0.2.57: second review, including saved sessions of the immediately preceding version.
for(const [n,prior,count] of [[36,50,57],[37,56,65],[38,53,59],[39,48,55],[40,72,83]]){
 const l=D.byNumber[n],ids=l.questions.slice(0,prior).map(q=>q.id);
 assert.equal(l.questions.length,count);
 for(const d of ["easy","normal","hard"]){const s=R.resumeSession({diff:d,ids,index:8,right:6},l,d);assert.deepEqual(s.ids.slice(0,prior),ids);assert.equal(s.ids.length,count);assert.equal(s.index,8);assert.equal(s.right,6);}
 for(const q of l.questions)for(const v of [q,R.variants[q.id]].filter(Boolean)){
  assert.equal(R.curatedChoices[q.id].length,3);
  const choices=R.choices({...q,...v},all,4);assert.equal(choices.length,4);
  assert.equal(choices.filter(a=>R.correct(q,a)).length,1);
  assert.ok(choices.filter(a=>!R.correct(q,a)).every(a=>!v.prompt.includes(a)),q.id);
 }
}
assert.ok(R.correct(D.byId["p38-056"],"神谷寿貞"));
assert.ok(R.correct(D.byId["p40-077"],"三方原の戦い"));
console.log("PASS: No.36–40 319 items, 40 appended, all difficulties and compatibility");

// 0.2.58
for(const [n,prior,count] of [[41,44,51],[42,65,74],[43,44,50],[44,48,57],[45,60,68]]){
 const l=D.byNumber[n],ids=l.questions.slice(0,prior).map(q=>q.id);
 assert.equal(l.questions.length,count);
 for(const d of ["easy","normal","hard"]){const s=R.resumeSession({diff:d,ids,index:8,right:6},l,d);assert.deepEqual(s.ids.slice(0,prior),ids);assert.equal(s.ids.length,count);assert.equal(s.index,8);assert.equal(s.right,6);}
 for(const q of l.questions)for(const v of [q,R.variants[q.id]].filter(Boolean)){
  assert.equal(R.curatedChoices[q.id].length,3);
  const choices=R.choices({...q,...v},all,4);assert.equal(choices.length,4);
  assert.equal(choices.filter(a=>R.correct(q,a)).length,1);
  assert.ok(choices.filter(a=>!R.correct(q,a)).every(a=>!v.prompt.includes(a)),q.id);
 }
}
assert.ok(R.correct(D.byId["p43-046"],"真田幸村"));
assert.ok(R.correct(D.byId["p45-029"],"耶揚子"));
assert.ok(R.correct(D.byId["p45-030"],"三浦按針"));
console.log("PASS: No.41–45 300 items, 39 appended, all difficulties and compatibility");

// 0.2.59: all No.46–50 choices and active sessions.
for(const [n,prior,count] of [[46,42,51],[47,34,42],[48,36,42],[49,41,53],[50,28,39]]){
 const l=D.byNumber[n],ids=l.questions.slice(0,prior).map(q=>q.id);
 assert.equal(l.questions.length,count);
 for(const d of ["easy","normal","hard"]){const s=R.resumeSession({diff:d,ids,index:8,right:6},l,d);assert.deepEqual(s.ids.slice(0,prior),ids);assert.equal(s.ids.length,count);assert.equal(s.index,8);assert.equal(s.right,6);}
 for(const q of l.questions)for(const v of [q,R.variants[q.id]].filter(Boolean)){
  assert.equal(R.curatedChoices[q.id].length,3);
  const choices=R.choices({...q,...v},all,4);assert.equal(choices.length,4);
  assert.equal(choices.filter(a=>R.correct(q,a)).length,1);
  assert.ok(choices.filter(a=>!R.correct(q,a)).every(a=>!v.prompt.includes(a)),q.id);
 }
}
assert.ok(R.correct(D.byId["p46-044"],"オランダ通詞"));
assert.ok(R.correct(D.byId["p49-044"],"井澤弥惣兵衛"));
console.log("PASS: No.46–50 227 items, 46 appended, all difficulties and compatibility");

// 0.2.60: all five reviewed units and active-session compatibility.
for(const [n,prior,count] of [[51, 38, 46], [52, 64, 80], [53, 39, 48], [54, 101, 113], [55, 60, 74]]){
 const l=D.byNumber[n],ids=l.questions.slice(0,prior).map(q=>q.id);
 assert.equal(l.questions.length,count);
 for(const d of ["easy","normal","hard"]){const x=R.resumeSession({diff:d,ids,index:8,right:6},l,d);assert.deepEqual(x.ids.slice(0,prior),ids);assert.equal(x.ids.length,count);assert.equal(x.index,8);assert.equal(x.right,6);}
 for(const q of l.questions)for(const v of [q,R.variants[q.id]].filter(Boolean)){const fixed=R.curatedChoices[q.id];assert.equal(fixed.length,3,q.id);const opts=R.choices({...q,...v},all,4);assert.deepEqual(new Set(opts),new Set([q.answer,...fixed]),q.id);assert.equal(opts.filter(a=>R.correct(q,a)).length,1);assert.ok(fixed.every(a=>!v.prompt.includes(a)),q.id);}
}
assert.ok(R.correct(D.byId["p52-054"],"伊万里焼"));
console.log("PASS: No.51–55 361 items, 59 appended, all difficulties and compatibility");
