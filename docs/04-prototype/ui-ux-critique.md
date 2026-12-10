# MyRenewals — UI/UX critique

## Phạm vi kiểm tra

Đã rà prototype HTML tại [prototype.html](prototype.html), đối chiếu với [Design System](../03-design/design-system.md), [Component Guidelines](../03-design/component-guidelines.md), [Page Specifications](../02-ux/page-specifications.md) và [Information Architecture](../02-ux/information-architecture.md).

Trong repo hiện không có thư mục `app/` hoặc source frontend riêng; phần có thể đánh giá trực tiếp là prototype HTML/CSS/JS độc lập. Vì vậy, nhận xét về giao diện dựa trên markup, style và interactions mô phỏng; chưa có kết luận về rendering thực tế trên browser.

## Nhận định tổng quan

Prototype đã có điểm nhận diện phù hợp sản phẩm: **date rail**, thời gian đến hạn nổi bật và hiển thị chi phí theo VND. Bố cục không lạm dụng chart và giữ bảng danh sách dễ quét. Phần còn generic chủ yếu nằm ở app shell, dải KPI bốn ô bằng nhau và những bề mặt được đóng khung theo mẫu dashboard SaaS quen thuộc.

| Tiêu chí | Đánh giá | Nhận định |
|---|---:|---|
| Visual identity | 3/5 | Hướng A nhận ra được ở Dashboard; chưa lan đều sang List và Form |
| Visual hierarchy | 3/5 | Ngày kế tiếp tốt; KPI và một số nhãn cạnh tranh cùng mức nhấn |
| Layout/composition | 3/5 | Dùng lưới rõ, nhưng dashboard vẫn theo nhịp KPI → hai cột quen thuộc |
| Typography | 3/5 | Barlow/Source Sans 3 được khai báo, nhưng không được bundle; số liệu nhìn rõ nhưng chưa có hệ thống provenance xuyên suốt |
| Color/visual language | 4/5 | Palette nhất quán; một vài đường rail và trạng thái disabled yếu về độ tương phản/ý nghĩa |
| Components | 3/5 | Bảng và form gọn; touch target và điều hướng thu gọn cần chỉnh |
| Interaction | 2/5 | Có filter và budget dialog, nhưng một số phản hồi tĩnh hoặc không khớp dữ liệu nhập |
| Responsive | 3/5 | Có đổi bảng thành thẻ và bottom nav; tablet/phone nhỏ có điểm cần kiểm tra |

## Vấn đề và hướng cải thiện

### 1. Bản sắc Hướng A tập trung quá nhiều ở Dashboard

- **Ảnh hưởng:** Dashboard có date rail và “Tiếp theo”; trang list và form chủ yếu là bảng, khung trắng và form section phổ biến ở SaaS. Khi chuyển trang, mạch “theo dõi thời gian gia hạn” bị nhạt đi.
- **Tác động:** sản phẩm dễ bị nhớ như một subscription CRUD dashboard có date widget, thay vì công cụ lấy lịch gia hạn làm trung tâm.
- **Cải thiện:** giữ date rail làm motif nhưng dùng nó có chọn lọc trong List/Form: nhấn cột ngày đến hạn, dùng cùng kiểu phân cấp ngày/giờ, và nhóm ngày theo nhịp thời gian nếu phù hợp với thứ tự đã duyệt. Không thêm calendar hoặc chức năng mới.
- **Vị trí:** Dashboard `.date-feature`/`.rail-track` (CSS khoảng dòng 125–145); List `.table-wrap`; Form `.form-layout`.

### 2. Dải KPI đồng cấp khiến thông tin ưu tiên chưa rõ

- **Vấn đề:** bốn chỉ số Active, chi phí tháng, hạn mức và bảo hành nằm trong một hàng có cùng diện tích, cỡ số và độ tương phản (`.dashboard-stats`, `.stat`, khoảng dòng 147–153). Số “chi phí tháng” và trạng thái hạn mức mang ý nghĩa tài chính khác với số lượng bản ghi, nhưng nhìn như các ô ngang hàng.
- **Tác động:** người xem phải đọc từng nhãn thay vì nhận ra nhanh khoản cần chú ý; dải KPI vẫn tạo cảm giác dashboard template.
- **Cải thiện:** giữ dữ liệu đã duyệt nhưng tạo nhịp lệch có chủ đích: chi phí/hạn mức thành một nhóm liên tục có quan hệ “hiện tại — còn lại”, còn số subscription/bảo hành thành chỉ số phụ nhỏ hơn. Có thể giữ nền và đường phân cách theo Design System; tránh tạo thêm bốn card.
- **Vị trí:** Dashboard `.dashboard-stats` và `.stat`.

