# Khung chuẩn đã chốt

Mẫu chuẩn cho tất cả test về sau là bản `math/mt11/index.html` đã được người dùng chốt. Khung dưới đây đã đồng bộ lại với bản này.

Từ bản mt11 hiện tại: `example.html` là khung test, chép trực tiếp code làm bài LG1 giống mt11; `example.js` chỉ chứa cấu hình và dữ liệu mẫu. Đây là mẫu mặc định cho bài mới, thay cho engine `template.js` trước đó.

Tạo test: dùng `example.html`, đổi đường dẫn `core.js`, `test.css`, `legacy-ui.js` tới `shared/test/`; đổi đường dẫn `example.js` tới dữ liệu của trang. Chỉ sửa `window.TEST_DATA` gồm `title`, `selectorLabel`, `exams`. Mỗi đề có `title`, `study: ""`, `questions`; mỗi câu có ID cố định, difficulty và nội dung theo mẫu. Công thức dùng MathML. Trắc nghiệm có `options`, `optionsHtml`, `answer` (chỉ số từ 0); Đúng/Sai có `statements`; trả lời ngắn có `answerValue`; tự luận có lời giải và hai lựa chọn tự đánh giá theo mẫu.

Giữ nguyên giao diện và logic đã chốt: dropdown chọn đề; tiêu đề bên phải; ba bộ đếm; không hiện dòng số câu/mã đề trên nội dung; nút Làm lại ngoài khung; không có dòng thông báo lưu tiến độ. Số câu đúng hiện đáp án nếu chưa chọn đúng, nếu đã chọn đúng thì qua câu mới và không chọn sẵn. Số câu sai quay lại và khôi phục đáp án cũ. Đúng tự chuyển, sai chờ Next. Lưu tiến độ riêng từng đề, làm lại câu sai, không cộng điểm trùng. Không hiện dòng tổng kết số câu dưới lời hoàn thành.

`template.js` là engine cũ, còn giữ trong dự án nhưng không dùng làm khung cho test mới. Các trang cũ vẫn dùng các tiện ích chung và cách chấm đặc thù đã có. SQL hiện chưa có trình làm test; test SQL mới cũng dùng khung này.

Kiểm tra: `node shared/test/check.cjs`; kiểm tra thêm trên Chrome khi sửa logic/giao diện.


Thứ tự câu: phần 1 trắc nghiệm chọn một đáp án; phần 2 Đúng/Sai từng ý; phần 3 trả lời ngắn nhập đáp án. Tự luận nếu có ở cuối. Trong từng phần xếp độ khó tăng dần, đảo câu cùng độ khó. Áp dụng cả làm lại câu sai và chuẩn hóa tiến độ cũ, giữ kết quả đã chấm.

Tiến độ lưu ngay khi nhập/chọn đáp án; lưu thêm khi ẩn/đóng trang. Khóa lưu chuẩn hóa `/index.html` thành `/`. Khi sửa đề, đối chiếu ID và chữ ký từng câu: giữ câu không đổi, chỉ bỏ đáp án/kết quả của câu đã sửa hoặc xóa, thêm câu mới vào đúng phần. Giữ ID câu để khôi phục an toàn.

Mọi câu trả lời ngắn (một hay nhiều ô) luôn hiển thị `TestCore.shortAnswerNote`: “Nếu kết quả là số thập phân, làm tròn đến 2 chữ số sau dấu phẩy.”

Chỉ đảo phương án trắc nghiệm chọn một đáp án; giữ nguyên thứ tự các ý Đúng/Sai và thứ tự ô trả lời ngắn.

Câu Đúng/Sai: giữ nguyên thứ tự a, b, c, d theo đề gốc; cột Đúng trước, Sai sau; không đảo các ý hoặc hai lựa chọn này.

## Mẫu hiện toàn bộ đề trên một trang

Khi yêu cầu giao diện giống tiếng Anh (hiện hết câu, bảng số câu nổi, Hoàn tất và dialog kết quả), dùng template riêng tại [`full-page/example.html`](full-page/example.html). Hướng dẫn và dữ liệu mẫu Toán/Tin học ở [`full-page/TEMPLATE.md`](full-page/TEMPLATE.md). `en/thpt/index.html` đang dùng chung engine này. Khung hiện từng câu ở trên vẫn giữ nguyên cho các trang đang sử dụng.
