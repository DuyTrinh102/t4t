# Thiết kế: Nền tảng gia đình & Module Thu-Chi (v1)

- **Ngày:** 2026-06-14
- **Trạng thái:** Đã duyệt thiết kế, sẵn sàng lập kế hoạch triển khai
- **Phạm vi:** Khung nền tảng (foundation) + Module đầu tiên: Quản lý Thu-Chi

---

## 1. Bối cảnh & mục tiêu

Xây một trang web cho gia đình, dùng chung cho nhiều việc: quản lý chi tiêu, công việc
gia đình, thói quen, nhật ký, thời khóa biểu, kế hoạch, khoảnh khắc... Đây là một **nền
tảng nhiều module** và sẽ được xây **từng module một**.

Spec này bao gồm:
1. **Khung nền tảng** — đủ vững để gắn thêm module sau mà không phải sửa lại.
2. **Module Thu-Chi (v1)** — module đầu tiên, hoàn chỉnh, có thể dùng thật.

Các module khác (Công việc, Thói quen, Nhật ký...) **ngoài phạm vi** spec này; mỗi cái sẽ
có chu trình thiết kế → kế hoạch → triển khai riêng.

### Ràng buộc & quyết định nền tảng (đã chốt khi brainstorm)

| Chủ đề | Quyết định |
|---|---|
| Người làm/bảo trì | Lập trình viên — chọn stack hiện đại, giải thích quyết định kỹ thuật |
| Người dùng | Nhiều thành viên gia đình, mỗi người 1 tài khoản, dữ liệu chia sẻ chung |
| Thiết bị | Cả mobile & desktop — giao diện responsive đầy đủ |
| Chi phí | Bắt đầu **$0** (free tier), thiết kế để **dễ chuyển sang VPS** sau |
| Docker | **docker-compose cho dev local** + Dockerfile production để deploy linh hoạt |
| Mô hình tiền | **Một sổ chung của gia đình**, mỗi giao dịch ghi "ai chi/ai thu" |
| Tiền tệ | Một loại tiền: **VND** cho v1 |

### Tiêu chí thành công (v1 Thu-Chi)

- Thành viên đăng nhập, thêm/sửa/xóa giao dịch thu-chi vào sổ chung của gia đình.
- Phân loại giao dịch theo danh mục (có icon/màu).
- Đặt ngân sách theo danh mục/tháng và thấy cảnh báo khi sắp vượt / đã vượt.
- Tạo giao dịch định kỳ (lương, hóa đơn) tự sinh đúng lịch.
- Xem báo cáo & biểu đồ thu-chi theo tháng.
- Chạy được local qua `docker compose up`; deploy production miễn phí.

---

## 2. Kiến trúc & công nghệ

### Stack

- **Next.js 15 (App Router) + TypeScript + React** — full-stack, responsive, cài được dạng PWA.
- **Tailwind CSS + shadcn/ui** — UI responsive, nhất quán, dựng nhanh.
- **Postgres** — local trong Docker; production dùng **Neon** (free tier).
- **Drizzle ORM** — type-safe, SQL chuẩn, migration rõ ràng, dễ port.
- **Auth.js (NextAuth)** — đăng nhập email + mật khẩu cho v1 (cấu trúc sẵn để thêm magic-link).
- **Server Actions / Route Handlers** — backend logic, không cần API server riêng.
- **Vitest** (unit/integration) + **Playwright** (E2E chọn lọc) cho kiểm thử.

### Mô hình triển khai

- **Local dev:** `docker compose up` → container `app` (Next.js dev, hot-reload) + container
  `db` (Postgres 16, volume lưu dữ liệu). Migration tự chạy lúc khởi động; seed sẵn vài
  danh mục mẫu.
- **Production giai đoạn 1 ($0):** App trên Vercel (auto-deploy từ GitHub) + DB Neon free.
- **Production VPS (sau):** `Dockerfile` production multi-stage + `docker-compose.prod.yml`
  (app + Postgres + Caddy cho HTTPS tự động). Cùng codebase, chỉ đổi compose file.
