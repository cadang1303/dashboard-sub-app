# MyRenewals — Requirements Analysis

## 1. Phạm vi và cách đọc

Phân tích dựa trên toàn bộ tài liệu trong `docs/` được liệt kê ở `docs/INDEX.md`, sau đó cập nhật theo 23 quyết định của chủ sản phẩm. Khi quyết định mới mâu thuẫn tài liệu cũ, quyết định mới được coi là chuẩn sản phẩm; tài liệu nguồn chưa được đồng bộ. Nội dung bên dưới phân biệt:

- **Nguồn:** yêu cầu/định hướng đã được viết trong tài liệu nguồn.
- **Phân tích:** cách phân loại hoặc hệ quả đọc được từ nguồn; không tự tạo thêm chức năng.
- **Chưa xác nhận:** thiếu thông tin, mâu thuẫn hoặc quyết định còn mở, cần đưa vào `open-questions.md`.

Các tài liệu kiến trúc, API, dữ liệu, kiểm thử và kế hoạch triển khai được dùng để làm rõ cách hiểu yêu cầu, không biến chi tiết triển khai thành cam kết UX ngoài những gì nguồn nêu.

## 2. Phân loại yêu cầu chức năng

Mức ưu tiên dưới đây giữ nguyên P0/P1 theo PRD; “P0” là bắt buộc cho MVP theo định nghĩa trong `docs/01-product-requirements.md`, không phải đánh giá effort.

| Nhóm | Yêu cầu chức năng có trong nguồn | Ưu tiên nguồn |
|---|---|---|
| Xác thực | Đăng ký rồi chuyển Login; xác minh email; reset/verify hết hạn sau 15 phút; password tối thiểu 8 ký tự gồm hoa/thường/số; change password thu hồi tất cả session. | Auth cơ bản P0 theo PRD; các flow mới P1 theo thời gian. |
| Subscription | CRUD, search/filter, detail page, renew; soft delete, khôi phục 7 ngày, history vĩnh viễn; user đổi status và ghi timestamp; datetime + timezone riêng, time rỗng = 00:00. | CRUD/renew P0; các phần mới P1 theo thời gian. |
| Warranty | CRUD, search/filter, detail page; `EXPIRED`; soft delete/restore/history như subscription; datetime + timezone; time rỗng = 00:00. | CRUD P0; các phần mới P1 theo thời gian. |
| Thông báo | In-app, email và push; gửi vào 00:00 timezone tài khoản tại due datetime trừ `reminderDays`; nếu reminder 0 và due time mặc định 00:00, gửi vào 00:00 ngày trước. | P1 theo thời gian; xác minh khả năng triển khai push trên nền tảng web. |
| Tìm kiếm/lọc | Search theo tên; filter theo tên, khoảng giá, khoảng due date và khoảng start date. Subscription dùng `nextBillingDate`/`startedAt`; warranty dùng `warrantyEndsAt`/`purchaseDate`. | Thuộc MVP; P1 theo thời gian triển khai. |
| Chi phí và hạn mức | FX về default currency account; lưu tỷ giá/thời điểm; hiển thị tiền gốc/rate/time; dùng last saved rate nếu API lỗi; một monthly cap. Đổi default currency thì tự convert cap. | P1 theo thời gian. API: `fawazahmed0/exchange-api`; README mô tả daily update, GET JSON base-currency endpoints, URL template và fallback host. |
| Budget inputs | Monthly cap tính subscription ACTIVE và khoản chi tiêu một lần; trước khi lưu khoản làm cap chạm/vượt cảnh báo nhưng vẫn cho lưu; sau lưu hiển thị số vượt. | P1 theo thời gian; cách tạo/sửa/xóa one-time expense chưa đặc tả. |
| Dashboard/Upcoming | Active count, monthly cost theo default currency, cap warning, warranties expiring; due-today section; dashboard preview tối đa 3, sắp datetime rồi price giảm dần, nút xem tất cả. | Dashboard/Upcoming P0; thay đổi mới P1 theo thời gian. |
| Lịch sử/lifecycle | `EXPIRED` cho warranty; `DELETED` cho cả subscription và warranty; restore trong 7 ngày; lưu hồ sơ không thời hạn, không purge; audit mọi thay đổi gồm before/after, actor, timestamp, renew, delete, restore. Delete confirmation nhận diện record. | P1 theo thời gian triển khai. |
| Responsive | Phone dùng bottom navigation; desktop ưu tiên; tablet có thể trì hoãn; không cuộn ngang ở luồng chính. | Phone/desktop ưu tiên; tablet P1/deferred. |

