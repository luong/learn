'use strict';

window.ITBook = (() => {
  const grade = document.getElementById('grade');
  const search = document.getElementById('search');
  const status = document.getElementById('it-search-status');
  const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
  const lists = [...document.querySelectorAll('.it-topics')].map(nav => {
    const value = nav.id.split('-').pop();
    return {
      nav, value,
      links: [...nav.querySelectorAll('a')].map(link => ({
        link, id:link.hash.slice(1), searchable:normalize('Lớp '+value+' '+link.textContent)
      }))
    };
  });
  const saved = new Map();
  for(const {value} of lists){
    try{saved.set(value,localStorage.getItem('it-topic-v1:'+value));}catch{}
  }
  function bookmarkedGrade(){
    const id=location.hash.slice(1);
    return lists.find(list=>list.links.some(item=>item.id===id))?.value;
  }
  let currentId;
  function filter(){
    const query=normalize(search.value.trim());
    let found=false;
    for(const list of lists){
      for(const item of list.links)item.link.hidden=!!query&&!item.searchable.includes(query);
      list.nav.hidden=query?list.links.every(item=>item.link.hidden):list.value!==grade.value;
      if(!list.nav.hidden)found=true;
    }
    status.hidden=found||!query;
  }
  function sync(){
    const list=lists.find(list=>list.value===grade.value);
    const id=location.hash.slice(1);
    const selected=list.links.find(item=>item.id===id)
      ||list.links.find(item=>item.id===saved.get(grade.value))||list.links[0];
    currentId=selected.id;
    for(const {links} of lists){
      for(const {id,link} of links){
        const current=id===currentId;
        document.getElementById(id).hidden=!current;
        link.classList.toggle('active',current);
        if(current)link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
    }
    saved.set(grade.value,currentId);
    try{localStorage.setItem('it-topic-v1:'+grade.value,currentId);}catch{}
    filter();
    return document.getElementById(currentId);
  }

  for(const {value,links} of lists){
    for(const {link} of links){
      link.addEventListener('click',event=>{
        if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
        event.preventDefault();
        if(location.hash!==link.hash)history.pushState(null,'',link.hash);
        grade.value=value;
        grade.dispatchEvent(new Event('change'));
        BookLayout.setMenu(false);
        window.scrollTo(0,0);
      });
    }
  }
  grade.addEventListener('change',()=>{search.value='';});
  search.addEventListener('input',()=>{
    filter();
    if(BookLayout.isMobile())BookLayout.setMenu(true);
  });
  return {bookmarkedGrade,sync};
})();
