# Kế hoạch triển khai: VS Code-like Find Widget trên Webpage

Tệp này phác thảo kế hoạch chi tiết từng bước để triển khai tính năng **VS Code-like Find Widget** cho Chrome Extension, đảm bảo an toàn tuyệt đối cho DOM, hiệu năng tối ưu trên các trang lớn, khả năng cô lập giao diện hoàn toàn, và có độ bao phủ kiểm thử tự động (Unit/Integration Tests) cao.

---

## 📋 TRẠNG THÁI TỔNG QUAN

- **Trạng thái**: ⏳ Chờ Review (Pending Approval)
- **Kiến trúc chính**:
  - **Giao diện**: React 19 trong Shadow DOM (để cô lập 100% CSS khỏi website).
  - **Tô màu (Highlight)**: CSS Highlight API (không sửa đổi cấu trúc DOM, hiệu năng cực cao) + Fallback (nếu cần).
  - **Lập chỉ mục**: DOM TreeWalker + Logical Text Mapping (hỗ trợ so khớp xuyên qua các thẻ HTML khác nhau).
  - **Kiểm thử**: Vitest + JSDOM (bao phủ logic tìm kiếm regex, ranh giới từ, ánh xạ DOM Range).

---

## 🛠️ CHI TIẾT CÁC BƯỚC TRIỂN KHAI

### 🟩 Giai đoạn 0: Thiết lập Hạ tầng & Mocks Kiểm thử

_Chuẩn bị môi trường kiểm thử để các bài test tương tác DOM chạy trơn tru mà không bị crash do hạn chế của JSDOM._

- [x] **0.1.** Cập nhật `src/setupTests.ts` để mock các API nâng cao không có sẵn hoặc chưa đầy đủ trong JSDOM:
  - Mock `CSS.highlights` (thiết lập bộ lưu trữ giả lập để kiểm tra xem các Range có được thêm vào chính xác hay không).
  - Mock `Range.prototype.getBoundingClientRect` để tránh lỗi khi gọi các hàm đo đạc hình học để cuộn màn hình (`scrollIntoView`).
- [x] **0.2.** Kiểm tra chạy thử bộ test hiện tại bằng lệnh `npm run test` để đảm bảo không có lỗi cấu hình sẵn có.

---

### 🟩 Giai đoạn 1: Search Engine (Lõi tìm kiếm độc lập DOM)

_Phát triển mô-đun tìm kiếm thuần túy chỉ xử lý chuỗi (string), có khả năng viết Unit Test độc lập hoàn toàn mà không cần phụ thuộc vào trình duyệt hay DOM._

- [x] **1.1.** Tạo tệp định nghĩa kiểu dữ liệu `src/search/types.ts`:
- [x] **1.2.** Tạo tệp `src/search/SearchEngine.ts` chứa hàm xử lý tìm kiếm:
- [x] **1.3.** Viết bộ kiểm thử `src/search/SearchEngine.test.ts`:

---

### 🟩 Giai đoạn 2: DOM Text Indexing & Range Mapping

_Lập chỉ mục văn bản trên trang web bằng TreeWalker và ánh xạ vị trí so khớp ngược lại các DOM Node để tạo Range._

- [x] **2.1.** Tạo lớp `src/dom/DomTextIndexer.ts`:
- [x] **2.2.** Tạo lớp `src/dom/RangeMapper.ts`:
- [x] **2.3.** Viết bộ kiểm thử `src/dom/DomIndexer.test.ts` (chạy trên JSDOM):

---

### 🟩 Giai đoạn 3: Highlight Manager (Tô màu kết quả an toàn)

_Quản lý việc hiển thị màu sắc của các kết quả tìm thấy mà không can thiệp vào mã HTML gốc của website._

- [x] **3.1.** Tạo lớp `src/highlight/HighlightManager.ts`:
  - Sử dụng **CSS Highlight API** (`CSS.highlights`):
    - Đăng ký nhóm highlight cho tất cả kết quả: `CSS.highlights.set('myext-find-match', new Highlight(...allRanges))` (Màu vàng mặc định).
    - Đăng ký nhóm highlight riêng cho kết quả hiện tại: `CSS.highlights.set('myext-find-active-match', new Highlight(activeRange))` (Màu cam nổi bật).
  - Viết giải pháp **Fallback (chèn `<mark>`)** phòng trường hợp trang web chạy trên trình duyệt quá cũ không hỗ trợ CSS Highlight API (mặc dù Chromium hiện đại đều đã hỗ trợ). Fallback sẽ tách nhỏ text node bằng `splitText` và khôi phục bằng `Node.normalize()`.
  - Cung cấp hàm `clear()` để dọn dẹp sạch sẽ tất cả highlight khi đóng Widget hoặc thay đổi từ khóa tìm kiếm.
