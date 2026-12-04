/* Adapts existing subject-specific quizzes to the shared presentation.
   Existing answer checking, counter shortcuts, timers and storage stay intact. */
'use strict';
(() => {
 function mount(){
  const main=document.querySelector('main');
  const card=document.getElementById('quiz')||document.getElementById('question')?.closest('section.card')||document.querySelector('main>section.card');
  if(!main||!card)return;
  if(!main.hasAttribute('data-book-layout'))main.classList.add('test-layout');
  card.setAttribute('data-test-ui','');
  for(const id of ['right','wrong']){
   const stat=document.getElementById(id)?.parentElement;
   if(stat&&stat.tagName!=='BUTTON'){
    stat.tabIndex=0;stat.setAttribute('role','button');
    stat.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();stat.click();}});
   }
  }
  const reset=document.getElementById('resetTest');
  if(reset){
   reset.classList.add('test-reset');
   card.after(reset);
   const sync=()=>{reset.hidden=card.hidden||card.classList.contains('hidden');reset.classList.toggle('hidden',reset.hidden);};
   new MutationObserver(sync).observe(card,{attributes:true,attributeFilter:['class','hidden']});sync();
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
