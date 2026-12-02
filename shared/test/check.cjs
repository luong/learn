/* No dependencies: run from any directory with Node. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
for(const file of ['math/index.html','math/mt11/index.html','python/test.html','it/index.html','en/thpt/test1.html','en/thpt/test2.html','shared/test/example.html']){
 const source=fs.readFileSync(path.join(root,file),'utf8');
 for(const tag of source.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="([^"]+)"[^>]*>/g)){
  if(/^(?:https?:|#)/.test(tag[1]))continue;assert(fs.existsSync(path.resolve(root,path.dirname(file),tag[1].split('?')[0])),`${file}: missing ${tag[1]}`);
 }
 for(const script of source.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g))if(!/type="application\/json"|src=/.test(script[1]||''))new vm.Script(script[2],{filename:file});
}
for(const name of ['core.js','template.js','legacy-ui.js','example.js'])new vm.Script(fs.readFileSync(path.join(__dirname,name),'utf8'),{filename:name});
const sandbox={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'core.js'),'utf8'),sandbox);const core=sandbox.window.TestCore;
assert.equal(core.number('3,5'),3.5);assert.equal(core.number('7/2'),3.5);assert(Number.isNaN(core.number('1/0')));assert(Number.isNaN(core.number('alert(1)')));
const values=[{id:1,d:3},{id:2,d:1},{id:3,d:2}];assert.deepEqual(Array.from(core.ordered(values,q=>q.d),q=>q.id),[2,3,1]);
const data=JSON.parse(fs.readFileSync(path.join(root,'math/mt11/exams.json'),'utf8'));const js={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'math/mt11/exams.js'),'utf8'),js);assert.equal(JSON.stringify(js.window.MIDTERM_DATA),JSON.stringify(data));
for(const e of data.exams){assert.equal(e.questions.length,({'104':22,'204':22,'cva-0114':23,'lhp-ntmk':23,'marie-dhsp':33,'mdc-vanhanh':34,'ltt-ltv':33,'reference-1':25,'reference-2':25,'reference-3':25,'reference-4':25,'reference-5':25,'reference-6':25,'reference-7':25})[e.id]);assert.equal(new Set(e.questions.map(q=>q.id)).size,e.questions.length);for(const q of e.questions){assert(Number.isFinite(q.difficulty));if(q.type==='mcq')assert(q.answer>=0&&q.answer<q.options.length);if(q.type==='truefalse')assert(q.statements.every(s=>typeof s.answer==='boolean'));}}
console.log('PASS: all quiz links, embedded JS syntax, shared JS, numeric boundaries, difficulty order, question IDs/answers and mirrored data');
// Counter behavior depends on the selected answer, not how many times it was clicked.
const button=()=>({listeners:{},addEventListener(name,fn){this.listeners[name]=fn;},click(){this.listeners.click();}});
const right=button(),wrong=button();let selected=false,index=0;
sandbox.window.bindTestCounters({right,wrong,available:()=>index<3,isCorrect:()=>selected,show:()=>{selected=true;},advance:()=>{index++;selected=false;},previous:()=>{index=Math.max(0,index-1);selected=false;}});
right.click();assert.equal(index,0);assert.equal(selected,true);right.click();assert.equal(index,1);assert.equal(selected,false);
selected=true;right.click();assert.equal(index,2);assert.equal(selected,false);wrong.click();assert.equal(index,1);
console.log('PASS: answer reveal, selected-correct advance, blank next question and previous counter navigation');
const mixed=[{id:'short',type:'short',d:1},{id:'tf',type:'truefalse',d:1},{id:'hard',type:'mcq',d:5},{id:'easy',type:'mcq',d:1}];
assert.deepEqual(Array.from(core.ordered(mixed,q=>q.d,q=>q.type),q=>q.id),['easy','hard','tf','short']);
const restored=core.reorderProgress(mixed,1,q=>q.d,q=>q.type);assert.equal(restored.order[restored.position].id,'easy');
console.log('PASS: section order takes priority over difficulty; saved progress retains pending questions');