- Toàn bộ cấu hình DB nằm sau biến `DATABASE_URL` → chuyển Neon ↔ Postgres-Docker chỉ là
  đổi một biến môi trường. Không vendor lock-in.

Biến môi trường chính: `DATABASE_URL`, `AUTH_SECRET`, `CRON_SECRET`.

---

## 3. Cấu trúc dự án (sẵn sàng cho nhiều module)

Mỗi module là một đơn vị độc lập, ghép vào một khung chung. Khái niệm **Household (gia đình)**
nằm ở `core`; mọi module gắn dữ liệu vào một household nên dữ liệu tự động chia sẻ chung.

```
src/
  app/
    (auth)/              # đăng nhập, đăng ký, nhận lời mời
    (app)/               # khu vực đã đăng nhập, có layout + nav chung
      finance/           # ← MODULE THU-CHI (v1): các trang
      layout.tsx         # shell: sidebar (desktop) / bottom-nav (mobile)
    api/
      cron/              # endpoint cron (bảo vệ bằng CRON_SECRET)
  modules/
    finance/             # logic nghiệp vụ thu-chi (tách khỏi UI)
      schema.ts          # bảng Drizzle riêng của module
      queries.ts         # truy vấn đọc
      actions.ts         # thao tác ghi (server actions)
      budget.ts          # tính ngân sách / cảnh báo (logic thuần, có test)
      recurring.ts       # suy ra next_run_at (logic thuần, có test)
  core/
    auth/                # cấu hình Auth.js
    db/                  # kết nối Drizzle, migrations, seed
    household/           # household + thành viên + lời mời
    ui/                  # component dùng chung
    money.ts             # định dạng/parse tiền (logic thuần, có test)
```

**Nguyên tắc mở rộng:** thêm module mới = thêm 1 thư mục trong `modules/` + 1 route group
trong `app/(app)/`, **không sửa** module cũ. Logic nghiệp vụ tách khỏi UI để test độc lập.

---

## 4. Mô hình dữ liệu (Module Thu-Chi)

Một **sổ chung của gia đình**; mọi giao dịch gắn `household_id` và ghi "ai chi/ai thu".

### Bảng core

```
users             (id, name, email, password_hash, created_at)
households         (id, name, currency = 'VND', created_at)
household_members  (household_id, user_id, role[owner|member], joined_at)
household_invites  (id, household_id, code, email NULL, expires_at, accepted_at NULL)
```

### Bảng finance

```
categories       (id, household_id, name, type[income|expense],
                  icon, color, archived[bool])

transactions     (id, household_id, category_id,
                  paid_by_user_id,                 # "ai chi/ai thu"
                  type[income|expense],
                  amount,                          # số nguyên, đơn vị đồng (VND)
                  note,
                  occurred_at, created_at,
                  recurring_rule_id NULL)          # nếu sinh từ định kỳ

budgets          (id, household_id,
                  category_id NULL,                # NULL = ngân sách tổng
                  period[monthly], amount, month)  # month = 'YYYY-MM'

recurring_rules  (id, household_id, category_id, paid_by_user_id,
                  type[income|expense], amount, note,
                  frequency[daily|weekly|monthly], interval,
                  next_run_at, active[bool])
```

### Quyết định thiết kế dữ liệu

- **Tiền lưu số nguyên theo đơn vị nhỏ nhất (đồng)** — tránh lỗi số thực. v1: một loại tiền VND.
- **Mọi truy vấn luôn lọc theo `household_id`** ở tầng ứng dụng — đây là ranh giới cô lập dữ
  liệu giữa các gia đình. Đơn giản hơn Row-Level-Security và đủ an toàn cho app gia đình.
- **Danh mục dùng `archived`** thay vì xóa cứng → không vỡ giao dịch lịch sử.
- **Ngân sách gắn theo `month` cụ thể** → so sánh tháng này/trước dễ; đổi hạn mức không ảnh
  hưởng tháng đã qua.

---

## 5. Cơ chế nghiệp vụ

### Giao dịch định kỳ

