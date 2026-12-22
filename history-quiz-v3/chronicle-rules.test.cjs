"use strict";
const assert=require("node:assert/strict");
const D=require("./chronicle-lessons.js"),R=require("./chronicle-rules.js"),P=require("./chronicle-progress.js"),C=require("./chronicle-catalog.js");
assert.equal(D.lessons.length,96);assert.equal(C.slots.length,96);assert.equal(C.slots.filter(s=>s.state==="draft").length,96);
const all=D.lessons.flatMap(l=>l.questions);assert.equal(all.length,3806);assert.equal(Object.keys(D.byId).length,all.length);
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
assert.equal(Object.keys(R.variants).length,462);
for(const [id,v] of Object.entries(R.variants)){assert.ok(D.byId[id]);assert.ok(v.prompt.includes("（　　）"));assert.equal(v.distractors.length,3);assert.ok(v.distractors.every(a=>!R.correct(D.byId[id],a)))}
const l=D.lessons[0],oldIds=l.questions.slice(0,16).map(q=>q.id);
const resumed=R.resumeSession({diff:"easy",ids:oldIds,index:5,right:3},l,"easy");
assert.deepEqual(resumed.ids.slice(0,16),oldIds);assert.equal(resumed.index,5);assert.equal(resumed.right,3);assert.equal(new Set(resumed.ids).size,27);
assert.deepEqual(R.resumeSession(resumed,l,"easy"),resumed);
assert.equal(R.resumeSession({diff:"easy",ids:[oldIds[0],oldIds[0]],index:1,right:1},l,"easy").index,0);
assert.ok(R.passed(8,10));assert.ok(!R.passed(7,10));
assert.equal(Object.keys(R.truth).length,196);
assert.equal(Object.keys(R.order).length,85);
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
console.log("PASS: 96 lessons, 3806 prompts, 196 true/false, 85 order, all difficulties, 462 alternate prompts, stars, storage migration, review");


for(const q of all)if(q.answer.length>=2){assert.ok(!q.prompt.includes(q.answer),q.id+' exact answer exposed');if(R.variants[q.id])assert.ok(!R.variants[q.id].prompt.includes(q.answer),q.id+' alternate exact answer exposed');}
assert.ok(R.correct(D.byId['p75-018'],'平民的欧化主義'));
for(const [id,answers] of Object.entries({'p74-022':['15人','10人','20人','30人'],'p74-023':['12歳','10歳','14歳','16歳'],'p74-024':['12時間','8時間','10時間','14時間']})){
 assert.deepEqual(R.choices(D.byId[id],all,4).sort(),answers.sort());
}
console.log('PASS: stand-alone prompts and consistent units for 工場法 distractors');
