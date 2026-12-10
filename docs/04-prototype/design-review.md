# MyRenewals — Design Review

Ngày review: 09/12/2026

## Phạm vi và cách đánh giá

Đã kiểm tra source của prototype độc lập tại `docs/04-prototype/prototype.html` và đối chiếu với `docs/03-design/design-system.md`, `docs/03-design/visual-directions.md`, `docs/04-prototype/creative-directions.md`, `docs/02-ux/page-specifications.md` và `docs/04-prototype/prototype-review.md`.

Không có công cụ browser hoặc screenshot trong phiên này, nên đánh giá responsive và thị giác dựa trên CSS/markup, chưa xác nhận bằng render thực tế. Prototype review xác nhận chỉ dựng Dashboard, Subscription list và Add/edit subscription; các trang còn lại nằm ngoài phạm vi artifact hiện tại.

## Nhận định tổng quan

Phương án Monthly Statement tạo được điểm neo rõ bằng số chi phí tháng, giảm lưới card đồng dạng và giữ các hàng dữ liệu thoáng. Màu trạng thái có nhãn, focus chung có hiển thị, reduced motion được hỗ trợ. Nền tảng thị giác vì vậy đã có cấu trúc tốt hơn dashboard template thông thường.

Các vấn đề cần ưu tiên là tính đúng đắn của cảnh báo tài chính và validation, sự không nhất quán giữa visual direction đã chọn với tài liệu, cùng một số điểm vướng ở tablet, biểu đồ và khả năng truy cập. Những phát hiện bên dưới không đồng nghĩa cần thay đổi business requirements.

## Đánh giá theo tiêu chí

| Tiêu chí | Nhận xét |
|---|---|
| Visual identity | Bố cục có cá tính hơn, nhưng chưa rõ đang theo Direction C hay A; logo chữ `m` và các thành phần hiện tại chưa tạo được dấu hiệu thương hiệu nhất quán. |
| Visual hierarchy | Chi phí tháng nổi bật rõ; kích thước hiện vượt thang typography đã duyệt và có thể lấn át ngữ cảnh đến hạn. |
| Layout composition | Ledger và các vùng mở giảm card sprawl; Dashboard cân đối dữ liệu tiền và thời gian tốt hơn, nhưng đường hướng C trong tài liệu mô tả date lane làm điểm nhận diện. |
| Typography | Có phân cấp Barlow/Source Sans 3 trên CSS, nhưng font không được bundle nên kết quả thay đổi theo máy; cỡ display lệch token. |
| Color system | Màu trạng thái có nhãn và dùng màu ngữ nghĩa. Các accent chính của Direction C không còn xuất hiện trong layout hiện tại. |
| Component quality | Bộ lọc, bảng và form có cấu trúc rõ; biến màu disabled chưa được khai báo và các date filter có nhãn trùng, khó phân biệt. |
| Data visualization | Biểu đồ có mô tả và dữ liệu hỗ trợ cho screen reader; trục bị cắt ở 500k và nhãn SVG sẽ rất nhỏ trên điện thoại. |
| Interaction design | Tìm kiếm, lọc, chuyển trang và cảnh báo có phản hồi; cảnh báo hạn mức hiện không phụ thuộc dữ liệu form và một trường bắt buộc bị bỏ qua khi lưu. |
| Responsive design | Mobile có danh sách một cột và safe-area; ở tablet sidebar ẩn nhãn destination đang active. Biểu đồ cần kiểm tra thực tế ở 360/390px. |
| Accessibility | Có focus ring chung, label cho phần lớn field, role/status và focus trap dialog; thiếu skip link, thông báo số kết quả chưa live, lỗi form chưa gắn với từng field. |

## Findings

### High

#### 1. Cảnh báo hạn mức xuất hiện với mọi lần submit hợp lệ

- **Issue:** Form luôn hiện cảnh báo “vượt hạn mức 99.303 ₫” và mở dialog sau khi tên, số tiền, ngày bắt đầu hợp lệ, kể cả khi số tiền nhỏ hoặc currency/cycle khác.
- **Severity:** High
- **Page/component:** Add/edit subscription — budget warning và dialog.
- **Nguyên nhân:** Submit handler đặt `budgetWarning.hidden = false` và mở modal vô điều kiện; số liệu quy đổi và mức vượt đang cố định trong markup.
- **Ảnh hưởng:** Người dùng nhận thông tin tài chính sai, mất niềm tin vào cảnh báo và có thể hiểu nhầm chi phí sau khi thêm.
- **Cải thiện:** Chỉ hiện cảnh báo khi chi phí quy đổi mới thực sự chạm/vượt hạn mức; cập nhật số tiền quy đổi và mức vượt theo amount, currency, cycle. Giữ khả năng tiếp tục lưu theo nghiệp vụ đã duyệt.
- **Vị trí:** `prototype.html:630`, `prototype.html:908`, `prototype.html:928`, `prototype.html:937`.