- [x] **3.2.** Định nghĩa style cho highlight trong file CSS toàn cục hoặc chèn vào trang:
  ```css
  ::highlight(myext-find-match) {
    background-color: #ffd60a;
    color: #000000;
  }
  ::highlight(myext-find-active-match) {
    background-color: #f77f00;
    color: #ffffff;
    outline: 1px solid #d62828;
  }
  ```

---

### 🟩 Giai đoạn 4: UI Widget (Giao diện React trong Shadow DOM)

_Thiết kế giao diện Widget nhỏ gọn, hiện đại, lấy cảm hứng từ VS Code Find Widget, cô lập hoàn toàn CSS._

- [x] **4.1.** Tạo giao diện CSS cô lập `src/find/find-widget.css`:
- [x] **4.2.** Tạo React Component `src/find/FindWidget.tsx`:
- [x] **4.3.** Tạo lớp bọc Shadow DOM `src/find/FindWidgetShadow.tsx`:
- [x] **4.4.** Thêm xử lý sự kiện click nút 'Close' trong `FindWidget.tsx` (truyền custom event từ Shadow DOM lên `KeyboardManager` để đóng widget và giải phóng React Root).
- [x] **4.5.** Kết nối `FindWidget.tsx` với `SearchEngine` và `HighlightManager` để thực hiện tìm kiếm và tô màu kết quả theo thời gian thực (kèm cơ chế debounce).

---

### 🟩 Giai đoạn 5: Keyboard Shortcuts & Integration

_Xử lý tổ hợp phím tắt Ctrl+F/Cmd+F để mở Widget và kiểm soát các phím điều hướng khi đang tìm kiếm._

- [x] **5.1.** Tạo mô-đun bắt phím tắt `src/content/keyboard.ts`:

---

---

### 🟩 Giai đoạn 6: Dynamic Page Handling & Lifecycle

_Xử lý dọn dẹp bộ nhớ, lắng nghe thay đổi của trang động, và cuộn màn hình tới kết quả._

- [x] **6.1.** Tích hợp cơ chế cuộn màn hình tới kết quả hiện tại (`scrollIntoView`):
- [x] **6.2.** Theo dõi trang động (Dynamic Pages):
- [x] **6.3.** Đảm bảo quy trình dọn dẹp sạch sẽ (Cleanup Lifecycle):

---

### 🟩 Giai đoạn 7: Đảm bảo Chất lượng & Kiểm thử Thực tế (QA & Verification)

_Kiểm thử chất lượng tĩnh, chạy build và kiểm thử trực quan trên Chrome._

- [x] **7.1.** Chạy bộ kiểm thử tự động của dự án:
- [x] **7.2.** Thực hiện kiểm tra chất lượng mã nguồn (Quality Checks):
- [x] **7.3.** Biên dịch dự án:
- [x] **7.4.** Kiểm thử trực quan (Manual QA) trên các trang web thực tế:

---

## 🚦 ĐỊNH NGHĨA HOÀN THÀNH (DEFINITION OF DONE)

Một tác vụ chỉ được coi là hoàn thành khi:

1. Toàn bộ mã nguồn chạy ổn định, không có lỗi runtime trên Console của trình duyệt.
2. Đã có ít nhất 2 bộ tệp kiểm thử tự động: một cho `SearchEngine` và một cho `DomTextIndexer` (bao phủ các ca kiểm thử cross-node).
3. Tất cả các lệnh kiểm tra chất lượng tĩnh (`check:tsc`, `check:lint`, `check:format`) và lệnh `npm run build` đều vượt qua thành công.
4. Có cơ chế cleanup hoàn hảo khi đóng widget, không để lại bất kỳ rác DOM hay Event Listener thừa thãi nào.

---

_Vui lòng xem xét kế hoạch trên. Tôi sẵn sàng lắng nghe mọi góp ý hoặc điều chỉnh của bạn trước khi bắt tay vào thực hiện!_
