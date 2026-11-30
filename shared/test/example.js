/* Chỉ thay cấu hình và dữ liệu; không viết lại logic trong example.html. */
window.TEST_DATA = {
  "title": "Test mẫu",
  "selectorLabel": "Đề Thi",
  "exams": [
    {
      "title": "Đề mẫu",
      "questions": [
        {
          "id": "sample-1",
          "type": "mcq",
          "difficulty": 1000,
          "html": "2 + 3 bằng bao nhiêu?",
          "options": [
            "4",
            "5",
            "6",
            "7"
          ],
          "optionsHtml": [
            "4",
            "5",
            "6",
            "7"
          ],
          "answer": 1
        },
        {
          "id": "sample-2",
          "type": "truefalse",
          "difficulty": 2000,
          "html": "Xét tính đúng sai:",
          "statements": [
            {
              "html": "2 là số chẵn",
              "answer": true
            },
            {
              "html": "3 là số chẵn",
              "answer": false
            }
          ]
        },
        {
          "id": "sample-3",
          "type": "short",
          "difficulty": 2500,
          "html": "Tính 10 : 4",
          "answerValue": 2.5
        },
        {
          "id": "sample-4",
          "type": "essay",
          "difficulty": 4000,
          "html": "Giải thích vì sao tổng hai số chẵn là số chẵn<details><summary>Lời giải tham khảo</summary>2a + 2b = 2(a + b)</details><p>Tự đánh giá bài làm:</p>",
          "options": [
            "Đã làm đúng",
            "Cần ôn lại"
          ],
          "optionsHtml": [
            "Đã làm đúng",
            "Cần ôn lại"
          ],
          "answer": 0
        }
      ],
      "study": ""
    }
  ]
};
