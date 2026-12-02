'use strict';
FullPageTest.mount({
 root:'#fullTest',title:'Toán · Thi THPT',selectorLabel:'Đề thi',questionLabel:'Câu',lang:'vi',
 reviewAnswers:true,
 storagePrefix:'math-thpt-full-exams-v1:',
 exams:window.MATH_THPT_EXAMS,answerKeys:window.MATH_THPT_ANSWER_KEYS
});

// Native MathML does not wrap. Fit each expression to its text column.
const paper = document.querySelector('#paper');
const fitMath = () => {
 const expressions = [...paper.querySelectorAll('math')];
 for (const math of expressions) math.style.removeProperty('zoom');
 const scales = expressions.map(math => {
  const column = math.closest('.stem-line, .choice > span, .answer-prompt, td, th') || paper;
  const style = getComputedStyle(column);
  const available = column.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const natural = math.firstElementChild?.getBoundingClientRect().width || 0;
  return natural > available && available > 0 ? (available - 1) / natural : 1;
 });
 expressions.forEach((math, index) => {
  if (scales[index] < 1) math.style.zoom = scales[index];
 });
};
new MutationObserver(records => {
 if (records.some(record => [...record.addedNodes].some(node => node.matches?.('.question')))) fitMath();
}).observe(paper, { childList: true });
let previousWidth;
new ResizeObserver(([entry]) => {
 if (entry.contentRect.width === previousWidth) return;
 previousWidth = entry.contentRect.width;
 fitMath();
}).observe(paper);
