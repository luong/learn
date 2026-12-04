'use strict';
(() => {
 const el=id=>document.getElementById(id),grade=el('grade'),practiceTab=el('practiceTab'),examSelect=el('thptExam');
 const banks={'10':IT_QUESTIONS,'11':IT_QUESTIONS_11},exams=window.TEST_DATA.exams;
 const viewKey=`it-view-v1:${location.pathname}`,examKey=`it-thpt-exam-v1:${location.pathname}`;
 const legacyPath=new URL('thpt/test/',location.href).pathname;
 let legacy={};
 try{legacy=JSON.parse(localStorage.getItem('quiz-progress-v2:'+legacyPath)||localStorage.getItem('quiz-progress-v2:'+legacyPath+'index.html')||'{}');}catch{}
 try{const selected=localStorage.getItem(examKey)??String(legacy.last??0);if(exams[Number(selected)])examSelect.value=selected;}catch{}
 examSelect.disabled=false;
 function restoreView(){
  const bookmarked=ITBook.bookmarkedGrade();if(bookmarked){grade.value=bookmarked;return;}
  try{const saved=JSON.parse(localStorage.getItem(viewKey));if(!saved||!['10','11','12'].includes(saved.grade))return;grade.value=saved.grade;if(!location.hash&&saved.mode==='quiz')history.replaceState(null,'','#lam-bai');}catch{}
 }
 function saveView(testing){try{localStorage.setItem(viewKey,JSON.stringify({grade:grade.value,mode:testing?'quiz':'theory'}));localStorage.setItem(examKey,examSelect.value);}catch{}}
 let questions=new Map(),positions=new Map(),signature='',activeGrade='',activeExam='0',state=null,timer=null,pauseAuto=false;
 const bank=()=>grade.value==='thpt'?(exams[Number(examSelect.value)]?.questions||[]):banks[grade.value]||[];
 const hasQuiz=()=>questions.size>0;
 const shuffle=a=>TestCore.shuffle(a);
 const ordered=ids=>activeGrade==='thpt'?[...ids].sort((a,b)=>positions.get(a)-positions.get(b)):TestCore.ordered(ids,id=>questions.get(id).difficulty);
 const key=()=>`it-quiz-v1:${location.pathname}:${activeGrade}${activeGrade==='thpt'?':'+activeExam:''}`;
 const fresh=()=>({order:ordered([...questions.keys()]),pos:0,correct:[],wrong:[],review:false,choice:null,options:[],locked:false,answers:{}});
 const clone=value=>Array.isArray(value)?[...value]:value;
 function question(){return questions.get(state.order[state.pos]);}
 function snapshot(){return {choice:clone(state.choice),options:[...state.options],locked:state.locked};}
 function save(){if(!hasQuiz()||!state)return;if(state.pos<state.order.length){state.answers??={};state.answers[state.order[state.pos]]=snapshot();}try{localStorage.setItem(key(),JSON.stringify({signature,state}));}catch{}}
 function valid(s){
  const unique=a=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(id=>questions.has(id));
  if(!s||!unique(s.order)||!s.order.length||!unique(s.correct)||!unique(s.wrong)||s.correct.some(id=>s.wrong.includes(id)))return false;
  if(!Number.isInteger(s.pos)||s.pos<0||s.pos>s.order.length||typeof s.review!=='boolean'||typeof s.locked!=='boolean')return false;
  if(!s.review&&s.order.length!==questions.size)return false;
  if(s.order.some((id,i)=>i>0&&(activeGrade==='thpt'?positions.get(s.order[i-1])>positions.get(id):questions.get(s.order[i-1]).difficulty>questions.get(id).difficulty)))return false;
  if(s.pos<s.order.length){
   const q=questions.get(s.order[s.pos]);
   if(q.type==='truefalse'){
    if(s.choice!==null&&(!Array.isArray(s.choice)||s.choice.length!==q.statements.length||s.choice.some(v=>v!==null&&typeof v!=='boolean')))return false;
    if(s.locked&&(!s.choice||q.statements.some((st,i)=>!st.ungraded&&s.choice[i]===null)))return false;
   }else{
    if(!Array.isArray(s.options)||s.options.length!==4||new Set(s.options).size!==4||s.options.some(n=>!Number.isInteger(n)||n<0||n>3))return false;
    if(s.choice!==null&&(!Number.isInteger(s.choice)||s.choice<0||s.choice>3))return false;
    if(s.locked&&s.choice===null)return false;
   }
  }return true;
 }
 function hash(value){let h=2166136261;for(const c of JSON.stringify(value))h=Math.imul(h^c.charCodeAt(0),16777619);return String(h>>>0);}
 function migrate(){
  const old=legacy.tests?.[activeExam];if(!old?.state||!old.questionIds)return null;
  const v=old.state,ids=old.questionIds,keep=i=>questions.has(ids[i])&&(!old.questionSignatures||old.questionSignatures[i]===hash(questions.get(ids[i])));
  const kept=indices=>(indices||[]).filter(keep).map(i=>ids[i]);
  const result=fresh();result.correct=kept(v.correct);result.wrong=kept(v.wrong);result.review=!!v.reviewMode;
  if(result.review){result.order=ordered(kept(v.order));if(!result.order.length)return null;}
  for(const [i,a] of Object.entries(old.answers||{}))if(keep(Number(i)))result.answers[ids[i]]={choice:clone(a.choice),options:[...(a.currentOptions||[])],locked:!!a.locked};
  const index=v.order[v.pos],id=ids[index];
  if(v.pos>=v.order.length){const pending=result.order.findIndex(q=>!result.correct.includes(q)&&!result.wrong.includes(q));result.pos=pending<0?result.order.length:pending;}
  else{result.pos=keep(index)?result.order.indexOf(id):-1;if(result.pos<0)result.pos=Math.max(0,result.order.findIndex(q=>!result.correct.includes(q)&&!result.wrong.includes(q)));}
  if(result.pos<result.order.length){const a=keep(index)&&result.order[result.pos]===id?{choice:v.choice,options:v.currentOptions||[],locked:v.locked}:result.answers[result.order[result.pos]];
   if(a){result.choice=clone(a.choice);result.options=[...(a.options||[])];result.locked=!!a.locked;}
   const q=questions.get(result.order[result.pos]);if(q.type!=='truefalse'&&!result.options.length)result.options=shuffle([0,1,2,3]);
  }
  return valid(result)?result:null;
 }
 function load(){
  activeGrade=grade.value;activeExam=examSelect.value;const list=bank();questions=new Map(list.map(q=>[q.id,q]));positions=new Map(list.map((q,i)=>[q.id,i]));signature=JSON.stringify(list);
  state=null;pauseAuto=false;if(!list.length)return;
  try{const saved=JSON.parse(localStorage.getItem(key()));if(saved?.signature===signature&&valid(saved.state))state=saved.state;}catch{}
  if(!state&&activeGrade==='thpt')state=migrate();if(!state)state=fresh();pauseAuto=state.locked;
 }
 function stop(){clearTimeout(timer);timer=null;}
 function ready(){const q=question();return q.type==='truefalse'?Array.isArray(state.choice)&&q.statements.every((st,i)=>st.ungraded||typeof state.choice[i]==='boolean'):state.choice!==null;}
 function correct(){if(!ready())return false;const q=question();return q.type==='truefalse'?q.statements.every((st,i)=>st.ungraded||state.choice[i]===st.answer):(q.acceptedAnswers||[q.answer]).includes(state.options[state.choice]);}
 function autoNext(){stop();if(!pauseAuto&&location.hash==='#lam-bai'&&hasQuiz()&&state?.locked&&state.pos<state.order.length&&correct())timer=setTimeout(next,question().type==='truefalse'?1800:850);}
 function content(node,html){node.innerHTML=html;for(const image of node.querySelectorAll('img[src]')){const src=image.getAttribute('src');if(!/^(?:[a-z]+:|\/|#)/i.test(src))image.setAttribute('src','thpt/test/'+src);}}
 function render(){
  stop();if(!state)return;
  el('current').textContent=`${Math.min(state.pos+1,state.order.length)} / ${state.order.length}${state.review?' (làm lại)':''}`;
  el('right').textContent=state.correct.length;el('wrong').textContent=state.wrong.length;
  const done=state.pos>=state.order.length;el('quizArea').hidden=done;el('quizFinish').hidden=!done;
  if(done){el('score').hidden=true;el('finishTitle').textContent=state.wrong.length?'Bạn đã hoàn thành phần này.':'Chúc mừng! Bạn đã trả lời đúng tất cả câu hỏi! 🎉';el('reviewPrompt').hidden=!state.wrong.length;save();return;}
  const q=question(),box=el('options');box.replaceChildren();
  if(activeGrade==='thpt')content(el('question'),q.html);else el('question').textContent=q.prompt;
  if(q.type==='truefalse'){
   state.options=[];if(!Array.isArray(state.choice))state.choice=q.statements.map(()=>null);
   const table=document.createElement('div');table.className='tf-table';const head=document.createElement('div');head.className='tf-head';head.innerHTML='<span>Mệnh đề</span><span>Đúng</span><span>Sai</span>';table.append(head);
   q.statements.forEach((st,i)=>{
    const row=document.createElement('div');row.className='tf-row';const text=document.createElement('div');text.className='tf-statement';content(text,'<b>'+String.fromCharCode(97+i)+') </b>'+st.html);
    if(st.ungraded){const note=document.createElement('small');note.className='answer-help';note.style.display='block';note.textContent=st.note;text.append(note);}
    else if(state.locked){const good=state.choice[i]===st.answer;row.dataset.result=good?'correct':'wrong';const mark=document.createElement('span');mark.className='tf-mark';mark.textContent=good?'✓':'✗';mark.setAttribute('aria-label',good?'Trả lời đúng':'Trả lời sai');text.append(mark);}
    row.append(text);
    for(const value of [true,false]){const label=document.createElement('label');label.className='tf-cell';const input=document.createElement('input');input.type='radio';input.name='statement-'+i;input.value=String(value);input.checked=state.choice[i]===value;input.disabled=state.locked||!!st.ungraded;input.setAttribute('aria-label','Ý '+String.fromCharCode(97+i)+': '+(value?'Đúng':'Sai'));
     input.addEventListener('change',()=>{if(state.locked)return;state.choice[i]=value;el('check').disabled=!ready();save();});label.append(input);row.append(label);}
    table.append(row);
   });box.append(table);
  }else{
   if(!state.options.length)state.options=shuffle([0,1,2,3]);
   state.options.forEach((original,index)=>{
    const label=document.createElement('label');label.className='q-option';if(state.choice===index)label.classList.add('selected');
    const input=document.createElement('input');input.type='radio';input.name='answer';input.value=String(index);input.checked=state.choice===index;input.disabled=state.locked;
    input.addEventListener('change',()=>{if(state.locked)return;state.choice=index;box.querySelectorAll('.q-option').forEach((item,i)=>item.classList.toggle('selected',i===index));el('check').disabled=false;save();});
    const text=document.createElement('span');if(activeGrade==='thpt')content(text,'<b>'+ 'ABCD'[index]+'. </b>'+q.optionsHtml[original]);else text.textContent=`${'ABCD'[index]}. ${q.options[original]}`;label.append(input,text);box.append(label);
   });
  }
  el('check').hidden=state.locked;el('check').disabled=!ready();el('next').hidden=!state.locked||(correct()&&!pauseAuto);
  const feedback=el('feedback');feedback.hidden=!state.locked;feedback.className='q-feedback';
  if(state.locked){const ok=correct();feedback.classList.add(ok?'ok':'no');feedback.textContent=ok?(pauseAuto?'Đúng!':'Đúng! Đang chuyển sang câu tiếp theo…'):(q.type==='truefalse'?'Có ý trả lời sai.':'Sai.');}
  save();autoNext();
 }
 function next(){if(!state||!state.locked||state.pos>=state.order.length)return;stop();state.pos++;pauseAuto=false;state.choice=null;state.options=[];state.locked=false;render();}
 el('quizForm').addEventListener('submit',event=>{event.preventDefault();if(!state||state.locked||state.pos>=state.order.length||!ready())return;const q=question(),ok=correct();state.correct=state.correct.filter(id=>id!==q.id);state.wrong=state.wrong.filter(id=>id!==q.id);state[ok?'correct':'wrong'].push(q.id);state.locked=true;pauseAuto=false;render();if(!ok)el('next').focus();});
 el('next').addEventListener('click',next);
 el('reviewWrong').addEventListener('click',()=>{if(!state.wrong.length)return;stop();state.order=ordered(state.wrong);state.pos=0;state.review=true;pauseAuto=false;state.choice=null;state.options=[];state.locked=false;render();});
 const resetDialog=el('resetDialog');
 el('resetTest').addEventListener('click',()=>{
  resetDialog.returnValue='';
  resetDialog.showModal();
 });
 resetDialog.addEventListener('close',()=>{
  if(resetDialog.returnValue!=='reset')return;
  stop();pauseAuto=false;state=fresh();render();
 });
 bindTestCounters({right:el('rightStat'),wrong:el('wrongStat'),token:()=>activeGrade+':'+activeExam+':'+state.pos+':'+state.order[state.pos],available:()=>!el('quiz').hidden&&!!state&&state.pos<state.order.length,
 isCorrect:correct,
 show:()=>{stop();state.locked=false;const q=question();if(q.type==='truefalse')state.choice=q.statements.map(st=>st.ungraded?null:st.answer);else state.choice=state.options.indexOf(q.answer);pauseAuto=true;render();},
 advance:()=>{el('quizForm').dispatchEvent(new Event('submit',{cancelable:true}));next();},
 previous:()=>{if(el('quiz').hidden||!state||state.pos<=0)return;stop();save();const a=state.answers?.[state.order[state.pos-1]];state.pos--;state.choice=clone(a?.choice??null);state.options=[...(a?.options||[])];state.locked=a?.locked||false;pauseAuto=state.locked;render();}
 });
 function view(){
  stop();
  const chapter=ITBook.sync(),available=hasQuiz(),testing=available&&location.hash==='#lam-bai';
  const quiz=el('quiz'),heading=chapter.querySelector('header');
  if(practiceTab.parentElement!==heading)heading.append(practiceTab);
  if(quiz.parentElement!==chapter)chapter.append(quiz);
  for(const value of ['10','11','12','thpt'])el(`grade-${value}`).hidden=value!==grade.value;
  quiz.closest('main').querySelector('.showing-practice')?.classList.remove('showing-practice');
  chapter.classList.toggle('showing-practice',testing);
  quiz.hidden=!testing;
  practiceTab.hidden=!available;
  practiceTab.textContent=testing?'Lý thuyết':'Làm bài';
  quiz.setAttribute('aria-label',`Kiểm tra Tin học ${grade.value}`);
  document.title=`Tin học ${grade.value} · ${testing?'Làm bài':'Tóm tắt kiến thức'}`;
  saveView(testing);
  if(testing)render();
 }
 function switchView(testing){save();const hash=testing?'#lam-bai':'#ly-thuyet';if(location.hash!==hash)history.pushState(null,'',hash);view();}
 practiceTab.addEventListener('click',()=>switchView(el('quiz').hidden));
 grade.addEventListener('change',()=>{save();stop();const bookmarked=ITBook.bookmarkedGrade();if(bookmarked&&bookmarked!==grade.value)history.replaceState(null,'','#ly-thuyet');load();view();});examSelect.addEventListener('change',()=>{save();stop();load();view();});
 window.addEventListener('hashchange',()=>{const bookmarked=ITBook.bookmarkedGrade();if(bookmarked&&bookmarked!==grade.value){save();grade.value=bookmarked;load();}view();});window.addEventListener('pagehide',()=>{save();stop();});window.addEventListener('pageshow',view);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){save();stop();}else autoNext();});
 restoreView();load();view();
})();