#### 2. Ngày đến hạn bắt buộc không được kiểm tra khi submit

- **Issue:** Có thể gửi form khi xóa trống “Ngày đến hạn tiếp theo”.
- **Severity:** High
- **Page/component:** Add/edit subscription — validation.
- **Nguyên nhân:** Form dùng `novalidate`; logic `valid` chỉ kiểm tra tên, số tiền và ngày bắt đầu, không kiểm tra `dueDate`. Thuộc tính `required` không tự chạy do `novalidate`.
- **Ảnh hưởng:** Prototype báo lưu thành công với dữ liệu thiếu trường bắt buộc, làm người review hiểu sai độ tin cậy của form.
- **Cải thiện:** Thêm kiểm tra ngày đến hạn vào validation tùy chỉnh, gắn lỗi với field bằng `aria-describedby`, hiển thị lỗi sát trường và focus lỗi đầu tiên.
- **Vị trí:** `prototype.html:629`, `prototype.html:667`, `prototype.html:910`.

#### 3. Visual direction và nguồn chuẩn thiết kế đang mâu thuẫn

- **Issue:** Trong lịch sử quyết định, Direction C được chọn; quyết định “A” gần nhất chọn layout Monthly Statement. Tài liệu `creative-directions.md` vẫn ghi chưa chọn hướng cuối, trong khi `visual-directions.md` và Design System ghi Direction A. Prototype hiện dùng layout Monthly Statement, Barlow và không còn accent date lane của Direction C.
- **Severity:** High
- **Page/component:** Toàn sản phẩm — visual identity và Design System.
- **Nguyên nhân:** Chưa phân biệt rõ quyết định về visual direction với quyết định về layout composition; các tài liệu chưa đồng bộ.
- **Ảnh hưởng:** Reviewer và người triển khai không biết lựa chọn nào là chuẩn để đánh giá tính nhất quán; các page tiếp theo có nguy cơ đi theo những hệ thị giác khác nhau.
- **Cải thiện:** Ghi rõ Direction C có còn là visual direction hay đã được thay thế; ghi riêng Monthly Statement là layout được chọn. Đồng bộ quyết định đó trong Design System, Visual Directions và prototype trước khi dùng làm chuẩn cho các page tiếp theo.
- **Vị trí:** `docs/03-design/design-system.md:5`, `docs/03-design/visual-directions.md:5`, `docs/04-prototype/creative-directions.md:9`, `docs/04-prototype/creative-directions.md:183`, `prototype.html:136`.

### Medium

#### 4. Các destination quan trọng trông như điều hướng nhưng không mở được

- **Issue:** Warranties, Upcoming, “Xem tất cả” và “Đã xóa” đều là link disabled; bấm vào chỉ hiện toast “nằm ngoài phạm vi prototype”.
- **Severity:** Medium — phạm vi này đã được ghi nhận trong prototype review, nhưng vẫn làm luồng đánh giá sản phẩm bị cụt.
- **Page/component:** Sidebar, bottom navigation, Dashboard upcoming, Subscription list.
- **Nguyên nhân:** Prototype chỉ dựng ba màn hình, trong khi UX spec định nghĩa riêng Upcoming, Warranty, detail và Deleted pages.
- **Ảnh hưởng:** Không thể đánh giá hoàn chỉnh việc người dùng đi từ cảnh báo đến danh sách/chi tiết, xem lịch sử hoặc khôi phục; các control giống chức năng đang có nhưng không thực hiện tác vụ.
- **Cải thiện:** Trong review prototype, đánh dấu rõ destination nào chỉ là placeholder và không trình bày như action khả dụng; trước khi nghiệm thu luồng sản phẩm, dựng các page/flow tương ứng theo UX spec.
- **Vị trí:** `prototype.html:459`, `prototype.html:460`, `prototype.html:505`, `prototype.html:578`, `prototype.html:692`, `prototype.html:693`; phạm vi: `prototype-review.md:124`.

#### 5. Kích thước số tiền chính vượt xa typography token đã duyệt

