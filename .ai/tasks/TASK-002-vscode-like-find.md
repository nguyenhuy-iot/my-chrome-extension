# Task: VS Code-like Find trên mọi webpage cho Chrome Extension

## 1. Mục tiêu

Phát triển extension hiện tại thành một công cụ Find/Search nâng cao cho webpage, có UX và keyboard behavior lấy cảm hứng từ VS Code Find Widget, thay thế trải nghiệm `Ctrl+F` mặc định của Chrome trong phạm vi extension có thể kiểm soát.

Repository:

- GitHub: https://github.com/nguyenhuy-iot/my-chrome-extension
- Stack hiện tại: React + TypeScript + Vite + Chrome Manifest V3 + `@crxjs/vite-plugin`
- Repository hiện có `src/`, `public/`, `manifest.json`, Vite/Vitest config và mới ở giai đoạn foundation.

> Đây là task implementation. AI agent phải tự inspect repository trước khi sửa code, lập plan nội bộ, sau đó thực thi hoàn chỉnh, chạy test/build và tự kiểm tra acceptance criteria.

---

## 2. Kết quả cuối cùng phải đạt

Người dùng đang ở một webpage bất kỳ có text bình thường:

1. Nhấn `Ctrl+F` trên Windows/Linux hoặc `Cmd+F` trên macOS.
2. Extension mở Find Widget riêng, thay vì để browser Find UI xuất hiện.
3. Gõ text -> tìm kiếm tức thời.
4. Tất cả match được highlight.
5. Match hiện tại được highlight khác biệt.
6. Hiển thị counter dạng `current/total`.
7. `Enter` đi tới match tiếp theo.
8. `Shift+Enter` quay về match trước.
9. `Escape` đóng widget.
10. Có toggle:

- Match Case
- Whole Word
- Regex

11. Regex hoạt động bằng JavaScript `RegExp`, có xử lý regex invalid.
12. Có thể scroll tới match và giữ match trong viewport.
13. Không phá DOM/application behavior của website.
14. Không dùng `innerHTML.replace()` để highlight.
15. Có test tự động cho search engine và các edge cases quan trọng.
16. `npm run build` phải thành công.
17. Code phải phù hợp với architecture hiện có thay vì tạo một subsystem rời rạc khó bảo trì.

---

# 3. Nguyên tắc bắt buộc trước khi code

## 3.1 Inspect repository

Trước khi chỉnh sửa:

- Đọc `README.md`.
- Đọc `manifest.json`.
- Đọc toàn bộ `src/`.
- Đọc `package.json`.
- Đọc config Vite/CRXJS.
- Đọc Vitest config.
- Đọc các file trong `.ai/` và `GEMINI.md` nếu có instruction liên quan.
- Kiểm tra hiện trạng build/test.
- Xác định entry point của extension/content script/UI hiện tại.
- Không giả định cấu trúc source dựa trên task này; phải kiểm tra code thật.

Repository hiện tại là React + TypeScript + Vite + Manifest V3 và README hướng dẫn build bằng `npm run build`, sau đó load thư mục `dist/` vào `chrome://extensions`.

## 3.2 Không rewrite project nếu không cần

Không thay framework/build system.

Không migrate React/Vite/TypeScript sang framework khác.

Không xóa functionality đang có nếu không liên quan.

Nếu architecture hiện tại chưa có content-script layer phù hợp, bổ sung layer tối thiểu cần thiết.

## 3.3 Ưu tiên correctness hơn animation

Không cần clone pixel-perfect VS Code.

Ưu tiên theo thứ tự:

1. Search correctness.
2. DOM safety.
3. Keyboard behavior.
4. Regex correctness.
5. Highlight correctness.
6. Performance.
7. UX polish.

---

# 4. Technical direction

## 4.1 Content Script là nơi xử lý webpage

Feature này cần tương tác trực tiếp với DOM của webpage.

Chrome content scripts có thể đọc và thay đổi DOM của trang, đồng thời chạy trong isolated world. Vì vậy Find/search runtime nên nằm ở content-script side, không phải popup-only architecture.

Tham khảo:

- Chrome Content Scripts documentation.
- Chrome extension Manifest `content_scripts`.
- `chrome.scripting` nếu implementation hiện tại cần programmatic injection.

