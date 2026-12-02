'use strict';
window.FullPageTest=Object.freeze({mount(config){
 const root=typeof config.root==='string'?document.querySelector(config.root):config.root;
 if(!root)throw new Error('FullPageTest: missing root');
 root.innerHTML=`<main>
<header id="examHeader" class="exam-header">
<div class="exam-picker"><label for="exam">Đề thi</label><select id="exam" aria-label="Đề thi"></select><div class="nav-legend"><span title="Chưa trả lời"><i aria-hidden="true"></i><span class="legend-label">Chưa trả lời</span></span><span><button id="revealAnswers" class="answered-key" type="button" aria-label="Chọn tất cả đáp án đúng khi nhấn hai lần"></button><span class="legend-label">Đã trả lời</span></span></div><span id="progress" class="exam-progress" role="status" aria-live="polite"></span><button class="primary header-submit" type="submit" form="examForm">Hoàn tất</button></div>
</header>
<nav id="questionNav" class="question-nav" aria-label="Danh sách câu hỏi"></nav>
<form id="examForm"><article id="paper" class="paper"></article>${config.reviewAnswers?'':'<div class="actions"><button id="reset" type="button">Làm lại</button></div>'}</form>
</main><button id="backTop" class="back-top" type="button" aria-label="Về đầu trang" hidden>↑</button>
<dialog id="testDialog" class="test-dialog" aria-labelledby="dialogTitle" aria-describedby="dialogMessage">
<div class="dialog-content">
<div class="dialog-heading"><h2 id="dialogTitle"></h2><button id="dialogClose" class="dialog-close" type="button" aria-label="Đóng">×</button></div>
<div id="resultTotals" class="result-totals" hidden><div class="score-card score-correct"><strong id="correctCount">0</strong><span>Câu đúng</span></div><div class="score-card score-wrong"><strong id="wrongCount">0</strong><span>Câu sai</span></div></div>
<p id="dialogMessage" class="dialog-message"></p>
<div class="dialog-actions"><button id="dialogCancel" type="button" hidden>Để sau</button><button id="dialogPrimary" class="primary" type="button" autofocus>Đóng</button></div>
</div></dialog>
`;
 const $=id=>root.querySelector(`[id="${id}"]`);
 const exams=config.exams,select=$('exam'),paper=$('paper'),progress=$('progress');
 const header=$('examHeader'),navigation=$('questionNav');
 const submitButton=header.querySelector('.header-submit');
 const dialog=$('testDialog'),dialogPrimary=$('dialogPrimary'),dialogCancel=$('dialogCancel');
 const path=location.pathname.replace(/\/index\.html$/,'/'),key=(config.storagePrefix||'full-page-tests-v1:')+path;
 let store;try{store=JSON.parse(localStorage.getItem(key)||'null')}catch{}
 if(!store||typeof store!=='object'||!store.tests)store={tests:{}};
 let active=null,scrollTimer,restoring=false,lastRevealTap=null,optionLayoutFrame,lastPaperWidth=0,dialogAction=null;
 const questionSignature=q=>q.kind&&q.kind!=='mcq'?JSON.stringify([q.kind,q.stem,q.statements,q.fields]):JSON.stringify([q.stem,q.options]);
 const questions=()=>active.blocks.filter(b=>b.type==='question');
 const complete=(q,value)=>q.kind==='truefalse'?Array.isArray(value)&&value.length===q.statements.length&&value.every(v=>typeof v==='boolean'):q.kind==='short'?Array.isArray(value)&&value.length===(q.fields?.length||1)&&value.every(v=>typeof v==='string'&&v.trim()!==''):typeof value==='string'&&Object.hasOwn(q.options,value);
 const validSaved=(q,value)=>q.kind==='truefalse'?Array.isArray(value)&&value.length===q.statements.length&&value.every(v=>v===null||typeof v==='boolean'):q.kind==='short'?Array.isArray(value)&&value.length===(q.fields?.length||1)&&value.every(v=>typeof v==='string'):complete(q,value);
 const answeredCount=()=>questions().filter(q=>complete(q,state().answers[q.number]?.value)).length;
 const numeric=raw=>window.TestCore.number(raw);
 const matchesShort=(field,value,answer)=>{
  if(field?.mode==='text')return value.trim()===String(answer).trim();
  const entered=numeric(value),expected=numeric(answer);
  return Number.isFinite(entered)&&(Math.abs(entered-expected)<1e-9||Math.abs(entered-Number(expected.toFixed(2)))<1e-9);
 };
 const matches=(q,value,answer)=>q.kind==='truefalse'
  ?value.every((v,i)=>v===answer[i])
  :q.kind==='short'&&value.every((v,i)=>matchesShort(q.fields?.[i],v,answer[i]));
 const state=()=>store.tests[active.id];
 function persist(){try{localStorage.setItem(key,JSON.stringify(store))}catch{}}
 function saveScroll(){if(active&&!restoring){state().scroll=window.scrollY;persist()}}
 function recordAnswer(question,value){state().answers[question.number]={value,signature:questionSignature(question)};state().submitted=false;}
 function answerKey(){const key=config.answerKeys?.[active.id];return key?.answers?.length===active.count&&questions().every(q=>{const answer=key.answers[q.number-1];return q.kind==='truefalse'?Array.isArray(answer)&&answer.length===q.statements.length&&answer.every(v=>typeof v==='boolean'):q.kind==='short'?Array.isArray(answer)&&answer.length===(q.fields?.length||1)&&answer.every((v,i)=>q.fields?.[i]?.mode==='text'?typeof v==='string':Number.isFinite(numeric(v))):Object.hasOwn(q.options,answer)})?key:null;}
 function gradeAnswers(){
  const key=answerKey();if(!key)return null;
  const grade={correct:[],wrong:[],unanswered:[]};
  for(const question of active.blocks.filter(block=>block.type==='question')){
   const value=state().answers[question.number]?.value,accepted=key.acceptedAnswers?.[question.number]||[key.answers[question.number-1]];
   grade[!complete(question,value)?'unanswered':(question.kind&&question.kind!=='mcq'?matches(question,value,key.answers[question.number-1]):accepted.includes(value))?'correct':'wrong'].push(question.number);
  }
  return grade;
 }
 function update(){
  if(config.reviewAnswers){
   const finished=state().submitted;
   submitButton.type=finished?'button':'submit';
   submitButton.textContent=finished?'Làm lại':'Hoàn tất';
   for(const input of paper.querySelectorAll('input')){
    if(input.type==='radio')input.disabled=finished;
    else input.readOnly=finished;
   }
  }
  const answered=answeredCount();progress.textContent=`${answered}/${active.count}`;progress.setAttribute('aria-label',`Đã trả lời ${answered} / ${active.count} câu`);progress.title=`Đã trả lời ${answered} / ${active.count} câu`;
  const grade=state().graded?gradeAnswers():null,pending=new Set(state().retryQuestions||[]),correct=new Set(grade?.correct.filter(number=>!pending.has(number))),wrong=new Set(grade?.wrong.filter(number=>!pending.has(number)));
  for(const button of navigation.children){
   const number=Number(button.dataset.number),done=complete(questions().find(q=>q.number===number),state().answers[number]?.value),label=`Câu ${number}: ${correct.has(number)?'Đúng':wrong.has(number)?'Sai':done?'Đã trả lời':'Chưa trả lời'}`;
   button.classList.toggle('is-answered',done);button.classList.toggle('is-correct',correct.has(number));button.classList.toggle('is-wrong',wrong.has(number));button.setAttribute('aria-label',label);button.title=label;
  }
 }
 function goToQuestion(number){
  const field=$(`question-${number}`);if(!field)return;
  measureHeader();field.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  (field.querySelector('input:checked:not(:disabled)')||field.querySelector('input:not(:disabled)')||field).focus({preventScroll:true});
 }
 function showDialog({title,message='',singleAction=false,stats=null,primary='Đóng',secondary=null,action=null}){
  $('dialogTitle').textContent=title;$('dialogMessage').textContent=message;
  $('dialogMessage').hidden=!message;$('dialogClose').hidden=singleAction;
  $('resultTotals').hidden=!stats;
  dialog.setAttribute('aria-describedby',stats?(message?'resultTotals dialogMessage':'resultTotals'):'dialogMessage');
  if(stats){$('correctCount').textContent=stats.correct;$('wrongCount').textContent=stats.wrong}
  dialogPrimary.textContent=primary;dialogCancel.hidden=!secondary;if(secondary)dialogCancel.textContent=secondary;
  dialogAction=action;if(!dialog.open)dialog.showModal();
 }
 dialogPrimary.addEventListener('click',()=>{const action=dialogAction;dialogAction=null;dialog.close();if(action)action()});
 for(const id of ['dialogClose','dialogCancel'])document.getElementById(id).addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{if(!dialog.open)dialogAction=null});
 dialog.addEventListener('click',event=>{const r=dialog.getBoundingClientRect();if(event.target===dialog&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))dialog.close()});
 function measureHeader(){document.documentElement.style.setProperty('--exam-header-height',`${header.getBoundingClientRect().height}px`)}
 new ResizeObserver(measureHeader).observe(header);
 function layoutChoices(){
  const context=document.createElement('canvas').getContext('2d');if(!context)return;
  const pixels=value=>parseFloat(value)||0;
  const measure=(text,style)=>{context.font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;return context.measureText(text).width};
  for(const row of paper.querySelectorAll('.choice-row')){
   const half=(row.clientWidth-pixels(getComputedStyle(row).columnGap))/2;
   const fits=[...row.children].every(label=>{
    const style=getComputedStyle(label),input=label.querySelector('input'),text=label.querySelector(':scope > span'),prefix=text.querySelector('.choice-letter'),prefixStyle=getComputedStyle(prefix);
    if(text.querySelector('math,pre,code,img,br')){const clone=label.cloneNode(true);clone.style.cssText='position:fixed;left:-10000px;top:0;width:max-content;max-width:none;white-space:nowrap;visibility:hidden';clone.inert=true;clone.querySelector('input').removeAttribute('name');paper.append(clone);const width=clone.getBoundingClientRect().width;clone.remove();return width<=half-2;}
    const padding=pixels(style.paddingLeft)+pixels(style.paddingRight)+pixels(style.borderLeftWidth)+pixels(style.borderRightWidth);
    const gap=pixels(style.columnGap),labelWidth=measure(prefix.textContent,prefixStyle)+pixels(prefixStyle.marginRight)+measure(text.textContent.slice(prefix.textContent.length),getComputedStyle(text));
    return padding+input.getBoundingClientRect().width+gap+labelWidth<=half-2;
   });
   row.classList.toggle('is-compact',fits);
  }
 }
 function scheduleChoiceLayout(){cancelAnimationFrame(optionLayoutFrame);optionLayoutFrame=requestAnimationFrame(layoutChoices)}
 new ResizeObserver(entries=>{const width=entries[0].contentRect.width;if(Math.abs(width-lastPaperWidth)>.5){lastPaperWidth=width;scheduleChoiceLayout()}}).observe(paper);
 window.addEventListener('resize',scheduleChoiceLayout);
 document.fonts.ready.then(scheduleChoiceLayout);
 function appendText(node,text,phrases=[]){
  let cursor=0;
  while(cursor<text.length){
   let start=-1,match='';
   for(const phrase of phrases){
    if(!phrase)continue;
    const pos=text.toLowerCase().indexOf(phrase.toLowerCase(),cursor);
    if(pos>=0&&(start<0||pos<start||(pos===start&&phrase.length>match.length))){start=pos;match=phrase}
   }
   if(start<0){node.append(document.createTextNode(text.slice(cursor)));break}
   node.append(document.createTextNode(text.slice(cursor,start)));
   const u=document.createElement('u');u.textContent=text.slice(start,start+match.length);node.append(u);cursor=start+match.length;
  }
 }
 function appendContent(node,content,phrases=[]){
  if(content&&typeof content==='object'){
   if(typeof content.html==='string'){const template=document.createElement('template');template.innerHTML=content.html;node.append(template.content.cloneNode(true));}
   else if(typeof content.code==='string'){const pre=document.createElement('pre'),code=document.createElement('code');code.textContent=content.code;pre.append(code);node.append(pre);}
   return;
  }
  appendText(node,String(content??''),phrases);
 }
 function renderFields(field,q,saved){
  const items=q.kind==='truefalse'?q.statements:(q.fields||[{}]);
  const values=saved?.slice()||items.map(()=>q.kind==='truefalse'?null:'');
  items.forEach((item,i)=>{
   const row=document.createElement('div');row.className='answer-row';
   const prompt=document.createElement('div');prompt.className='answer-prompt';appendContent(prompt,item.content??(item.html?{html:item.html}:''));row.append(prompt);
   if(q.kind==='truefalse'){
    const group=document.createElement('div');group.className='boolean-choices';group.setAttribute('role','group');group.setAttribute('aria-label',`Ý ${i+1}`);
    for(const [value,text] of [[true,'Đúng'],[false,'Sai']]){const label=document.createElement('label'),input=document.createElement('input');input.type='radio';input.name=`q-${q.number}-${i}`;input.value=String(value);input.dataset.index=i;input.checked=values[i]===value;label.append(input,document.createTextNode(text));group.append(label);input.addEventListener('change',()=>{const next=state().answers[q.number]?.value?.slice()||items.map(()=>null);next[i]=value;recordAnswer(q,next);update();persist()});}row.append(group);
   }else{
    const input=document.createElement('input');input.type='text';input.className='short-answer';input.name=`q-${q.number}-${i}`;input.dataset.index=i;input.placeholder='Nhập kết quả';input.setAttribute('aria-label',`Câu ${q.number}, kết quả ${i+1}`);input.value=values[i];if(item.mode!=='text')input.inputMode='decimal';row.append(input);
    input.addEventListener('input',()=>{const next=state().answers[q.number]?.value?.slice()||items.map(()=>'');next[i]=input.value;recordAnswer(q,next);update();persist()});
   }
   field.append(row);
  });
  if(q.kind==='short'){
   const note=document.createElement('p');note.className='short-note';note.textContent=window.TestCore.shortAnswerNote;
   if(config.reviewAnswers){
    const input=field.querySelector('.answer-row:last-child .short-answer');
    const entry=document.createElement('div');entry.className='short-entry';
    input.before(entry);entry.append(note,input);
   }else field.append(note);
  }
 }
 function paragraph(text,phrases){const p=document.createElement('p');appendContent(p,text,phrases);return p}
 function render(exam,restoreScroll=true){
  restoring=true;clearTimeout(scrollTimer);lastRevealTap=null;active=exam;store.selected=exam.id;
  const old=store.tests[exam.id]||{},answers={};
  for(const q of exam.blocks.filter(b=>b.type==='question')){
   const saved=old.answers?.[q.number];if(saved&&saved.signature===questionSignature(q)&&validSaved(q,saved.value))answers[q.number]=saved;
  }
  const allComplete=exam.blocks.filter(b=>b.type==='question').every(q=>complete(q,answers[q.number]?.value));
  const retryQuestions=Array.isArray(old.retryQuestions)?old.retryQuestions.filter(number=>Number.isInteger(number)&&number>=1&&number<=exam.count):[];
  store.tests[exam.id]={answers,scroll:old.scroll||0,submitted:!!old.submitted&&allComplete,graded:retryQuestions.length?false:!!old.graded||(!!old.submitted&&allComplete),retryQuestions,reviewed:!!config.reviewAnswers&&!!old.reviewed&&!!old.submitted&&allComplete};
  select.value=exam.id;select.title=exam.title;document.title=`${config.title||'Bài kiểm tra'} · ${exam.title}`;paper.replaceChildren();navigation.replaceChildren();
  for(const block of exam.blocks){
   if(block.type==='text'){
    const section=document.createElement('section');section.className='reading';
    for(const text of block.lines){const p=paragraph(text,exam.underlinePhrases);if(typeof text==='string'&&/^(Read|Mark)\b/.test(text))p.className='instruction';section.append(p)}paper.append(section);continue;
   }
   const field=document.createElement('fieldset');field.className='question';field.id=`question-${block.number}`;field.tabIndex=-1;
   const jump=document.createElement('button');jump.type='button';jump.className='question-link';jump.textContent=block.number;jump.dataset.number=block.number;jump.setAttribute('aria-controls',field.id);
   jump.addEventListener('click',()=>goToQuestion(block.number));navigation.append(jump);
   const legend=document.createElement('legend'),number=document.createElement('span');number.className='question-number';number.textContent=block.label??`${config.questionLabel||'Câu'} ${block.number}. `;legend.append(number);
   for(const [i,line] of block.stem.entries()){const span=document.createElement('span');if(i)span.className='stem-line';appendContent(span,line,block.underlinePhrases);legend.append(span)}field.append(legend);
   if(block.kind==='truefalse'||block.kind==='short'){renderFields(field,block,answers[block.number]?.value);paper.append(field);continue;}
   const options=document.createElement('div');options.className='choices';
   let row;
   for(const [index,letter] of Object.keys(block.options).entries()){
    if(index%2===0){row=document.createElement('div');row.className='choice-row';options.append(row)}
    const label=document.createElement('label');label.className='choice';const input=document.createElement('input');input.type='radio';input.name=`q-${block.number}`;input.value=letter;input.checked=answers[block.number]?.value===letter;
    const text=document.createElement('span'),prefix=document.createElement('span');prefix.className='choice-letter';prefix.textContent=letter+'.';text.append(prefix);appendContent(text,block.options[letter],block.optionUnderlines?.[letter]);label.append(input,text);row.append(label);
    input.addEventListener('change',()=>{recordAnswer(block,letter);update();persist()});
   }
   field.append(options);if(block.sourceNote)field.append(paragraph(block.sourceNote));paper.append(field);
  }
  if(state().reviewed)showAnswerReview();
  update();measureHeader();persist();
  requestAnimationFrame(()=>{layoutChoices();if(restoreScroll)window.scrollTo(0,state().scroll);restoring=false});
 }
 function showAnswerReview(){
  const key=answerKey();if(!key)return;
  state().reviewed=true;
  for(const q of questions()){
   const field=$(`question-${q.number}`),answer=key.answers[q.number-1];
   if(field.classList.contains('is-reviewed'))continue;
   field.classList.add('is-reviewed');
   for(const input of field.querySelectorAll('input')){
    const i=Number(input.dataset.index);
    if(q.kind==='short'){
     input.readOnly=true;
     const result=document.createElement('span');result.className='short-answer-key';
     const correct=matchesShort(q.fields?.[i],input.value,answer[i]);
     const mark=document.createElement('span');
     mark.className=correct?'answer-tick':'answer-cross';
     mark.textContent=correct?'✓':'✕';
     result.setAttribute('aria-label',correct?'Trả lời đúng':`Trả lời sai. Đáp án đúng: ${answer[i]}`);
     result.append(mark);
     if(!correct)result.append(` Đáp án đúng: ${typeof answer[i]==='number'?String(answer[i]).replace('.',','):answer[i]}`);
     const group=document.createElement('div');group.className='short-review';
     input.before(group);group.append(result,input);
    }else{
     input.disabled=true;
     if(q.kind==='truefalse'){
      if(input.checked){
       const correct=(input.value==='true')===answer[i];
       const mark=document.createElement('span');
       mark.className=correct?'answer-tick':'answer-cross';
       mark.textContent=correct?'✓':'✕';
       mark.setAttribute('aria-label',correct?'Trả lời đúng':'Trả lời sai');
       input.closest('.boolean-choices').append(mark);
      }
      continue;
     }
     const correct=(key.acceptedAnswers?.[q.number]||[answer]).includes(input.value);
     if(input.checked){
      const mark=document.createElement('span');
      mark.className=correct?'answer-tick':'answer-cross';
      mark.textContent=correct?'✓':'✕';
      mark.setAttribute('aria-label',correct?'Trả lời đúng':'Trả lời sai');
      const choice=input.closest('label');
      choice.classList.add('is-reviewed-selection');
      if(correct)choice.append(mark);
      else{
       const feedback=document.createElement('span');
       feedback.className='mcq-feedback';
       const accepted=key.acceptedAnswers?.[q.number]||[answer];
       feedback.append(mark,` Đáp án đúng: ${accepted.join(' hoặc ')}`);
       choice.append(feedback);
      }
     }
    }
   }
  }
  scheduleChoiceLayout();persist();
 }
 function showResult(grade){
  if(config.reviewAnswers){
   showDialog({title:'Kết quả bài làm',stats:{correct:grade.correct.length,wrong:grade.wrong.length},singleAction:true,primary:'Xem đáp án',action:showAnswerReview});
   return;
  }
  const hasWrong=grade.wrong.length>0;
  showDialog({title:'Kết quả bài làm',message:hasWrong?'Bạn có muốn sửa các câu sai không?':'Bạn đã trả lời đúng tất cả các câu.',stats:{correct:grade.correct.length,wrong:grade.wrong.length},primary:hasWrong?'Sửa câu sai':'Đóng',secondary:hasWrong?'Để sau':null,action:hasWrong?retryWrongAnswers:null});
 }
 function retryWrongAnswers(){
  const grade=gradeAnswers();if(!grade)return;
  state().retryQuestions=grade.wrong;
  for(const number of grade.wrong){
   delete state().answers[number];
   for(const input of $(`question-${number}`).querySelectorAll('input')){if(input.type==='radio')input.checked=false;else input.value='';}
  }
  state().submitted=false;state().graded=false;state().scroll=window.scrollY;update();persist();
 }
 function fillCorrectAnswers(){
  if(config.reviewAnswers&&state().submitted)return;
  const key=answerKey(),answers=key?.answers;
  if(!key){showDialog({title:'Chưa có đáp án',message:'Đề này chưa có dữ liệu đáp án.'});return;}
  for(const question of active.blocks.filter(block=>block.type==='question')){
   const answer=answers[question.number-1];
   if(question.kind==='truefalse'||question.kind==='short'){
    const value=question.kind==='short'?answer.map(String):answer.slice();recordAnswer(question,value);
    for(const input of $(`question-${question.number}`).querySelectorAll('input')){const i=Number(input.dataset.index);if(input.type==='radio')input.checked=(input.value==='true')===value[i];else input.value=value[i];}
   }else{const input=paper.querySelector(`input[name="q-${question.number}"][value="${answer}"]`);input.checked=true;recordAnswer(question,answer);}
  }
  update();persist();
 }
 if(config.reviewAnswers){
  header.querySelector('.nav-legend').remove();
  progress.hidden=true;
  const label=header.querySelector('label[for=exam]');
  label.classList.add('exam-reveal-label');
  label.addEventListener('click',event=>event.preventDefault());
  label.addEventListener('dblclick',fillCorrectAnswers);
 }else $('revealAnswers').addEventListener('click',()=>{
  const now=performance.now();
  if(lastRevealTap!==null&&now-lastRevealTap<=500){lastRevealTap=null;fillCorrectAnswers()}else lastRevealTap=now;
 });
 $('exam').setAttribute('aria-label',config.selectorLabel||'Đề thi');root.querySelector('label[for=exam]').textContent=config.selectorLabel||'Đề thi';paper.lang=config.lang||'vi';
 select.replaceChildren(...exams.map(e=>new Option(e.title,e.id)));
 select.addEventListener('change',()=>{saveScroll();render(exams.find(e=>e.id===select.value))});
 $('examForm').addEventListener('submit',event=>{
  event.preventDefault();
  if(config.reviewAnswers&&state().submitted)return;
  if(answeredCount()<active.count){
   state().submitted=false;persist();
   showDialog({title:'Chưa hoàn tất',message:'Bạn cần trả lời hết các câu hỏi trước khi hoàn tất.',primary:'Tiếp tục làm bài'});return;
  }
  if(config.reviewAnswers){
   showDialog({title:'Hoàn tất bài làm',message:'Bạn có muốn nộp bài để xem kết quả không?',primary:'Hoàn tất',secondary:'Hủy',action:submitExam});
  }else submitExam();
 });
 function submitExam(){
  const grade=gradeAnswers();if(!grade){showDialog({title:'Chưa thể chấm bài',message:'Đề này chưa có dữ liệu đáp án.'});return;}
  state().submitted=true;state().graded=true;state().retryQuestions=[];update();persist();showResult(grade);
 }
 function clearExam(){
  delete store.tests[active.id];render(active);window.scrollTo({top:0,behavior:'smooth'});
 }
 function resetExam(){
  if(config.reviewAnswers){
   showDialog({title:'Làm lại đề',message:'Câu trả lời của đề này sẽ được xóa.',primary:'Làm lại',secondary:'Hủy',action:clearExam});
  }else if(confirm('Bạn có muốn làm lại đề này không?'))clearExam();
 }
 $('reset')?.addEventListener('click',resetExam);
 submitButton.addEventListener('click',event=>{
  if(!config.reviewAnswers||!state().submitted)return;
  event.preventDefault();
  resetExam();
 });
 const top=$('backTop');top.addEventListener('click',()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
 window.addEventListener('scroll',()=>{top.hidden=window.scrollY<320;clearTimeout(scrollTimer);scrollTimer=setTimeout(saveScroll,180)},{passive:true});
 window.addEventListener('pagehide',saveScroll);document.addEventListener('visibilitychange',()=>{if(document.hidden)saveScroll()});
 render(exams.find(e=>e.id===store.selected)||exams[0]);
}});