### 3. Dashboard hai cột vẫn khá dễ đoán; mối liên hệ giữa rail và danh sách chưa mạnh

- **Vấn đề:** sau khối next-event là KPI band, rồi hai section có tiêu đề giống nhau về trọng lượng (`.dashboard-columns`, `.section-heading`). Date rail đứng trong khối đầu, nhưng các hàng sắp tới phía dưới không có dấu hiệu liên kết trực quan với mốc đã chọn.
- **Tác động:** điểm nhấn riêng của Hướng A có thể bị đọc như minh họa trang trí; người dùng phải ghép mốc rail với item bằng cách đọc lại ngày.
- **Cải thiện:** tăng liên hệ thị giác giữa ngày kế tiếp và hàng tương ứng bằng cùng marker/màu trạng thái và định dạng ngày; giảm trọng lượng đường viền/khung của khối đầu để rail, ngày, và event list tạo thành một nhịp. Giữ exact date/time trong từng hàng để rail không thành nguồn thông tin duy nhất.
- **Vị trí:** Dashboard `.date-feature`, `.rail-day`, `.event-row`.

### 4. Font pairing chưa chắc xuất hiện như được duyệt

- **Vấn đề:** `Barlow` và `Source Sans 3` chỉ được khai báo trong font stack; HTML không nạp hoặc bundle font. Máy không cài các font này sẽ rơi về Segoe UI/Arial.
- **Tác động:** độ rộng chữ, ngắt dòng tiếng Việt, hình dáng số và cá tính của tiêu đề thay đổi theo máy; đánh giá typography trên prototype có thể không khớp hướng đã duyệt.
- **Cải thiện:** trong bước bàn giao prototype, cung cấp font asset được phép dùng hoặc ghi nhận rõ font fallback trong phiên review. Kiểm tra dấu tiếng Việt, số tiền và ngày tháng ở font được chọn trước khi khóa spacing.
- **Vị trí:** `:root`, `h1, h2, h3`, `.event-name` (khoảng dòng 33, 70–100, 127–130).

### 5. Tiền gốc, tiền quy đổi và tỷ giá chưa có cùng một quy tắc trình bày

- **Vấn đề:** Dashboard nêu tổng chi phí quy đổi và thời điểm cập nhật; item kế tiếp có tiền quy đổi cùng tiền gốc; list hiện tiền gốc ở dòng provider nhưng cột giá là chi phí tháng quy đổi; form tách đủ giá gốc, quy đổi, rate và timestamp. Các mẫu chữ/cấp bậc chưa thống nhất giữa ba page.
- **Tác động:** dễ so sánh nhầm giá theo chu kỳ với monthly equivalent, đặc biệt ở subscription năm; người dùng không biết tỷ giá cụ thể gắn với dòng nào.
- **Cải thiện:** chuẩn hóa anatomy số tiền: giá gốc + currency, monthly equivalent theo account currency, rồi rate/time khi cần. Trên List, phân biệt rõ giá theo chu kỳ với chi phí tháng quy đổi bằng nhãn cột và secondary detail; không thu nhỏ số tiền để nhồi metadata.
- **Vị trí:** Dashboard `.event-price`/`.stat-value`; List cột `Chi phí / tháng` và `.service-provider`; Form `.conversion`.

### 6. Table row click dẫn thẳng sang sửa, làm mờ hành động và kết quả

- **Vấn đề:** cả `<tr>` và nút “Sửa” mang `data-edit`; click bất kỳ vùng nào trong hàng đều mở form sửa. Page Specification quy định mở detail từ row/card, còn form edit là hành động riêng.
- **Tác động:** thao tác bất ngờ, không xem được detail/history từ list, và đường đi hiện tại không khớp flow đã duyệt.
- **Cải thiện:** để tên hoặc vùng nội dung mở detail khi page detail nằm trong scope; giữ “Sửa” là action riêng. Trong prototype ba page hiện tại, nếu chưa có detail page thì chỉ làm nút “Sửa” tương tác và để các vùng khác không giả lập đường đi chưa dựng.
- **Vị trí:** `<tbody id="subscriptionRows">` và listeners `[data-edit]` (khoảng dòng 418–430, 592–610).

### 7. Thay đổi form không cập nhật cảnh báo hạn mức

