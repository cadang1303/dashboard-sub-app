# MyRenewals — Information Architecture & UX Specification

## 1. Phạm vi và nguồn chuẩn

Tài liệu IA/UX này dựa trên các tài liệu product đã review trong `docs/01-product/`. Các quyết định mới được ưu tiên hơn nội dung cũ mâu thuẫn ở `docs/00–12`. Tài liệu này mô tả cấu trúc thông tin và hành vi UI; không tạo thêm business functionality.

Các mục được gắn **Pending detail** vẫn là yêu cầu đã có nhưng thiếu quy tắc vận hành trong [open-questions.md](../01-product/open-questions.md); page specification ghi rõ phần nào chưa thể chốt.

## 2. Personas

Đây là archetype theo tác vụ, không phải phân khúc nhân khẩu học mới. Nguồn xác định một người dùng cá nhân có dịch vụ trả phí và tài sản cần theo dõi.

### Persona A — Người theo dõi đăng ký và chi phí

- **Mục tiêu:** xem khoản nào sắp đến hạn, hiểu chi phí theo currency tài khoản và theo dõi giới hạn chi tiêu tháng.
- **Tác vụ chính:** thêm/sửa dịch vụ, lọc theo tên/giá/ngày, đánh dấu gia hạn, xem cảnh báo hạn mức.
- **Nhu cầu UX:** ngày đến hạn và số tiền nổi bật; phân biệt rõ tiền gốc với tiền đã quy đổi; cảnh báo trước khi lưu nhưng vẫn cho phép tiếp tục.
- **Bối cảnh:** dùng desktop ưu tiên, cần các luồng cốt lõi dùng được trên phone.

### Persona B — Người quản lý bảo hành tài sản

- **Mục tiêu:** biết tài sản nào còn bảo hành, sắp hết hạn hoặc đã hết hạn; lưu thông tin để tra cứu sau này.
- **Tác vụ chính:** thêm/sửa tài sản, xem chi tiết và lịch sử, lọc theo giá/ngày mua/ngày hết hạn, khôi phục bản ghi bị xóa trong 7 ngày.
- **Nhu cầu UX:** ngày/giờ hết hạn và trạng thái dễ quét; history còn truy cập được sau cửa sổ khôi phục.

Hai archetype có thể là cùng một người trong một tài khoản. Không có vai trò chia sẻ hay admin trong phạm vi hiện tại.

## 3. User roles và quyền

| Role | Truy cập | Quyền |
|---|---|---|
| Visitor | Public auth routes | Đăng ký, đăng nhập, xác minh email, yêu cầu đặt lại mật khẩu. Không đọc dữ liệu riêng tư. |
| Account owner | Các route được bảo vệ | Quản lý subscription, warranty, budget/chi tiêu đã hỗ trợ, notification surface, timezone và currency mặc định của chính tài khoản; chỉ đọc lịch sử của các record thuộc mình. |
| Reviewer | Ngoài product runtime | Con người review prototype theo cảm quan và nhu cầu cá nhân; không phải role trong ứng dụng, không có quyền dữ liệu đặc biệt. |
| Admin | Không có | Không được đưa vào sitemap hoặc permission model MVP. |

Quy tắc xuyên suốt: server authorization luôn giới hạn record theo owner; UI ẩn hoặc disable action không thay thế kiểm tra quyền ở server.

## 4. Module và cấu trúc thông tin

1. **Authentication & account:** đăng ký, đăng nhập, xác minh email, quên/đặt lại mật khẩu, đổi mật khẩu, profile settings.
2. **Dashboard:** tổng quan active subscriptions, monthly cost đã quy đổi, hạn mức tháng, warranty expiring, ba mục sắp tới.
3. **Subscriptions:** danh sách, search/filter, tạo/sửa, detail, renew, status, deleted/restore, history.
4. **Warranties:** danh sách, search/filter, tạo/sửa, detail, derived warranty state, deleted/restore, history.
5. **Upcoming:** overdue subscriptions, due today, upcoming subscriptions, warranties sắp hết hạn và đã hết hạn.
6. **Budget & one-time expenses (P1):** một monthly cap, cảnh báo khi thêm khoản chi chạm/vượt; phần quản lý one-time expense cần được chốt thêm.
7. **Notifications:** in-app, email và push theo `reminderDays`; in-app feedback xuất hiện trong ngữ cảnh nơi phát sinh. Không có notification-center page được yêu cầu.