- **Issue:** Chi phí tháng dùng `clamp(56px, 6vw, 82px)`, rồi 64px ở tablet và 58px ở phone; Design System định nghĩa display date/key amount là 32/40px.
- **Severity:** Medium
- **Page/component:** Dashboard — Monthly Statement.
- **Nguyên nhân:** Layout mới thêm cỡ display riêng mà chưa được ghi thành token hoặc cập nhật Design System.
- **Ảnh hưởng:** Số tiền lấn át trạng thái đến hạn và làm độ lớn chữ không nhất quán giữa Dashboard với các page khác; ở tablet có thể chiếm phần lớn cột trái.
- **Cải thiện:** Chọn một display token có chủ đích cho statement, kiểm tra ở 1024px và 360px, rồi cập nhật token nếu mức nhấn lớn hơn 40px được duyệt.
- **Vị trí:** `prototype.html:136`, `prototype.html:369`, `prototype.html:405`; chuẩn: `design-system.md:76`.

#### 6. Biểu đồ tạo cảm giác biến động mạnh hơn dữ liệu và khó đọc trên phone

- **Issue:** Trục Y bắt đầu ở 500k thay vì 0; SVG rộng 620 đơn vị nhưng co theo chiều rộng mobile, làm nhãn 12 đơn vị chỉ còn khoảng 6px ở vùng nội dung 320–360px.
- **Severity:** Medium
- **Page/component:** Dashboard — Xu hướng chi tiêu.
- **Nguyên nhân:** Trục bị cắt và cỡ chữ được định nghĩa trong hệ tọa độ SVG cố định, không có cách trình bày riêng cho phone.
- **Ảnh hưởng:** Đường tăng trông dốc hơn thực tế; nhãn tháng/giá trị khó đọc hoặc khó chạm để xem thông tin trên mobile.
- **Cải thiện:** Làm rõ trục bắt đầu ở 500k và mức biến động, tăng cỡ nhãn tại breakpoint nhỏ hoặc dùng cách trình bày responsive giữ được dữ liệu tháng và giá trị đọc được. Kiểm tra touch thay cho phụ thuộc tooltip hover.
- **Vị trí:** `prototype.html:522`, `prototype.html:524`, `prototype.html:526`, `prototype.html:528`.

#### 7. Tablet sidebar ẩn cả nhãn destination đang active

- **Issue:** Từ 820px trở xuống, CSS ẩn toàn bộ `.nav-text`; destination active chỉ còn icon.
- **Severity:** Medium
- **Page/component:** Navigation tablet.
- **Nguyên nhân:** Quy tắc compact nav không giữ nhãn của trang hiện tại.
- **Ảnh hưởng:** Người dùng khó xác định vị trí hiện tại, đặc biệt với icon không quen; đi ngược yêu cầu Design System cho tablet.
- **Cải thiện:** Giữ text cho destination active hoặc cung cấp nhãn hiển thị khi focus/expand; kiểm tra tại 768px.
- **Vị trí:** `prototype.html:356`, `prototype.html:360`; chuẩn: `design-system.md:140`.

#### 8. Validation chỉ báo chung, không chỉ rõ trường sai

- **Issue:** Một thông báo ở đầu form gộp lỗi tên, tiền và ngày bắt đầu; không có lỗi cạnh từng field, dù field lỗi được đánh dấu và focus.
- **Severity:** Medium
- **Page/component:** Add/edit subscription — form error.
- **Nguyên nhân:** `formError` là một đoạn text tổng quát; `.error-text` có CSS nhưng không có helper tương ứng trong markup.
- **Ảnh hưởng:** Người dùng phải tự dò trường sai; người dùng screen reader không được liên kết nguyên nhân lỗi với field đang focus.
- **Cải thiện:** Hiển thị lỗi ngắn cạnh từng field, đặt `aria-describedby` khi có lỗi và giữ summary ở đầu form nếu cần.
- **Vị trí:** `prototype.html:631`, `prototype.html:916`, `prototype.html:918`, `prototype.html:922`; chuẩn: `page-specifications.md:16`, `page-specifications.md:100`.

#### 9. Không có skip link để bỏ qua navigation khi dùng bàn phím

- **Issue:** Tài liệu HTML đi thẳng từ prototype header/sidebar vào `main`; không có “Bỏ qua điều hướng”.
- **Severity:** Medium
- **Page/component:** Shared shell — keyboard navigation.
- **Nguyên nhân:** Không có skip link trỏ tới `main`.
- **Ảnh hưởng:** Người dùng keyboard phải tab qua prototype controls và sidebar trước mỗi lần vào nội dung chính.
- **Cải thiện:** Thêm skip link đầu document, chỉ hiện khi focus và trỏ tới `main` có `id`.
- **Vị trí:** `prototype.html:454`, `prototype.html:466`.