- **Vấn đề:** số tiền quy đổi, tổng tháng dự kiến và mức vượt cap đều là nội dung mẫu cố định; đổi amount, currency hoặc cycle không thay đổi preview/cảnh báo. Submit mở modal cảnh báo theo cùng số tiền bất kể nội dung nhập.
- **Tác động:** người review có thể hiểu nhầm cảnh báo được tính từ form; người dùng có thể đưa ra quyết định dựa trên số liệu không còn đúng.
- **Cải thiện:** nếu mục tiêu là review interaction, đồng bộ giá trị mô phỏng theo input/cycle/currency hoặc khóa các input liên quan và gắn nhãn “dữ liệu minh họa”. Giữ cảnh báo non-blocking và cho phép tiếp tục như business rule đã duyệt.
- **Vị trí:** `.conversion`, `.cap-meter`, `#budgetWarning`, `#budgetDescription`, submit handler và `#continueSave` (khoảng dòng 477–520, 700–735).

### 8. Validation form không phủ đủ những trường bắt buộc

- **Vấn đề:** form bật `novalidate`; JS kiểm tra tên, số tiền và ngày bắt đầu, nhưng không kiểm tra ngày đến hạn bắt buộc hoặc `reminderDays` trong range 0–90. Lỗi hiển thị ở một alert đầu form; field được đánh dấu đỏ nhưng không có thông báo cụ thể gắn với từng field.
- **Tác động:** form có thể mô phỏng trạng thái lưu thành công với dữ liệu thiếu/sai; người dùng phải dò form để biết cần sửa gì. `aria-invalid` có nhưng chưa có quan hệ tới field-level error text.
- **Cải thiện:** xác thực các trường/giới hạn được nêu trong Page Specification trước khi mở budget warning. Đưa nội dung lỗi sát field, liên kết thông báo với input và đưa focus tới field đầu tiên cần sửa. Không tự chọn giá trị hay quy tắc còn Pending.
- **Vị trí:** `<form id="subscriptionForm" novalidate>`, `#formError`, `#dueDate`, `#reminderDays`, submit handler (khoảng dòng 475–500, 699–719).

### 9. Form edit chỉ nạp tên; các nút row không nạp bản ghi hoàn chỉnh

- **Vấn đề:** khi chọn “Sửa”, code đưa tên vào form nhưng giữ ngày, currency, amount, cycle và các trường khác ở giá trị mặc định của form.
- **Tác động:** màn hình edit mô phỏng sai dữ liệu và có nguy cơ khiến reviewer nghĩ các giá trị sẽ bị ghi đè khi lưu.
- **Cải thiện:** trong prototype, dùng một bản ghi mẫu đã chọn để nạp đầy đủ các trường có sẵn; nếu không muốn mô phỏng edit data, đổi nhãn thành luồng Add và bỏ affordance “Sửa”. Không lưu thay đổi thật.
- **Vị trí:** listeners `[data-edit]` (khoảng dòng 592–610).

### 10. Search/filter có lỗi range nhưng chưa chỉ rõ field sai

- **Vấn đề:** khi khoảng giá hoặc ngày không hợp lệ, `#filterError` báo lỗi chung, không đánh dấu cặp trường sai, không đưa focus tới vị trí cần sửa. Search tên áp dụng ngay, còn bộ lọc chỉ áp dụng qua nút; hai nhịp cập nhật không được giải thích rõ.
- **Tác động:** người dùng phải dò nhiều trường khi điều kiện sai; không rõ tìm kiếm là live hay cần bấm Apply.
- **Cải thiện:** gắn invalid state và thông báo ngắn cho từng cặp range có lỗi; giữ search live nếu đó là hành vi đã chọn, nhưng biểu thị rõ filter cần Apply. Giữ phạm vi lọc theo tên, giá và ngày như yêu cầu.
- **Vị trí:** `.toolbar`, `#filterPanel`, `#filterError`, `filterRows()` và submit listener (khoảng dòng 179–196, 621–681).

### 11. Touch targets nhỏ hơn hướng dẫn trên mobile

- **Vấn đề:** nút chung cao 42px; `.sub-row-action` là chữ link không có padding/min-height; thao tác sửa trong card mobile có thể nhỏ hơn mục tiêu khoảng 44×44px.
- **Tác động:** khó chạm chính xác, nhất là trên danh sách có thao tác sát mép card.
- **Cải thiện:** giữ thiết kế phẳng nhưng cho các control phone cao tối thiểu khoảng 44px, bổ sung vùng hit cho “Sửa” và khoảng cách quanh thao tác. Kiểm tra cả focus ring trong card.
- **Vị trí:** `.button`, `.sub-row-action`, `.mobile-card-footer` (khoảng dòng 101–115, 201, 303–307).

