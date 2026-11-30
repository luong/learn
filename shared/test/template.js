'use strict';
window.QuizTemplate = Object.freeze({mount(config) {
 if(!config.storageKey||!config.data?.exams?.length)throw new Error('Template requires storageKey and nonempty exams');
 const testIds=new Set();
 for(const test of config.data.exams){
  if(!test.id||testIds.has(test.id)||!Array.isArray(test.questions)||!test.questions.length)throw new Error('Invalid or duplicate test');testIds.add(test.id);
  const ids=new Set();for(const q of test.questions){
   if(!q.id||ids.has(q.id)||!Number.isFinite(q.difficulty)||typeof q.html!=='string')throw new Error('Invalid question: '+q.id);ids.add(q.id);
   if(!['mcq','truefalse','short','essay'].includes(q.type))throw new Error('Unsupported question type');
   if(q.type==='mcq'&&(!Array.isArray(q.options)||!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length))throw new Error('Invalid answer');
   if(q.type==='truefalse'&&(!q.statements?.length||q.statements.some(t=>typeof t.answer!=='boolean')))throw new Error('Invalid true/false answer');
   if(q.type==='short'&&!Number.isFinite(q.answerValue))throw new Error('Invalid numeric answer');
  }
 }
 const host=typeof config.root==='string'?document.querySelector(config.root):config.root;
 if(!host||host.dataset.testMounted)throw new Error('QuizTemplate requires one unused root');
 host.dataset.testMounted='true';
 host.innerHTML="<main class=\"wrap test-layout\">\n<div class=\"topic-picker\"><label for=\"school\">Đề Thi</label><select id=\"school\"><option value=\"104\"></option><option value=\"204\"></option></select><span class=\"page-title\"></span></div>\n<section data-test-ui class=\"card\" id=\"quiz\" aria-label=\"Làm bài thực hành\">\n<div class=\"top\"><div class=\"stats\"><div class=\"stat\"><span class=\"label\">Câu hiện tại</span><span class=\"value\" id=\"position\"></span></div><button type=\"button\" class=\"stat good stat-button\" id=\"showCorrect\"><span class=\"label\">Số câu đúng</span><span class=\"value\" id=\"right\">0</span></button><button type=\"button\" class=\"stat bad stat-button\" id=\"showWrong\"><span class=\"label\">Số câu sai</span><span class=\"value\" id=\"wrong\">0</span></button></div></div>\n<div id=\"work\" class=\"area\"><div id=\"question\" class=\"question\"></div><form id=\"answerForm\"><div id=\"answers\" class=\"options\"></div><div id=\"feedback\" class=\"feedback\" role=\"status\" aria-live=\"polite\"></div><div class=\"actions\"><button id=\"check\" class=\"action primary\" type=\"submit\">Kiểm tra</button><button id=\"next\" class=\"action primary\" type=\"button\" hidden>Next</button></div></form><div id=\"self\" class=\"actions\" hidden><button id=\"selfCorrect\" class=\"action primary\" type=\"button\">Đã làm đúng</button><button id=\"selfWrong\" type=\"button\" class=\"action secondary\">Cần ôn lại</button></div><details id=\"solutionBox\" hidden><summary>Lời giải tham khảo</summary><div id=\"solution\"></div></details></div>\n<div id=\"finish\" class=\"finish\" hidden><h2>Đã hoàn thành</h2><p id=\"summary\"></p><button id=\"retry\" class=\"action primary\" type=\"button\">Làm lại câu sai</button></div>\n</section>\n<button id=\"reset\" type=\"button\" class=\"action\">Làm lại</button>\n</main>";
 document.title=config.title||config.data.title;
 host.querySelector('.page-title').textContent=config.title||config.data.title;
 host.querySelector('label[for="school"]').textContent=config.selectorLabel||'Đề Thi';
 host.querySelector('#school').replaceChildren(...config.data.exams.map(e=>{const option=document.createElement('option');option.value=e.id;option.textContent=e.title;return option;}));

 const sourceData=config.data, data={...sourceData,exams:sourceData.exams.map(e=>({...e,questions:e.questions.map(q=>({...q,code:e.code}))}))}, $=id=>document.getElementById(id), key=config.storageKey;
 const shuffle=a=>TestCore.shuffle(a,true);
 const sorted=(exam,ids)=>TestCore.ordered(ids,id=>exam.questions.find(q=>q.id===id).difficulty,id=>exam.questions.find(q=>q.id===id).type);
 const signature=exam=>JSON.stringify(exam.questions);
 const fresh=exam=>({signature:signature(exam),order:sorted(exam,exam.questions.map(q=>q.id)),position:0,attempts:{},results:{},review:false});
 let state;try{state=JSON.parse(localStorage.getItem(key));}catch{}
 if(!state||!state.exams)state={active:data.exams[0].id,exams:{}};
 for(const e of data.exams){
  const old=state.exams[e.id],combined=state.exams.all;
  if(combined||(old&&old.signature!==signature(e))){
   const restored=fresh(e),previous=combined||old;
   for(const q of e.questions){if(previous.attempts?.[q.id])restored.attempts[q.id]=previous.attempts[q.id];if(typeof previous.results?.[q.id]==='boolean')restored.results[q.id]=previous.results[q.id];}
   const done=restored.order.filter(id=>restored.attempts[id]?.phase==='locked');
   restored.order=[...done,...restored.order.filter(id=>!done.includes(id))];restored.position=done.length;state.exams[e.id]=restored;
  }
  const s=state.exams[e.id];if(!s||s.signature!==signature(e)||!Array.isArray(s.order)||s.order.some(id=>!e.questions.some(q=>q.id===id))||!Number.isInteger(s.position)||s.position<0||s.position>s.order.length||!s.attempts||!s.results)state.exams[e.id]=fresh(e);
 }
 for(const e of data.exams){const s=state.exams[e.id],grouped=TestCore.reorderProgress(s.order,s.position,id=>e.questions.find(q=>q.id===id).difficulty,id=>e.questions.find(q=>q.id===id).type);s.order=grouped.order;s.position=grouped.position;}
 delete state.exams.all;
 if(!data.exams.some(e=>e.id===state.active))state.active=data.exams[0].id;
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));}catch{}};
 const exam=()=>data.exams.find(e=>e.id===state.active), session=()=>state.exams[state.active];
 const question=()=>exam().questions.find(q=>q.id===session().order[session().position]);
 const attempt=q=>session().attempts[q.id]||(session().attempts[q.id]={options:q.options?shuffle(q.options.map((_,i)=>i)):[],choice:null,statements:[],text:'',phase:'answer'});
 let moveTimer=null;
 const stopAuto=()=>{clearTimeout(moveTimer);moveTimer=null;};
 const counts=()=>Object.values(session().results).reduce((a,v)=>(a[v?'right':'wrong']++,a),{right:0,wrong:0});
 function finishAnswer(correct){
  const q=question(),a=attempt(q);a.phase='locked';a.correct=correct;session().results[q.id]=correct;save();render();
  if(correct&&q.type!=='essay'){
   $('next').hidden=true;$('feedback').textContent='Đúng! Đang chuyển sang câu tiếp theo…';
   moveTimer=setTimeout(()=>navigate(1),q.type==='truefalse'?1800:850);
  }
 }
 function navigate(delta){
  stopAuto();const s=session();if(delta<0&&s.position<=0)return;
  s.position+=delta;
  const q=question();if(q&&delta>0)delete s.attempts[q.id];
  save();render();
 }
 const numberValue=TestCore.number;
 function updateCheck(){const q=question();if(!q)return;const a=attempt(q);$('check').disabled=a.phase!=='answer'||(q.type==='mcq'?a.choice===null:q.type==='truefalse'?q.statements.some((_,i)=>typeof a.statements[i]!=='boolean'):q.type==='short'?!a.text.trim():false);}
 function render(){
  stopAuto();
  const e=exam(),s=session(),q=question(),c=counts();
  $('school').value=state.active;
  $('right').textContent=c.right;$('wrong').textContent=c.wrong;
  $('work').hidden=!q;$('finish').hidden=!!q;
  $('position').textContent=q?`${s.position+1}/${s.order.length}`:`${Object.keys(s.results).length}/${e.questions.length}`;
  if(!q){$('summary').hidden=true;$('summary').textContent=`Đúng: ${c.right}/${e.questions.length} câu. Sai: ${c.wrong} câu. Phần tự luận tính theo tự đánh giá của học sinh.`;$('retry').hidden=!c.wrong;return;}
  const a=attempt(q),locked=a.phase==='locked',self=a.phase==='self';
  $('question').innerHTML=q.html;$('answers').replaceChildren();
  if(q.type==='mcq')a.options.forEach((index,i)=>{const label=document.createElement('label');label.className='option';if(locked&&index===q.answer)label.classList.add('correct');if(locked&&a.choice===index&&index!==q.answer)label.classList.add('incorrect');const input=document.createElement('input');input.type='radio';input.name='choice';input.value=index;input.checked=a.choice===index;input.disabled=locked;input.onchange=()=>{a.choice=index;updateCheck();save();};const content=document.createElement('span');content.innerHTML=`<span class="letter">${'ABCD'[i]}.</span> ${q.options[index]}`;label.append(input,content);$('answers').append(label);});
  if(q.type==='truefalse'){
   const head=document.createElement('div');head.className='tf-head';head.innerHTML='<span>Mệnh đề</span><span>Đúng</span><span>Sai</span>';$('answers').append(head);
   q.statements.forEach((statement,i)=>{const block=document.createElement('div');block.className='tf-row';if(locked)block.dataset.result=a.statements[i]===statement.answer?'correct':'wrong';const text=document.createElement('div');text.className='tf-statement';text.innerHTML=`${'abcd'[i]}) ${statement.html}`;
   if(locked){const result=document.createElement('span');result.className='tf-mark';result.textContent=`Đáp án: ${statement.answer?'Đúng':'Sai'}`;text.append(result);}block.append(text);
   [true,false].forEach(value=>{const label=document.createElement('label');label.className='tf-cell';const input=document.createElement('input');input.type='radio';input.name=`statement-${i}`;input.setAttribute('aria-label',`Ý ${'abcd'[i]}: ${value?'Đúng':'Sai'}`);input.checked=a.statements[i]===value;input.disabled=locked;input.onchange=()=>{a.statements[i]=value;updateCheck();save();};label.append(input);block.append(label);});$('answers').append(block);});
  }
  if(q.type==='short'||q.type==='essay'){const label=document.createElement('label');label.className='short-label';label.textContent=q.type==='short'?'':'Bài làm của em';const input=document.createElement(q.type==='short'?'input':'textarea');input.value=a.text;input.disabled=locked||self;if(q.type==='short'){input.className='short';input.type='text';input.inputMode='decimal';input.placeholder='Nhập kết quả';input.setAttribute('aria-label','Nhập kết quả');}input.oninput=()=>{a.text=input.value;updateCheck();save();};label.append(document.createElement('br'),input);$('answers').append(label);}
  if(q.type==='short'){const note=document.createElement('p');note.className='answer-help';note.textContent=TestCore.shortAnswerNote||'Nếu kết quả là số thập phân, làm tròn đến 2 chữ số sau dấu phẩy.';$('answers').append(note);}
  $('check').hidden=locked||self;$('check').textContent=q.type==='essay'?'Xem lời giải':'Kiểm tra';$('next').hidden=!locked;$('next').textContent=s.position===s.order.length-1?'Hoàn thành':'Next';
  $('self').hidden=!self;$('feedback').className='feedback'+(locked?' show '+(a.correct?'ok':'no'):self?' show':'');
  $('feedback').textContent=locked?(q.type==='essay'?`Em tự đánh giá: ${a.correct?'đã làm đúng':'cần ôn lại'}`:a.correct?'Chính xác!':'Chưa chính xác. Xem đáp án và lời giải bên dưới.'):self?'Đối chiếu lời giải rồi tự đánh giá bài làm của em.':'';
  $('solutionBox').hidden=!locked&&!self;$('solutionBox').open=self;$('solution').innerHTML=q.solution||'';updateCheck();save();
 }
 function revealAnswer(){
  const q=question(),a=attempt(q);a.phase=q.type==='essay'?'self':'answer';
  if(q.type==='mcq')a.choice=q.answer;
  if(q.type==='truefalse')a.statements=q.statements.map(t=>t.answer);
  if(q.type==='short')a.text=String(q.answerValue).replace('.',',');
  render();
 }
 bindTestCounters({right:$('showCorrect'),wrong:$('showWrong'),
 token:()=>state.active+':'+session().position+':'+question()?.id,available:()=>!!question(),
 isCorrect:()=>{const q=question(),a=attempt(q);
 if(q.type==='mcq')return a.choice===q.answer;
 if(q.type==='truefalse')return q.statements.every((t,i)=>a.statements[i]===t.answer);
 if(q.type==='short')return Number.isFinite(numberValue(a.text))&&Math.abs(numberValue(a.text)-q.answerValue)<1e-8;
 return a.phase==='self'||a.phase==='locked';},
 show:revealAnswer,
 advance:()=>{const q=question();if(q.type!=='essay'){session().results[q.id]=true;const a=attempt(q);a.correct=true;a.phase='locked';}navigate(1);},
 previous:()=>navigate(-1)
 });
 $('school').onchange=()=>{state.active=$('school').value;save();render();};
 $('answerForm').onsubmit=event=>{event.preventDefault();const q=question(),a=attempt(q);if(a.phase!=='answer')return;$('feedback').className='feedback show no';let correct;if(q.type==='mcq'){if(a.choice===null){$('feedback').textContent='Chọn một đáp án trước khi kiểm tra.';return;}correct=a.choice===q.answer;}else if(q.type==='truefalse'){if(q.statements.some((_,i)=>typeof a.statements[i]!=='boolean')||q.statements.some((_,i)=>typeof a.statements[i]!=='boolean')){$('feedback').textContent='Chọn Đúng hoặc Sai cho tất cả các ý.';return;}correct=q.statements.every((s,i)=>s.answer===a.statements[i]);}else if(q.type==='short'){const value=numberValue(a.text);if(!Number.isFinite(value)){$('feedback').textContent='Nhập một số hoặc phân số hợp lệ.';return;}correct=Math.abs(value-q.answerValue)<1e-8;}else{a.phase='self';save();render();return;}finishAnswer(correct);};
 $('next').onclick=()=>{if(!question()||attempt(question()).phase!=='locked')return;navigate(1);window.scrollTo({top:0,behavior:'smooth'});};
 $('selfCorrect').onclick=()=>finishAnswer(true);$('selfWrong').onclick=()=>finishAnswer(false);
 $('reset').onclick=()=>{if(confirm(TestCore.resetMessage)){state.exams[state.active]=fresh(exam());save();render();}};
 $('retry').onclick=()=>{const s=session(),ids=Object.keys(s.results).filter(id=>s.results[id]===false);if(!ids.length)return;s.order=sorted(exam(),ids);s.position=0;s.review=true;for(const id of ids)delete s.attempts[id];save();render();};
 window.addEventListener('pagehide',()=>{stopAuto();save();});render();
}});
