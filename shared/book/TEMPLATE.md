# Bố cục trang học

Toán, Python, Tin học và SQL dùng chung `shared/book/layout.css` và `shared/book/layout.js`. Nạp CSS riêng của môn sau CSS chung. Nạp JS chung trước JS của trang và sau khi HTML đã được đọc, hoặc dùng `defer` cho cả hai.

- Header dùng `.topbar`, tên trang dùng `.brand`, công cụ bên phải dùng `.tools`.
- Thanh bên có ID `sidebar`. Nút mobile có ID `menu`, `aria-controls="sidebar"`, `aria-expanded="false"` và một phần tử con `.menu-icon`.
- Nội dung nằm trong `main`, mỗi bài dùng `.chapter`. Dùng `.chapter-heading` cho tiêu đề và `.chapter-rule` trên tiêu đề hoặc hàng chứa tiêu đề để kẻ đường phân cách.
- Gọi `BookLayout.setMenu(false)` sau khi chọn bài. Nếu cần mở danh sách khi tìm kiếm, dùng `BookLayout.isMobile()` để kiểm tra.

Dữ liệu bài học, tìm kiếm và luyện tập thuộc từng môn.
