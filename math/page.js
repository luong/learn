'use strict';

const grade = document.getElementById('grade');
const topics = document.getElementById('topics');
const search = document.getElementById('search');
const lesson = document.getElementById('lesson');
const title = document.getElementById('lesson-title');
const practiceLink = document.getElementById('practice-link');
const body = document.getElementById('lesson-body');
const status = document.getElementById('status');

const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const gradeKey = 'math-landing-grade-v1';
const lessonKey = value => 'math-landing-lesson-v1:' + value;
function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function save(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}

function init() {
  const {grades: records, dialogs} = window.MATH_LANDING_CONTENT;
  const grades = new Map(records);
  const lessonGrades = new Map();
  for (const [value, record] of grades) {
    grade.add(new Option(record.label, value));
    for (const item of record.lessons) {
      lessonGrades.set(item.id, value);
      item.searchText = normalize(record.label + ' ' + item.title);
    }
  }
  const dialogTemplate = document.createElement('template');
  dialogTemplate.innerHTML = dialogs.join('');
  document.body.append(dialogTemplate.content);
  grade.disabled = false;
  let current;
  let practicing = false;

  function showTheory() {
    MathLandingPractice.close();
    practicing = false;
    body.hidden = false;
    practiceLink.textContent = 'Làm bài';
  }

  function renderTopics() {
    topics.replaceChildren();
    const query = normalize(search.value.trim());
    const currentGrade = grades.get(grade.value);
    const records = query ? grades.values() : [currentGrade];
    const groups = new Map();
    for (const record of records) {
      for (const item of record.lessons) {
        if (!item.searchText.includes(query)) continue;
        const key = query ? record.label : item.group || '';
        if (!groups.has(key)) {
          const list = document.createElement('div');
          if (key) {
            const heading = document.createElement('p');
            heading.className = 'topic-group';
            heading.textContent = key;
            list.append(heading);
          }
          groups.set(key, list);
          topics.append(list);
        }
        const link = document.createElement('a');
        link.href = '#' + item.id;
        link.textContent = item.title;
        if (item === current) {
          link.classList.add('active');
          link.setAttribute('aria-current', 'location');
        }
        groups.get(key).append(link);
      }
    }
    if (!groups.size) {
      const note = document.createElement('p');
      note.className = 'topic-group';
      note.textContent = query ? 'Không tìm thấy chủ đề.' : 'Chưa có chủ đề.';
      topics.append(note);
    }
  }

  function show(id, updateHash = false) {
    showTheory();
    const entries = grades.get(grade.value).lessons;
    current = entries.find(item => item.id === id) || entries[0];
    save(gradeKey, grade.value);
    lesson.hidden = !current;
    status.hidden = !!current;
    if (current) {
      title.textContent = current.title;
      practiceLink.hidden = !current.practice;

      body.innerHTML = current.html;
      save(lessonKey(grade.value), current.id);
    } else {
      body.replaceChildren();
      status.textContent = 'Chưa có nội dung cho khối này.';
    }
    if (updateHash) {
      const hash = current ? '#' + current.id : '';
      if (location.hash !== hash) history.pushState(null, '', location.pathname + location.search + hash);
    }
    renderTopics();
  }

  function restore() {
    const id = location.hash.slice(1);
    const saved = read(gradeKey);
    grade.value = lessonGrades.get(id) || (grades.has(saved) ? saved : '11');
    show(lessonGrades.has(id) ? id : read(lessonKey(grade.value)));
  }

  practiceLink.addEventListener('click', () => {
    if (practicing) {
      showTheory();
    } else if (current?.practice && MathLandingPractice.open(current.title)) {
      practicing = true;
      body.hidden = true;
      practiceLink.textContent = 'Lý thuyết';
    }
    window.scrollTo(0, 0);
  });
  grade.addEventListener('change', () => {
    search.value = '';
    show(read(lessonKey(grade.value)), true);
    window.scrollTo(0, 0);
  });
  search.addEventListener('input', () => {
    renderTopics();
    if (BookLayout.isMobile()) BookLayout.setMenu(true);
  });
  topics.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const id = link.hash.slice(1);
    grade.value = lessonGrades.get(id);
    show(id, true);
    BookLayout.setMenu(false);
    window.scrollTo(0, 0);
  });
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-theory-dialog]');
    if (trigger) document.getElementById(trigger.dataset.theoryDialog)?.showModal();
    if (event.target instanceof HTMLDialogElement) {
      const bounds = event.target.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) event.target.close();
    }
  });
  window.addEventListener('hashchange', restore);
  restore();
}

if (window.MATH_LANDING_CONTENT) init();
else status.textContent = 'Không tải được nội dung Toán. Hãy tải lại trang.';

let formulaFrame;
function scheduleFormulaFit() {
  if (formulaFrame) return;
  formulaFrame = requestAnimationFrame(() => {
    formulaFrame = null;
    const formulas = [...document.querySelectorAll('#content math, dialog[open] math')];
    const visible = formulas.filter(formula => formula.getClientRects().length);
    for (const formula of visible) {
      if (!formula.parentElement.classList.contains('formula-wrap')) {
        const wrapper = document.createElement('span');
        wrapper.className = 'formula-wrap';
        formula.before(wrapper);
        wrapper.append(formula);
      }
      formula.style.removeProperty('zoom');
    }
    const fits = visible.map(formula => {
      const available = formula.parentElement.getBoundingClientRect().width;
      const natural = formula.getBoundingClientRect().width;
      return natural > available && available > 0 ? (available - 1) / natural : 1;
    });
    visible.forEach((formula, i) => {
      if (fits[i] < 1) formula.style.zoom = fits[i];
    });
  });
}
new MutationObserver(scheduleFormulaFit).observe(document.body, {
  childList:true, subtree:true, attributes:true, attributeFilter:['hidden','open']
});
new ResizeObserver(scheduleFormulaFit).observe(document.getElementById('content'));
window.addEventListener('resize', scheduleFormulaFit);
scheduleFormulaFit();
