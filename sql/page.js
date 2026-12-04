'use strict';

(() => {
  const search = document.getElementById('search');
  const status = document.getElementById('search-status');
  const topics = [...document.querySelectorAll('#sql-topics a')].map(link => ({
    link,
    section: document.getElementById(link.hash.slice(1)).closest('section')
  }));
  const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

  function showTopic() {
    const target = document.getElementById(location.hash.slice(1));
    const active = topics.find(topic => topic.section.contains(target)) ?? topics[0];
    for (const { link, section } of topics) {
      const selected = section === active.section;
      section.hidden = !selected;
      link.classList.toggle('active', selected);
      if (selected) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function filterTopics() {
    const query = normalize(search.value.trim());
    for (const { link } of topics) link.hidden = !normalize(link.textContent).includes(query);
    status.hidden = topics.some(({ link }) => !link.hidden);
  }

  search.addEventListener('input', filterTopics);

  for (const { link } of topics) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      showTopic();
      search.value = '';
      filterTopics();
      BookLayout.setMenu(false);
      window.scrollTo(0, 0);
    });
  }

  window.addEventListener('hashchange', showTopic);
  showTopic();
})();