Không được phụ thuộc vào popup để giữ Find Widget khi user đang duyệt trang.

## 4.2 Keyboard shortcut

Có hai lớp:

### Lớp A — Page-level keyboard interception

Content script cần xử lý:

- `Ctrl+F`
- `Meta+F` trên macOS
- `Enter`
- `Shift+Enter`
- `Escape`

Mục tiêu là khi đang ở webpage bình thường, `Ctrl/Cmd+F` mở custom Find Widget.

Phải đặc biệt kiểm tra behavior khi focus đang ở:

- `input`
- `textarea`
- `contenteditable`
- iframe
- các element có text selection.

Không được phá typing bình thường.

### Lớp B — Extension command

Có thể dùng `chrome.commands` nếu architecture hiện tại phù hợp, nhưng không được coi `chrome.commands` là cách duy nhất để thay thế native `Ctrl+F`.

Chrome Commands API yêu cầu shortcut có modifier phù hợp và shortcut có thể bị user/browser quản lý. Vì vậy page-level `keydown` handling vẫn cần được đánh giá cho trải nghiệm `Ctrl/Cmd+F` giống browser Find.

Nếu dùng `chrome.commands`, phải đảm bảo manifest và service worker phù hợp Manifest V3.

---

# 5. Architecture đề xuất

AI agent có thể điều chỉnh tên file, nhưng phải giữ separation of concerns tương đương:

```text
src/
  find/
    FindWidget.tsx
    FindInput.tsx
    FindOptions.tsx
    FindCounter.tsx

  search/
    SearchEngine.ts
    SearchOptions.ts
    TextIndexer.ts
    RegexSearch.ts

  dom/
    DomTextIndexer.ts
    RangeMapper.ts
    DomWalker.ts

  highlight/
    Highlighter.ts
    HighlightManager.ts

  content/
    content.ts
    keyboard.ts

  styles/
    find-widget.css
```

Không bắt buộc phải tạo đúng từng file trên.

Điều bắt buộc là:

### Search engine không phụ thuộc DOM

API logic nên có dạng tương tự:

```ts
interface SearchOptions {
  regex: boolean;
  caseSensitive: boolean;
  wholeWord: boolean;
}

interface Match {
  start: number;
  end: number;
  text: string;
}

search(
  text: string,
  query: string,
  options: SearchOptions
): Match[];
```

Search engine chỉ xử lý text.

DOM layer chịu trách nhiệm map `start/end` về `Range`.

UI layer chịu trách nhiệm state/render.

Highlight layer chịu trách nhiệm visual presentation.

---

# 6. DOM text indexing

Đây là phần quan trọng nhất.

Không được triển khai bằng:

```ts
document.body.innerHTML = document.body.innerHTML.replace(...)
```

và không được mutate HTML string toàn trang để tạo `<mark>`.

Lý do:

- Có thể phá event listeners.
- Có thể phá React/Vue/Angular state.
- Có thể phá form controls.
- Có thể phá component lifecycle.
- Có thể làm DOM mutation loop.
- Có thể tạo XSS/security issue nếu implementation sai.

## 6.1 Text source

MVP search visible/readable DOM text.

Sử dụng `TreeWalker` hoặc cơ chế DOM traversal tương đương để thu thập text nodes.

Cần bỏ qua hoặc cân nhắc:

- `SCRIPT`
- `STYLE`
- `NOSCRIPT`
- `TEMPLATE`
- extension UI
- các node không nên searchable.

Không search nội dung của chính Find Widget.

## 6.2 Text index

Tạo logical text:

```text
DOM text node A
        +
DOM text node B
        +
DOM text node C
        ↓
logical searchable text
```

Đồng thời giữ mapping:

```text
logical offset
    ↓
text node
    ↓
node-local offset
```

Ví dụ:

```ts
interface TextSegment {
  node: Text;
  start: number;
  end: number;
}
```

Khi SearchEngine trả:

```text
start = 120
end = 137
```

DOM mapper phải chuyển thành:

```text
Range:
  startContainer = node X
  startOffset = ...
  endContainer = node Y
  endOffset = ...
```

Phải hỗ trợ match bắt đầu ở một text node và kết thúc ở text node khác.

