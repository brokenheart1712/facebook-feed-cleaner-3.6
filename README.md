# Facebook Feed Cleaner 3.6

Tiện ích mở rộng cho Chrome và Microsoft Edge, giúp lọc quảng cáo và các nội dung đề xuất trên Facebook.

## Tính năng

- Chặn bài viết có nhãn **Ad / Sponsored** hoặc dấu hiệu quảng cáo của Facebook.
- Chặn bài viết có nhãn **Suggested / Được đề xuất**.
- Chặn Reels / Thước phim.
- Chặn bài viết từ trang hoặc tài khoản chưa Follow (nhận diện nút **Follow / Theo dõi** ở đầu bài đăng).
- Chặn bài viết từ nhóm chưa tham gia (nhận diện nút **Join / Tham gia** ở đầu bài đăng).\n- Chặn các khu vực gợi ý người dùng, nhóm và trang.
- Bộ lọc quảng cáo luôn bật và không thể tắt.
- Cho phép bật/tắt độc lập các bộ lọc còn lại.

## Cài đặt trên Chrome

1. Chọn **Code → Download ZIP** để tải source code.
2. Giải nén file ZIP.
3. Truy cập `chrome://extensions`.
4. Bật **Developer mode (Chế độ dành cho nhà phát triển)**.
5. Chọn **Load unpacked (Tải tiện ích đã giải nén)**.
6. Chọn thư mục chứa `manifest.json`.
7. Tải lại Facebook.

## Cài đặt trên Microsoft Edge

1. Tải và giải nén source code.
2. Truy cập `edge://extensions`.
3. Bật **Developer mode**.
4. Chọn **Load unpacked** và chọn thư mục chứa `manifest.json`.
5. Tải lại Facebook.

## Tùy chỉnh

Nhấn biểu tượng tiện ích trên thanh công cụ để bật hoặc tắt các bộ lọc:

| Bộ lọc | Nội dung |
|---|---|
| Quảng cáo | Ad / Sponsored |
| Bài viết đề xuất | Suggested posts |
| Reels | Reels / Thước phim |
| Follow | Bài đăng từ trang / tài khoản chưa Follow |\n| Nhóm | Bài đăng từ nhóm chưa tham gia |
| Gợi ý | Người dùng, nhóm và trang |

Thiết lập được lưu trong Chrome Storage.

## Cập nhật phiên bản

Tải source code mới, giải nén và ghi đè thư mục cài đặt cũ. Mở trang quản lý tiện ích và nhấn **Reload**.

## Quyền riêng tư

- `storage`: lưu cấu hình bộ lọc.
- Chỉ chạy trên `https://www.facebook.com/*`.
- Không tích hợp analytics hoặc mã theo dõi bên thứ ba.
- Tiện ích ẩn nội dung trên giao diện; không chặn request quảng cáo ở tầng mạng.

## Lưu ý kỹ thuật

Facebook thường xuyên thay đổi cấu trúc DOM và nhãn nội dung. Vì vậy, khả năng nhận diện có thể khác nhau tùy giao diện, ngôn ngữ và phiên bản Facebook. Bộ lọc dựa trên dấu hiệu hiển thị và có thể cần cập nhật khi Facebook thay đổi.

## Phiên bản

- Tên: **Facebook Feed Cleaner**
- Version: **3.6**
- Manifest: **Version 3**

## License

MIT. Xem file [LICENSE](LICENSE).