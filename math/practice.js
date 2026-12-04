'use strict';
window.MathLandingPractice = (() => {
const host=document.getElementById('quiz');
const DATA=window.MATH_PRACTICE_TOPICS;
const el=id=>host.querySelector('#'+id);
let partIndex=0,order=[],pos=0,correctIds=new Set(),wrongIds=new Set(),locked=false,reviewMode=false,moveTimer,choice=null,currentOptions=[];
function shuffle(a){return TestCore.shuffle(a)}
const questionDifficulty=window.MATH_PRACTICE_DIFFICULTY;
function groupOrder(ids){return TestCore.ordered(ids,id=>questionDifficulty[partIndex][id],id=>DATA[partIndex].questions[id].type||'mcq')}
function stats(){el('right').textContent=correctIds.size;el('wrong').textContent=wrongIds.size}
function start(i){
 clearTimeout(moveTimer);partIndex=i;
 order=groupOrder(DATA[i].questions.map((_,index)=>index));
 pos=0;correctIds=new Set();wrongIds=new Set();reviewMode=false;
 el('finish').classList.remove('show');el('area').classList.remove('hidden');render();
}
function render(savedOptions=null){
 const topic=DATA[partIndex],nav=el('demoNav');nav.replaceChildren();nav.classList.toggle('hidden',!topic.mixedExercises);
 if(topic.mixedExercises){['Trắc nghiệm','Đúng / Sai','Trả lời ngắn'].forEach((name,i)=>{if(!topic.questions.some(q=>(q.type||'mcq')===['mcq','truefalse','short'][i]))return;const button=document.createElement('button');button.type='button';button.textContent=name;button.setAttribute('aria-pressed',String((topic.questions[order[pos]]?.type||'mcq')===['mcq','truefalse','short'][i]));button.onclick=()=>{clearTimeout(moveTimer);if(reviewMode||pos>=order.length){order=groupOrder(topic.questions.map((_,k)=>k));reviewMode=false}pos=order.findIndex(k=>(topic.questions[k].type||'mcq')===['mcq','truefalse','short'][i]);if(pos<0){order=groupOrder(topic.questions.map((_,k)=>k));pos=order.findIndex(k=>(topic.questions[k].type||'mcq')===['mcq','truefalse','short'][i])}el('finish').classList.remove('show');el('area').classList.remove('hidden');render()};nav.append(button)})}
 if(pos>=order.length){finish();return}
 locked=false;const q=topic.questions[order[pos]];el('part').textContent=topic.title;el('current').textContent=(pos+1)+' / '+order.length+(reviewMode?' (làm lại)':'');stats();el('question').innerHTML=q.html;
 el('exerciseMeta').textContent='';el('exerciseMeta').classList.add('hidden');
 choice=null;currentOptions=[];const box=el('options');box.replaceChildren();
 el('check').disabled=true;el('check').classList.remove('hidden');el('next').classList.add('hidden');el('feedback').className='feedback';el('feedback').textContent='';
 if(q.type==='mcq'&&q.issue){const note=document.createElement('p');note.className='answer-help';note.textContent=q.issue;box.append(note);el('check').classList.add('hidden');el('next').classList.remove('hidden');return}
 if(q.type==='truefalse'){
  choice=q.statements.map(st=>st.ungraded?null:null);const table=document.createElement('div');table.className='tf-table';const head=document.createElement('div');head.className='tf-head';head.innerHTML='<span>Mệnh đề</span><span>Đúng</span><span>Sai</span>';table.append(head);
  q.statements.forEach((statement,k)=>{const row=document.createElement('div');row.className='tf-row';const text=document.createElement('div');text.className='tf-statement';text.innerHTML='<b>'+String.fromCharCode(97+k)+') </b>'+statement.html;if(statement.ungraded){const note=document.createElement('small');note.className='answer-help';note.style.display='block';note.textContent=statement.note;text.append(note)}row.append(text);
   [true,false].forEach(value=>{const label=document.createElement('label');label.className='tf-cell';const input=document.createElement('input');input.type='radio';input.name='statement-'+k;input.disabled=!!statement.ungraded;input.value=String(value);input.setAttribute('aria-label','Ý '+String.fromCharCode(97+k)+': '+(value?'Đúng':'Sai'));input.onchange=()=>{if(locked)return;choice[k]=value;el('check').disabled=choice.some((v,k)=>v===null&&!q.statements[k].ungraded)};label.append(input);row.append(label)});table.append(row)
  });box.append(table);return
 }
 if(q.type==='short'&&q.answerFields){
  choice=q.answerFields.map(()=> '');
  q.answerFields.forEach((field,k)=>{const label=document.createElement('label');label.className='short-label';label.htmlFor='shortAnswer-'+k;label.innerHTML=field.labelHtml||field.label;const input=document.createElement('input');input.id='shortAnswer-'+k;input.type='text';input.className='short-input';input.autocomplete='off';input.placeholder=field.expression?'Nhập biểu thức theo t':'Nhập đáp án';input.oninput=()=>{if(locked)return;choice[k]=input.value;el('check').disabled=choice.some(v=>!v.trim())};box.append(label,input)});
  const note=document.createElement('p');note.className='answer-help';note.textContent=TestCore.shortAnswerNote||'Nếu kết quả là số thập phân, làm tròn đến 2 chữ số sau dấu phẩy.';box.append(note);return
 }
 if(q.type==='short'){
  if(q.issue){const note=document.createElement('p');note.className='answer-help';note.textContent=q.issue;box.append(note);el('check').classList.add('hidden');el('next').classList.remove('hidden');return}
  const label=document.createElement('label');label.htmlFor='shortAnswer';label.className='short-label';label.textContent='';label.hidden=true;const input=document.createElement('input');input.id='shortAnswer';input.type='text';input.inputMode='text';input.autocomplete='off';input.className='short-input';input.placeholder='Nhập kết quả';input.setAttribute('aria-label','Nhập kết quả');input.oninput=()=>{if(locked)return;choice=input.value;el('check').disabled=!choice.trim()};const note=document.createElement('p');note.className='answer-help';note.textContent=TestCore.shortAnswerNote||'Nếu kết quả là số thập phân, làm tròn đến 2 chữ số sau dấu phẩy.';box.append(label,input,note);return
 }
 currentOptions=savedOptions||shuffle(q.options.map((_,i)=>i));currentOptions.forEach((original,i)=>{const label=document.createElement('label');label.className='option';const input=document.createElement('input');input.type='radio';input.name='answer';input.value=i;const span=document.createElement('span');span.innerHTML='<b>'+ 'ABCD'[i]+'. </b>'+q.optionsHtml[original];input.onchange=()=>{if(locked)return;choice=i;box.querySelectorAll('.option').forEach(x=>x.classList.remove('selected'));label.classList.add('selected');el('check').disabled=false};label.append(input,span);box.append(label)})
}
function shortValue(value){return TestCore.number(value)}
function next(){clearTimeout(moveTimer);pos++;render()}

function expressionAt(raw,t){
 const str=String(raw).toLowerCase().replace(/,/g,'.').replace(/−/g,'-').replace(/×|·/g,'*').replace(/\s+/g,'').replace(/(\d|\)|t)(?=t|\()/g,'$1*').replace(/(t|\))(?=\d)/g,'$1*');
 const tokens=str.match(/\d+(?:\.\d*)?|\.\d+|t|[()+*/^\-]/g)||[];if(tokens.join('')!==str||tokens.length>100)throw Error('invalid');let k=0;
 function atom(){let a=tokens[k++];if(a==='('){const v=sum();if(tokens[k++]!==')')throw Error('parenthesis');return v}if(a==='t')return t;if(a&&/^(?:\d|\.)/.test(a))return Number(a);throw Error('atom')}
 function power(){let v=atom();if(tokens[k]==='^'){k++;v=Math.pow(v,unary())}return v}
 function unary(){if(tokens[k]==='+'){k++;return unary()}if(tokens[k]==='-'){k++;return -unary()}return power()}
 function product(){let v=unary();while(tokens[k]==='*'||tokens[k]==='/'){const op=tokens[k++],w=unary();v=op==='*'?v*w:v/w}return v}
 function sum(){let v=product();while(tokens[k]==='+'||tokens[k]==='-'){const op=tokens[k++],w=product();v=op==='+'?v+w:v-w}return v}
 const v=sum();if(k!==tokens.length||!Number.isFinite(v))throw Error('invalid');return v
}
function expressionMatches(raw,expected){try{return [0,0.5,1,2,7,13,40,100,257].every(t=>Math.abs(expressionAt(raw,t)-expressionAt(expected,t))<1e-8)}catch{return false}}

function shortAnswerMatches(raw,q){
 if(q.answerTexts){const norm=x=>String(x).trim().toLowerCase().replace(/[.!]$/g,'').replace(/\s+/g,' ');return q.answerTexts.some(v=>norm(raw)===norm(v))}
 const normalized=String(raw).trim().toLowerCase().replace(/\s+/g,'').replace(/−/g,'-');
 if(q.answerValue==='-infinity')return ['-∞','-inf','-infinity','-vocuc','-vôcùng'].includes(normalized);
 if(q.answerValue==='+infinity')return ['∞','+∞','inf','+inf','infinity','+infinity','+vo cuc','+vocuc','vocuc','vôcùng','+vôcùng'].includes(normalized);
 const value=shortValue(raw);if(!Number.isFinite(value))return false;
 if(Math.abs(value-q.answerValue)<1e-9)return true;
 return Number.isInteger(q.answerDecimals)&&Math.abs(value-Number(q.answerValue.toFixed(q.answerDecimals)))<1e-9;
}
function check(e){
 e.preventDefault();if(locked||choice===null||el('check').disabled)return;const id=order[pos],q=DATA[partIndex].questions[id];let ok;
 if(q.type==='truefalse'){if(choice.some((v,k)=>v===null&&!q.statements[k].ungraded))return;ok=q.statements.every((st,k)=>st.ungraded||choice[k]===st.answer);el('options').querySelectorAll('.tf-row').forEach((row,k)=>{if(q.statements[k].ungraded)return;const good=choice[k]===q.statements[k].answer;row.dataset.result=good?'correct':'wrong';const mark=document.createElement('span');mark.className='tf-mark';mark.textContent=good?'✓':'✗';mark.setAttribute('aria-label',good?'Trả lời đúng':'Trả lời sai');row.querySelector('.tf-statement').append(mark)})}
 else if(q.type==='short'){ok=q.answerFields?q.answerFields.every((field,k)=>field.expression?expressionMatches(choice[k],field.answerExpression):shortAnswerMatches(choice[k],{...field,answerDecimals:2})):shortAnswerMatches(choice,q)}
 else ok=(q.acceptedAnswers||[q.answer]).includes(currentOptions[choice]);
 locked=true;el('options').querySelectorAll('input').forEach(input=>input.disabled=true);el('check').classList.add('hidden');
 if(ok){correctIds.add(id);wrongIds.delete(id);el('feedback').className='feedback show ok';el('feedback').textContent='Đúng! Đang chuyển sang câu tiếp theo…';moveTimer=setTimeout(next,q.type==='truefalse'?1800:850)}else{correctIds.delete(id);wrongIds.add(id);el('feedback').className='feedback show no';el('feedback').textContent=q.type==='truefalse'?'Có ý trả lời sai.':'Sai.';el('next').classList.remove('hidden');el('next').focus()}stats()
}

function finish(){el('score').hidden=true;el('area').classList.add('hidden');el('finish').classList.add('show');stats();el('finishTitle').textContent=wrongIds.size?'Bạn đã hoàn thành phần này.':'Chúc mừng! Bạn đã trả lời đúng tất cả câu hỏi! 🎉';el('score').textContent='Đúng '+correctIds.size+' / '+DATA[partIndex].questions.filter(q=>!q.issue||q.type==='truefalse').length+' câu có thể chấm; còn '+wrongIds.size+' câu sai.';el('finishMessage').textContent='';el('reviewPrompt').classList.toggle('hidden',wrongIds.size===0)}
 const directory=location.pathname.replace(/index\.html$/,'');
 const prefix='quiz-progress-v2:';
 const key=prefix+directory;
 const earlierKeys=[prefix+directory+'landing.html',prefix+directory+'index.html',prefix+'/math/11/',prefix+'/math/11/index.html'];
 let store;
 for(const candidate of [key,...earlierKeys]){
  try{
   const saved=JSON.parse(localStorage.getItem(candidate));
   if(saved?.tests){store=saved;break;}
  }catch{}
 }
 store??={tests:{}};
 let restoring=false,active=null;
 const signature=value=>{let h=2166136261;for(const c of JSON.stringify(value))h=Math.imul(h^c.charCodeAt(0),16777619);return String(h>>>0)};
 
 const index=()=>partIndex,sig=()=>signature(DATA[partIndex].questions),clearTimer=()=>clearTimeout(moveTimer);
 const capture=()=>({order,pos,correct:[...correctIds],wrong:[...wrongIds],reviewMode,currentOptions,choice,locked, inputs:[...el('options').querySelectorAll('input')].map(x=>({value:x.value,checked:x.checked}))});
 function restore(v){
  const grouped=TestCore.reorderProgress(v.order,v.pos,id=>questionDifficulty[partIndex][id],id=>DATA[partIndex].questions[id].type||'mcq');
  if(grouped.changed){const oldId=v.order[v.pos],newId=grouped.order[grouped.position];const answer=newId===oldId?v:store.tests[String(partIndex)]?.answers?.[newId];v={...v,order:grouped.order,pos:grouped.position,currentOptions:answer?.currentOptions?.length?answer.currentOptions:undefined,choice:answer?.choice??null,locked:answer?.locked||false,inputs:answer?.inputs||[]};}
  clearTimeout(moveTimer);order=v.order;pos=v.pos;correctIds=new Set(v.correct);wrongIds=new Set(v.wrong);reviewMode=v.reviewMode;
  el('finish').classList.remove('show');el('area').classList.remove('hidden');render(v.currentOptions);
  if(pos<order.length){
   const inputs=[...el('options').querySelectorAll('input')];
   inputs.forEach((input,i)=>{const saved=v.inputs[i];if(!saved)return;if(input.type==='radio'){if(saved.checked){input.checked=true;input.dispatchEvent(new Event('change'))}}else{input.value=saved.value;input.dispatchEvent(new Event('input'))}});
   if(v.locked){check({preventDefault(){}}); clearTimeout(moveTimer);el('next').classList.remove('hidden');if(correctIds.has(order[pos]))el('feedback').textContent='Đúng!'}
  }
 }
 const fresh=()=>{start(partIndex);};

 function save(){if(restoring||active===null)return;try{const state=capture(),answers=store.tests[active]?.answers||{};if(pos<order.length)answers[order[pos]]={currentOptions:[...currentOptions],choice:state.choice,locked:state.locked,inputs:state.inputs};store.tests[active]={signature:sig(),state,answers};store.last=index();localStorage.setItem(key,JSON.stringify(store))}catch{}}
 function goPreviousTestAnswer(){
  if(pos<=0)return;clearTimer();save();
  const current=capture(),target=store.tests[active]?.answers?.[order[pos-1]];
  const v={...current,pos:pos-1,currentOptions:target?.currentOptions?.length?target.currentOptions:undefined,choice:target?.choice??null,locked:target?.locked||false,inputs:target?.inputs||[]};
  restoring=true;try{restore(v);}finally{restoring=false;}save();
 };
 const originalStart=start;
 start=function(...args){
  if(active===String(index()))save();restoring=true;try{originalStart(...args)}finally{restoring=false}active=String(index());
  const saved=store.tests[active];
  if(saved&&saved.signature===sig()){
   restoring=true;try{restore(saved.state)}catch{delete store.tests[active]}finally{restoring=false}
  }
  save();
 };
 const originalRender=render;
 render=function(...args){const result=originalRender(...args);save();return result};
 const resetDialog=el('resetDialog');
 el('resetTest').onclick=()=>{
  clearTimeout(moveTimer);
  resetDialog.returnValue='';
  resetDialog.showModal();
 };
 resetDialog.addEventListener('close',()=>{
  if(resetDialog.returnValue!=='reset'){
   if(locked)el('next').classList.remove('hidden');
   return;
  }
  clearTimeout(moveTimer);delete store.tests[String(index())];
  active=null;fresh();active=String(index());save();
 });
 for(const event of ['input','change','click','submit'])host.addEventListener(event,()=>queueMicrotask(save));
 window.addEventListener('pagehide',save);
 const show=()=>{clearTimeout(moveTimer);
 const q=DATA[partIndex].questions[order[pos]];if(!q)return;
 if(locked)render(currentOptions);
 if(q.type==='truefalse'){
  q.statements.forEach((st,k)=>{const x=el('options').querySelectorAll('.tf-row')[k]?.querySelector('input[value="'+st.answer+'"]');if(x&&!x.disabled){x.checked=true;x.dispatchEvent(new Event('change'))}});
 }else if(q.type==='short'){
  const answer=v=>v.answerTexts?.[0]??v.answerExpression??(v.answerValue==='+infinity'?'+inf':v.answerValue==='-infinity'?'-inf':String(v.answerValue));
  const fields=q.answerFields||[q];el('options').querySelectorAll('input').forEach((input,k)=>{input.value=answer(fields[k]);input.dispatchEvent(new Event('input'))});
 }else{const x=el('options').querySelectorAll('input')[currentOptions.indexOf(q.answer)];if(x){x.checked=true;x.dispatchEvent(new Event('change'))}}

 };
 bindTestCounters({right:el('right').parentElement,wrong:el('wrong').parentElement,
 token:()=>partIndex+':'+pos+':'+order[pos],available:()=>!host.hidden&&pos<order.length,
 isCorrect:()=>{const q=DATA[partIndex].questions[order[pos]];if(choice===null)return false;
 if(q.type==='truefalse')return q.statements.every((st,k)=>st.ungraded||choice[k]===st.answer);
 if(q.type==='short')return q.answerFields?q.answerFields.every((field,k)=>field.expression?expressionMatches(choice[k],field.answerExpression):shortAnswerMatches(choice[k],{...field,answerDecimals:2})):shortAnswerMatches(choice,q);
 return (q.acceptedAnswers||[q.answer]).includes(currentOptions[choice]);},
 show,advance:()=>{show();if(!locked)check({preventDefault(){}});next();},
 previous:()=>{if(!host.hidden)goPreviousTestAnswer();}
 });
el('form').onsubmit=check;
el('next').onclick=next;
el('reviewYes').onclick=()=>{
 order=groupOrder([...wrongIds]);pos=0;reviewMode=true;
 el('finish').classList.remove('show');el('area').classList.remove('hidden');render();
};
return {
 open(title){
  const index=DATA.findIndex(topic=>topic.title===title&&topic.questions.length);
  if(index<0)return false;
  if(host.hidden||active!==String(index)){
   start(index);host.hidden=false;
  }
  return true;
 },
 close(){
  clearTimeout(moveTimer);
  if(!host.hidden)save();
  host.hidden=true;
 }
};
})();