#### 10. Kết quả tìm kiếm thay đổi nhưng số lượng không được thông báo cho screen reader

- **Issue:** `resultCount` được cập nhật sau mỗi lần tìm/lọc nhưng không có `aria-live` hoặc role status.
- **Severity:** Medium
- **Page/component:** Subscription list — search/filter results.
- **Nguyên nhân:** Live region hiện chỉ gắn với thông báo rỗng/lỗi, không gắn với số kết quả.
- **Ảnh hưởng:** Người dùng screen reader có thể không biết bộ lọc đã làm thay đổi số dòng hay kết quả.
- **Cải thiện:** Đưa số kết quả vào vùng `aria-live="polite"` và tránh đọc lại toàn bộ danh sách sau mỗi ký tự.
- **Vị trí:** `prototype.html:598`, `prototype.html:872`.

#### 11. Font đã duyệt không được nạp cùng prototype

- **Issue:** CSS tham chiếu Barlow và Source Sans 3 nhưng file không nạp font; tài liệu prototype cũng xác nhận browser có thể dùng fallback hệ thống.
- **Severity:** Medium
- **Page/component:** Toàn sản phẩm — typography.
- **Nguyên nhân:** Prototype HTML độc lập không bundle font hoặc có nguồn font khai báo.
- **Ảnh hưởng:** Hình dáng tiêu đề, độ rộng số tiền và xuống dòng tiếng Việt thay đổi theo máy; reviewer không thể duyệt chính xác type scale.
- **Cải thiện:** Trong bản phát hành prototype cần review, cung cấp font asset đã duyệt hoặc môi trường nạp font nhất quán; kiểm tra dấu tiếng Việt và số liệu sau khi font tải.
- **Vị trí:** `prototype.html:34`, `prototype.html:73`, `prototype.html:99`; xác nhận phạm vi: `prototype-review.md:125`.

#### 12. Date filter dùng nhãn “Đến” trùng nhau và không nói rõ loại ngày

- **Issue:** Hai field kết thúc của khoảng ngày đến hạn và ngày bắt đầu đều có accessible name “Đến”.
- **Severity:** Medium
- **Page/component:** Subscription list — date filters.
- **Nguyên nhân:** Label ngắn quá mức trong hai nhóm filter liên tiếp.
- **Ảnh hưởng:** Người dùng screen reader hoặc người đọc nhanh khó biết đang đặt ngày kết thúc cho loại ngày nào.
- **Cải thiện:** Dùng “Ngày đến hạn đến” và “Ngày bắt đầu đến”, hoặc nhóm mỗi khoảng bằng `fieldset`/`legend`.
- **Vị trí:** `prototype.html:591`, `prototype.html:592`, `prototype.html:593`, `prototype.html:594`.

#### 13. Date field vẫn dùng native picker, chưa khớp yêu cầu Nuxt UI trước đó

- **Issue:** Bộ lọc ngày và form dùng `input type="date"`, nên lịch hiển thị và định dạng phụ thuộc trình duyệt/hệ điều hành.
- **Severity:** Medium
- **Page/component:** Subscription list filters và Add/edit subscription.
- **Nguyên nhân:** Artifact hiện là HTML độc lập, không có Nuxt UI component để dùng.
- **Ảnh hưởng:** Date picker có thể khác hình thức giữa desktop/mobile; trải nghiệm lịch, locale và focus không thể được duyệt thống nhất.
- **Cải thiện:** Khi chuyển prototype vào app Nuxt, dùng datepicker Nuxt UI theo yêu cầu đã nêu; nếu tiếp tục giữ artifact HTML tĩnh thì ghi rõ đây là giới hạn của bản review.
- **Vị trí:** `prototype.html:591`, `prototype.html:592`, `prototype.html:593`, `prototype.html:594`, `prototype.html:667`, `prototype.html:669`.

### Low

#### 14. Disabled link dùng CSS variable chưa khai báo

- **Issue:** `.deleted-link[aria-disabled="true"]` dùng `var(--disabled)`, nhưng root không định nghĩa biến này.
- **Severity:** Low
- **Page/component:** Subscription list — link “Đã xóa”.
- **Nguyên nhân:** Design System có token `color.disabled`, nhưng prototype không ánh xạ sang CSS variable `--disabled`.
- **Ảnh hưởng:** Quy tắc màu bị bỏ qua; link có thể giữ màu link cobalt và trông như action đang hoạt động.
- **Cải thiện:** Ánh xạ token disabled vào CSS hoặc dùng biến semantic hiện có; giữ lý do disabled có thể nhận biết được.
- **Vị trí:** `prototype.html:279`.

