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