### 12. Tablet navigation thu gọn làm mất nhãn trực quan và accessible name

- **Vấn đề:** trong khoảng 768–1023px, sidebar còn 74px; `.nav-text` bị `display:none`. Các SVG không có title; các link Dashboard/Subscriptions không có `aria-label` riêng.
- **Tác động:** người dùng mới phải đoán icon; tên link có thể không được trình đọc màn hình nhận vì text bị ẩn bằng `display:none`.
- **Cải thiện:** giữ nhãn của mục đang active, dùng sidebar compact rộng hơn hoặc menu mở được; đảm bảo từng link có accessible name dù label được thu gọn.
- **Vị trí:** media query tablet và `.nav-link .nav-text`; các `<a class="nav-link">` (khoảng dòng 271–286, 348–355).

### 13. Filter panel có nguy cơ chật ở phone nhỏ; form action bar cần test safe area

- **Vấn đề:** ở phone, filter panel vẫn dùng hai cột; mỗi cột có số lượng input ngày và giá, có thể chật ở viewport 320–360px. Form action bar fixed cách đáy 62px trong khi bottom nav cộng thêm safe area.
- **Tác động:** label/input có thể bị bó hẹp; action bar có thể sát hoặc chồng bottom navigation trên thiết bị có safe-area inset lớn.
- **Cải thiện:** dùng một cột cho bộ lọc ở phone hẹp hoặc kiểm tra breakpoint thực tế; tính vị trí action bar từ chiều cao bottom nav cộng safe area, đồng thời giữ padding cuối form để field cuối không bị phủ.
- **Vị trí:** `.filter-panel` trong phone media query; `.form-actions`, `.bottom-nav`, `main` padding-bottom (khoảng dòng 184–185, 297–324).

### 14. Navigation trong prototype chứa destinations không có page đích

- **Vấn đề:** Warranties và Upcoming hiện trong nav nhưng `aria-disabled`; click chỉ hiện toast “ngoài phạm vi prototype”.
- **Tác động:** dễ hiểu đây là link lỗi hoặc tính năng bị khóa của sản phẩm, thay vì giới hạn của bản review.
- **Cải thiện:** giữ destinations trong sitemap, nhưng trong prototype review dùng nhãn rõ “ngoài phạm vi prototype” không có affordance click, hoặc chỉ hiển thị ba điểm đến được dựng. Không biến toast này thành hành vi sản phẩm.
- **Vị trí:** sidebar và `.bottom-nav` (khoảng dòng 352–355, 538–541), `[data-prototype-inactive]` listener.

## Những điểm đang làm tốt

- Dashboard đưa subscription gần nhất, ngày và giờ lên trước; khối “Đến hạn hôm nay” được tách riêng theo yêu cầu.
- Upcoming preview có tối đa ba hàng; không dùng biểu đồ khi nhu cầu chưa yêu cầu chart.
- Màu trạng thái luôn đi với nhãn; trạng thái paused tách khỏi active.
- Form có label hiển thị, trường timezone riêng, rate timestamp và cảnh báo hạn mức non-blocking.
- Có state preview, skeleton, error/empty/success, visible focus và reduced-motion rule.
- Phone đổi table thành cards, dùng bottom nav và không dựa vào hover để lộ thao tác.

## Thứ tự ưu tiên cải thiện

1. **P1 — Tính đúng của tương tác:** đồng bộ budget preview với dữ liệu; xác thực đủ trường bắt buộc/range; nạp đầy đủ dữ liệu edit.
2. **P1 — Khả năng thao tác:** sửa target “Sửa” trên phone, accessible name của navigation tablet, lỗi range gắn với field.
3. **P2 — Bản sắc:** đưa nhịp ngày/giờ nhất quán sang list/form; giảm cảm giác KPI template bằng nhóm số liệu có quan hệ.
4. **P2 — Responsive polish:** rà 320/360/390px và thiết bị có safe area; nới nhịp tablet navigation.
5. **P3 — Typography/finish:** xác minh font được nạp và nhịp tiền gốc/tiền quy đổi xuyên suốt các page.

## Giới hạn review

Chưa kiểm tra ảnh render/screenshot ở browser, keyboard walkthrough trên browser hoặc contrast bằng công cụ tự động. Các kết luận về overflow, font fallback và hit-area là đánh giá từ HTML/CSS hiện tại và cần xác minh ở viewport/thiết bị thực tế. Không đề xuất thêm page hoặc business capability ngoài những gì đã được duyệt.
