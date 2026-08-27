# Extension Runtime Verification Guide

Sau khi thực hiện thay đổi code, bạn **bắt buộc** phải thực hiện quy trình kiểm tra 2 tầng: **Tầng Tĩnh (Static Analysis)** và **Tầng Động (Runtime)** trước khi kết luận tính năng hoạt động ổn định.

## 1. Tầng Tĩnh (Static Analysis & Testing)

Trước khi build, hãy đảm bảo code của bạn đạt chuẩn:

```bash
# Kiểm tra TypeScript, Linting, và Format
npm run check:all

# Chạy Unit Tests
npm run test
```

> **Lưu ý:** Nếu các lệnh này không `PASS`, đừng thực hiện build vì code có thể chứa lỗi logic hoặc không đúng style.

## 2. Tầng Động (Runtime Verification)

### Bước 1: Build project

```bash
npm run build
```

Sau lệnh này, thư mục `dist/` sẽ được cập nhật.

### Bước 2: Load Extension vào Chrome

1. Mở trình duyệt Chrome.
2. Truy cập: `chrome://extensions`
3. Bật **Developer mode** (góc trên bên phải).
4. Nhấn nút **Load unpacked** (góc trên bên trái).
5. Chọn thư mục `dist/` trong thư mục project của bạn.

> Sau mỗi lần **Reload** extension, hãy reload tab web cần kiểm tra hoặc mở một
> tab mới. Chrome không tự inject lại content script vào các tab đang mở.

### Bước 3: Verify Extension (Smoke Test Checklist)

| Bước               | Kiểm tra                                                                                     |
| :----------------- | :------------------------------------------------------------------------------------------- |
| **Load**           | Extension xuất hiện trong danh sách mà không có lỗi Manifest.                                |
| **Popup**          | Click icon hiện đúng giao diện React.                                                        |
| **Service Worker** | Nhấn **Inspect views / Service worker**. Không có lỗi đỏ (error) trong Console.              |
| **Storage**        | Lưu/Đọc data (nếu có tính năng) không bị lỗi.                                                |
| **Reload**         | Nhấn icon **Reload** trên thẻ extension, sau đó test lại popup/service worker vẫn hoạt động. |

---

> **Troubleshooting:** Nếu gặp lỗi runtime, hãy xem lại các logs tại Service Worker Console hoặc Content Script Console trên trang web đang được inject.
