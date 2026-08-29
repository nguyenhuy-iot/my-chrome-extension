# AI Workspace Instructions

This file defines how AI agents must use and maintain the `.ai/` workspace. It does not describe the project itself.

---

## 1. Mục đích

`.ai/` là không gian làm việc (workspace) dành cho AI-assisted development.

Mục tiêu của workspace:

1. Giúp AI nhanh chóng nắm được **project context**.
2. Lưu lại các **quyết định kỹ thuật quan trọng**.
3. Theo dõi **những gì project đã hoàn thành, đang thực hiện và cần thực hiện tiếp theo**.
4. Lưu các **yêu cầu phát triển và chỉnh sửa để AI thực hiện**.
5. Duy trì **working context** giữa các phiên làm việc và các AI agent khác nhau.

`.ai/` không thay thế source code hoặc documentation chính thức của project.

---

## 2. Cấu trúc chuẩn

Cấu trúc mặc định:

```text
.ai/
├── README.md
├── context.md
├── decisions.md
├── progress.md
└── tasks/
    ├── 001-<task-name>.md
    ├── 002-<task-name>.md
    └── ...
```

Không tạo thêm thư mục nếu chưa có nhu cầu thực tế.

### Vai trò từng thành phần

| File / Directory | Mục đích                                        |
| ---------------- | ----------------------------------------------- |
| `README.md`      | Quy định cách AI sử dụng `.ai/`                 |
| `context.md`     | Trạng thái hiện tại của project (Current state) |
| `decisions.md`   | Các quyết định kỹ thuật/kiến trúc + lý do       |
| `progress.md`    | Current progress + high-level milestones        |
| `tasks/`         | Requirements + work history cho từng task       |

---

# 3. Nguyên tắc quan trọng

## 3.1. Ưu tiên cấu trúc đơn giản

Không tự tạo các thư mục phụ (`research/`, `plans/`, `checklists/`, v.v.) nếu project chưa thực sự cần.

Thông tin liên quan đến một task nên được đặt trong chính file task đó. Điều này giúp AI tìm toàn bộ context của một yêu cầu ở một nơi.

---

# 4. context.md

`context.md` là **project memory**. Nó phản ánh trạng thái hiện tại (current state) của project.

Nó phải trả lời:

- Project này là gì?
- Công nghệ chính là gì?
- Architecture hiện tại như thế nào?
- Những constraint/convention nào AI phải tuân thủ?

### Không đưa vào `context.md`

Không lưu các thông tin thay đổi thường xuyên (task đang làm, bug đang xử lý, history). Những thông tin này thuộc `progress.md` hoặc `tasks/`.

---

# 5. decisions.md

`decisions.md` lưu các **quyết định kỹ thuật hoặc kiến trúc** có ảnh hưởng lâu dài đến cách project được xây dựng, vận hành hoặc mở rộng.

Mỗi decision phải giải thích: Quyết định gì? Tại sao (lý do)? Phương án thay thế? Trạng thái?

Chỉ ghi những decision có giá trị lâu dài. Không ghi các quyết định nhỏ (đổi tên biến, sửa typo).

---

# 6. progress.md

`progress.md` lưu **Current project state + high-level milestones**.

AI phải đọc file này để biết project đang ở đâu và cần đi đâu tiếp theo.

**Quy tắc:** Chỉ ghi các milestone hoặc thay đổi có ý nghĩa đối với trạng thái project. Không biến file này thành changelog chi tiết, không ghi từng commit hoặc thay đổi nhỏ.

---

# 7. tasks/

Mọi yêu cầu phát triển hoặc chỉnh sửa cần traceability nên được lưu trong `tasks/`.

Dùng số thứ tự tăng dần (`<number>-<short-description>.md`) để dễ tham chiếu.

### Task template

```md
# <Task Title>

## Request

(Mô tả ngắn gọn yêu cầu)

## Acceptance Criteria

(Tiêu chí hoàn thành)

## Status

Todo/In Progress/Done/Blocked/Cancelled

<!-- Optional sections below -->

## Goal

## Requirements

## Constraints

## Research

## Design

## Implementation Plan

## Progress

(Ghi chú tiến trình)

## Result

(Kết quả cuối cùng)
```

---

# 8. Luồng công việc (Workflow)

## 8.1. Khi bắt đầu một task

1. Đọc `.ai/context.md`, `.ai/decisions.md`, `.ai/progress.md`.
2. Đọc file task tương ứng trong `.ai/tasks/`.
3. Kiểm tra source code thực tế (nguồn sự thật).
4. Lập kế hoạch thực hiện.

## 8.2. Khi hoàn thành task

1. Cập nhật `Status` thành `Done`.
2. Ghi lại `Result`.
3. Cập nhật `progress.md` (đánh dấu hoàn thành milestone).
4. **Đồng bộ hóa:** Cập nhật các file `.ai/` khác bị ảnh hưởng bởi thay đổi.
   - Nếu thay đổi kiến trúc → Cập nhật `decisions.md`.
   - Nếu thay đổi constraint/convention → Cập nhật `context.md`.
   - Không cập nhật nếu thay đổi không làm thay đổi thông tin mà file đại diện.

---

# 9. Information Precedence (Thứ tự ưu tiên thông tin)

Khi các nguồn thông tin mâu thuẫn, thứ tự ưu tiên được xác định như sau:

1. **Current user requirement** — định nghĩa mục tiêu công việc.
2. **Actual source code and tests** — định nghĩa implementation hiện tại.
3. **Project configuration and constraints** — quy định kỹ thuật, bảo mật.
4. **Accepted architectural decisions** (`decisions.md`).
5. **Current project context** (`context.md`).
6. **Current progress** (`progress.md`).
7. **Historical task documents** (`tasks/`).

**Lưu ý:** AI không được tự ý bỏ qua constraint quan trọng. Nếu có mâu thuẫn giữa `user requirement` và `technical constraints/correctness`, AI phải xác định rõ conflict và hỏi user trước khi thực hiện.

---

# 10. Bảo mật và Quy trình Review

1. **Tuyệt đối không lưu Secrets:** Không được phép commit các file `.ai/` chứa API keys, mật khẩu, hoặc thông tin nhạy cảm.
2. **Review tài liệu như code:** Mọi thay đổi trong `.ai/` có ảnh hưởng đến architecture, security, constraints hoặc project conventions phải được review cùng với thay đổi code tương ứng.
