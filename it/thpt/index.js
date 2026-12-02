'use strict';

const ministry = 'BỘ GIÁO DỤC VÀ ĐÀO TẠO';
const official = 'ĐỀ THI CHÍNH THỨC';
const headers = {
  '2026-chinh-thuc': [ministry, official, 'KỲ THI TỐT NGHIỆP TRUNG HỌC PHỔ THÔNG NĂM 2026', 'Môn thi'],
  '2026-ha-noi': ['SỞ GIÁO DỤC VÀ ĐÀO TẠO HÀ NỘI', 'ĐỀ CHÍNH THỨC', 'KỲ KIỂM TRA KHẢO SÁT CHẤT LƯỢNG HỌC SINH LỚP 12 CẤP THPT NĂM HỌC 2025–2026', 'Môn'],
  '2026-an-giang': ['SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH AN GIANG', official, 'KỲ THI THỬ TỐT NGHIỆP THPT NĂM 2026', 'MÔN'],
  '2025-chinh-thuc': [ministry, official, 'KỲ THI TỐT NGHIỆP TRUNG HỌC PHỔ THÔNG NĂM 2025', 'Môn thi'],
  '2025-tham-khao': [ministry, 'ĐỀ THAM KHẢO', 'KỲ THI TỐT NGHIỆP THPT TỪ NĂM 2025', 'MÔN']
};
const letter = index => 'ABCD'[index];
const rich = html => ({html: html.replace(/(<img\b[^>]*\bsrc=")m\//gi, '$1test/m/')});
const textBlock = (...lines) => ({type: 'text', lines});

function examHeader(id) {
  const [issuer, designation, title, subject] = headers[id];
  return textBlock({html: `<span class="exam-masthead">
    <span><strong>${issuer}</strong><br>${designation}</span>
    <span><strong>${title}</strong><br><strong>${subject}: TIN HỌC</strong><br>
    <em>Thời gian làm bài: 50 phút, không kể thời gian phát đề</em></span>
  </span>`});
}

function questionStem(html) {
  const firstParagraph = html.match(/^<p>(.*?)<\/p>([\s\S]*)$/);
  if (!firstParagraph) return ['', rich(html)];
  const [, first, rest] = firstParagraph;
  return rest ? [rich(first), rich(rest)] : [rich(first)];
}

const answerKeys = {};
const exams = window.TEST_DATA.exams.map(exam => {
  const answers = [];
  const acceptedAnswers = {};
  const blocks = [
    examHeader(exam.id),
    textBlock(rich('<strong>PHẦN I.</strong> CHỌN MỘT PHƯƠNG ÁN CHO MỖI CÂU.'))
  ];
  exam.questions.forEach((question, index) => {
    const [part, sourceNumber] = question.sourceNumber.split('.');
    const number = index + 1;
    const block = {
      type: 'question', id: question.id, kind: question.type, number,
      label: `Câu ${sourceNumber}. `, stem: questionStem(question.html)
    };
    if (question.type === 'mcq') {
      block.options = Object.fromEntries(question.optionsHtml.map((option, i) => [letter(i), rich(option)]));
      answers.push(letter(question.answer));
      if (question.acceptedAnswers) acceptedAnswers[number] = question.acceptedAnswers.map(letter);
    } else {
      if (part === 'II' && sourceNumber === '1') {
        blocks.push(textBlock(
          rich('<strong>PHẦN II.</strong> CHỌN ĐÚNG HOẶC SAI CHO TỪNG Ý A, B, C, D.'),
          'Bản luyện tập gồm cả hai phần riêng: Khoa học máy tính và Tin học ứng dụng.'
        ));
      }
      block.statements = question.statements.map((statement, i) => ({
        content: rich(statement.html.replace(/^<p>/, `<p>${'abcd'[i]}) `))
      }));
      answers.push(question.statements.map(statement => statement.answer));
    }
    blocks.push(block);
  });
  answerKeys[exam.id] = {answers, acceptedAnswers};
  return {id: exam.id, title: exam.title, count: exam.questions.length, blocks};
});

FullPageTest.mount({
  root: '#fullTest',
  title: 'Tin học THPT',
  lang: 'vi',
  storagePrefix: 'it-thpt-full-exams-v1:',
  exams,
  answerKeys
});
