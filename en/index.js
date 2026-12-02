'use strict';
FullPageTest.mount({
 root:'#fullTest',
 title:'Tiếng Anh',selectorLabel:'Đề thi',questionLabel:'Question',lang:'en',
 storagePrefix:'en-full-exams-v1:',
 exams:window.ENGLISH_EXAMS,answerKeys:window.ENGLISH_ANSWER_KEYS
});
