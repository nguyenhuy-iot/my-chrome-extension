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
*Chuẩn bị môi trường kiểm thử để các bài test tương tác DOM chạy trơn tru mà không bị crash do hạn chế của JSDOM.*

- [ ] **0.1.** Cập nhật `src/setupTests.ts` để mock các API nâng cao không có sẵn hoặc chưa đầy đủ trong JSDOM:
  - Mock `CSS.highlights` (thiết lập bộ lưu trữ giả lập để kiểm tra xem các Range có được thêm vào chính xác hay không).
  - Mock `Range.prototype.getBoundingClientRect` để tránh lỗi khi gọi các hàm đo đạc hình học để cuộn màn hình (`scrollIntoView`).
- [ ] **0.2.** Kiểm tra chạy thử bộ test hiện tại bằng lệnh `npm run test` để đảm bảo không có lỗi cấu hình sẵn có.

---

### 🟩 Giai đoạn 1: Search Engine (Lõi tìm kiếm độc lập DOM)
*Phát triển mô-đun tìm kiếm thuần túy chỉ xử lý chuỗi (string), có khả năng viết Unit Test độc lập hoàn toàn mà không cần phụ thuộc vào trình duyệt hay DOM.*

- [ ] **1.1.** Tạo tệp định nghĩa kiểu dữ liệu `src/search/types.ts`:
  ```typescript
  export interface SearchOptions {
    caseSensitive: boolean;
    wholeWord: boolean;
    regex: boolean;
  }

  export interface MatchResult {
    start: number; // Chỉ số bắt đầu trên logical text
    end: number;   // Chỉ số kết thúc trên logical text
    text: string;  // Chuỗi khớp
  }
  ```
- [ ] **1.2.** Tạo tệp `src/search/SearchEngine.ts` chứa hàm xử lý tìm kiếm:
  - **Literal Search**: Tìm kiếm thường, xử lý không phân biệt hoa thường bằng cách chuyển đổi sang chữ thường (lowercase) hoặc dùng regex an toàn.
  - **Match Case & Whole Word**: Tự động chuyển đổi từ khóa thông thường thành regex với ranh giới từ `\b` nếu Whole Word được kích hoạt.
  - **Regex Search**: Tạo `new RegExp(query, flags)` trong khối `try-catch`. 
  - **An toàn Regex**:
    - Nếu Regex lỗi/chưa hoàn chỉnh: Trả về lỗi kiểm soát được (`error` string), không crash ứng dụng.
    - Xử lý trận đấu có độ dài bằng 0 (**Zero-length matches** như `^`, `$`, `\b`): Tự động tăng `lastIndex` của biểu thức chính quy lên 1 đơn vị sau mỗi lần khớp để tránh rơi vào vòng lặp vô hạn.
- [ ] **1.3.** Viết bộ kiểm thử `src/search/SearchEngine.test.ts`:
  - Kiểm tra tìm kiếm cơ bản, không phân biệt hoa thường.
  - Kiểm tra Match Case và Whole Word (so khớp ranh giới từ chuẩn xác).
  - Kiểm tra các biểu thức Regex đặc biệt (`foo\d+`, `\d{3}`, `(admin|root)`).
  - Kiểm tra lỗi Regex không hợp lệ (nhập `(`, `[`, v.v.).
  - Kiểm tra Regex zero-length (`\b`, `^`) không gây treo trình duyệt.
  - Kiểm tra ký tự Unicode có dấu tiếng Việt (ví dụ: `Hải Phòng`, `hải phòng`).

---

### 🟩 Giai đoạn 2: DOM Text Indexing & Range Mapping
*Lập chỉ mục văn bản trên trang web bằng TreeWalker và ánh xạ vị trí so khớp ngược lại các DOM Node để tạo Range.*

- [ ] **2.1.** Tạo lớp `src/dom/DomTextIndexer.ts`:
  - Sử dụng `document.createTreeWalker` với `NodeFilter.SHOW_TEXT` bắt đầu từ `document.body`.
  - Hàm lọc (`filter`): Bỏ qua các text node thuộc các tag: `SCRIPT`, `STYLE`, `NOSCRIPT`, `TEMPLATE`, `IFRAME`, và các node nằm trong Shadow DOM của chính Widget.
  - Thu thập danh sách các phân đoạn text:
    ```typescript
    export interface TextSegment {
      node: Text;
      text: string;
      start: number; // Offset bắt đầu trong logical text gộp
      end: number;   // Offset kết thúc trong logical text gộp
    }
    ```
  - Ghép nối các đoạn chữ này thành một chuỗi `logicalText` duy nhất.
- [ ] **2.2.** Tạo lớp `src/dom/RangeMapper.ts`:
  - Hàm `mapMatchToRange(match: MatchResult, segments: TextSegment[]): Range`:
    - Tìm kiếm phân đoạn chứa `match.start` (để làm `startContainer` và tính `startOffset`).
    - Tìm kiếm phân đoạn chứa `match.end` (để làm `endContainer` và tính `endOffset`).
    - Tạo và trả về một đối tượng `Range` chuẩn của DOM.
    - Hỗ trợ hoàn hảo so khớp xuyên node (**cross-node match**, ví dụ: từ khóa nằm một phần trong thẻ `<strong>` và phần còn lại ở ngoài).
