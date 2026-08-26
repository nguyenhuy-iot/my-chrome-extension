# Kế hoạch triển khai: Refactor Browser Advanced Search

## 1. Mục tiêu và phạm vi

Refactor tính năng tìm kiếm nâng cao trên webpage theo tài liệu `Detailed-Design-browser-advanced-search-refactor.md`, giữ nguyên hành vi người dùng hiện tại nhưng tách rõ domain search, DOM indexing, range mapping, controller, UI, custom element và keyboard shortcuts.

### Trong phạm vi

- Tách search domain thành module thuần TypeScript.
- Thiết kế lại `TextIndex` với boundary rõ ràng và mapping chính xác.
- Làm `RangeMapper` strict, không fallback im lặng.
- Tạo `FindController` làm nguồn sự thật duy nhất cho state/lifecycle.
- Đưa orchestration tìm kiếm ra khỏi React/custom element.
- Tách shortcut khỏi việc quản lý widget DOM.
- Cache index, invalidation bằng `MutationObserver`, bảo vệ stale result.
- Bổ sung test domain, DOM, controller, UI/integration và CI.
- Cập nhật README theo hành vi thực tế.

### Ngoài phạm vi

- Cross-tab/cross-frame search, PDF search.
- Fuzzy/semantic search, persistence search history.
- Web Worker cho regex trong đợt đầu.
- Redesign giao diện diện rộng hoặc cleanup không liên quan.
- Nâng cấp dependency nếu không có lý do kỹ thuật cụ thể.

## 2. Hiện trạng cần xử lý

- `src/find/FindWidgetShadow.tsx` đang chứa nhiều trách nhiệm: lifecycle, search, indexing, mapping, highlighting, navigation và scrolling.
- `src/search/SearchEngine.ts` vẫn là static class; kết quả lỗi chưa dùng discriminated union.
- `src/dom/DomTextIndexer.ts` chưa biểu diễn rõ block boundary/synthetic separator.
- `src/dom/RangeMapper.ts` có fallback sang segment đầu/cuối khi mapping lỗi.
- Chưa có `FindController`, state trung tâm, index cache/version hoặc stale-result protection.
- `src/content/keyboard.ts` còn quản lý trực tiếp widget lifecycle.
- Test còn thiếu cho controller, UI, keyboard, highlight lifecycle, boundary, mutation và integration.
- CI cần bổ sung `npm run test`.

## 3. Quy ước bắt buộc khi thực hiện

- Trước mỗi nhóm thay đổi: đọc code hiện tại và xác định test gần nhất làm discriminating check.
- Thực hiện theo phase, mỗi phase là một thay đổi nhỏ, có test trước hoặc đi cùng behavior change.
- Không dùng `any`, broad `eslint-disable`, snapshot thay cho assertion chính xác hoặc xóa test để né lỗi.
- Domain không import React, `document`, `window`, `Range` hay Chrome API.
- UI không gọi `TreeWalker`, `Range`, `CSS.highlights` hoặc search internals.
- Keyboard chỉ chuyển event thành command; controller sở hữu state và lifecycle.
- Không tạo abstraction/framework nặng khi plain TypeScript đủ dùng.
- Không fallback im lặng khi range mapping thất bại.
- Sau mọi code modification phải chạy đủ:

```bash
npx tsc --noEmit
npx eslint .
npx prettier --check .
```

- Mỗi phase phải chạy test tập trung trước, sau đó chạy `npm run test`, `npm run check:all` và `npm run build` trước khi chuyển phase.
- Nếu phát sinh lỗi, ghi nguyên nhân, cách xử lý và bài học vào `docs/troubleshooting.md`.
- Chỉ đánh dấu checkbox sau khi điều kiện nghiệm thu của mục đó đã được xác minh.

## 4. Kiến trúc đích

```text
src/
├── entrypoints/
│   ├── content.ts
│   └── service-worker.ts
├── features/find/
│   ├── domain/
│   │   ├── errors.ts
│   │   ├── search.ts
│   │   └── types.ts
│   ├── dom/
│   │   ├── HighlightManager.ts
│   │   ├── RangeMapper.ts
│   │   ├── TextIndex.ts
│   │   └── TextIndexer.ts
│   ├── ui/
│   │   ├── FindWidget.tsx
│   │   ├── FindWidgetElement.ts
│   │   └── find-widget.css
│   ├── FindController.ts
│   └── shortcuts.ts
├── platform/chrome/
└── shared/primitives/
```

Chỉ di chuyển file khi có lý do ownership cụ thể; tránh cosmetic move. Trong quá trình chuyển tiếp có thể giữ compatibility exports/imports tạm thời, nhưng phải loại bỏ khi không còn consumer.

