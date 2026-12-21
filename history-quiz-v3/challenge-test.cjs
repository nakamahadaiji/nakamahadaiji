const assert=require('node:assert/strict'),C=require('./challenge-data.js');
const questions=Array.from({length:10},(_,i)=>({question:"動作確認 "+i,choices:["正解"+i,"誤答A"+i,"誤答B"+i,"誤答C"+i],correct:0,explanation:"説明"}));
const base={id:"test",teacher:"試験",title:"テスト",revision:1,enabled:true,questions};
const v=C.validate(base);assert(v.ok);assert.equal(C.teacherName("試験先生"),"試験先生");assert.equal(C.teacherName("試験"),"試験先生");
assert.equal(C.catalog({version:1,challenges:[base,base]}).invalid.length,1);
assert.throws(()=>C.catalog({challenges:[]}));
assert.equal(C.validate({...base,questions:[{question:"x",choices:["a","a"],correct:0}]}).ok,false);
assert.equal(C.validate({...base,questions:[{question:"x",choices:["a","b"],correct:2}]}).ok,false);
assert.equal(C.validate({...base,questions:[{question:"x",choices:["a","","b"],correct:2}]}).deck.questions[0].correct,1);
assert.equal(C.validate({...base,questions:[]}).ok,false);
const rounds=new Set(),positions=new Set();
for(let n=0;n<100;n++){const r=C.round(v.deck);assert.equal(new Set(r.map(x=>x.question)).size,10);for(const q of r){const original=base.questions.find(x=>x.question===q.question),correct=q.options.filter(x=>x.correct);assert.equal(correct.length,1);assert.equal(correct[0].value,original.choices[original.correct]);positions.add(q.options.findIndex(x=>x.correct))}rounds.add(r.map(x=>x.question).join())}
assert(rounds.size>1);assert.equal(positions.size,4);
assert(C.grade(Array.from({length:8},()=>({correct:true})),10).clear);assert(!C.grade(Array.from({length:7},()=>({correct:true})),10).clear);assert(C.grade(Array.from({length:10},()=>({correct:true})),10).perfect);
assert.equal(C.fromTSV("問題文\t正解\t誤答1\t誤答2\t誤答3\t解説\nQ\tA\tB\tC\tD\tE")[0].explanation,"E");assert.throws(()=>C.fromTSV("Q\tA"));assert.equal(C.esc('<img onerror="x">'),'&lt;img onerror=&quot;x&quot;&gt;');
console.log('PASS teacher challenge: validation, 100 randomized rounds, correct-index mapping, grade, TSV, escaping, duplicate-ID filtering.');
const mixed={...base,questions:[
 {type:'choice',question:'6択',choices:['A','B','C','D','E','F'],correct:4,explanation:''},
 {type:'passage',question:'史料の設問',passage:'文章\n資料',choices:['甲','乙','丙'],correct:1,explanation:''},
 {type:'order',question:'時系列',choices:['1','2','3','4'],explanation:''},
 {type:'truefalse',question:'正誤',correct:1,explanation:''}
]};
const validated=C.validate(mixed);assert(validated.ok);
for(let i=0;i<100;i++){
 const round=C.round(validated.deck);
 for(const r of round){
  const q=validated.deck.questions.find(x=>x.question===r.question);
  assert(C.matchRound(q,r));const t=C.typeOf(r);
  if(t==='order'){assert(!r.options.every((o,i)=>o.rank===i));const ids=r.options.map((o,i)=>({rank:o.rank,i})).sort((a,b)=>a.rank-b.rank).map(o=>o.i);assert(C.answer(r,ids).correct);assert(!C.answer(r,ids.slice().reverse()).correct);assert.equal(C.answer(r,[0,0,1,2]),null);assert.equal(C.answer(r,ids.slice(1)),null);assert.equal(C.correctText(r),'1 → 2 → 3 → 4');assert(!C.matchRound(q,{...r,options:r.options.map(o=>({...o,rank:0}))}));}
  else {const id=r.options.findIndex(o=>o.correct);assert(C.answer(r,id).correct);assert(!C.answer(r,(id+1)%r.options.length).correct);if(t==='truefalse')assert.equal(r.options[0].value,'正しい');}
 }
}
for(const bad of [{type:'passage',question:'Q',passage:'',choices:['A','B'],correct:0},{type:'truefalse',question:'Q',correct:2},{type:'order',question:'Q',choices:['A','A']},{type:'choice',question:'Q',choices:['A','','B'],correct:0,choiceCount:3},{type:'bogus',question:'Q',choices:['A','B'],correct:0}])assert(!C.validate({...base,questions:[bad]}).ok);
const rows=C.fromTSV('6択\tQ\tA\tB\tC\tD\tE\tF\t解説\n文章3択\t本文\tQ\tA\tB\tC\n並び替え3\tQ\tA\tB\tC\t解説\n正誤\tQ\t×\t解説');assert.equal(rows.length,4);assert(C.validate({...base,questions:rows}).ok);assert.equal(rows[3].correct,1);assert.equal(rows[2].explanation,'解説');
console.log('PASS mixed formats, up to 6 choices, passage, order permutation and grading, true/false, mixed TSV, invalid format rejection, legacy compatibility');
const grouped={...base,groups:[{id:"group-a",passage:"共通本文"},{id:"group-b",passage:""}],questions:[questions[0],{...questions[1],groupId:"group-a"},{type:"truefalse",question:"正誤の小問",correct:1,groupId:"group-a"},{type:"order",question:"並び替えの小問",choices:["甲","乙","丙"],groupId:"group-a"},questions[2],{...questions[3],groupId:"group-b"}]};
const g=C.validate(grouped);assert(g.ok,JSON.stringify(g.errors));assert.deepEqual(C.validate(g.deck).deck,g.deck);
for(let i=0;i<100;i++){const r=C.round(g.deck);assert(C.validGroupRound(r));const a=r.filter(q=>q.groupId==="group-a");assert.equal(a.length,3);assert.deepEqual(a.map(q=>q.groupIndex),[1,2,3]);assert(a.every(q=>q.commonPassage==="共通本文"&&q.groupTotal===3));const first=r.findIndex(q=>q.groupId==="group-a");assert.equal(r[first+2].groupIndex,3);assert(r.every(q=>C.sourceQuestions(g.deck).some(x=>C.matchRound(x,q))));assert(!C.validGroupRound([...r.slice(0,first),r[first+1],r[first],...r.slice(first+2)]))}
assert(!C.validate({...grouped,groups:[]}).ok);
assert(!C.validate({...grouped,questions:[grouped.questions[1],questions[0],grouped.questions[2],grouped.questions[5]]}).ok);
assert(!C.validate({...grouped,groups:[...grouped.groups,{id:"unused",passage:""}]}).ok);
console.log("PASS grouped questions: shared passage, contiguous fixed subquestion order, randomized blocks, count and group validation, legacy compatibility");
const exam=C.validate({...base,groups:[{id:"one",passage:"長文"}],questions:[{...questions[0],groupId:"one"},{...questions[1],groupId:"one"}]});
assert(exam.ok);assert(C.isExam(exam.deck));assert(!C.isExam(g.deck));assert(!C.isExam({...exam.deck,groups:[{id:"one",passage:""}]}));
for(let i=0;i<100;i++)assert.deepEqual(C.round(exam.deck).map(q=>q.groupIndex),[1,2]);
console.log("PASS single-passage exam recognition, fixed small-question sequence and ordinary challenge compatibility.");
const imgPath="challenge-images/example-123.png";
const inline="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNgYAAAAAMAASsJTYQAAAAASUVORK5CYII=";
assert(C.isImage(imgPath));assert(C.isInlineImage(inline));assert.equal(C.imageSource(imgPath,"../history-quiz-v3/"),"../history-quiz-v3/"+imgPath);assert.equal(C.imageSource(inline,"x"),inline);
for(const bad of ["javascript:alert(1)","https://example.com/test.jpg","../test.png","challenge-images/../../a.png","challenge-images/test.svg","data:image/svg+xml;base64,AAAA","data:image/png;base64,<>","data:image/png;base64,"+"A".repeat(C.MAX_IMAGE)])assert(!C.isImage(bad));
const illustrated=C.validate({...exam.deck,groups:[{id:"one",passage:"",image:imgPath}],questions:exam.deck.questions.map((q,i)=>({...q,...(i===0?{image:inline}:{})}))});
assert(illustrated.ok);assert(C.isExam(illustrated.deck));assert.equal(illustrated.deck.groups[0].image,imgPath);assert.equal(illustrated.deck.questions[0].image,inline);assert.equal(C.inlineImageSize(illustrated.deck),inline.length);
const ir=C.round(illustrated.deck);assert(ir.every(q=>q.commonImage===imgPath));assert.equal(ir[0].image,inline);assert(C.matchRound(C.sourceQuestions(illustrated.deck)[0],ir[0]));assert(!C.matchRound(C.sourceQuestions(illustrated.deck)[0],{...ir[0],image:"challenge-images/other.png"}));assert(!C.matchRound(C.sourceQuestions(illustrated.deck)[0],{...ir[0],commonImage:"challenge-images/other.png"}));
assert(!C.validate({...exam.deck,questions:[{...exam.deck.questions[0],image:"data:image/svg+xml;base64,AAAA"},exam.deck.questions[1]]}).ok);
console.log("PASS uploaded images, published relative assets, image-only exam, safe URL validation, image references and restore checks.");
