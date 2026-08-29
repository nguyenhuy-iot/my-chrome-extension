Đề xuất tên file: **`TASK-001-extension-foundation.md`**

````md
# TASK-001 — Chrome Extension Foundation

## Status

Done

## Mục tiêu

Chuyển project hiện tại từ React + Vite starter thành một **Chrome Extension hoàn chỉnh theo Manifest V3**, có architecture đủ ổn định để bắt đầu phát triển các feature nghiệp vụ sau này.

> Không phát triển feature nghiệp vụ trong task này.
> Chỉ xây dựng foundation, architecture, tooling, testing và build pipeline.

---

## Repository

GitHub:
https://github.com/nguyenhuy-iot/my-chrome-extension

---

## Hiện trạng

Project hiện tại có:

- React
- TypeScript
- Vite
- ESLint
- Prettier
- Type checking
- Basic `check:all`

Nhưng hiện tại vẫn chủ yếu là React/Vite starter.

Các phần còn thiếu hoặc chưa hoàn chỉnh:

- Manifest V3
- Service Worker
- Popup/Extension UI architecture
- Content Script architecture
- Chrome Extension build pipeline
- Shared messaging layer
- Storage abstraction
- Permission strategy
- Extension testing
- CI/CD
- Extension-specific README/documentation

---

# 1. Scope

## In Scope

AI phải hoàn thiện:

1. Manifest V3
2. Extension architecture
3. Service Worker
4. Popup/extension UI
5. Content Script entry point
6. Shared types
7. Message protocol
8. Storage abstraction
9. Chrome API abstraction nếu cần
10. Vite build configuration cho Chrome Extension
11. Development/build scripts
12. Unit testing foundation
13. GitHub Actions CI
14. Extension README/documentation
15. Load Unpacked workflow
16. Basic error handling/logging
17. Permission strategy tối thiểu

## Out of Scope

Không thực hiện trong task này:

- Feature nghiệp vụ cụ thể
- Authentication/business backend
- Analytics
- Payment
- Chrome Web Store publishing
- Production telemetry
- Complex UI/UX
- Các permission không cần thiết cho foundation

Nếu phát sinh yêu cầu cần feature nghiệp vụ để test architecture, chỉ tạo mock/minimal implementation.

---

# 2. Architecture mục tiêu

Architecture nên hướng tới:

```text
Chrome Extension
│
├── Popup / Extension UI
│   └── React
│
├── Service Worker
│   ├── background logic
│   ├── Chrome APIs
│   ├── message handlers
│   └── storage coordination
│
├── Content Script
│   └── website/DOM interaction
│
└── Shared
    ├── types
    ├── messages
    ├── storage
    ├── constants
    └── utilities
```
````

Không bắt buộc phải sử dụng chính xác tên thư mục bên dưới, nhưng phải giữ được separation of concerns.

Đề xuất:

```text
src/
├── background/
│   └── service-worker.ts
│
├── content/
│   └── content.ts
│
├── popup/
│   ├── Popup.tsx
│   └── popup.html
│
├── shared/
│   ├── types/
│   ├── messages/
│   ├── storage/
│   ├── constants/
│   └── utils/
│
├── components/
│   └── ...
│
└── main.tsx
```

Có thể điều chỉnh structure nếu implementation thực tế hợp lý hơn.

---

# 3. Manifest V3

Tạo `manifest.json` theo Chrome Manifest V3.

Manifest phải:

- Có `manifest_version: 3`
- Có tên extension
- Có version
- Có description phù hợp
- Khai báo popup nếu sử dụng popup
- Khai báo service worker
- Khai báo content script nếu architecture cần
- Khai báo icons nếu có
- Chỉ request permissions thực sự cần thiết

Không được thêm permission chỉ để "cho tiện".

Ví dụ các permission như:

```text
storage
tabs
scripting
activeTab
notifications
cookies
history
bookmarks
```

chỉ được thêm nếu có lý do kỹ thuật rõ ràng.