## 5. Các phase triển khai

### Phase 0 — Baseline và freeze behavior

- [ ] Kiểm tra branch, working tree và các thay đổi có sẵn; không revert thay đổi của user.
- [ ] Chạy `npm run test`, `npm run check:all`, `npm run build`.
- [ ] Ghi lại test/build failure có trước refactor vào `docs/troubleshooting.md`.
- [ ] Đọc các implementation hiện tại: `FindWidgetShadow`, `FindWidget`, `SearchEngine`, `DomTextIndexer`, `RangeMapper`, `HighlightManager`, `keyboard` và CI.
- [ ] Bổ sung regression test cho behavior đang được cam kết nếu baseline chưa bảo vệ.
- [ ] Xác định policy hiện tại về shortcut, close, boundary, whole-word và zero-length regex.

**Hoàn tất khi:** baseline được ghi nhận; các failure pre-existing được phân biệt với lỗi mới; có test gần nhất cho behavior cần giữ.

### Phase 1 — Tách search domain

- [ ] Tạo `features/find/domain/types.ts` với `SearchOptions`, `DEFAULT_SEARCH_OPTIONS`, `TextMatch`, `SearchResult` và `SearchError`.
- [ ] Tạo `features/find/domain/errors.ts` nếu cần tách error contract.
- [ ] Chuyển `SearchEngine` thành hàm `search(text, query, options): SearchResult` thuần, không phụ thuộc browser.
- [ ] Tách helper nội bộ cho literal, regex, escape literal và whole-word nếu giúp đọc rõ hơn.
- [ ] Giữ các rule hiện có: case-sensitive, whole-word, regex, invalid regex, zero-length và non-overlapping matches.
- [ ] Loại bỏ match zero-length và kiểm tra invariant `0 <= start < end <= text.length`.
- [ ] Mở rộng test Unicode cho accented Latin, tiếng Việt, punctuation và CJK; ghi rõ giới hạn `\\b` nếu còn dùng.
- [ ] Cập nhật import cũ mà không thay đổi UI behavior.

**Focused check:** `npx vitest run src/search/SearchEngine.test.ts` hoặc test mới tương đương.

**Hoàn tất khi:** domain không import DOM/React/Chrome API; test search pass; API lỗi là typed discriminated union.

### Phase 2 — Mô hình hóa `TextIndex` và TextIndexer

- [ ] Tạo `features/find/dom/TextIndex.ts` với `TextSegment` và `TextIndex` bất biến về mặt public contract.
- [ ] Xác định policy node: chỉ text node searchable; bỏ qua `SCRIPT`, `STYLE`, `NOSCRIPT`, `TEMPLATE` và widget subtree.
- [ ] Định nghĩa rõ contiguous inline text, whitespace hiện có và block boundary.
- [ ] Chèn synthetic separator cho block boundary; separator không được ánh xạ ngược thành DOM character.
- [ ] Đảm bảo segment sorted, không overlap, offset đúng với logical text và build deterministic.
- [ ] Chuyển `DomTextIndexer` sang API `build(root): TextIndex`.
- [ ] Viết test exact logical text cho block, inline split, nested element, skipped node, empty node và widget host.
- [ ] Xác định behavior khi match đi qua separator; không cho phép mapping giả tạo.

**Focused check:** `npx vitest run src/dom/DomIndexer.test.ts` và test TextIndexer mới.

**Hoàn tất khi:** text index phản ánh đúng boundary policy và test assertion kiểm tra exact text/offset/segment ordering.

### Phase 3 — RangeMapper strict

- [ ] Đổi contract thành `toRange(index, match): Range | null`.
- [ ] Validate match bounds trước khi tạo `Range`.
- [ ] Tìm segment chứa từng boundary, tính local offset chính xác.
- [ ] Xử lý match trong một node, cross-node hợp lệ, start/end tại node boundary.
- [ ] Reject mapping liên quan synthetic separator theo policy đã chốt ở Phase 2.
- [ ] Xóa hoàn toàn fallback sang segment đầu/cuối.
- [ ] Trả `null` cho offset invalid, node stale/removed hoặc segment không tồn tại.
- [ ] Viết test kiểm tra `startContainer`, `startOffset`, `endContainer`, `endOffset`, không chỉ kiểm tra range khác null.
- [ ] Chỉ dùng binary search nếu implementation đơn giản và test vẫn rõ ràng.

**Focused check:** `npx vitest run src/dom/DomIndexer.test.ts` và test RangeMapper.

