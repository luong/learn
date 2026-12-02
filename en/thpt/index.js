'use strict';
FullPageTest.mount({
 root:'#fullTest',
 title:'Tiếng Anh',selectorLabel:'Đề thi',questionLabel:'Question',lang:'en',
 storagePrefix:'en-full-exams-v1:',
 storagePath:location.pathname.replace(/\/thpt(?=\/(?:index\.html)?$)/,'').replace(/\/index\.html$/,'/'),
 exams:window.ENGLISH_EXAMS,answerKeys:window.ENGLISH_ANSWER_KEYS
});