## 5. Requirement IDs dùng để truy vết

Các ID PRD giữ theo `docs/01-product-requirements.md`; `BR-*` theo `requirements-analysis.md`. Nhóm `UXR-*` đặt tên cho quyết định product mới để mọi page/flow có thể trỏ tới nguồn rõ ràng.

| ID | Yêu cầu |
|---|---|
| AUTH-01…06 | Register, email unique, login/logout/current account, password hash không lộ, protected endpoints. |
| SUB-01…10 | Subscription CRUD, renew, cycle/status, amount/date, reminder, search/filter theo quyết định mới. |
| WAR-01…07 | Warranty CRUD, fields/details, search/filter; derived warranty state theo BR-08. |
| DASH-01…05 | Active count, monthly cost, warranty count, upcoming preview và links. |
| UPC-01…05 | Overdue/upcoming, warranty expiry, item date/name/type/value. |
| RES-01…07 | Responsive web behavior; tablet có thể trì hoãn theo quyết định mới. |
| BR-01…16 | Ownership, money/date/status/budget/deletion/history và display ordering; xem requirements analysis §3. |
| UXR-AUTH | Email verification/reset token hết hạn 15 phút; password tối thiểu 8 ký tự (hoa/thường/số); change password thu hồi mọi session; register chuyển tới Login. |
| UXR-NOTIFY | `reminderDays` ngày trước due datetime; in-app/email/push; gửi 00:00 account timezone; reminder 0 vẫn phải tới trước due. |
| UXR-FX | Currency mặc định account; dùng exchange-api; lưu rate + updated-at; fallback last saved rate; UI hiện tiền gốc/rate/time; cap đổi theo default currency. |
| UXR-BUDGET | Một cap tháng; tính subscription ACTIVE và one-time spending; cảnh báo trước save, không chặn, sau save báo phần vượt. One-time expense form còn pending detail. |
| UXR-DATETIME | Subscription và warranty có datetime + record timezone; account timezone là fallback; giờ rỗng = 00:00; purchase/start date không được tương lai. |
| UXR-LIFECYCLE | `EXPIRED` cho warranty; `DELETED` cho subscription/warranty; restore 7 ngày; giữ record/history vô thời hạn; audit tất cả thay đổi đã nêu. |
| UXR-LIST | Search tên; filter tên, khoảng giá, due-date range, start-date range. Warranty map start date sang purchase date. |
| UXR-DASH | Due-today section riêng; dashboard tối đa 3 item, thời gian tăng dần rồi giá giảm dần, có link xem tất cả. |
| UXR-RESP | Desktop ưu tiên, phone dùng bottom navigation, tablet có thể trì hoãn; phone không cuộn ngang. |
| UXR-ACCESS | Kết hợp tiêu chí định tính với tiêu chí chuẩn/skill có sẵn: contrast 4.5:1, keyboard, visible focus, accessible names, trạng thái không chỉ dựa màu, touch target khoảng 44px. |
| UXR-REVIEW | Prototype được người review chấm chủ yếu theo cảm quan và nhu cầu cá nhân; màu/font là baseline. |
| UXR-P1 | Tính năng mới trong vòng review xếp P1 theo thời gian triển khai. |

## 6. Navigation structure

### Desktop (ưu tiên)

- **Sidebar primary:** Dashboard, Subscriptions, Warranties, Upcoming.
- **Top bar:** page title/breadcrumb khi cần, account menu.
- **Account menu:** Account settings, Change password, Logout.
- **Page actions:** action tạo record nằm trong header của module tương ứng; không thêm global create menu nếu không cần.

### Phone

- **Bottom navigation:** tối đa bốn primary destinations: Dashboard, Subscriptions, Warranties, Upcoming.
- **Top app bar:** page title, contextual action; account/avatar menu truy cập settings và logout.
- **Create/edit:** full page hoặc sheet gần full-screen; không dùng desktop dialog bị nén.
- **Status/history:** truy cập từ list/detail trong module; không thêm tab navigation thứ hai.

### Tablet (có thể trì hoãn)

- Navigation rail hoặc sidebar thu gọn; giữ cùng thứ tự primary destinations.
- Bố cục ưu tiên readability thay vì ép desktop table vừa chiều ngang.

## 7. Page layout families

