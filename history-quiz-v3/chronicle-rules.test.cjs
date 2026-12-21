"use strict";
const assert=require("node:assert/strict");
const D=require("./chronicle-lessons.js"),R=require("./chronicle-rules.js"),P=require("./chronicle-progress.js"),C=require("./chronicle-catalog.js");
assert.equal(D.lessons.length,20);assert.equal(C.slots.length,96);assert.equal(C.slots.filter(s=>s.state==="draft").length,20);
const all=D.lessons.flatMap(l=>l.questions);assert.equal(all.length,532);assert.equal(Object.keys(D.byId).length,all.length);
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
assert.equal(Object.keys(R.variants).length,48);
for(const [id,v] of Object.entries(R.variants)){assert.ok(D.byId[id]);assert.ok(v.prompt.includes("（　　）"));assert.equal(v.distractors.length,3);assert.ok(v.distractors.every(a=>!R.correct(D.byId[id],a)))}
const l=D.lessons[0],oldIds=l.questions.slice(0,16).map(q=>q.id);
const resumed=R.resumeSession({diff:"easy",ids:oldIds,index:5,right:3},l,"easy");
assert.deepEqual(resumed.ids.slice(0,16),oldIds);assert.equal(resumed.index,5);assert.equal(resumed.right,3);assert.equal(new Set(resumed.ids).size,27);
assert.deepEqual(R.resumeSession(resumed,l,"easy"),resumed);
assert.equal(R.resumeSession({diff:"easy",ids:[oldIds[0],oldIds[0]],index:1,right:1},l,"easy").index,0);
assert.ok(R.passed(8,10));assert.ok(!R.passed(7,10));
console.log("PASS: 20 lessons, 532 prompts, all difficulties, 48 alternate prompts, stars, storage migration, review");