Một cron chạy **mỗi ngày** (Vercel Cron ở production / một lệnh trong docker-compose ở local)
gọi `/api/cron/recurring` (bảo vệ bằng `CRON_SECRET`). Logic:

1. Quét `recurring_rules` có `active = true` và `next_run_at <= hôm nay`.
2. Tạo `transaction` tương ứng (gắn `recurring_rule_id`).
3. Dời `next_run_at` theo `frequency` + `interval`.

Hàm suy ra `next_run_at` là **logic thuần** trong `recurring.ts` → test trước (TDD).

### Cảnh báo ngân sách

Tính **khi xem** (không cần job nền). Khi mở màn hình hoặc thêm giao dịch: so tổng chi của
danh mục trong tháng với `budgets.amount`. Mức hiển thị:

- **An toàn** (< 80%)
- **Sắp vượt** (≥ 80%) — cảnh báo ⚠
- **Đã vượt** (≥ 100%)

Logic thuần trong `budget.ts` → có test. Luôn chính xác theo thời gian thực.

---

## 6. Auth & nhiều người dùng

- **Auth.js Credentials** (email + mật khẩu) cho v1; cấu trúc sẵn để thêm magic-link.
- Người đăng ký đầu tiên → tạo `household` và thành **owner**.
- Owner **mời thành viên** qua mã mời/link (`household_invites`); người được mời tham gia
  cùng household.
- Session lưu `user_id` + `household_id` hiện hành → mọi query tự lọc đúng nhà.

---

## 7. Giao diện (Module Thu-Chi)

**Bố cục đã chốt:** Dashboard-first nhưng gọn, ưu tiên danh sách giao dịch.

Màn hình chính (Tổng quan) từ trên xuống:

1. **Header gọn:** số dư tháng là số chính; thu/chi co thành dòng nhỏ bên phải (vì thu gần
   như cố định, không cần chiếm nhiều diện tích).
2. **Ngân sách (nổi bật):** thanh tiến độ theo danh mục + nhãn rõ "sắp vượt ⚠ / đã vượt",
   kèm số thực / hạn mức. Link "Xem tất cả".
3. **Giao dịch gần đây (chiếm nhiều diện tích):** nhóm theo ngày; mỗi dòng có icon danh mục,
   tên, "ai chi · danh mục", số tiền. Link "Tất cả".
4. **Nút + nổi** để thêm giao dịch nhanh.

**Điều hướng:**
- Mobile: thanh tab dưới — **Tổng quan / Giao dịch / Báo cáo**.
- Desktop: sidebar trái thay cho tab dưới (cùng các mục).

Các màn hình khác trong v1: trang **Giao dịch** (danh sách đầy đủ + lọc), trang **Báo cáo**
(biểu đồ tròn theo danh mục + cột theo thời gian), quản lý **Danh mục**, quản lý **Ngân sách**,
quản lý **Giao dịch định kỳ**, và **mời/quản lý thành viên**.

---

## 8. Kiểm thử

- **Unit (Vitest):** logic thuần — tính ngân sách/cảnh báo (`budget.ts`), suy ra `next_run_at`
  (`recurring.ts`), định dạng/parse tiền (`money.ts`). Ưu tiên cao nhất, viết test trước (TDD).
- **Integration:** query Drizzle trên Postgres thật trong Docker (testcontainers hoặc DB test
  riêng) — kiểm thao tác giao dịch + lọc theo household.
- **E2E (Playwright, chọn lọc):** luồng chính — đăng nhập, thêm giao dịch, xem báo cáo. Giữ ít.

---

## 9. Ngoài phạm vi v1 (để dành cho sau)

- Module khác: Công việc, Thói quen, Nhật ký, Thời khóa biểu, Kế hoạch, Khoảnh khắc.
- Nhiều ví/tài khoản, chuyển tiền giữa ví.
- Nhiều loại tiền tệ.
- Đính kèm ảnh hóa đơn.
- Sổ riêng từng người (v1 dùng một sổ chung).
- Đăng nhập mạng xã hội / magic-link (chỉ chuẩn bị cấu trúc).
