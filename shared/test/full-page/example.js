/* Chỉ đổi cấu hình, dữ liệu và đáp án. Chuỗi thường được hiển thị an toàn như text;
   {html: ...} chỉ dành cho HTML/MathML tin cậy do dự án quản lý. */
'use strict';
window.FULL_PAGE_EXAMPLE={
 root:'#fullTest',title:'Test mẫu',selectorLabel:'Đề thi',questionLabel:'Câu',lang:'vi',
 storagePrefix:'full-page-example-v1:',
 exams:[
  {id:'math-example',title:'Toán · Đề mẫu',count:3,blocks:[
   {type:'text',lines:['Phần I. Trắc nghiệm']},
   {type:'question',id:'math-mcq',number:1,stem:['Giá trị của biểu thức sau bằng bao nhiêu?',{html:'<math><msup><mn>2</mn><mn>3</mn></msup></math>'}],options:{A:'6',B:'8',C:'9',D:'16'}},
   {type:'text',lines:['Phần II. Đúng / Sai']},
   {type:'question',kind:'truefalse',id:'math-tf',number:2,stem:['Xét các khẳng định:'],statements:[{content:'a) 2 là số chẵn'},{content:'b) 3 là số chẵn'}]},
   {type:'text',lines:['Phần III. Trả lời ngắn']},
   {type:'question',kind:'short',id:'math-short',number:3,stem:['Tính các kết quả sau:'],fields:[{content:'a) 10 : 4'},{content:'b) 4 : 3'}]}
  ]},
  {id:'it-example',title:'Tin học · Đề mẫu',count:3,blocks:[
   {type:'question',id:'it-mcq',number:1,stem:['Đoạn chương trình sau in ra giá trị nào?',{code:'total = 0\nfor i in range(3):\n    total += i\nprint(total)'}],options:{A:'0',B:'2',C:'3',D:'6'}},
   {type:'question',kind:'truefalse',id:'it-tf',number:2,stem:['Trong Python:'],statements:[{content:{html:'<code>len([1, 2]) == 2</code>'}},{content:{html:'<code>3 // 2 == 1.5</code>'}}]},
   {type:'question',kind:'short',id:'it-short',number:3,stem:['Nhập từ khóa khai báo hàm trong Python'],fields:[{mode:'text'}]}
  ]}
 ],
 answerKeys:{
  'math-example':{answers:['B',[true,false],[2.5,4/3]]},
  'it-example':{answers:['C',[true,false],['def']]}
 }
};
FullPageTest.mount(window.FULL_PAGE_EXAMPLE);
