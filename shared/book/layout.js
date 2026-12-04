'use strict';

window.BookLayout = (() => {
  const sidebar = document.getElementById('sidebar');
  const menu = document.getElementById('menu');
  const mobile = matchMedia('(max-width: 720px)');

  function setMenu(open) {
    sidebar.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }

  menu.addEventListener('click', () => setMenu(!sidebar.classList.contains('open')));

  return Object.freeze({
    setMenu,
    isMobile: () => mobile.matches
  });
})();