Nếu chưa cần permission nào ngoài foundation thì giữ permission tối thiểu.

---

# 4. Service Worker

Tạo service worker cho Manifest V3.

Service worker chịu trách nhiệm cho:

- Extension background lifecycle
- Message handling
- Chrome API interactions
- Storage coordination
- Background logic

Không đưa React/UI code vào service worker.

Service worker phải có entry point độc lập với React application.

---

# 5. Popup / Extension UI

Tạo một popup React tối thiểu để chứng minh extension UI hoạt động.

Popup không cần business feature.

Có thể hiển thị:

```text
Extension
Status: Ready
Version: x.x.x
```

Mục tiêu chỉ để verify:

```text
Chrome Extension
    ↓
Click icon
    ↓
React popup
    ↓
Service Worker communication
```

Popup phải được build thành extension asset hợp lệ.

---

# 6. Content Script

Tạo content script entry point tối thiểu.

Không cần triển khai business behavior.

Có thể chỉ:

- xác nhận script được inject
- giao tiếp được với service worker
- không gây side effect lên website

Không inject UI hoặc modify DOM nếu chưa cần.

---

# 7. Messaging Architecture

Không để các module tự do gửi message bằng string rải rác.

Tạo shared message contract.

Ví dụ:

```ts
type Message =
  | {
      type: "GET_STATUS";
    }
  | {
      type: "GET_SETTINGS";
    }
  | {
      type: "SAVE_SETTINGS";
      payload: Settings;
    };
```

Tên/type có thể thay đổi theo implementation.

Yêu cầu:

- Message type tập trung
- Payload có TypeScript type
- Request/response rõ ràng
- Handler nằm ở service worker
- UI/content script dùng shared contract
- Không duplicate message definitions

Mục tiêu là sau này thêm feature mới không tạo ra message architecture hỗn loạn.

---

# 8. Storage Architecture

Không gọi trực tiếp:

```ts
chrome.storage.local.get(...)
chrome.storage.local.set(...)
```

ở mọi component.

Tạo abstraction/service layer.

Ví dụ:

```text
shared/storage/
├── settings.ts
├── storage.ts
└── types.ts
```

Yêu cầu:

- Typed storage
- Centralized access
- Có default values
- Có error handling
- Có khả năng mở rộng schema về sau
- Không couple UI trực tiếp với Chrome Storage API

Nếu phù hợp, chuẩn bị structure để sau này có thể version/migrate storage schema.

---

# 9. Vite Build

Cấu hình Vite để build Chrome Extension thay vì chỉ build React web app.

Build phải tạo ra output có thể load bằng:

```text
chrome://extensions
→ Developer mode
→ Load unpacked
→ dist/
```

Build phải xử lý được tối thiểu:

```text
manifest.json
popup
service worker
content script
assets
```

Không được giải quyết bằng hack khiến output chỉ chạy được trong môi trường dev.

---

# 10. Package Scripts

Cập nhật `package.json`.

Cần có các command hợp lý, tối thiểu tương đương:

```bash
npm run dev
npm run build
npm run check:tsc
npm run check:lint
npm run check:format
npm run check:all
npm run test
```

Nếu cần có thể bổ sung:

```bash
npm run dev:extension
npm run build:extension
npm run package
```

Tên script có thể thay đổi nhưng phải rõ nghĩa.

`npm run check:all` phải tiếp tục là command dùng để validate codebase.

---

# 11. Testing

Thiết lập testing foundation.

Không cần test toàn bộ UI.

Ưu tiên test:

1. Shared utilities
2. Message validation/handling
3. Storage logic
4. Business-independent core logic

Service worker logic nên có khả năng test mà không cần manually mở Chrome.

Có ít nhất một số test thực tế để chứng minh test runner hoạt động.

---

# 12. Error Handling

Thiết lập basic error handling.

Đặc biệt với:

- Chrome API calls
- Storage
- Message handling
- Service worker operations

Không silently swallow errors.

Ví dụ không nên có:

```ts
try {
  ...
} catch {
}
```

