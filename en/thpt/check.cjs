'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const context={window:{}};
for(const filename of ['exams.js','answer-keys.js'])vm.runInNewContext(fs.readFileSync(path.join(__dirname,filename),'utf8'),context,{filename});
const exams=context.window.ENGLISH_EXAMS,keys=context.window.ENGLISH_ANSWER_KEYS;
const examIds=exams.map(exam=>exam.id),questionIds=new Set();
assert.equal(new Set(examIds).size,examIds.length,'Duplicate exam ID');
assert.deepEqual(Object.keys(keys).sort(),[...examIds].sort(),'Every exam must have its own answer key');
let total=0;
for(const exam of exams){
 const questions=exam.blocks.filter(block=>block.type==='question'),key=keys[exam.id];
 assert.equal(questions.length,exam.count,`${exam.id}: question count`);
 assert.equal(key.answers.length,questions.length,`${exam.id}: missing or excess answers`);
 assert(['source','editorial'].includes(key.basis),`${exam.id}: answer provenance`);
 assert(key.source.trim(),`${exam.id}: source description`);
 for(const [index,question] of questions.entries()){
  assert.equal(question.number,index+1,`${exam.id}: original question order`);
  assert(!questionIds.has(question.id),`Duplicate question ID: ${question.id}`);questionIds.add(question.id);
  assert.deepEqual(Object.keys(question.options),['A','B','C','D'],`${question.id}: option order`);
  assert(Object.values(question.options).every(text=>typeof text==='string'&&text.trim()),`${question.id}: empty option`);
  assert(/^[ABCD]$/.test(key.answers[index]),`${question.id}: invalid answer`);
 }
 for(const [number,accepted] of Object.entries(key.acceptedAnswers||{})){
  assert(/^[1-9]\d*$/.test(number)&&Number(number)<=exam.count,`${exam.id}: invalid alternative question`);
  assert(accepted.length>1&&new Set(accepted).size===accepted.length,`${exam.id} Q${number}: alternatives`);
  assert(accepted.every(letter=>/^[ABCD]$/.test(letter))&&accepted.includes(key.answers[number-1]),`${exam.id} Q${number}: alternative letters`);
  assert(key.notes?.[number]?.trim(),`${exam.id} Q${number}: explain source ambiguity`);
 }
 for(const [number,note] of Object.entries(key.notes||{}))assert(Number(number)>=1&&Number(number)<=exam.count&&note.trim(),`${exam.id}: invalid answer note`);
 total+=questions.length;
}
console.log(`PASS: ${exams.length} exams / ${total} questions have complete answer keys, valid letters, unique IDs and documented alternatives.`);