#### 15. Một số field form thiếu `name`, làm form không thể serialize đầy đủ

- **Issue:** Ngày đến hạn, giờ, ngày bắt đầu, timezone, reminder, trạng thái và ghi chú không có `name`; currency select cũng chỉ có `aria-label`.
- **Severity:** Low — hiện tại prototype xử lý bằng DOM và không gửi form thật.
- **Page/component:** Add/edit subscription — form controls.
- **Nguyên nhân:** Markup phục vụ demo tương tác nhưng chưa đủ semantics cho form submit/browser autofill hoặc tích hợp API.
- **Ảnh hưởng:** Nếu tái sử dụng markup, các giá trị này không xuất hiện trong `FormData`; hành vi nhập liệu tự động cũng không được mô tả.
- **Cải thiện:** Gán `name` ổn định theo data model; đặt autocomplete phù hợp hoặc tắt autocomplete cho field không nên lưu.
- **Vị trí:** `prototype.html:645`, `prototype.html:667`, `prototype.html:668`, `prototype.html:669`, `prototype.html:670`, `prototype.html:676`, `prototype.html:677`, `prototype.html:678`.

#### 16. Ngày trong prototype cố định, chưa thể đánh giá định dạng ngày runtime

- **Issue:** Header, rows và validation dùng ngày mẫu tĩnh; validation cố định `today = '2026-12-09'`.
- **Severity:** Low — được ghi nhận là dữ liệu minh họa, nhưng cần xử lý trước khi dùng làm UI chạy thật.
- **Page/component:** Dashboard, Subscription list, Add/edit subscription.
- **Nguyên nhân:** Prototype độc lập mô phỏng một ngày cố định và không định dạng ngày từ account/record timezone lúc chạy.
- **Ảnh hưởng:** Khi mở ở ngày khác, “hôm nay”, ngày đến hạn và kiểm tra ngày bắt đầu có thể không còn khớp; khó duyệt trải nghiệm locale/timezone thực.
- **Cải thiện:** Khi tích hợp runtime, lấy ngày hiện tại thật và dùng `Intl.DateTimeFormat` theo locale/timezone tài khoản hoặc record; giữ dữ liệu mẫu riêng cho screenshot.
- **Vị trí:** `prototype.html:471`, `prototype.html:603`, `prototype.html:911`; ghi chú dữ liệu mẫu: `prototype-review.md:120`.

#### 17. Spacing chưa bám nhất quán vào scale 4px

- **Issue:** Các vùng mới dùng lẫn các giá trị như 17px, 22px, 23px và 25px cùng với token 8/16/24px.
- **Severity:** Low
- **Page/component:** Shared layout, Dashboard.
- **Nguyên nhân:** CSS dùng giá trị rời thay vì token/nhịp spacing của Design System.
- **Ảnh hưởng:** Khoảng cách giữa section, đường phân cách và nội dung khó giữ đồng nhất khi mở rộng thêm page.
- **Cải thiện:** Chuẩn hóa các khoảng cách về scale đã duyệt hoặc định nghĩa component token cho ngoại lệ có chủ đích.
- **Vị trí:** `prototype.html:135`, `prototype.html:154`, `prototype.html:164`; chuẩn: `design-system.md:89`.

#### 18. Brand mark hiện là monogram chưa tạo liên tưởng riêng tới MyRenewals

- **Issue:** Logo chỉ là chữ `m` trong một khối cobalt; không liên kết rõ với nhịp gia hạn hoặc hệ thị giác đã chọn.
- **Severity:** Low
- **Page/component:** Shared navigation — brand mark.
- **Nguyên nhân:** Dùng monogram mặc định làm placeholder, chưa thể hiện concept trong Visual Direction.
- **Ảnh hưởng:** Tên sản phẩm có mặt nhưng chưa tạo dấu hiệu dễ nhớ khi so với các SaaS dashboard khác.
- **Cải thiện:** Khi chốt lại visual direction, định nghĩa một lockup/monogram có quan hệ với nhịp ngày hoặc chu kỳ gia hạn; giữ đơn giản và không thêm chi tiết chỉ để trang trí.
- **Vị trí:** `prototype.html:71`, `prototype.html:456`.