Nếu lỗi không thể recover thì phải log hoặc propagate hợp lý.

---

# 13. Logging

Tạo cơ chế logging đơn giản nếu cần.

Ví dụ:

```ts
logger.info(...)
logger.warn(...)
logger.error(...)
```

Không cần xây dựng logging framework phức tạp.

Mục tiêu:

- Dễ debug service worker
- Dễ phân biệt production/dev logging sau này
- Không rải `console.log` vô tổ chức

---

# 14. Permissions

Review toàn bộ permission trong manifest.

Nguyên tắc:

> Least privilege.

Không sử dụng:

```text
<all_urls>
```

hoặc permission rộng nếu foundation chưa cần.

Nếu content script cần host permissions, chỉ khai báo phạm vi tối thiểu có thể.

Trong README phải giải thích permission đang dùng để làm gì.

---

# 15. TypeScript

Giữ TypeScript strict và ưu tiên type-safe architecture.

Không dùng:

```ts
any;
```

trừ trường hợp thực sự cần thiết và phải có lý do.

Không disable strict rules chỉ để làm build pass.

Shared contracts phải được type rõ ràng.

---

# 16. Code Quality

Giữ:

- ESLint
- Prettier
- TypeScript

Phải đảm bảo:

```bash
npm run check:all
```

pass.

Không được bỏ lint rule hoặc formatter rule chỉ để che lỗi implementation.

---

# 17. GitHub Actions

Tạo CI workflow.

Pull Request / Push nên chạy:

```text
npm ci
    ↓
typecheck
    ↓
lint
    ↓
format check
    ↓
test
    ↓
build
```

CI phải fail nếu bất kỳ bước quan trọng nào fail.

Không cần deploy Chrome Web Store trong task này.

---

# 18. README

Viết lại README theo hướng Chrome Extension project.

README phải có:

## Overview

Extension này là gì và mục đích của repository.

## Tech Stack

Ví dụ:

- React
- TypeScript
- Vite
- Chrome Manifest V3

## Architecture

Giải thích:

```text
Popup
Service Worker
Content Script
Shared
```

## Development

Hướng dẫn:

```bash
npm install
npm run dev
```

hoặc command tương ứng.

## Validation

```bash
npm run check:all
npm run test
```

## Build

```bash
npm run build
```

## Load Unpacked

Hướng dẫn:

```text
chrome://extensions
→ Developer mode
→ Load unpacked
→ chọn dist/
```

## Permissions

Giải thích permission hiện tại.

## Project Structure

Giải thích các thư mục quan trọng.

---

# 19. Không rewrite không cần thiết

Giữ lại:

- React
- TypeScript
- Vite
- ESLint
- Prettier

Không migrate framework hoặc tooling chỉ vì đây là Chrome Extension.

Không rewrite toàn bộ project nếu có thể incremental migration.

Mục tiêu là biến repository hiện tại thành extension architecture sạch.

---

# 20. Definition of Done

Task chỉ được xem là hoàn thành khi tất cả điều kiện sau pass.

## Extension runtime

- [ ] Có Manifest V3
- [ ] Chrome nhận extension
- [ ] Extension load được bằng Load Unpacked
- [ ] Popup mở được
- [ ] Service Worker chạy được
- [ ] Content Script được load nếu manifest khai báo
- [ ] Không có runtime error nghiêm trọng

## Architecture

- [ ] Popup/UI tách khỏi background
- [ ] Service Worker có entry point riêng
- [ ] Content Script có entry point riêng
- [ ] Shared types tồn tại
- [ ] Message contract được centralized
- [ ] Storage access được centralized
- [ ] Chrome API access không bị rải vô tổ chức

## Build

- [ ] `npm run build` thành công
- [ ] Output có thể load trực tiếp vào Chrome
- [ ] Không phụ thuộc dev server để extension runtime hoạt động

## Quality

- [ ] TypeScript check pass
- [ ] ESLint pass
- [ ] Prettier check pass
- [ ] Tests pass
- [ ] Không có TypeScript error
- [ ] Không có obvious runtime errors