---

# 7. Highlight strategy

Ưu tiên highlight bằng DOM `Range` + overlay/annotation strategy không phá source DOM.

Có thể cân nhắc:

- CSS Highlight API nếu compatibility target cho phép.
- `Range` + highlight overlay.
- Một lớp marker riêng, nhưng phải bảo đảm không làm thay đổi semantic DOM của trang.

Nếu implementation dùng `<mark>` wrappers thì phải có cơ chế unwrap/restore cực kỳ an toàn và không được phá nested elements. Tuy nhiên đây không phải lựa chọn ưu tiên.

## 7.1 Requirements

- Highlight tất cả matches.
- Match hiện tại có visual distinction.
- Xóa highlight khi search đóng/reset.
- Update highlight khi query/options thay đổi.
- Không tạo duplicate highlight.
- Không highlight extension UI.
- Không làm thay đổi layout đáng kể.
- Không giữ references vô hạn tới DOM nodes cũ.

---

# 8. Search behavior

## 8.1 Normal text

Default:

- Case insensitive.
- Literal search.
- Search as user types.

Ví dụ query:

```text
admin
```

phải match:

```text
admin
Admin
ADMIN
```

nếu Match Case OFF.

## 8.2 Match Case

OFF:

```text
Hello
hello
HELLO
```

đều match `hello`.

ON:

chỉ `hello` match `hello`.

## 8.3 Whole Word

Query:

```text
user
```

Whole Word OFF:

```text
user
username
superuser
```

Whole Word ON:

chỉ match từ `user` độc lập.

Không dùng implementation quá ngây thơ nếu Unicode gây sai behavior.

Document rõ semantics của word boundary và viết test.

## 8.4 Regex

Khi Regex OFF:

- Query được search như literal text.
- Regex metacharacters không có ý nghĩa đặc biệt.

Khi Regex ON:

```ts
new RegExp(query, flags);
```

Case-sensitive/case-insensitive phải được kết hợp đúng.

Regex phải tìm được multiple matches.

Regex phải xử lý zero-length match an toàn để không infinite loop.

Regex invalid:

```text
Invalid regular expression
```

UI không crash.

Không log error liên tục mỗi keypress.

---

# 9. Regex edge cases bắt buộc test

Phải có test cho:

```text
foo\d+
\d{3}
https?://\S+
User:\s+\w+
(admin|root)
foo.*
^hello
world$
```

Invalid:

```text
(
[
\k
(?<
```

Zero-length:

```text
^
$
\b
.*
```

Đặc biệt kiểm tra query có match zero-length không làm vòng search vô hạn.

---

# 10. Navigation behavior

Khi có:

```text
10 matches
```

counter:

```text
1/10
```

Current match phải được xác định rõ.

### Enter

```text
1/10 -> 2/10 -> 3/10 -> ... -> 10/10 -> 1/10
```

### Shift+Enter

```text
1/10 -> 10/10 -> 9/10 -> ...
```

Wrap-around phải hoạt động.

Nếu không có match:

```text
0/0
```

hoặc UI tương đương rõ ràng.

---

# 11. Selection behavior

Nếu user mở Find khi đang có text selection:

- Không được làm mất selection trước khi cần.
- Có thể dùng selection làm feature "Find in Selection" trong phase mở rộng.
- MVP không bắt buộc phải search selection-only.

Nếu implement Find in Selection, phải có test riêng.

---

# 12. Find Widget UI

UI cần nhỏ gọn và nổi ở góc trên bên phải, lấy cảm hứng từ VS Code.

Concept:

```text
┌────────────────────────────────────────────────────┐
│ 🔍  search text                 3/27  ↑ ↓  Aa  ab .* │
└────────────────────────────────────────────────────┘
```

Có thể thay icon bằng icon library hiện có trong project.

## 12.1 Controls

Bắt buộc:

- Search input.
- Previous.
- Next.
- Match counter.
- Match Case toggle.
- Whole Word toggle.
- Regex toggle.
- Close.

## 12.2 Accessibility

- Input phải autofocus khi mở.
- Buttons có accessible name.
- Toggle có `aria-pressed` hoặc semantic tương đương.
- Keyboard navigation không bị trap sai.
- Focus phải predictable.
- Contrast đủ rõ.
- UI không che toàn bộ page.