## Những điểm đang phù hợp

- Không lạm dụng lưới card đồng kích thước; summary và form context được nhóm bằng cấu trúc có ý nghĩa.
- Chi phí được căn và dùng tabular numerals; status có text label đi cùng màu.
- Sidebar desktop cố định, user block đặt cuối sidebar; bottom nav có safe-area padding.
- Có focus-visible toàn cục, hỗ trợ reduced motion, label cho hầu hết input và dialog trap/restore focus.
- Design System giới hạn shadow ở overlay; prototype không phủ shadow lên mọi section.

## Ưu tiên xử lý sau review

1. Làm rõ Direction C so với layout Monthly Statement và đồng bộ tài liệu chuẩn.
2. Sửa logic cảnh báo hạn mức và validation ngày đến hạn.
3. Hoàn thiện hoặc đánh dấu rõ các luồng điều hướng chưa được dựng.
4. Khắc phục tablet nav, biểu đồ mobile và các lỗi truy cập/validation còn lại.

## Trạng thái sau khi xử lý

Đã cập nhật prototype và tài liệu chuẩn theo các finding trên:

| Finding | Trạng thái |
|---|---|
| 1. Cảnh báo hạn mức | Đã sửa: quy đổi theo giá/currency/chu kỳ, tính baseline khi sửa, chỉ cảnh báo khi gói active chạm/vượt cap; dữ liệu gói năm dùng monthly equivalent nhất quán với cột chi phí tháng và dashboard. |
| 2. Ngày đến hạn bắt buộc | Đã sửa: validation kiểm tra ngày đến hạn, ngày bắt đầu, tên và giá; focus lỗi đầu tiên. |
| 3. Visual direction | Đã đồng bộ: Hướng C là visual identity; Monthly Statement là lựa chọn composition riêng. |
| 4. Destination ngoài prototype | Đã sửa ở phạm vi prototype: mục chưa dựng không còn là link/action; “Xem tất cả” được bỏ vì preview đang có đúng ba mục. Các page ngoài phạm vi vẫn cần được dựng trước khi review luồng sản phẩm đầy đủ. |
| 5. Typography số tiền | Đã sửa: key amount dùng token 32/40px ở desktop và mobile. |
| 6. Biểu đồ | Đã sửa: baseline 0–700k; phone dùng danh sách sáu tháng với giá trị hiển thị. |
| 7. Tablet navigation | Đã sửa trong CSS: nhãn destination active được giữ ở breakpoint tablet. |
| 8. Validation field-level | Đã sửa: lỗi inline có nội dung cụ thể, liên kết aria-describedby, giữ summary và focus lỗi đầu tiên. |
| 9. Skip link | Đã sửa: skip link đầu body trỏ đến main. |
| 10. Số kết quả | Đã sửa: kết quả được thông báo qua role=status và aria-live=polite. |
| 11. Font | Đã xử lý cho prototype: nạp Space Grotesk và Source Sans 3; cần mạng để tải font, còn production nên tự cung cấp asset. |
| 12. Nhãn date filter | Đã sửa: mỗi khoảng ngày có nhãn phân biệt. |
| 13. Nuxt UI datepicker | Chưa thể áp dụng trong HTML độc lập. prototype.html chưa chạy trong Nuxt; đã ghi rõ giới hạn và điểm cần thay bằng Nuxt UI DatePicker khi tích hợp vào ứng dụng Nuxt. |
| 14. Disabled token | Đã sửa: khai báo --disabled theo token Design System. |
| 15. Tên field | Đã sửa: các trường form có name; autocomplete được mô tả cho field văn bản. |
| 16. Ngày runtime | Đã sửa: ngày hiển thị và validation tính theo runtime trong timezone tài khoản mẫu. |
| 17. Spacing | Đã chuẩn hóa các khoảng cách bị nêu về nhịp 4px. |
| 18. Brand mark | Đã thay monogram chữ bằng dấu vòng lặp gia hạn với điểm accent Chartreuse. |

Sau khi xử lý, đã render bằng Chrome: Dashboard tại 390×844, 1024×900 và 1440×1200; Subscription list tại 768×1024 và 1440×1200; form tại 390×844. Kiểm tra tĩnh xác nhận cú pháp JavaScript, ID/ARIA references, tổng chi phí tháng khớp các dòng hiển thị và self-check quy đổi/hạn mức. Nuxt UI DatePicker vẫn cần xác nhận khi prototype được tích hợp vào ứng dụng Nuxt.
