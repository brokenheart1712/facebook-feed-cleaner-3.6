# Facebook Feed Cleaner 3.6

Tiện ích Chrome/Edge lọc nội dung News Feed Facebook theo dấu hiệu hiển thị trong từng bài đăng.

## Bộ lọc luôn bật

- Quảng cáo: Ad, Sponsored, Paid partnership và các nhãn tương đương ở phần đầu bài.
- Trang/tài khoản: ẩn bài nếu header có Follow / Theo dõi hoặc Add Friend / Thêm bạn bè.
- Nhóm: ẩn bài nếu header có Join / Tham gia / Request to join.
- Bài viết được đề xuất.
- Reels, Stories và các module gợi ý người/nhóm/trang.

## Cài đặt

1. Chọn **Code → Download ZIP** và giải nén.
2. Mở `chrome://extensions` (Chrome) hoặc `edge://extensions` (Edge).
3. Bật **Developer mode**.
4. Chọn **Load unpacked**.
5. Chọn thư mục chứa `manifest.json`.
6. Tải lại Facebook.

## Cơ chế

- Quét các bài đăng có landmark `role=article` và FeedUnit.
- Kiểm tra nhãn quảng cáo trong vùng header/byline, không dò từ khóa quảng cáo trong nội dung bài.
- Kiểm tra CTA Follow/Add Friend/Join trong header của bài.
- Theo dõi DOM, text node và thuộc tính ARIA khi Facebook tải nội dung động.
- Dùng danh sách nhãn đa ngôn ngữ.

## Giới hạn quan trọng

Facebook không cung cấp một cờ DOM đáng tin cậy cho biết người đăng có nằm trong danh sách bạn bè, trang đã Follow hay nhóm đã tham gia hay không. Do đó extension chỉ có thể kết luận khi Facebook hiển thị nhãn hoặc CTA quan hệ. Bài không có dấu hiệu quan hệ trong DOM có thể vẫn xuất hiện. Không có cách an toàn để đảm bảo “chặn sạch tuyệt đối” mọi nguồn không kết nối chỉ bằng việc đọc giao diện.

## Phiên bản

- Extension: Facebook Feed Cleaner
- Version: 3.6
- Manifest V3

## Privacy

Chạy trên Facebook, không gửi dữ liệu ra máy chủ bên ngoài và không tích hợp analytics.

## License

MIT.
