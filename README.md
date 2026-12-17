# Facebook Feed Cleaner 3.6

Tiện ích mở rộng cho Chrome và Microsoft Edge, giúp lọc quảng cáo và các nội dung đề xuất trên Facebook.

## Tính năng

- Chặn bài viết có nhãn **Ad / Sponsored** hoặc dấu hiệu quảng cáo của Facebook.
- Chặn bài viết có nhãn **Suggested / Được đề xuất**.
- Chặn Reels / Thước phim.
- Ẩn toàn bộ khu vực Stories (có thể bật/tắt trong popup).
- Chặn bài từ trang/tài khoản chưa theo dõi bằng cách nhận diện CTA trong header bài đăng, kể cả nhãn bị Facebook chia nhỏ hoặc ẩn ký tự.
- Chặn bài từ nhóm chưa tham gia bằng CTA **Join / Tham gia** ở header bài đăng.\n- Chặn các khu vực gợi ý người dùng, nhóm và trang.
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
| Stories | Toàn bộ dải Stories |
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

## Cơ chế nhận diện

- Nhãn quảng cáo: kiểm tra text thường, ký tự Unicode vô hình, text bị chia thành từng span và sắp xếp bằng CSS, SVG sprite, `aria-labelledby`, nhãn trợ năng và liên kết giải thích quảng cáo `/ads/about`.
- Trang/tài khoản và nhóm: kiểm tra nhãn Follow/Join trong header của chính bài đăng; không lấy nút trong bài chia sẻ lồng nhau làm căn cứ.
- Theo dõi thay đổi DOM, text node và thuộc tính ARIA để bắt bài được Facebook tải hoặc cập nhật trễ.
- Có danh sách nhãn đa ngôn ngữ cho các locale phổ biến; nhãn ngoại ngữ quảng cáo chỉ được nhận khi xuất hiện đúng vị trí byline/explainer để giảm nhận nhầm nội dung bài viết.

## Lưu ý kỹ thuật

Facebook thường xuyên thay đổi cấu trúc DOM và nhãn nội dung. Một số bài có thể chưa bị nhận diện nếu Facebook không đưa ra nhãn hoặc tín hiệu quan hệ trong DOM. Bộ lọc không thể truy cập danh sách bạn bè/follow/group membership riêng tư của tài khoản để xác minh tuyệt đối.

## Phiên bản

- Tên: **Facebook Feed Cleaner**
- Version: **3.6**
- Manifest: **Version 3**

## License

MIT. Xem file [LICENSE](LICENSE).

## Tài liệu tham khảo kỹ thuật

- F.B. Sponsored/Ad Post Blocker: https://github.com/browseraddonsupport-wq/fb-sponsored-ad-post-blocker
- Feed Cleaner for Facebook: https://greasyfork.org/en/scripts/588918-feed-cleaner-for-facebook/code
