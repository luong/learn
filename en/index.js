'use strict';
(()=>{
 const exams=window.ENGLISH_EXAMS,select=document.getElementById('exam'),paper=document.getElementById('paper'),progress=document.getElementById('progress');
 const header=document.getElementById('examHeader'),navigation=document.getElementById('questionNav');
 const dialog=document.getElementById('testDialog'),dialogPrimary=document.getElementById('dialogPrimary'),dialogCancel=document.getElementById('dialogCancel');
 const path=location.pathname.replace(/\/index\.html$/,'/'),key='en-full-exams-v1:'+path;
 let store;try{store=JSON.parse(localStorage.getItem(key)||'null')}catch{}
 if(!store||typeof store!=='object'||!store.tests)store={tests:{}};
 let active=null,scrollTimer,restoring=false,lastRevealTap=null,optionLayoutFrame,lastPaperWidth=0,dialogAction=null;
 const questionSignature=q=>JSON.stringify([q.stem,q.options]);
 const state=()=>store.tests[active.id];
 function persist(){try{localStorage.setItem(key,JSON.stringify(store))}catch{}}
 function saveScroll(){if(active&&!restoring){state().scroll=window.scrollY;persist()}}
 function recordAnswer(question,value){state().answers[question.number]={value,signature:questionSignature(question)};state().submitted=false;}
 function answerKey(){const key=window.ENGLISH_ANSWER_KEYS?.[active.id];return key?.answers?.length===active.count&&key.answers.every(answer=>/^[ABCD]$/.test(answer))?key:null;}
 function gradeAnswers(){
  const key=answerKey();if(!key)return null;
  const grade={correct:[],wrong:[],unanswered:[]};
  for(const question of active.blocks.filter(block=>block.type==='question')){
   const value=state().answers[question.number]?.value,accepted=key.acceptedAnswers?.[question.number]||[key.answers[question.number-1]];
   grade[!value?'unanswered':accepted.includes(value)?'correct':'wrong'].push(question.number);
  }
  return grade;
 }
 function update(){
  const answered=Object.keys(state().answers).length;progress.textContent=`${answered}/${active.count}`;progress.setAttribute('aria-label',`Đã trả lời ${answered} / ${active.count} câu`);progress.title=`Đã trả lời ${answered} / ${active.count} câu`;
  const grade=state().graded?gradeAnswers():null,pending=new Set(state().retryQuestions||[]),correct=new Set(grade?.correct.filter(number=>!pending.has(number))),wrong=new Set(grade?.wrong.filter(number=>!pending.has(number)));
  for(const button of navigation.children){
   const number=Number(button.dataset.number),done=!!state().answers[number],label=`Câu ${number}: ${correct.has(number)?'Đúng':wrong.has(number)?'Sai':done?'Đã trả lời':'Chưa trả lời'}`;
   button.classList.toggle('is-answered',done);button.classList.toggle('is-correct',correct.has(number));button.classList.toggle('is-wrong',wrong.has(number));button.setAttribute('aria-label',label);button.title=label;
  }
 }
 function goToQuestion(number){
  const field=document.getElementById(`question-${number}`);if(!field)return;
  measureHeader();field.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  (field.querySelector('input:checked')||field.querySelector('input')||field).focus({preventScroll:true});
 }
 function showDialog({title,message,stats=null,primary='Đóng',secondary=null,action=null}){
  document.getElementById('dialogTitle').textContent=title;document.getElementById('dialogMessage').textContent=message;
  document.getElementById('resultTotals').hidden=!stats;
  dialog.setAttribute('aria-describedby',stats?'resultTotals dialogMessage':'dialogMessage');
  if(stats){document.getElementById('correctCount').textContent=stats.correct;document.getElementById('wrongCount').textContent=stats.wrong}
  dialogPrimary.textContent=primary;dialogCancel.hidden=!secondary;if(secondary)dialogCancel.textContent=secondary;
  dialogAction=action;if(!dialog.open)dialog.showModal();
 }
 dialogPrimary.addEventListener('click',()=>{const action=dialogAction;dialogAction=null;dialog.close();if(action)action()});
 for(const id of ['dialogClose','dialogCancel'])document.getElementById(id).addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{dialogAction=null});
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
 function paragraph(text,phrases){const p=document.createElement('p');appendText(p,text,phrases);return p}
 function render(exam,restoreScroll=true){
  restoring=true;clearTimeout(scrollTimer);lastRevealTap=null;active=exam;store.selected=exam.id;
  const old=store.tests[exam.id]||{},answers={};
  for(const q of exam.blocks.filter(b=>b.type==='question')){
   const saved=old.answers?.[q.number];if(saved&&saved.signature===questionSignature(q)&&'ABCD'.includes(saved.value))answers[q.number]=saved;
  }
  const complete=Object.keys(answers).length===exam.count;
  const retryQuestions=Array.isArray(old.retryQuestions)?old.retryQuestions.filter(number=>Number.isInteger(number)&&number>=1&&number<=exam.count):[];
  store.tests[exam.id]={answers,scroll:old.scroll||0,submitted:!!old.submitted&&complete,graded:retryQuestions.length?false:!!old.graded||(!!old.submitted&&complete),retryQuestions};
  select.value=exam.id;select.title=exam.title;document.title=`Tiếng Anh · ${exam.title}`;paper.replaceChildren();navigation.replaceChildren();
  for(const block of exam.blocks){
   if(block.type==='text'){
    const section=document.createElement('section');section.className='reading';
    for(const text of block.lines){const p=paragraph(text,exam.underlinePhrases);if(/^(Read|Mark)\b/.test(text))p.className='instruction';section.append(p)}paper.append(section);continue;
   }
   const field=document.createElement('fieldset');field.className='question';field.id=`question-${block.number}`;field.tabIndex=-1;
   const jump=document.createElement('button');jump.type='button';jump.className='question-link';jump.textContent=block.number;jump.dataset.number=block.number;jump.setAttribute('aria-controls',field.id);
   jump.addEventListener('click',()=>goToQuestion(block.number));navigation.append(jump);
   const legend=document.createElement('legend'),number=document.createElement('span');number.className='question-number';number.textContent=`Question ${block.number}. `;legend.append(number);
   for(const [i,line] of block.stem.entries()){const span=document.createElement('span');if(i)span.className='stem-line';appendText(span,line,block.underlinePhrases);legend.append(span)}field.append(legend);
   const options=document.createElement('div');options.className='choices';
   let row;
   for(const letter of 'ABCD'){
    if(letter==='A'||letter==='C'){row=document.createElement('div');row.className='choice-row';options.append(row)}
    const label=document.createElement('label');label.className='choice';const input=document.createElement('input');input.type='radio';input.name=`q-${block.number}`;input.value=letter;input.checked=answers[block.number]?.value===letter;
    const text=document.createElement('span'),prefix=document.createElement('span');prefix.className='choice-letter';prefix.textContent=letter+'.';text.append(prefix);appendText(text,block.options[letter],block.optionUnderlines?.[letter]);label.append(input,text);row.append(label);
    input.addEventListener('change',()=>{recordAnswer(block,letter);update();persist()});
   }
   field.append(options);if(block.sourceNote)field.append(paragraph(block.sourceNote));paper.append(field);
  }
  update();measureHeader();persist();
  requestAnimationFrame(()=>{layoutChoices();if(restoreScroll)window.scrollTo(0,state().scroll);restoring=false});
 }
 function showResult(grade){
  const hasWrong=grade.wrong.length>0;
  showDialog({title:'Kết quả bài làm',message:hasWrong?'Bạn có muốn sửa các câu sai không?':'Bạn đã trả lời đúng tất cả các câu.',stats:{correct:grade.correct.length,wrong:grade.wrong.length},primary:hasWrong?'Sửa câu sai':'Đóng',secondary:hasWrong?'Để sau':null,action:hasWrong?retryWrongAnswers:null});
 }
 function retryWrongAnswers(){
  const grade=gradeAnswers();if(!grade)return;
  state().retryQuestions=grade.wrong;
  for(const number of grade.wrong){
   delete state().answers[number];
   for(const input of paper.querySelectorAll(`input[name="q-${number}"]`))input.checked=false;
  }
  state().submitted=false;state().graded=false;state().scroll=window.scrollY;update();persist();
 }
 function fillCorrectAnswers(){
  const key=answerKey(),answers=key?.answers;
  if(!key){showDialog({title:'Chưa có đáp án',message:'Đề này chưa có dữ liệu đáp án.'});return;}
  for(const question of active.blocks.filter(block=>block.type==='question')){
   const answer=answers[question.number-1],input=paper.querySelector(`input[name="q-${question.number}"][value="${answer}"]`);
   input.checked=true;recordAnswer(question,answer);
  }
  update();persist();
 }
 document.getElementById('revealAnswers').addEventListener('click',()=>{
  const now=performance.now();
  if(lastRevealTap!==null&&now-lastRevealTap<=500){lastRevealTap=null;fillCorrectAnswers()}else lastRevealTap=now;
 });
 select.replaceChildren(...exams.map(e=>new Option(e.title,e.id)));
 select.addEventListener('change',()=>{saveScroll();render(exams.find(e=>e.id===select.value))});
 document.getElementById('examForm').addEventListener('submit',event=>{
  event.preventDefault();
  if(Object.keys(state().answers).length<active.count){
   state().submitted=false;persist();
   showDialog({title:'Chưa hoàn tất',message:'Bạn cần trả lời hết các câu hỏi trước khi hoàn tất.',primary:'Tiếp tục làm bài'});return;
  }
  const grade=gradeAnswers();if(!grade){showDialog({title:'Chưa thể chấm bài',message:'Đề này chưa có dữ liệu đáp án.'});return;}
  state().submitted=true;state().graded=true;state().retryQuestions=[];update();persist();showResult(grade);
 });
 document.getElementById('reset').addEventListener('click',()=>{if(!confirm('Bạn có muốn làm lại đề này không?'))return;delete store.tests[active.id];render(active);window.scrollTo({top:0,behavior:'smooth'})});
 const top=document.getElementById('backTop');top.addEventListener('click',()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
 window.addEventListener('scroll',()=>{top.hidden=window.scrollY<320;clearTimeout(scrollTimer);scrollTimer=setTimeout(saveScroll,180)},{passive:true});
 window.addEventListener('pagehide',saveScroll);document.addEventListener('visibilitychange',()=>{if(document.hidden)saveScroll()});
 render(exams.find(e=>e.id===store.selected)||exams[0]);
})();
