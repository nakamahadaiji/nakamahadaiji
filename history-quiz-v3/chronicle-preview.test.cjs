"use strict";
const assert=require("node:assert/strict"),D=require("./chronicle-lessons.js");
let slots=0;
for(const lesson of D.lessons.filter(l=>l.number<=20)){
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
assert.equal(slots,822);
assert.deepEqual(D.byNumber[13].previewGroups["p13-027"],["p13-027","p13-062"]);
const vegetation=D.byNumber[1].sections.find(s=>s.title.includes("温暖化")).paragraphs[0];
assert.ok(vegetation.some(p=>p.id==="p01-023")&&vegetation.some(p=>p.id==="p01-024"));
console.log("PASS: initial cloze, aliases, topical placement, 823 IDs / 822 preview blanks");