| Page family | Layout |
|---|---|
| Public auth | Auth shell, form hẹp, product identity, một primary action; không có app sidebar/bottom nav. |
| Dashboard | App shell; responsive summary cards; Upcoming preview đặt sớm trên phone; budget summary và currency context rõ. |
| Record lists | Page title + primary action + search/filter; desktop table/list; phone card list; empty/no-result states khác nhau. |
| Record detail | Summary/status ở đầu; metadata grouped; history section; actions rõ ràng, destructive action tách biệt. |
| Create/edit form | Form theo section; desktop có thể 2 cột khi rõ ràng; phone một cột; submit/cancel dễ chạm; lỗi gần field. |
| Account/settings | Form sections cho default currency, account timezone, monthly cap và password; việc lưu một setting không làm mất dữ liệu khác. |
| Deleted/history | Deleted records có thể restore trong 7 ngày; sau đó record vẫn chỉ đọc qua history. Hiển thị hạn restore theo thời gian còn lại. |
| Upcoming | Sections theo trạng thái/loại; sắp theo absolute datetime; label hiển thị giờ theo timezone record. |

## 8. Component inventory

- **Navigation:** desktop sidebar, mobile bottom navigation, top app bar, account menu, breadcrumbs/back action.
- **Feedback:** inline field error, form error summary khi nhiều lỗi, alert/banner, toast, loading skeleton, retry action, empty state, no-results state.
- **Data display:** summary metric card, currency amount (original + converted + rate/time), status badge with text, datetime display with timezone, record card, desktop table, pagination.
- **Search/filter:** name search, amount range inputs, date/datetime range picker, apply/reset controls, active filter chips where useful.
- **Forms:** labeled text/number/currency/date-time/timezone/select inputs, password fields, reminder day input, status selector, helper text, inline validation.
- **Budget:** one monthly limit field, impact warning before save, post-save over-limit message, one-time expense entry trigger (fields pending).
- **Lifecycle:** delete confirmation dialog naming the record, deleted status banner, restore action with remaining restore window, read-only history timeline.
- **Notifications:** in-app notification/toast; email/push are delivery channels outside the page layout.
- **Accessibility:** semantic landmarks/forms, visible focus, keyboard operation, accessible names, non-color status text, contrast ≥4.5:1, touch target ~44×44px.

## 9. Global interaction and UI state rules

- Every async page/action exposes loading feedback and prevents duplicate submission while pending.
- Empty (no records) and no results (filters/search match nothing) are distinct; empty states offer the relevant create action only when the user can create that entity.
- Errors stay near the affected control/action; recoverable errors include retry. Do not reveal whether another account owns an ID.
- Success feedback confirms what happened (saved, renewed, deleted, restored, password changed). Do not claim persistence on failed requests.
- Disabled controls include an understandable reason when the reason is not obvious; never disable core actions only because of screen width.
- Destructive actions require confirmation naming the record. Soft delete does not imply permanent erasure; show restore window.
- Forms use visible labels, field-level validation and preserve valid input after a recoverable error.
- Dates are displayed with timezone context when ambiguity is possible. Currency conversion shows source amount, rate and update time.

## 10. Responsive rules

| Width | Behavior |
|---|---|
| Phone: 360–767 CSS px | One-column page; bottom nav; cards instead of wide tables; filters open in compact panel/sheet; target ~44px; no horizontal page scroll. |
| Tablet: 768–1023 CSS px | Collapsible/compact navigation; cards may use two columns; table columns may be reduced only while data remains scannable. Can be delivered after desktop/phone. |
| Desktop: ≥1024 CSS px | Persistent sidebar; content width constrained where appropriate; tables for efficient scanning; desktop is the first responsive priority. |

Test viewport targets retained from source: 360×800, 390×844, 768×1024, 1024×768 and 1440×900.

## 11. Open dependencies for UX detail

- One-time expense fields and its create/edit/history flow are not yet specified; see open questions OQ-01.
- Monthly cap calendar boundary/proration and currency-change rounding remain open (OQ-02…03).
- FX rounding, per-record rate snapshot policy and no-cached-rate behavior remain open (OQ-04, OQ-09…10).
- Field maximum lengths/amount limits/category values remain open (OQ-05…06).
- Notification delivery failure/retry and reminder calculation across account/record timezones remain open (OQ-07…08).

These pending items must remain visibly marked in page specs; do not silently choose a business rule.