- [ ] **2.3.** Viết bộ kiểm thử `src/dom/DomIndexer.test.ts` (chạy trên JSDOM):
  - Kiểm tra lập chỉ mục trên một phần tử đơn giản.
  - Kiểm tra lập chỉ mục bỏ qua các tag `script`/`style` không được phép.
  - Kiểm tra tạo Range chính xác cho so khớp chéo nhiều thẻ (`<div>Hello <strong>world</strong>!</div>`).

---

### 🟩 Giai đoạn 3: Highlight Manager (Tô màu kết quả an toàn)
*Quản lý việc hiển thị màu sắc của các kết quả tìm thấy mà không can thiệp vào mã HTML gốc của website.*

- [ ] **3.1.** Tạo lớp `src/highlight/HighlightManager.ts`:
  - Sử dụng **CSS Highlight API** (`CSS.highlights`):
    - Đăng ký nhóm highlight cho tất cả kết quả: `CSS.highlights.set('myext-find-match', new Highlight(...allRanges))` (Màu vàng mặc định).
    - Đăng ký nhóm highlight riêng cho kết quả hiện tại: `CSS.highlights.set('myext-find-active-match', new Highlight(activeRange))` (Màu cam nổi bật).
  - Viết giải pháp **Fallback (chèn `<mark>`)** phòng trường hợp trang web chạy trên trình duyệt quá cũ không hỗ trợ CSS Highlight API (mặc dù Chromium hiện đại đều đã hỗ trợ). Fallback sẽ tách nhỏ text node bằng `splitText` và khôi phục bằng `Node.normalize()`.
  - Cung cấp hàm `clear()` để dọn dẹp sạch sẽ tất cả highlight khi đóng Widget hoặc thay đổi từ khóa tìm kiếm.
- [ ] **3.2.** Định nghĩa style cho highlight trong file CSS toàn cục hoặc chèn vào trang:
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
*Thiết kế giao diện Widget nhỏ gọn, hiện đại, lấy cảm hứng từ VS Code Find Widget, cô lập hoàn toàn CSS.*

- [ ] **4.1.** Tạo giao diện CSS cô lập `src/find/find-widget.css`:
  - Định nghĩa style hiện đại cho thanh tìm kiếm nổi (floating panel) ở góc trên bên phải.
  - Sử dụng các biến CSS nội bộ, tránh xung đột thuộc tính, không dùng các selector toàn cục có thể ảnh hưởng trang web chính.
- [ ] **4.2.** Tạo React Component `src/find/FindWidget.tsx`:
  - State quản lý: `query`, `currentIndex`, `totalMatches`, các nút toggle (Match Case, Whole Word, Regex), thông báo lỗi regex.
  - Các nút điều khiển: Input tìm kiếm (autofocus), Phím mũi tên Lên/Xuống (Next/Previous), Các nút bấm Toggle có biểu tượng trực quan, Nút đóng (Close).
- [ ] **4.3.** Tạo lớp bọc Shadow DOM `src/find/FindWidgetShadow.tsx`:
  - Định nghĩa Custom Element `myext-find-widget`.
  - Khởi tạo Shadow Root (`mode: 'open'`).
  - Nhúng style CSS `find-widget.css` trực tiếp vào Shadow Root bằng cơ chế import inline của Vite (`import styleText from './find-widget.css?inline'`).
  - Mount ứng dụng React vào Shadow Root để cách ly hoàn toàn giao diện của Extension khỏi tầm ảnh hưởng của CSS trang web.

---

### 🟩 Giai đoạn 5: Keyboard Shortcuts & Integration
*Xử lý tổ hợp phím tắt Ctrl+F/Cmd+F để mở Widget và kiểm soát các phím điều hướng khi đang tìm kiếm.*

- [ ] **5.1.** Tạo mô-đun bắt phím tắt `src/content/keyboard.ts`:
  - Lắng nghe sự kiện `keydown` trên `window` ở phase **capturing** để chặn `Ctrl+F` (Windows/Linux) hoặc `Cmd+F` (macOS).
  - Khi người dùng nhấn `Ctrl+F`:
    - Nếu Widget chưa mở: Chèn Custom Element vào trang web, hiển thị Widget và tự động autofocus vào ô nhập liệu.
    - Nếu Widget đã mở: Đưa con trỏ focus quay lại ô nhập liệu và bôi đen từ khóa cũ (để người dùng gõ từ khóa mới ngay lập tức).
  - Chặn phím `Escape` khi Widget đang mở để thực hiện đóng Widget và khôi phục trạng thái focus ban đầu của trang web.
  - Lắng nghe phím `Enter` và `Shift+Enter` trên input của Widget để chuyển đổi kết quả tiếp theo hoặc kết quả trước đó.
  - **Đảm bảo trải nghiệm soạn thảo**: Không chặn phím thường hoặc phím `Enter` của người dùng khi họ đang gõ chữ trong các trường nhập liệu gốc của trang web (ngoại trừ tổ hợp phím kích hoạt `Ctrl+F`).

