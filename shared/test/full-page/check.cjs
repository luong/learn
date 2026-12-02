'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const here=__dirname;
new vm.Script(fs.readFileSync(path.join(here,'full-page.js'),'utf8'));
let config;
const context={window:{},FullPageTest:{mount(value){config=value}}};
vm.runInNewContext(fs.readFileSync(path.join(here,'example.js'),'utf8'),context);
assert.equal(config.exams.length,2);
for(const exam of config.exams){
 const questions=exam.blocks.filter(b=>b.type==='question'),key=config.answerKeys[exam.id];
 assert.equal(questions.length,exam.count);assert.equal(key.answers.length,exam.count);
 assert.equal(new Set(questions.map(q=>q.id)).size,exam.count);
 questions.forEach((q,i)=>{
  assert.equal(q.number,i+1);
  const answer=key.answers[i];
  if(q.kind==='truefalse'){assert.equal(answer.length,q.statements.length);assert(answer.every(v=>typeof v==='boolean'));}
  else if(q.kind==='short')assert.equal(answer.length,q.fields?.length||1);
  else assert(Object.hasOwn(q.options,answer));
 });
}
for(const html of [path.join(here,'example.html'),path.join(here,'../../../en/thpt/index.html')]){
 const text=fs.readFileSync(html,'utf8');
 for(const match of text.matchAll(/(?:src|href)="([^"#]+)"/g))assert(fs.existsSync(path.resolve(path.dirname(html),match[1])),`${html}: missing ${match[1]}`);
}
console.log('PASS: shared engine syntax, Math/IT demo data, answer coverage, IDs and entry asset paths.');
