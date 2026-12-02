# Template hiện toàn bộ đề

Dùng khi cần hiện tất cả câu trên cùng trang, như tiếng Anh. Mẫu chạy được: `example.html`; dữ liệu Toán và Tin học: `example.js`. Các trang `en/thpt/index.html` và `math/thpt/index.html` dùng trực tiếp template này.

Tạo trang mới bằng cách chép `example.html` và `example.js`, chỉnh đường dẫn `core.js`, `full-page.css`, `full-page.js` tới `shared/test/`. Chỉ thay cấu hình truyền vào `FullPageTest.mount()`; không chép hoặc sửa engine tại từng môn. Mỗi trang dùng một instance.

- `root`: selector của phần tử chứa bài test.
- `title`, `selectorLabel`, `questionLabel`, `lang`: tên môn, nhãn dropdown, nhãn câu và ngôn ngữ nội dung.
- `storagePrefix`: khóa riêng cho trang; tiến độ tiếp tục tách riêng từng đề. Không đổi khi cập nhật trang đã có người làm. Nếu chuyển trang sang thư mục mới, truyền `storagePath` bằng đường dẫn cũ để giữ tiến độ.
- `exams`: danh sách `{id, title, count, blocks}`. ID đề/câu phải cố định và duy nhất. `count` bằng số block `type: 'question'`; `number` liên tiếp từ 1. Giữ thứ tự block, phương án và các ý đúng/sai theo dữ liệu.
- `answerKeys`: object theo ID đề, mỗi giá trị có `answers`, một đáp án cho mỗi câu theo `number`. Trắc nghiệm dùng chữ A/B/C/D; đúng/sai dùng mảng boolean; trả lời ngắn dùng mảng số hoặc chuỗi. Trắc nghiệm có nhiều đáp án được chấp nhận dùng `acceptedAnswers: {1: ['A', 'C']}`.

Block văn bản: `{type: 'text', lines: [...]}`. Block câu hỏi có `type: 'question'`, `id`, `number`, `stem: [...]` và:

- Trắc nghiệm: `options: {A: ..., B: ..., C: ..., D: ...}`; bỏ `kind` hoặc dùng `kind: 'mcq'`.
- Đúng/sai: `kind: 'truefalse'`, `statements: [{content: ...}, ...]`. Giữ thứ tự ý, Đúng trước Sai. Cả câu đúng khi tất cả các ý đúng.
- Trả lời ngắn: `kind: 'short'`, `fields: [{content: ...}, ...]`; nếu bỏ `fields`, có một ô nhập số. Dùng `mode: 'text'` cho kết quả dạng chữ, chấm phân biệt hoa/thường sau khi bỏ khoảng trắng đầu/cuối. Số nhận dấu phẩy, dấu chấm hoặc phân số; nhận kết quả chính xác và kết quả làm tròn hai chữ số. Cả câu đúng khi tất cả các ô đúng. Luôn hiện note chuẩn từ `TestCore.shortAnswerNote`.

Nội dung `stem`, `lines`, phương án và `content`: chuỗi thường là text; `{html: '...'}` để hiển thị MathML/HTML **tin cậy của dự án**; `{code: '...'}` để hiển thị code đúng thụt dòng. Không đưa HTML từ người dùng hoặc nguồn chưa kiểm tra vào `html`. Dùng MathML cho công thức, không chuyển thành ảnh hay LaTeX thô.

Đặt phần đầu đề trong block văn bản đầu tiên, dùng lớp `exam-masthead` để hiển thị hai cột và đường kẻ phân cách. Chỉ ghi thông tin xác định được từ đề nguồn, bỏ dòng số trang.

Bảng số câu nổi bên phải báo câu đã trả lời bằng màu xanh dương, câu đúng bằng xanh lá và câu sai bằng đỏ sau khi chấm. Nút Hoàn tất mở hộp xác nhận khi đã trả lời đủ. Hộp kết quả có nút Xem đáp án. Phương án đã chọn vẫn được đánh dấu. Trắc nghiệm và trả lời ngắn hiện ✓ khi đúng, hoặc ✕ kèm đáp án đúng khi sai. Từng ý đúng/sai chỉ hiện ✓ hoặc ✕. Ghi chú làm tròn nằm bên trái ô nhập cuối cùng.

Sau khi nộp, nút trên header chuyển thành Làm lại và mở hộp xác nhận trước khi xóa bài. Nhấp đúp chữ Đề thi để điền đáp án mà chưa nộp bài. Nhấp đúp lần nữa để xóa các câu trả lời của đề hiện tại. Tiến độ, kết quả và trạng thái xem đáp án được lưu riêng theo đề.

Template này giữ thứ tự toàn bộ đề như tiếng Anh; không tự trộn dữ liệu khi render. Nếu đề Toán/Tin học yêu cầu xếp phần, độ khó hoặc trộn phương án, chuẩn bị và lưu thứ tự ổn định cùng ánh xạ đáp án trước khi truyền dữ liệu. Khung hiện từng câu LG1/mt11 vẫn ở `../example.html` và có quy tắc riêng trong `../TEMPLATE.md`.

Kiểm tra: `node shared/test/full-page/check.cjs`, `node en/thpt/check.cjs` và kiểm tra Chrome khi đổi giao diện/logic. Mẫu có đủ Toán, Python, trắc nghiệm, đúng/sai và trả lời ngắn nhiều ô để kiểm tra tái sử dụng.
