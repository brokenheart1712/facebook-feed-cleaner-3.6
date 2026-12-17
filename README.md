# Facebook Feed Cleaner 3.6

Tiện ích Chrome/Edge lọc nội dung News Feed Facebook. Mỗi bộ lọc có thể bật hoặc tắt độc lập trong popup.

## Bảng điều khiển

| Bộ lọc | Mặc định |
|---|---|
| Quảng cáo (Ad / Sponsored) | Bật |
| Trang/tài khoản chưa Follow hoặc chưa kết bạn | Bật |
| Nhóm chưa tham gia | Bật |
| Bài viết đề xuất | Bật |
| Reels / Thước phim | Bật |
| Stories | Bật |
| Gợi ý người / nhóm / trang | Bật |

Thiết lập được lưu tự động bằng Chrome Storage.

## Cài đặt

1. Chọn **Code → Download ZIP** và giải nén.
2. Mở `chrome://extensions` (Chrome) hoặc `edge://extensions` (Edge).
3. Bật **Developer mode**.
4. Chọn **Load unpacked**.
5. Chọn thư mục chứa `manifest.json`.
6. Tải lại Facebook.

## Cơ chế

- Quét bài đăng Facebook và nhãn quảng cáo ở vùng header/byline.
- Kiểm tra Follow/Add Friend và Join trong phần đầu bài đăng.
- Theo dõi DOM, text node và thuộc tính ARIA khi Facebook tải nội dung động.
- Có danh sách nhãn đa ngôn ngữ.
- Không dò từ khóa quảng cáo trong nội dung bài viết để tránh ẩn nhầm bài bình thường.

## Giới hạn

Facebook không cung cấp trạng thái bạn bè, theo dõi trang và thành viên nhóm một cách đầy đủ trong DOM. Bộ lọc quan hệ dựa trên nút/nhãn Facebook hiển thị; bài không có dấu hiệu quan hệ vẫn có thể lọt qua.

## Quyền riêng tư

- Chỉ chạy trên `https://www.facebook.com/*`.
- `storage`: lưu lựa chọn bộ lọc.
- Không gửi dữ liệu ra máy chủ bên ngoài.

## Phiên bản

- Facebook Feed Cleaner 3.6
- Manifest V3

## License

MIT.