## CI

- [ ] GitHub Actions workflow tồn tại
- [ ] CI chạy typecheck
- [ ] CI chạy lint
- [ ] CI chạy format check
- [ ] CI chạy test
- [ ] CI chạy build

## Documentation

- [ ] README được cập nhật
- [ ] Architecture được document
- [ ] Development workflow được document
- [ ] Build workflow được document
- [ ] Load Unpacked được document
- [ ] Permissions được document

---

# 21. Acceptance Test

Sau khi implementation xong, AI phải tự verify theo flow:

```text
1. npm ci

2. npm run check:all

3. npm run test

4. npm run build

5. Mở Chrome

6. chrome://extensions

7. Enable Developer Mode

8. Load unpacked → dist/

9. Verify extension appears

10. Click extension icon

11. Verify popup renders

12. Verify popup có thể communicate với service worker

13. Verify service worker không có critical error

14. Nếu content script được khai báo:
    mở một page phù hợp
    verify content script được load

15. Reload extension

16. Verify vẫn hoạt động
```

Nếu có test failure hoặc runtime failure, phải fix trước khi kết thúc task.

---

# 22. Deliverables

AI phải commit đầy đủ các thay đổi cần thiết, bao gồm tối thiểu:

```text
manifest.json

src/background/
src/content/
src/popup/
src/shared/

vite.config.ts
package.json

test configuration/files

.github/workflows/

README.md
```

Tên file/folder có thể thay đổi nếu architecture tốt hơn, nhưng functionality tương đương phải tồn tại.

---

# 23. Final Report

Sau khi hoàn thành task, AI phải báo cáo:

### Changed

Danh sách thay đổi chính.

### Architecture

Giải thích architecture cuối cùng.

### Commands

Các command để:

```text
install
dev
check
test
build
```

### Permissions

Liệt kê permission và lý do.

### Verification

Kết quả:

```text
TypeScript: PASS/FAIL
Lint: PASS/FAIL
Format: PASS/FAIL
Tests: PASS/FAIL
Build: PASS/FAIL
Load Unpacked: PASS/FAIL
Popup: PASS/FAIL
Service Worker: PASS/FAIL
Content Script: PASS/FAIL
```

### Known Issues

Nếu còn issue, phải ghi rõ.

### Recommendation

Chỉ sau khi foundation pass mới đề xuất bắt đầu feature development.

---

# 24. Nguyên tắc quan trọng

1. Không phát triển business feature trong task này.
2. Không over-engineer.
3. Không thêm dependency nếu không có lý do rõ ràng.
4. Không thêm Chrome permission nếu chưa cần.
5. Không dùng `any` để né TypeScript.
6. Không disable lint/format rules để làm CI pass.
7. Không duplicate message contracts.
8. Không truy cập Chrome Storage trực tiếp từ mọi UI component.
9. Không để service worker phụ thuộc vào React.
10. Không để content script chứa business logic nếu logic có thể nằm ở shared/background.
11. Ưu tiên architecture có thể mở rộng cho nhiều feature.
12. Ưu tiên implementation đơn giản, dễ maintain.
13. Không rewrite framework/tooling hiện tại nếu không cần.
14. Phải verify extension chạy thực tế trên Chrome, không chỉ verify TypeScript/build.
15. Chỉ kết luận project "READY FOR FEATURE DEVELOPMENT" khi toàn bộ Definition of Done và Acceptance Test pass.

---

# Expected Result

Sau task này repository phải chuyển từ:

```text
React + Vite Starter
```

thành:

```text
Production-ready Extension Foundation

React
  +
TypeScript
  +
Vite
  +
Manifest V3
  +
Popup
  +
Service Worker
  +
Content Script
  +
Messaging
  +
Storage
  +
Testing
  +
CI
```

Khi foundation đạt Definition of Done, project mới được xem là:

```text
READY FOR FEATURE DEVELOPMENT
```

:::
