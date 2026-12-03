const chapters = [...document.querySelectorAll('.chapter')];
const links = [...document.querySelectorAll('nav a[data-chapter]')];
const sidebar = document.querySelector('#sidebar');
const menu = document.querySelector('#menu');
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
let currentId;
let currentSectionId;
function showChapter(id, scroll = false) {
  const target = document.getElementById(id);
  const current = chapters.find(chapter => chapter.id === id) || target?.closest('.chapter') || chapters[0];
  currentId = current.id;
  chapters.forEach(chapter => { chapter.hidden = chapter !== current; });
  links.forEach(link => link.classList.toggle('active', link.hash === `#${currentId}`));
  document.querySelectorAll('.submenu').forEach(submenu => {
    const parent = links.find(link => link.getAttribute('aria-controls') === submenu.id);
    const expanded = parent?.hash === `#${currentId}`;
    submenu.hidden = !expanded;
    parent?.setAttribute('aria-expanded', String(expanded));
  });
  const subsections = [...current.querySelectorAll('.subsection')];
  const selected = target?.closest('.subsection') || subsections[0];
  subsections.forEach(section => { section.hidden = section !== selected; });
  currentSectionId = selected?.querySelector('h3[id]').id || currentId;
  document.querySelectorAll('.submenu a').forEach(link => link.classList.toggle('active', link.hash === `#${currentSectionId}`));
  document.querySelector('#empty').hidden = true;
  save('python-book-chapter', currentSectionId);
  sidebar.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
  if (scroll) window.scrollTo({top: 0, behavior: 'instant'});
  updateReading();
}
const last = read('python-book-chapter');
const initialId = location.hash.slice(1) || last;
menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(sidebar.classList.toggle('open'))));
document.querySelectorAll('nav a').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  showChapter(link.hash.slice(1), true);
}));
addEventListener('hashchange', () => showChapter(location.hash.slice(1), true));
document.querySelector('#search').addEventListener('input', event => {
  const query = normalize(event.target.value.trim());
  const matches = chapters.filter((chapter, i) => {
    const match = normalize(chapter.textContent).includes(query);
    links[i].hidden = !match;
    return match;
  });
  document.querySelector('#search-status').textContent = query ? `${matches.length} chương phù hợp` : '';
  document.querySelector('#empty').hidden = matches.length > 0;
  if (matches.length) {
    showChapter(matches.some(c => c.id === currentId) ? currentSectionId : matches[0].id);
    // Keep the mobile menu open while typing a search.
    if (matchMedia('(max-width: 720px)').matches) {
      sidebar.classList.add('open'); menu.setAttribute('aria-expanded', 'true');
    }
  } else {
    document.querySelectorAll('.submenu').forEach(submenu => { submenu.hidden = true; });
    links.filter(link => link.hasAttribute('aria-controls')).forEach(link => link.setAttribute('aria-expanded', 'false'));
    chapters.forEach(chapter => { chapter.hidden = true; });
    links.forEach(link => link.classList.remove('active'));
  }
});
document.querySelectorAll('.copy').forEach(button => button.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(button.parentElement.querySelector('code').textContent);
    button.textContent = 'Đã sao chép';
  } catch { button.textContent = 'Hãy chọn mã để chép'; }
  setTimeout(() => { button.textContent = 'Sao chép'; }, 1800);
}));
let pending = false;
function updateReading() {
  pending = false;
  const height = document.documentElement.scrollHeight - innerHeight;
  document.querySelector('#progress').style.width = `${height > 0 ? scrollY / height * 100 : 0}%`;

}
addEventListener('scroll', () => { if (!pending) { pending = true; requestAnimationFrame(updateReading); } }, {passive:true});
addEventListener('resize', updateReading);
showChapter(initialId);