## 12.3 Styling

- Không dùng global CSS selector kiểu `button {}`.
- Namespace toàn bộ style bằng class/prefix riêng của extension.
- Z-index đủ cao nhưng không dùng giá trị vô lý nếu không cần.
- Không inherit font/color từ website theo cách gây vỡ UI.
- Hỗ trợ dark/light nếu architecture hiện tại cho phép.
- Không làm thay đổi style của page.

---

# 13. Extension UI isolation

Find Widget là UI của extension.

Phải tránh collision với:

```text
.btn
.container
.search
.input
button
```

của website.

Ưu tiên:

- Shadow DOM cho Find Widget nếu phù hợp với React architecture.
- Hoặc prefix class mạnh, ví dụ:
  `myext-find-widget-*`.

Nếu dùng Shadow DOM, phải kiểm tra:

- React mount.
- CSS loading.
- focus.
- keyboard events.
- positioning.
- cleanup.

---

# 14. Dynamic pages

Webpage có thể thay đổi DOM sau khi search đã chạy.

Ví dụ:

- SPA navigation.
- Infinite scroll.
- AJAX content.
- React re-render.
- Vue re-render.

MVP phải không crash khi DOM thay đổi.

Nếu DOM mutation làm text index cũ invalid:

1. Detect invalidation.
2. Rebuild index khi cần.
3. Re-run current search.
4. Restore current match nếu có thể.

Không được tạo `MutationObserver` quá rộng và rebuild index cho mọi mutation nhỏ mà không có debounce/throttle.

Phải cân nhắc performance.

---

# 15. Performance requirements

Đây là feature có thể chạy trên trang rất lớn.

Không được:

```text
mỗi keypress
  -> scan DOM toàn bộ
  -> serialize innerHTML toàn trang
  -> tạo hàng nghìn DOM nodes
```

Nếu page nhỏ thì không vấn đề, nhưng page lớn phải có chiến lược.

## Tối thiểu

- Build text index có kiểm soát.
- Debounce nếu cần.
- Không search khi query rỗng.
- Không rebuild DOM index nếu DOM chưa thay đổi.
- Cache index trong phiên Find.
- Chỉ rebuild khi cần.
- Highlight update hiệu quả.
- Cleanup khi đóng widget.

Có thể đặt ngưỡng tối ưu sau khi benchmark.

---

# 16. Pages / contexts không thể hỗ trợ hoàn toàn

Không tuyên bố rằng extension search được mọi thứ người dùng nhìn thấy.

Có những nội dung không nằm trong DOM text bình thường:

- Canvas.
- Một số iframe cross-origin.
- Browser UI.
- `chrome://` pages.
- Chrome Web Store / restricted pages tùy extension permissions.
- Một số Shadow DOM closed.
- Editor render bằng canvas hoặc virtualized layers.

MVP target:

> Search text có thể truy cập từ DOM của page trong phạm vi content script được phép chạy.

Không cố bypass browser security restrictions.

---

# 17. iframe

Đánh giá `all_frames` trong manifest.

Nếu enable:

- Cần tránh tạo nhiều Find Widget duplicate trong mỗi frame.
- Cần xác định frame nào nhận keyboard event.
- Cần search scope rõ ràng.

MVP có thể giới hạn top frame nếu architecture đơn giản hơn, nhưng phải document behavior.

Nếu hỗ trợ all frames:

- Không tạo duplicate UI.
- Parent/child frame communication phải rõ ràng.
- Cross-origin frame không được giả định có thể đọc DOM từ parent.

---

# 18. Browser restrictions

Không cố inject vào:

```text
chrome://*
chrome-extension://*
edge://*
about:*
```

hoặc các context browser cấm.

Feature phải fail gracefully.

---

# 19. State model

Nên có state tương đương:

```ts
interface FindState {
  isOpen: boolean;
  query: string;
  regex: boolean;
  caseSensitive: boolean;
  wholeWord: boolean;
  matches: Match[];
  currentIndex: number;
  error?: string;
}
```

Không nhất thiết dùng đúng interface này.

State phải có single source of truth.

Không để:

- UI state
- search engine state
- highlight state

tự mâu thuẫn.

---

# 20. Search engine correctness

Search engine phải độc lập với browser DOM để dễ test.

Test cases bắt buộc:

### Basic

```text
text = "hello world hello"
query = "hello"
=> 2 matches
```

### Case insensitive

```text
text = "Hello hello HELLO"
query = "hello"
caseSensitive = false
=> 3
```

### Case sensitive

```text
=> 1
```

### Whole word

```text
text = "user username superuser user"
query = "user"
wholeWord = true
=> 2
```

### Regex

```text
text = "foo1 foo22 foo333"
query = "foo\d+"
regex = true
=> 3
```

### No result

```text
=> 0
```

### Empty query

```text
=> 0
```

### Invalid regex

```text
=> controlled error
```

### Zero-length regex

Không infinite loop.

### Unicode

Test ít nhất một số text Unicode/diacritics.

---

# 21. DOM mapping tests

Phải có test cho:

### Single node

```html
<div>Hello world</div>
```

Search `world`.

### Multiple text nodes

```html
<div>Hello <strong>world</strong>!</div>
```

Search:

```text
world
```

### Cross-node match

```html
<div>Hello <strong>world</strong>, this is test</div>
```

Search:

```text
world, this
```

Phải tạo Range đúng từ text node trong `<strong>` sang text node bên ngoài.

### Nested DOM

Test:

```html
<p>
  Hello
  <span>
    <strong>world</strong>
  </span>
</p>
```

### Ignored nodes

Text trong script/style không được search.

---

# 22. Keyboard tests

Phải kiểm tra:

| Input                | Expected               |
| -------------------- | ---------------------- |
| Ctrl+F               | Open widget            |
| Cmd+F                | Open widget trên macOS |
| Ctrl+F khi widget mở | Focus input            |
| Escape               | Close                  |
| Enter                | Next                   |
| Shift+Enter          | Previous               |
| Typing               | Update query           |
| Arrow buttons        | Navigate               |
| Ctrl+A trong input   | Select query           |
| Ctrl+C               | Copy query bình thường |
| Ctrl+V               | Paste bình thường      |

Phải kiểm tra input/textarea/contenteditable để tránh phá native editing.

---

# 23. Search lifecycle

## Open

```text
closed
 ↓ Ctrl+F
open
 ↓
focus input
 ↓
select existing query nếu behavior được chọn
```

## Query change

```text
query changed
 ↓
validate options
 ↓
search
 ↓
map matches
 ↓
highlight
 ↓
select current
 ↓
update counter
```

## Navigate

```text
next/previous
 ↓
change currentIndex
 ↓
update active highlight
 ↓
scrollIntoView
```

## Close

```text
close
 ↓
remove highlights
 ↓
clear transient state
 ↓
remove event listeners if lifecycle requires
 ↓
restore page focus/selection as safely as possible
```

---

# 24. Cleanup

Không được để:

- event listeners duplicate sau nhiều lần mở/đóng.
- MutationObserver duplicate.
- stale Range references.
- orphaned overlay nodes.
- React root duplicate.
- Find Widget duplicate.

Test:

```text
Open -> Close -> Open -> Close
```

ít nhất 10 lần mà không tăng số listener/widget theo mỗi cycle.

---

# 25. Security

Không execute user query.

Không dùng:

```ts
eval(query);
new Function(query);
```

Regex chỉ được tạo bằng `RegExp`.

Không inject user query vào `innerHTML`.

Không đưa raw query vào HTML.

Nếu render error/query bằng DOM, React escaping mặc định hoặc textContent.

---

# 26. Permissions

Chỉ thêm permission khi thật sự cần.

Không thêm quyền network/storage/tabs/scripting chỉ vì "có thể cần".

Review manifest sau implementation.

Nếu content script cần chạy trên webpage, dùng match patterns phù hợp và giải thích rõ.

Chrome documentation cho phép content script được khai báo trong manifest với `matches`, JS/CSS và `run_at`; ưu tiên isolated world mặc định nếu không có lý do đặc biệt để dùng MAIN world.

---

# 27. Không làm trong task này

Không bắt buộc:

- Find & Replace.
- Replace All.
- Search across multiple tabs.
- Search entire web.
- Search browser history.
- Search Chrome UI.
- Search Canvas OCR.
- Search binary/PDF internals nếu không phải DOM text.
- VS Code exact pixel clone.
- Monaco/CodeMirror internal API integration.
- Backend/search server.

Có thể thiết kế architecture để mở rộng sau này, nhưng không over-engineer MVP.

---

# 28. Suggested implementation phases

AI agent phải tự lập plan chi tiết, nhưng nên triển khai theo thứ tự:

## Phase 0 — Repository audit

- Inspect project.
- Identify entry points.
- Run tests.
- Run build.
- Understand manifest.
- Understand existing React UI.

## Phase 1 — Search engine

Implement:

- literal search.
- case sensitivity.
- whole word.
- regex.
- invalid regex.
- zero-length handling.

Viết unit tests trước hoặc đồng thời.

## Phase 2 — DOM indexing

Implement:

- TreeWalker.
- text node filtering.
- logical text.
- offset mapping.
- Range mapping.

Test cross-node matches.

## Phase 3 — Highlight

Implement:

- all matches.
- active match.
- cleanup.
- update.

Không mutate source HTML string.

## Phase 4 — Find Widget

Implement:

- React UI.
- input.
- counter.
- buttons.
- toggles.
- close.

## Phase 5 — Keyboard integration

Implement:

- Ctrl+F.
- Cmd+F.
- Enter.
- Shift+Enter.
- Escape.

Test input/textarea/contenteditable.

## Phase 6 — Lifecycle/performance

Implement:

- cleanup.
- DOM invalidation.
- MutationObserver nếu cần.
- debounce/cache.
- large page handling.

## Phase 7 — Final QA

- Unit tests.
- Integration tests.
- Build.
- Manual Chrome test.
- Load unpacked.
- Test multiple websites.
- Test large page.
- Test regex.
- Test nested DOM.

---

# 29. Manual QA matrix

Sau khi build, load:

```text
chrome://extensions
```

và load `dist/`.

Test ít nhất:

### Simple document

- Wikipedia-like page.
- Documentation page.
- Long article.

### Dynamic app

- GitHub.
- Một SPA.
- Page có React/Vue components.

### Text structures

- Nested `<span>`.
- `<strong>`.
- `<a>`.
- Long paragraphs.
- Lists.
- Tables.

### Search

- literal.
- case.
- whole word.
- regex.
- invalid regex.
- zero-length regex.
- Unicode.

### Interaction

- Ctrl+F.
- Cmd+F nếu có macOS.
- Enter.
- Shift+Enter.
- Escape.
- Mouse click controls.
- Text input.

### Stability

- Open/close nhiều lần.
- Navigate SPA.
- Page dynamic update.
- Scroll.
- Resize window.
- Refresh.

---

# 30. Acceptance criteria

Task chỉ được coi là DONE khi:

## Functional

- [ ] Custom Find Widget hoạt động.
- [ ] Ctrl+F mở custom widget.
- [ ] Cmd+F behavior được xử lý phù hợp trên macOS.
- [ ] Search as-you-type.
- [ ] Match counter chính xác.
- [ ] Next/Previous chính xác.
- [ ] Wrap-around.
- [ ] Match Case.
- [ ] Whole Word.
- [ ] Regex.
- [ ] Invalid regex không crash.
- [ ] Zero-length regex không loop.
- [ ] All matches highlight.
- [ ] Current match highlight khác biệt.
- [ ] Scroll tới current match.
- [ ] Escape đóng widget.
- [ ] Cleanup hoàn chỉnh.

## DOM safety

- [ ] Không dùng toàn-page `innerHTML.replace`.
- [ ] Không phá nested DOM.
- [ ] Cross-text-node match hoạt động.
- [ ] Không search script/style.
- [ ] Không highlight chính Find Widget.
- [ ] Không tạo duplicate overlay.

## UX

- [ ] Input autofocus.
- [ ] Keyboard navigation hoạt động.
- [ ] Buttons có accessible labels.
- [ ] Toggle state rõ ràng.
- [ ] Widget không phá layout page.
- [ ] Styling không leak vào page.

## Quality