**Hoàn tất khi:** không còn silent fallback; mapping failure được biểu diễn rõ bằng `null` và được test.

### Phase 4 — Tạo `FindController`

- [ ] Tạo `FindState`: `open`, `query`, `options`, `matches`, `currentIndex`, `error`, `status`.
- [ ] Tạo controller với dependency injection tường minh: root, indexer, search, mapper, highlighter.
- [ ] Implement `open`, `close`, `isOpen`, `setQuery`, `setOptions`, `next`, `previous`, `subscribe`, `getState`.
- [ ] Đưa search flow vào controller: empty query, debounce, index build, search, mapping, highlight, active scroll.
- [ ] Đảm bảo state invariants: close/empty query clear matches; empty matches có index 0; navigation wrap-around.
- [ ] Controller xử lý typed search error và không giữ stale matches/highlights khi query lỗi.
- [ ] Controller không chứa JSX, TreeWalker, key parsing hoặc low-level Chrome API.
- [ ] Viết unit test với fake indexer/search/mapper/highlighter cho toàn bộ state transitions.

**Focused check:** test `FindController` mới.

**Hoàn tất khi:** orchestration tìm kiếm không còn nằm trong `FindWidgetShadow`; controller tests xác minh transition và navigation chính xác.

### Phase 5 — Đưa HighlightManager sau controller

- [ ] Giữ CSS Highlight API/fallback trong `HighlightManager`, không để controller biết tên highlight hoặc API browser.
- [ ] Chuẩn hóa API `clear()` và `show(ranges, activeIndex)`.
- [ ] Đảm bảo `clear()` idempotent; `show()` clear state cũ trước khi hiển thị state mới.
- [ ] Khi mapping lỗi, không tạo fake range; ghi diagnostic tối thiểu nếu cần.
- [ ] Bổ sung test multiple ranges, active range, repeated show và clear.
- [ ] Bổ sung integration flow `DOM -> TextIndexer -> search -> RangeMapper -> HighlightManager`.

**Focused check:** test HighlightManager và integration test find.

**Hoàn tất khi:** UI/controller chỉ truyền range và active index; browser-specific highlighting được cô lập.

### Phase 6 — Làm React widget declarative

- [ ] Giữ `FindWidget.tsx` ở vai trò view: input, count, navigation, close, options và error.
- [ ] Subscribe controller bằng `useSyncExternalStore` hoặc contract tương đương đã chốt.
- [ ] Chuyển focus sang `ref` + effect sau React commit; không query DOM ngay sau append.
- [ ] Loại bỏ TreeWalker, Range, CSS Highlight API và search internals khỏi React.
- [ ] Đảm bảo input có accessible label; button có accessible name; Escape và keyboard-only flow không regression.
- [ ] Hiển thị count/error từ state controller, không tự tính lại domain logic trong UI.
- [ ] Viết component tests cho typing, count, next/previous, close, error, focus và options.

**Focused check:** test React widget mới.

**Hoàn tất khi:** UI là projection của controller state và mọi low-level search operation đã được loại khỏi JSX/component.

### Phase 7 — Tách Custom Element và keyboard lifecycle

- [ ] Tách `FindWidgetShadow.tsx` thành `ui/FindWidgetElement.ts` chỉ còn attach Shadow DOM, React root và lifecycle.
- [ ] Unmount React root và release reference trong `disconnectedCallback`.
- [ ] Đăng ký custom element defensively bằng `customElements.get(...)` để hỗ trợ HMR/dev.
- [ ] Dùng một close path cho nút X và Escape: command -> `controller.close()` -> host removal.
- [ ] Tạo `shortcuts.ts` với `start()`/`stop()` và command mapping thuần event-to-command.
- [ ] Xóa append/remove widget, `FindState` và duplicate `isOpen` khỏi keyboard layer.
- [ ] Cập nhật content entrypoint để bootstrap feature/controller rõ ràng; service worker vẫn độc lập.
- [ ] Viết keyboard/lifecycle tests, gồm start/stop, Escape, Ctrl/Cmd shortcut và listener cleanup.

**Focused check:** test keyboard/custom-element lifecycle.

**Hoàn tất khi:** button close và Escape có cùng semantics; keyboard không trực tiếp quản lý widget DOM.

### Phase 8 — Cache index, mutation invalidation và stale protection

