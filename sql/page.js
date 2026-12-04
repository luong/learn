'use strict';

(() => {
  const search = document.getElementById('search');
  const status = document.getElementById('search-status');
  const topics = [...document.querySelectorAll('#sql-topics a')].map(link => {
    const heading = document.getElementById(link.hash.slice(1));
    const submenu = document.getElementById(link.getAttribute('aria-controls'));
    return { link, heading, section: heading.closest('.chapter'), submenu };
  });
  const parents = topics.filter(topic => topic.submenu);
  const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

  function showTopic() {
    const target = document.getElementById(location.hash.slice(1));
    const active = topics.find(topic => topic.heading === target)
      ?? topics.find(topic => topic.section.contains(target))
      ?? topics[0];
    for (const { link, section, submenu } of parents) {
      const open = target !== null && active.section === section;
      submenu.hidden = !open;
      link.setAttribute('aria-expanded', String(open));
    }
    for (const { link, section } of topics) {
      const selected = link === active.link;
      section.hidden = section !== active.section;
      link.classList.toggle('active', selected);
      if (selected) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function filterTopics() {
    const query = normalize(search.value.trim());
    for (const { link } of topics) link.hidden = !normalize(link.textContent).includes(query);
    for (const { link, submenu } of parents) {
      if (submenu.querySelector('a:not([hidden])')) link.hidden = false;
    }
    status.hidden = topics.some(({ link }) => !link.hidden);
  }

  search.addEventListener('input', filterTopics);

  for (const { link, heading, submenu } of topics) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      showTopic();
      search.value = '';
      filterTopics();
      if (!submenu) BookLayout.setMenu(false);
      if (link.closest('.submenu')) heading.scrollIntoView();
      else window.scrollTo(0, 0);
    });
  }

  window.addEventListener('hashchange', showTopic);
  showTopic();
})();
