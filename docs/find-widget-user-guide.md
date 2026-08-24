# VS Code-like Find Widget - Hướng dẫn sử dụng

Chào mừng bạn sử dụng tính năng tìm kiếm văn bản trên trang web giống như trải nghiệm trong VS Code. Tiện ích này giúp bạn tìm kiếm nội dung nhanh chóng, chính xác mà không làm thay đổi cấu trúc trang web gốc.

---

## 🚀 Cách cài đặt

1. Tải toàn bộ mã nguồn của dự án về máy.
2. Mở trình duyệt Chrome và truy cập `chrome://extensions/`.
3. Bật **Developer mode** (Chế độ nhà phát triển) ở góc trên bên phải.
4. Nhấn **Load unpacked** (Tải tiện ích đã giải nén).
5. Chọn thư mục dự án này để hoàn tất cài đặt.

---

## ⌨️ Phím tắt sử dụng

| Hành động                   | Tổ hợp phím                                   |
| :-------------------------- | :-------------------------------------------- |
| **Mở/Đóng Widget tìm kiếm** | `Ctrl+F` (Windows/Linux) hoặc `Cmd+F` (macOS) |
| **Đóng Widget**             | `Escape`                                      |

---

## 🔍 Cách sử dụng

1. **Kích hoạt**: Nhấn `Ctrl+F` (hoặc `Cmd+F`) trên bất kỳ trang web nào. Widget sẽ xuất hiện ở góc trên bên phải.
2. **Nhập từ khóa**: Con trỏ sẽ tự động đặt vào ô nhập liệu. Bạn có thể bắt đầu gõ từ khóa ngay lập tức.
3. **Tìm kiếm**:
   - Kết quả sẽ được tự động tô sáng màu vàng.
   - Kết quả đang được chọn sẽ tô sáng màu cam.
4. **Điều hướng**:
   - Nhấn `Enter` để chuyển đến kết quả tiếp theo.
   - Nhấn `Shift+Enter` để chuyển đến kết quả trước đó.
5. **Đóng tiện ích**:
   - Nhấn `Escape` hoặc nút "Close" trên Widget để ẩn tiện ích và khôi phục trạng thái làm việc của trang web.

---

## 💡 Lưu ý

- **Cô lập hoàn toàn**: Widget nằm trong Shadow DOM, nên giao diện của Widget không bị ảnh hưởng bởi CSS của website bạn đang truy cập.
- **Tô màu an toàn**: Tiện ích sử dụng CSS Highlight API hiện đại, không chèn thẻ `<mark>` hay làm hỏng cấu trúc HTML gốc, đảm bảo hiệu năng cao kể cả trên trang web rất dài.