- [ ] Cache `TextIndex` trong feature/controller scope; query mới trên DOM ổn định không rebuild index.
- [ ] Thêm `version` cho index hoặc snapshot tương đương.
- [ ] Gắn `MutationObserver` vào searchable root để chỉ mark dirty, không rebuild trong callback.
- [ ] Khi invalidated: clear/mark stale highlights, invalidate range snapshot, giữ query/options.
- [ ] Rebuild ở lần search/update tiếp theo; disconnect observer khi close/destroy.
- [ ] Nếu có async/debounce work, dùng request id hoặc version để bỏ qua stale result.
- [ ] Không để stale range ghi đè state mới sau DOM mutation.
- [ ] Test build count để xác minh reuse; test mutation, cleanup và stale result.

**Focused check:** controller mutation/cache tests.

**Hoàn tất khi:** index không rebuild mỗi keystroke trên DOM ổn định, mutation làm dirty đúng lúc, observer/highlight được cleanup.

### Phase 9 — CI, tài liệu và final verification

- [ ] Cập nhật `.github/workflows/ci.yml` để chạy `npm ci`, `npm run test`, `npm run check:all`, `npm run build`.
- [ ] Kiểm tra `check:all` vẫn bao gồm TypeScript, ESLint và Prettier.
- [ ] Cập nhật README: mục đích, shortcut, search modes thực tế, commands, kiến trúc và limitations.
- [ ] Cập nhật `docs/troubleshooting.md` nếu trong quá trình thực hiện có lỗi đã xử lý.
- [ ] Chạy toàn bộ test, checks và build lần cuối.
- [ ] Thực hiện manual QA trên trang article, nhiều block, nested inline, script/style content, DOM động và close bằng X/Escape.
- [ ] Kiểm tra extension load được theo Manifest V3/Vite và không có console error thuộc feature.

**Focused check:** full verification commands bên dưới.

## 6. Lệnh kiểm chứng chuẩn

Chạy sau từng phase có thay đổi code:

```bash
npm run test
npm run check:all
npm run build
```

Các test tập trung nên chạy trước khi mở rộng phạm vi:

```bash
npx vitest run src/search/SearchEngine.test.ts
npx vitest run src/dom/DomIndexer.test.ts
npx vitest run src/find
npx vitest run src/features/find
```

Chỉ dùng path test tồn tại thực tế; các path `src/find`/`src/features/find` sẽ áp dụng tương ứng sau khi migration tạo ra.

## 7. Definition of Done

- [ ] `FindWidgetShadow.tsx` không còn là god object hoặc đã được thay bằng custom-element host tối giản.
- [ ] Search domain browser-independent, dùng typed `SearchResult`, có test invariant.
- [ ] `TextIndex` có boundary semantics, skipped-node policy và test exact offsets.
- [ ] `RangeMapper` trả `Range | null`, không có silent fallback.
- [ ] `FindController` là nguồn sự thật cho state, navigation, search và lifecycle.
- [ ] React không traverse page DOM hoặc gọi browser search/highlight internals.
- [ ] Keyboard chỉ phát command; close từ X/Escape dùng một lifecycle path.
- [ ] Index được reuse khi DOM ổn định và invalidated khi DOM thay đổi.
- [ ] Stale index/result không thể áp dụng highlight sai.
- [ ] Observer, listeners, React root và highlights được cleanup idempotent.
- [ ] Có unit tests cho search, TextIndexer, RangeMapper, HighlightManager, controller, UI và keyboard/integration theo mức rủi ro.
- [ ] CI chạy tests, checks và build.
- [ ] README phản ánh đúng behavior/limitations.
- [ ] `npm run test`, `npm run check:all` và `npm run build` đều pass.

## 8. Thứ tự ưu tiên nếu thời gian hạn chế

### P0 — Correctness và ownership

1. FindController extraction.
2. Explicit TextIndex boundary model.
3. Strict RangeMapper.
4. Close lifecycle thống nhất.
5. Integration tests.
6. CI chạy test.

### P1 — Maintainability và performance

1. Keyboard separation.
2. React/custom-element cleanup.
3. Index cache.
4. Mutation invalidation.
5. Stale-version protection.

### P2 — Tối ưu tương lai

1. Binary-search mapping nếu đo đạc cho thấy cần.
2. Regex worker.
3. Word-boundary strategy sâu hơn cho Unicode.
4. Lazy loading feature.

## 9. Trạng thái thực hiện

- **Trạng thái:** Kế hoạch đã lập, chờ bắt đầu Phase 0.
- **Phase hiện tại:** Chưa bắt đầu.
- **Blocker:** Chưa có blocker được xác nhận.
- **Quy tắc cập nhật:** Sau mỗi phase, cập nhật checkbox, trạng thái phase, test/check đã chạy và lỗi đã ghi nhận trong `docs/troubleshooting.md`.