- [ ] Unit tests pass.
- [ ] Integration tests pass se có.
- [ ] `npm run build` pass.
- [ ] TypeScript check pass.
- [ ] ESLint pass nếu project có lint command.
- [ ] Không có console errors trong normal flow.
- [ ] Không có memory/listener leak rõ ràng qua repeated open/close.

---

# 31. Definition of Done cho AI agent

AI agent không được chỉ tạo code rồi dừng.

Phải hoàn thành chu trình:

```text
Inspect
  ↓
Plan
  ↓
Implement
  ↓
Test
  ↓
Fix
  ↓
Build
  ↓
Manual verification / static verification
  ↓
Review diff
  ↓
Final report
```

Final report phải nêu:

1. Files đã thêm/sửa.
2. Architecture đã chọn.
3. Search engine behavior.
4. Regex behavior.
5. DOM highlight strategy.
6. Keyboard behavior.
7. Tests đã chạy.
8. Build result.
9. Known limitations.
10. Những việc chưa làm nhưng có thể mở rộng.

Nếu một acceptance criterion không đạt, không được báo DONE; phải nêu rõ blocker và nguyên nhân.

---

# 32. Documentation requirement

Sau implementation, cập nhật documentation phù hợp trong repository nếu cần:

- README usage.
- Keyboard shortcuts.
- Regex examples.
- Limitations.
- Development/build instructions.

Không cần viết documentation dài nếu repo đã có tài liệu tương ứng; ưu tiên cập nhật tài liệu hiện hữu.

---

# 33. Future extension points

Architecture nên để đường cho:

```text
Find
  ├── Replace
  ├── Replace All
  ├── Find in Selection
  ├── Search History
  ├── Search result panel
  ├── Multiple tabs
  └── Advanced search options
```

Nhưng không implement các feature này trong task hiện tại trừ khi cần để architecture.

---

# 34. Important implementation judgment

AI agent được phép thay đổi design kỹ thuật nếu có lý do tốt.

Ví dụ:

- CSS Highlight API thay cho overlay.
- Shadow DOM thay cho prefixed CSS.
- `chrome.commands` kết hợp content-script keyboard handling.
- Index cache thay cho rebuild.
- Debounced MutationObserver.
- Different folder structure.

Nhưng mọi thay đổi phải giữ các invariant:

1. Search engine độc lập DOM.
2. DOM không bị phá.
3. Regex an toàn.
4. Keyboard UX giống Find.
5. Current match luôn xác định.
6. Cleanup đầy đủ.
7. Tests bao phủ behavior quan trọng.
8. Build reproducible.

---

# 35. Reference documentation

AI agent nên đọc tài liệu chính thức trước khi quyết định manifest/content-script architecture:

- Chrome Extensions Content Scripts:
  https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts/

- Chrome Manifest content_scripts:
  https://developer.chrome.com/docs/extensions/reference/manifest/content-scripts

- Chrome Commands API:
  https://developer.chrome.com/docs/extensions/reference/api/commands

- Chrome Extensions API reference:
  https://developer.chrome.com/docs/extensions/reference

Không copy implementation từ tài liệu một cách máy móc; dùng tài liệu để xác nhận API/permission/manifest behavior.

---

# 36. Final instruction to implementing AI

Bạn là implementation agent.

Không chỉ đưa ra hướng dẫn cho developer khác.

Hãy:

1. Inspect repository thật.
2. Tự lập implementation plan dựa trên code hiện tại.
3. Thực thi code.
4. Tạo/chỉnh sửa tests.
5. Chạy test.
6. Chạy build.
7. Fix mọi lỗi phát sinh.
8. Review lại architecture và diff.
9. Đảm bảo acceptance criteria.
10. Chỉ sau khi hoàn thành mới báo cáo kết quả.

Không hỏi lại những câu hỏi có thể tự giải quyết bằng cách inspect repository hoặc lựa chọn implementation hợp lý.

Nếu có trade-off không ảnh hưởng acceptance criteria, tự quyết định phương án đơn giản, maintainable và an toàn nhất.

Mục tiêu không phải "demo Find".

Mục tiêu là một **production-quality VS Code-like Find experience cho text DOM trên webpage**, tích hợp đúng vào Chrome Extension hiện tại.