## 3. Quy tắc nghiệp vụ

| ID phân tích | Quy tắc từ tài liệu nguồn | Ý nghĩa cần giữ |
|---|---|---|
| BR-01 | Mỗi hồ sơ riêng tư thuộc user đã xác thực; mọi đọc/sửa/xóa kiểm tra ownership; không tin `userId` từ client. | Không lộ hoặc thay đổi dữ liệu của tài khoản khác. |
| BR-02 | Chỉ ACTIVE được tính chi phí và đưa vào danh sách gia hạn sắp đến; PAUSED/CANCELLED bị loại. | Trạng thái ảnh hưởng dashboard và Upcoming. |
| BR-03 | Monthly equivalent = số tiền tháng; số tiền năm chia 12; quy đổi về currency mặc định tài khoản qua API [fawazahmed0/exchange-api](https://github.com/fawazahmed0/exchange-api). Lưu tỷ giá và thời điểm cập nhật; nếu API không khả dụng dùng tỷ giá lưu gần nhất. Hiển thị số gốc, tỷ giá và thời điểm. README mô tả URL `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@{date}/v1/currencies/{base}.json`, ngày `latest` hoặc `YYYY-MM-DD`, daily update và fallback `https://{date}.currency-api.pages.dev/v1/currencies/{base}.json`. | Quy tắc rounding/precision cần chốt. Quyết định này thay thế quy tắc cũ không FX. |
| BR-04 | Tiền đăng ký > 0; lưu integer minor units; API nhận/trả decimal string; số lẻ theo `Intl.NumberFormat` của currency. | Cần chính sách độ lớn tối đa và làm tròn được xác nhận. |
| BR-05 | Reminder mặc định 7 ngày, range 0–90 inclusive. Gửi in-app/email/push lúc 00:00 timezone tài khoản vào due datetime trừ `reminderDays`; reminder 0 phải đến trước due datetime. Khi due time mặc định 00:00, gửi 00:00 ngày trước due date. | Thay thế non-goal cũ về outbound notification. |
| BR-06 | Gia hạn sớm dùng due date hiện tại làm mốc; quá hạn dùng `renewedAt`; cộng một calendar month/year, clamp ngày cuối tháng; chỉ ACTIVE; không lưu lịch sử giao dịch. | Ngày mới có thể khác ngày người dùng vừa trả tiền; UI flow cần giải thích rõ. |
| BR-07 | Trạng thái subscription: overdue nếu trước hôm nay; due today nếu bằng hôm nay; upcoming nếu sau hôm nay và trong `reminderDays`. `reminderDays=0` chỉ gồm đúng ngày đến hạn. | Due today có section riêng trong Upcoming. Ngày/giờ hiển thị và so sánh dùng timezone subscription nếu được đặt, nếu không dùng timezone tài khoản. |
| BR-08 | Warranty: trước hôm nay expired; hôm nay expires today; sau hôm nay và trong 30 ngày expiring soon; xa hơn under warranty. | Đây là trạng thái dẫn xuất, không phải trường trạng thái do user sửa. |
| BR-09 | Subscription và warranty lưu ngày + giờ cụ thể; giờ bỏ trống mặc định 00:00. Có timezone tài khoản (default `Asia/Ho_Chi_Minh`) và timezone riêng cho từng subscription/warranty; dùng timezone record để kiểm tra hạn, nếu không thì dùng timezone account. | Thay thế quy ước date-only cũ. Mốc notification luôn dùng timezone tài khoản. |
| BR-10 | `warrantyEndsAt` không trước `purchaseDate`; giá mua không âm; nếu có giá thì currency bắt buộc. | Kiểm tra tính hợp lệ của dữ liệu bảo hành. |
| BR-11 | Có đúng một monthly spending cap theo default currency tài khoản; tổng gồm subscription ACTIVE và one-time expenses. Khi đổi default currency, tự quy đổi hạn mức đã lưu. Khi thêm chi tiêu làm chạm/vượt cap, cảnh báo trước save nhưng cho save; sau save báo số tiền vượt. | Cần đặc tả luồng ghi nhận/sửa/xóa one-time expense. |
| BR-12 | Ngày quá khứ được phép; ngày mua và ngày bắt đầu không được trong tương lai. Due/expiry datetime có thể ở tương lai. | Phạm vi cấm tương lai đã làm rõ. |
| BR-13 | User có thể đặt nhãn `CANCELLED` và hệ thống ghi nhận thời điểm cập nhật trạng thái. | Không thực hiện hủy dịch vụ với nhà cung cấp. |
| BR-14 | `DELETED` áp dụng cả subscription và warranty; khôi phục trong 7 ngày; giữ bản ghi/lịch sử vĩnh viễn và không purge. Warranty hết hạn là `EXPIRED`. Lịch sử lưu mọi thay đổi đã nêu, gồm giá trị trước/sau, actor, timestamp, status change, renewal, delete và restore. | `DELETED` là lifecycle state riêng, không trộn với subscription status; sau 7 ngày xem được lịch sử nhưng không khôi phục. |
| BR-15 | Hạn mức dùng monthly equivalent của ACTIVE subscriptions và chi tiêu một lần. | PAUSED/CANCELLED không tính; một lần spending cần có cách ghi nhận trong sản phẩm. |
| BR-16 | Thông tin subscription/warranty có datetime cụ thể; trống time = 00:00. | Dashboard sắp datetime tăng dần, sau đó giá giảm dần. |

## 4. Yêu cầu phi chức năng

| Thuộc tính | Yêu cầu có trong nguồn | Ưu tiên/ghi chú |
|---|---|---|
| Bảo mật | Hash password; session cookie HTTP-only theo auth utility; kiểm tra auth/ownership ở API; validate server-side; không log secret/dữ liệu nhạy cảm; lỗi đăng nhập generic; không lộ stack trace/SQL. Verification/reset hết hạn sau 15 phút; password tối thiểu 8 ký tự có chữ hoa, chữ thường và số; đổi password revoke mọi session. | One-time use/resend chưa nêu; password policy có thể còn giới hạn ký tự đặc biệt/tối đa. |
| Riêng tư | Một user không thể đọc/sửa/xóa dữ liệu user khác; record ngoài scope có thể trả 404 để không xác nhận tồn tại. | Bắt buộc trong MVP. |
| Khả dụng | Có loading, empty, validation, success, error; lỗi có hướng retry khi khôi phục được; tránh submit trùng. | Nêu ở PRD/UX/prototype. |
| Accessibility | Kết hợp tiêu chí định tính với tiêu chí định lượng có sẵn/theo skill: contrast tối thiểu 4.5:1, keyboard operation, focus nhìn thấy, accessible names, trạng thái không chỉ dựa màu, target chạm khoảng 44px. | Quyết định chủ sản phẩm; bộ tiêu chí có thể được tinh chỉnh khi UI review. |
| Responsive | Hỗ trợ 360px phone, tablet và desktop; không cuộn ngang; form/list/navigation vẫn dùng được. | Viewport chi tiết nằm trong UX/test docs. |
| Performance | API danh sách có pagination và giới hạn page size; không tải toàn bộ record với danh sách lớn; sorting được giới hạn vào trường an toàn. | Chưa có SLA hoặc ngưỡng dung lượng. |
| Reliability/data | Kiểm thử date arithmetic, tiền tệ, ownership và CRUD; SQLite có migration, foreign key, persistence qua restart, backup/restore được ghi lại. | Tiêu chí build/release trong tài liệu. |
| Maintainability | Tách feature frontend và module Nitro; handler mỏng; business logic ở service/pure utility; shared types/schema khi phù hợp; tránh phụ thuộc không cần thiết. | Là hướng thiết kế trong tài liệu kỹ thuật. |

## 5. Ràng buộc

Các điểm sau được tài liệu gọi rõ là phạm vi/kiến trúc/điều kiện MVP:

- Sản phẩm là web app responsive; không có native app trong MVP.
- Một Nuxt fullstack app + Nitro same-origin API; không có NestJS service riêng.
- SQLite + Drizzle + `better-sqlite3`; deployment một instance với disk bền vững. Không phù hợp với high-write/horizontal scale theo tài liệu.
- Runtime/stack dự kiến: Node.js 22 LTS+, Nuxt 4.6+, Vue 3, TypeScript, Zod, `nuxt-auth-utils`, Vitest. Phiên bản cụ thể cần kiểm tra lại lúc triển khai.
- Hướng prototype UI là Nuxt UI v4 + Tailwind CSS v4; chưa được tự động coi là quyết định production vì có acceptance gate so với mục tiêu thiết kế.
- Chu kỳ billing chỉ tháng/năm; tiền tệ ISO 4217 và quy đổi về tiền tệ mặc định user chọn; timezone tài khoản mặc định `Asia/Ho_Chi_Minh`, subscription/warranty có thể override; giao diện ban đầu tiếng Việt.
- Các tính năng mới được xác nhận (notification, FX, budget, auth recovery, datetime/timezone, history/restore) xếp P1 theo thời gian và có thể trì hoãn.
- Kế hoạch delivery bảy ngày là mục tiêu học tập/tổ chức công việc, không phải cam kết SLA sản phẩm.

## 6. Giả định và điểm cần phân biệt

### Giả định còn phù hợp từ tài liệu nguồn

- SQLite đủ cho workload cá nhân, ít ghi, single-instance.
- Người dùng chỉ cần chu kỳ tháng/năm ở bản đầu.
- “Today” cần có nghĩa theo timezone; mặc định Việt Nam, nhưng user có thể đổi và subscription có thể override.

### Các chi tiết còn thiếu sau quyết định mới

- Kênh notification đã chọn in-app/email/push; cần xác minh khả năng push web và quy tắc khi delivery thất bại/được gửi lặp.
- Cách tạo/sửa/xóa một lần chi tiêu để đưa vào hạn mức tháng.
- Cách làm tròn tiền khi chia yearly amount cho 12 và hiển thị kết quả theo minor units.
- Giới hạn số tiền, danh mục subscription và giới hạn ký tự cụ thể theo trường (nguyên tắc là thường 30–50 ký tự).
- Hạn mức một lần/tháng đã chốt; cần định nghĩa kỳ tháng theo timezone nào và cách tính khi subscription bắt đầu/hủy giữa tháng.
- Khi user đổi default currency, hạn mức tự quy đổi; cần chốt rate snapshot/source và rounding cho lần quy đổi này.

## 7. Các điểm mâu thuẫn/không nhất quán

1. **Currency:** tài liệu cũ loại FX và không cộng khác currency; quyết định mới yêu cầu quy đổi theo currency tài khoản bằng API được chỉ định. Cần đồng bộ PRD, schema, API và architecture.
2. **Notification:** tài liệu cũ loại outbound notifications/background jobs; quyết định mới yêu cầu in-app/email/push. Cần đồng bộ non-goals và deployment design.
3. **Timezone/datetime:** docs cũ dùng date-only; quyết định mới yêu cầu datetime và timezone per subscription/warranty. Cần đồng bộ data model/API/date rules.
4. **History/deletion:** docs cũ mô tả delete trực tiếp; quyết định mới yêu cầu `DELETED`, restore 7 ngày và giữ history vô thời hạn.
5. **Auth:** flow cũ tạo session ngay sau đăng ký; quyết định mới chuyển tới Login, đồng thời thêm verify/reset/change password.
6. **Search/filter/tablet:** quyết định mới đặt search/filter trong scope, tablet có thể trì hoãn và desktop được ưu tiên; cần cập nhật PRD và roadmap.

## 8. Các vấn đề có thể ảnh hưởng UI/UX

- Due today có section riêng; `reminderDays=0` gửi đầu ngày trước để thông báo đến trước due datetime 00:00; ngày thứ 90 trong lead time được tính inclusive.
- Quy tắc gia hạn sớm giữ ngày lịch cũ, không lấy ngày thanh toán làm mốc; màn xác nhận nên giải thích ngày kế tiếp dự kiến theo flow hiện có.
- Dashboard quy đổi về currency mặc định; hiển thị số gốc, tỷ giá và thời điểm cập nhật.
- Khi thêm khoản chạm/vượt hạn mức, hiển thị cảnh báo trước khi lưu; vẫn cho lưu, rồi thông báo số tiền vượt.
- Form subscription có amount/currency/cycle/date/status/reminder và optional fields; cần cân nhắc thứ tự và progressive disclosure để không làm form phone quá dài, nhưng nguồn chưa yêu cầu ẩn trường cụ thể.
- Bảo hành có nhiều optional details; phone list chỉ cần thông tin dễ quét, trong khi detail form có thể chứa metadata. Chưa có yêu cầu riêng về trang detail bắt buộc ngoài user flow.
- Login/Register phải dùng lỗi chung khi credential sai để không tiết lộ email tồn tại; đây là yêu cầu UX đồng thời là bảo mật.
- Phone dùng bottom navigation theo quyết định user; cần xác định số tab và vị trí Account/Logout để tránh chật màn hình.
- Thiết kế màu/font ở `docs/04` và `docs/12` là baseline, không phải UI cuối.
- Prototype được reviewer là con người chấm chủ yếu theo cảm quan và nhu cầu cá nhân; scorecard định lượng là tham khảo.
- Accessibility cần tiêu chí định tính và định lượng; gồm contrast 4.5:1, keyboard/focus/accessibility names theo skill.
- Dashboard preview tối đa 3 mục, sắp thời gian tăng dần rồi giá giảm dần.
- Xác minh email/reset password hết hạn 15 phút; đổi password thu hồi mọi session cần được phản ánh rõ trong feedback.

## 9. Đánh giá ưu tiên tính năng

Giữ nguyên P0/P1 cũ nơi user chưa thay đổi. Các yêu cầu mới được chủ sản phẩm xác nhận được xếp P1 theo thời gian triển khai.

| Mức | Tính năng | Cơ sở |
|---|---|---|
| P0 | Đăng ký/đăng nhập/session và phân quyền dữ liệu | Nền tảng an toàn để dùng mọi tính năng riêng tư; PRD gắn P0 cho auth. |
| P0 | CRUD subscription + quy tắc tiền/ngày + đánh dấu gia hạn | Giá trị cốt lõi theo charter; PRD gắn P0; nhiều chức năng khác phụ thuộc dữ liệu này. |
| P0 | CRUD warranty + trạng thái ngày hết hạn | Giá trị cốt lõi theo charter; PRD gắn P0. |
| P0 | Dashboard và Upcoming | Bề mặt trả lời câu hỏi cốt lõi về chi phí/ngày tới; PRD gắn P0. |
| P0 | Responsive phone/desktop, bottom navigation và accessibility | Phone/desktop ưu tiên; tablet có thể trì hoãn; UX dùng tiêu chí định tính và định lượng. |
| P1 theo thời gian | Email verification, password reset/change, notifications, currency conversion, monthly spend cap, per-record timezone, restore/history, detail pages, search/filter | Các yêu cầu mới được chủ sản phẩm xác nhận; có thể trì hoãn theo kế hoạch thời gian. |
| P1/deferred | Tablet | Có hỗ trợ nhưng có thể trì hoãn; desktop được ưu tiên. |
| Ngoài MVP | Tích hợp ngân hàng/thanh toán, tự hủy dịch vụ, AI/OCR, file upload, workspace chia sẻ, native app, kế toán phức tạp | Vẫn ngoài phạm vi theo tài liệu; chưa có quyết định thay đổi. |

## 10. Những điều không được suy diễn thành yêu cầu

- Notification channels đã chốt là in-app/email/push; không tự thêm SMS hoặc kênh khác.
- Không hủy dịch vụ thật ở nhà cung cấp khi user đặt trạng thái CANCELLED.
- Không tự thay nguồn FX đã chọn hoặc bịa quy tắc rounding chưa được chốt.
- Không thêm lịch sử renewal, tải hóa đơn, chia sẻ tài khoản, role admin hoặc tích hợp thanh toán.
- Không xem Nuxt UI, màu sắc, font hoặc wireframe là quyết định production đã được chấp thuận khi prototype gate chưa qua.
