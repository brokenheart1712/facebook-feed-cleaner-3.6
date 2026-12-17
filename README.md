# Facebook Feed Cleaner 3.6

Tiện ích mở rộng dành cho Chrome và Microsoft Edge, hỗ trợ lọc quảng cáo và một số nội dung đề xuất trên Facebook để News Feed gọn gàng hơn.

## Tính năng

- Ẩn bài viết được Facebook đánh dấu **Ad / Sponsored**.
- Ẩn bài viết có nhãn nội dung đề xuất.
- Ẩn liên kết và khu vực Reels / Thước phim được nhận diện.
- Ẩn bài viết có nút **Follow / Theo dõi** ở khu vực thông tin tác giả.
- Ẩn một số khu vực gợi ý người dùng, nhóm và trang.
- Bật hoặc tắt riêng từng bộ lọc ngay trong popup của tiện ích.

## Cài đặt trên Chrome

1. Tải source code bằng nút **Code → Download ZIP** hoặc clone repository.
2. Giải nén file ZIP vào một thư mục.
3. Mở `chrome://extensions`.
4. Bật **Developer mode (Chế độ dành cho nhà phát triển)**.
5. Chọn **Load unpacked (Tải tiện ích đã giải nén)**.
6. Chọn thư mục chứa file `manifest.json`.
7. Tải lại trang Facebook.

## Cài đặt trên Microsoft Edge

1. Tải và giải nén source code.
2. Mở `edge://extensions`.
3. Bật **Developer mode**.
4. Chọn **Load unpacked**.
5. Chọn thư mục chứa file `manifest.json`.
6. Tải lại trang Facebook.

## Tùy chỉnh bộ lọc

Nhấn biểu tượng tiện ích trên thanh công cụ trình duyệt để bật hoặc tắt từng mục:

| Bộ lọc | Nội dung |
|---|---|
| Quảng cáo | Ad / Sponsored |
| Bài viết đề xuất | Suggested posts |
| Reels | Reels / Thước phim |
| Follow | Bài viết từ tài khoản có nút Follow |
| Gợi ý | Người dùng, nhóm và trang được đề xuất |

Thiết lập được lưu bằng Chrome Storage và giữ nguyên sau khi đóng trình duyệt.

## Cập nhật

Tải phiên bản source mới, giải nén vào thư mục mong muốn, sau đó mở trang quản lý tiện ích và nhấn **Reload** tại Facebook Feed Cleaner.

## Quyền truy cập và quyền riêng tư

- `storage`: lưu trạng thái bật/tắt các bộ lọc.
- Chạy trên `https://www.facebook.com/*`.
- Không tích hợp analytics, quảng cáo riêng hoặc mã theo dõi bên thứ ba.
- Tiện ích xử lý nội dung hiển thị trên trang; không chặn request quảng cáo ở tầng mạng.

## Giới hạn

Facebook thường xuyên thay đổi cấu trúc trang, nhãn và cách hiển thị nội dung. Vì vậy, khả năng nhận diện có thể thay đổi theo giao diện, ngôn ngữ và các bản cập nhật của Facebook. Một số nội dung có thể chưa được nhận diện hoặc bị ẩn nhầm.

## Phiên bản

- Tên: **Facebook Feed Cleaner**
- Version: **3.6.0**
- Manifest: **Version 3**

## License

MIT. Xem file [LICENSE](LICENSE).