---

### 🟩 Giai đoạn 6: Dynamic Page Handling & Lifecycle
*Xử lý dọn dẹp bộ nhớ, lắng nghe thay đổi của trang động, và cuộn màn hình tới kết quả.*

- [ ] **6.1.** Tích hợp cơ chế cuộn màn hình tới kết quả hiện tại (`scrollIntoView`):
  - Khi người dùng di chuyển giữa các kết quả (`currentIndex` thay đổi), lấy đối tượng `Range` của kết quả hiện tại.
  - Gọi `range.getBoundingClientRect()` để lấy vị trí và cuộn trang một cách mượt mà (`behavior: 'smooth'`), đồng thời đảm bảo kết quả nằm gọn trong vùng nhìn thấy (viewport).
- [ ] **6.2.** Theo dõi trang động (Dynamic Pages):
  - Tạo một `MutationObserver` trong Content Script lắng nghe sự thay đổi của cấu trúc DOM trên trang web.
  - Debounce sự kiện thay đổi (chờ 300ms sau khi trang ngừng thay đổi) để tránh tính toán liên tục gây lag trang web.
  - Khi phát hiện thay đổi lớn về text, tự động kích hoạt tiến trình lập chỉ mục lại (Reindex) và tìm kiếm lại từ khóa hiện tại để cập nhật chỉ số bộ đếm kết quả.
- [ ] **6.3.** Đảm bảo quy trình dọn dẹp sạch sẽ (Cleanup Lifecycle):
  - Khi Widget đóng:
    - Xóa bỏ toàn bộ highlight trên trang.
    - Ngắt kết nối `MutationObserver`.
    - Hủy đăng ký các sự kiện lắng nghe bàn phím.
    - Gỡ bỏ Custom Element khỏi DOM của trang web.
    - Đảm bảo thực hiện quy trình mở/đóng nhiều lần không gây rò rỉ bộ nhớ (memory leaks) hay sinh ra các Listener trùng lặp.

---

### 🟩 Giai đoạn 7: Đảm bảo Chất lượng & Kiểm thử Thực tế (QA & Verification)
*Kiểm thử chất lượng tĩnh, chạy build và kiểm thử trực quan trên Chrome.*

- [ ] **7.1.** Chạy bộ kiểm thử tự động của dự án:
  - Chạy `npm run test` để đảm bảo tất cả các bài unit test và integration test đều vượt qua (100% PASS).
- [ ] **7.2.** Thực hiện kiểm tra chất lượng mã nguồn (Quality Checks):
  - Chạy TypeScript kiểm tra lỗi kiểu dữ liệu: `npm run check:tsc`
  - Chạy ESLint kiểm tra lỗi cú pháp và tối ưu hóa code: `npm run check:lint`
  - Chạy Prettier định dạng mã nguồn chuẩn mực: `npm run check:format`
- [ ] **7.3.** Biên dịch dự án:
  - Chạy lệnh `npm run build` để đảm bảo hệ thống Vite đóng gói tệp `dist/` thành công mà không gặp bất kỳ lỗi biên dịch nào.
- [ ] **7.4.** Kiểm thử trực quan (Manual QA) trên các trang web thực tế:
  - Load thư mục `dist/` lên trình duyệt Chrome qua trang `chrome://extensions`.
  - Truy cập các trang web đa dạng:
    - Trang tĩnh nhiều chữ (Wikipedia).
    - Trang SPA có cập nhật động phức tạp (GitHub, Facebook hoặc một trang React demo).
    - Kiểm thử các trường hợp đặc biệt: Regex không hợp lệ, Regex zero-length, từ khóa Tiếng Việt có dấu, so khớp chữ nằm vắt ngang giữa hai thẻ HTML liền kề.

---

## 🚦 ĐỊNH NGHĨA HOÀN THÀNH (DEFINITION OF DONE)

Một tác vụ chỉ được coi là hoàn thành khi:
1. Toàn bộ mã nguồn chạy ổn định, không có lỗi runtime trên Console của trình duyệt.
2. Đã có ít nhất 2 bộ tệp kiểm thử tự động: một cho `SearchEngine` và một cho `DomTextIndexer` (bao phủ các ca kiểm thử cross-node).
3. Tất cả các lệnh kiểm tra chất lượng tĩnh (`check:tsc`, `check:lint`, `check:format`) và lệnh `npm run build` đều vượt qua thành công.
4. Có cơ chế cleanup hoàn hảo khi đóng widget, không để lại bất kỳ rác DOM hay Event Listener thừa thãi nào.

---

*Vui lòng xem xét kế hoạch trên. Tôi sẵn sàng lắng nghe mọi góp ý hoặc điều chỉnh của bạn trước khi bắt tay vào thực hiện!*
