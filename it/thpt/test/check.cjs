/* Run: node it/thpt/test/check.cjs */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=__dirname,root=path.resolve(dir,'../../..');
const data=JSON.parse(fs.readFileSync(path.join(dir,'exams.json'),'utf8'));
const context={window:{}};vm.runInNewContext(fs.readFileSync(path.join(dir,'exams.js'),'utf8'),context);
assert.equal(JSON.stringify(context.window.TEST_DATA),JSON.stringify(data));
assert.equal(data.selectorLabel,'Đề thi');
assert.deepEqual(data.exams.map(e=>e.title),['2026: Chính thức','2026: Hà Nội','2026: An Giang','2025: Chính thức','2025: Tham khảo']);
const ids=new Set();
const published={
 '2025-chinh-thuc':{mc:'DCADDCCBABDADABCAAADDCBB',tf:['FTFT','FTFT','TFTF','FFTT','TTFF','TFFT']},
 '2025-tham-khao':{mc:'DBCADABBCAAAABBBCCBABBAA',tf:['TTFF','TTFT','TTFF','FTFT','TFTF','TTFT']},
 '2026-ha-noi':{mc:'DCDBCDDACDABBCABADBDBDDC',tf:['TFTT','TTFF','TFFT','TTFF','TFTF','TTFF']}
};
for(const exam of data.exams){
 assert(fs.existsSync(path.resolve(dir,exam.source)),`${exam.id}: missing PDF`);
 assert.equal(exam.questions.length,30);assert.equal(exam.preserveOrder,true);assert.equal(exam.mixedExercises,false);
 assert.equal(exam.questions.filter(q=>q.type==='mcq').length,24);
 assert.equal(exam.questions.filter(q=>q.type==='truefalse').length,6);
 const numbers=new Set();
 for(const q of exam.questions){
  assert(!ids.has(q.id),`duplicate ${q.id}`);ids.add(q.id);assert(!numbers.has(q.sourceNumber));numbers.add(q.sourceNumber);
  assert(q.html&&Number.isFinite(q.difficulty));assert(!/<script|<iframe|<object|<embed/i.test(q.html));
  for(const match of q.html.matchAll(/src="([^"]+)"/g))assert(fs.existsSync(path.resolve(dir,match[1])),`${q.id}: missing image`);
  if(q.type==='mcq'){
   assert.equal(q.options.length,4);assert.equal(q.optionsHtml.length,4);assert(q.options.every(Boolean));
   assert(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4);
   assert(!q.acceptedAnswers||q.acceptedAnswers.every(a=>Number.isInteger(a)&&a>=0&&a<4));
   if(published[exam.id])assert.equal('ABCD'[q.answer],published[exam.id].mc[Number(q.sourceNumber.split('.')[1])-1],q.id);
  }else{
   assert.equal(q.statements.length,4);assert(q.statements.every(s=>s.html&&typeof s.answer==='boolean'));
   if(published[exam.id])assert.equal(q.statements.map(s=>s.answer?'T':'F').join(''),published[exam.id].tf[Number(q.sourceNumber.split('.')[1])-1],q.id);
  }
 }
 for(let n=1;n<=24;n++)assert(numbers.has(`I.${n}`));for(let n=1;n<=6;n++)assert(numbers.has(`II.${n}`));
}
const source=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const scripts=s=>[...s.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>!m[1].includes('src=')).map(m=>m[2]);
// The exam data and paths vary; the approved template engine remains byte-identical.
const template=fs.readFileSync(path.join(root,'shared/test/example.html'),'utf8');
const normalize=s=>s.replace("DATA[partIndex].preserveOrder?[...ids].sort((a,b)=>a-b):",'').replace("DATA[partIndex].preserveOrder?id:",'').replace("DATA[partIndex].preserveOrder?'':",'');
assert.deepEqual(scripts(source).map(normalize),scripts(template).map(s=>s.replace("document.querySelector('.page-title').textContent=window.TEST_DATA.title;\n",'')));
for(const script of scripts(source))new vm.Script(script);
for(const m of source.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="([^"]+)"/g))assert(fs.existsSync(path.resolve(dir,m[1].split('?')[0])));
assert(fs.readFileSync(path.join(root,'it/index.html'),'utf8').includes('src="thpt/test/exams.js"'));
const itPage=fs.readFileSync(path.join(root,'it/index.html'),'utf8');assert(!/<iframe\b/i.test(itPage));assert.equal((itPage.match(/id="quiz"/g)||[]).length,1);assert(!itPage.includes('thptTestFrame'));
const itEngine=fs.readFileSync(path.join(root,'it/quiz.js'),'utf8');new vm.Script(itEngine);assert(itEngine.includes('legacy.tests?.[activeExam]'));assert(!itEngine.includes('contentDocument'));
console.log('PASS: 5 exams, 150 stable IDs, 120 MCQs, 120 true/false statements, all source numbers, 3 published answer keys, local assets, mirrored JSON/JS, and shared template engine with original-question ordering.');
