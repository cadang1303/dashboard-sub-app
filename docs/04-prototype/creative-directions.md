# MyRenewals — Creative Design Directions

## Mục tiêu và ranh giới

Ba hướng dưới đây là các đề xuất thị giác cho cùng một sản phẩm và cùng ba page: Dashboard, Subscription List, Subscription Form. Mỗi hướng tổ chức lại cách đọc ngày, chi phí và thao tác; không đổi nghiệp vụ.

Các capability giữ nguyên: active subscription và chi phí tháng quy đổi, hạn mức tháng/cảnh báo trước khi lưu, mục đến hạn hôm nay, upcoming preview tối đa ba mục, list search/filter, original currency, exchange rate/update time, ngày giờ/timezone/reminder, và form validation. Với hướng Fintech, biểu đồ chỉ được dùng để thể hiện cap so với chi phí hiện tại đã có trong requirement; không thêm lịch sử chi tiêu, forecast hay analytics.

**Đã chọn: Hướng C — Modern Creative SaaS.** Quyết định này chọn visual identity, typography và accent của Hướng C. Sau đó, bố cục **Monthly Statement** được duyệt riêng cho Dashboard; quyết định bố cục này không đổi hướng thị giác. Design System hiện hành ghi các token áp dụng; Hướng A và B dưới đây giữ vai trò phương án đã cân nhắc.

## Plan đã rà soát

Ba khung dưới đây giữ sidebar/bottom navigation và nội dung căn trái để không làm thay đổi thói quen điều hướng. Cách sắp xếp bên trong page được thay đổi để tránh mẫu “header + KPI cards + table” lặp lại.

```text
A · EDITORIAL                     B · FINTECH
┌─────┬──────────┬──────────────┐  ┌─────┬─────────────────────┐
│ nav │ Ngày lớn │ Lịch sự kiện│  │ nav │ Chi phí & cap       │
│     ├──────────┴──────────────┤  │     │ cap meter · conversion│
│     │ Hôm nay / event list     │  │     ├─────────────┬───────┤
└─────┴──────────────────────────┘  │     │ ngày đến hạn│ rates │
                                    └─────┴─────────────┴───────┘

C · MODERN CREATIVE
┌─────┬──────────────────────┬──────────────────┐
│ nav │ Date lane / next due │ Today / attention│
│     ├──────────────────────┴──────────────────┤
│     │ Service list / flexible data bands       │
│     ├──────────────────────┬──────────────────┤
│     │ Form fields           │ FX / cap context │
└─────┴──────────────────────┴──────────────────┘
```

Rà soát chống generic: A không dùng giấy màu kem, serif tương phản cao và đất nung; B không dùng dark terminal hay biểu đồ thị trường; C không dùng gradient hero hoặc lưới bento các card giống hệt nhau. Mỗi hướng có một thiết bị nhận diện gắn với nghiệp vụ MyRenewals.

## Hướng A — Editorial Minimalism

### 1. Triết lý thiết kế

Xem mỗi subscription như một mốc cần nhớ trong lịch cá nhân. Kiểu chữ và khoảng trắng làm nhiệm vụ điều hướng; date/time là ngôn ngữ thị giác chính. Giao diện yên tĩnh, chính xác và có tính biên tập.

### 2. Phong cách thị giác

Trang thoáng, ít bề mặt bao quanh, có một trục nội dung bất đối xứng. Ngày quan trọng được trình bày như tiêu đề nội dung; metadata đứng lùi lại. Đường kẻ chỉ phân nhóm khi có ý nghĩa.

### 3. Color palette

| Màu | Hex | Vai trò đề xuất |
|---|---|---|
| Mist | `#F2F5F6` | Canvas mát, giảm cảm giác dashboard trắng |
| Paper | `#FFFFFF` | Form và vùng đọc dài |
| Deep Fjord | `#173142` | Chữ chính và navigation |
| Mineral | `#286B70` | Accent thương hiệu và liên kết lựa chọn |
| Quiet line | `#D6E0E3` | Phân cách nhẹ |

Status success/attention/error tiếp tục dùng semantic role đã duyệt; các màu accent trên không thay màu trạng thái. Cần kiểm tra contrast của màu mới trước khi áp dụng.

Kiểm tra sơ bộ: Mineral `#286B70` trên Paper `#FFFFFF` đạt 6.13:1; Deep Fjord `#173142` trên Mist `#F2F5F6` đạt 12.33:1.

### 4. Typography

- **Ngày lớn và tiêu đề page:** Newsreader Semibold; dùng chữ số ngày làm hình ảnh nhận diện, không dùng cho nhãn form.
- **Body/control:** Source Sans 3; giữ nhãn và dữ liệu thường ở 14–16px trở lên.
- **Tiền:** Source Sans 3 với tabular numerals; căn theo cạnh phải của vùng giá, giữ currency sát giá trị.
- Alignment: tiêu đề, tên dịch vụ và copy căn trái; số tiền căn phải; không căn giữa dữ liệu.

Font pairing là đề xuất mới so với Barlow/Source Sans 3 hiện tại, cần duyệt cùng hướng và xác minh hỗ trợ dấu tiếng Việt.

### 5. Layout composition

Desktop dùng bố cục lệch khoảng 4/8 cột: trái là ngày/event quan trọng, phải là dòng sự kiện và dữ liệu hỗ trợ. List thành một register mở có cột ngày rộng; form đặt trong một cột đọc được, phần quy đổi/hạn mức nằm trong rail phụ không đóng thành card lớn. Phone xếp đúng thứ tự ưu tiên; date rail rút gọn và không tạo cuộn ngang.

### 6. Dashboard

- Mở đầu bằng ngày đến hạn kế tiếp lớn, tên dịch vụ ngay dưới và chi phí theo account currency ở dòng kế.
- Date rail chạy theo chiều ngang bên phải trên desktop, liên kết trực quan với event list bằng cùng format ngày và marker.
- “Đến hạn hôm nay” là section riêng, đứng trước upcoming list.
- Số active, monthly cost, cap và warranty expiring hiển thị trong một dải tóm tắt không đồng kích thước; chỉ metric có ảnh hưởng hành động dùng cỡ chữ lớn.
- Upcoming vẫn có tối đa ba dòng theo ngày giờ, sau đó là lối xem tất cả.

### 7. Subscription List

- Dùng một dòng tiêu đề rộng, sau đó search/filter trên cùng trục nội dung.
- Hàng record ít đường viền: tên/provider bên trái, ngày đến hạn có trọng lượng chữ rõ ở cột giữa, trạng thái bằng nhãn, tiền căn phải.
- Ngày trở thành mốc quét đầu tiên sau tên; tiền gốc và monthly equivalent có nhãn tách bạch.
- Phone chuyển thành hàng dọc; ngày, trạng thái và giá giữ nguyên thứ tự ưu tiên.

### 8. Subscription Form

- Form tập trung trong cột chính với các nhóm dịch vụ, chi phí/ngày, nhắc trước.
- Ngày đến hạn/timezone dùng hierarchy chữ rõ, không tô nguyên khối cả section.
- Tỷ giá/update time và mức cap nằm trong rail phụ có đường phân cách; budget warning hiện inline theo rule đã duyệt.
- CTA Save/Cancel ở cuối form; trên phone giữ khả năng tiếp cận cuối form và không che trường cuối.

### 9. Component styling

Hàng mở, separator mảnh, controls hình chữ nhật nhẹ, radius theo token khi cần. Card dành cho event kế tiếp hoặc cảnh báo có ý nghĩa. Tránh card cho từng số liệu, đổ bóng cho content và dùng all-caps làm nhãn.

### 10. Micro-interactions

Chỉ nhấn ngày/row hiện tại bằng màu và weight sau thao tác; focus ring rõ. Search/filter phản hồi theo hành vi UX đã duyệt. Budget warning xuất hiện sau khi form đạt điều kiện cảnh báo, giữ nội dung và lựa chọn tiếp tục của người dùng. Không chạy motion trang trí trên toàn trang.

### 11. Responsive behavior

Desktop giữ bố cục lệch; tablet gộp rail xuống dưới ngày lớn; phone thành một cột với date rail rút ngắn, list dạng record cards và bottom nav bốn mục. Tên tab đang active luôn nhìn thấy; các control đáp ứng target chạm khoảng 44px.

**Ưu điểm:** nhận diện riêng cao, thời gian và thứ tự due-date rất dễ quét, hợp bản chất MyRenewals.

**Đánh đổi:** Newsreader cần kiểm tra dấu tiếng Việt và mật độ khi có nhiều record; khoảng trắng lớn cần giới hạn để không kéo dài list.

## Hướng B — Premium Fintech

### 1. Triết lý thiết kế

Đưa tính minh bạch của tiền lên trước: người dùng cần biết tổng đang chi, còn bao nhiêu hạn mức, từng khoản gốc bao nhiêu và dùng tỷ giá lúc nào. Cảm giác cao cấp đến từ độ chính xác, thứ tự số liệu và bề mặt được kiểm soát.

### 2. Phong cách thị giác

Sạch và chuyên nghiệp với nền slate sáng, ink xanh sâu, các khối dữ liệu có mức tương phản tinh tế. Một cap meter là biểu đồ duy nhất, thể hiện trạng thái cap hiện tại. Không có chart xu hướng nếu hệ thống chưa có dữ liệu/requirement tương ứng.

### 3. Color palette

| Màu | Hex | Vai trò đề xuất |
|---|---|---|
| Ledger mist | `#EEF3F6` | Canvas |
| Porcelain | `#FFFFFF` | Surface đọc và form |
| Midnight blue | `#142D40` | Chữ chính/nav |
| Deep teal | `#08766F` | Primary accent cho dữ liệu tài chính |
| Brass | `#A76A32` | Chỉ nhấn attention, nếu semantic contrast được duyệt |

Status colors vẫn theo semantic status của Design System; Brass không thay amber/danger. Palette này cần contrast review, nhất là chữ trắng trên teal/brass.

Kiểm tra sơ bộ: Deep teal `#08766F` trên Porcelain `#FFFFFF` đạt 5.48:1; Midnight blue `#142D40` trên Ledger mist `#EEF3F6` đạt 12.70:1. Brass `#A76A32` trên trắng chỉ đạt 4.42:1, nên không dùng làm chữ thường trên bề mặt trắng.

### 4. Typography

- **Heading và nội dung:** IBM Plex Sans, weights vừa phải; cỡ chữ giữ chức năng, không làm số liệu thành quảng cáo.
- **Số tiền/rate:** IBM Plex Sans với tabular numerals; số có currency sát bên, alignment thống nhất.
- **Metadata:** Source Sans 3 có thể giữ làm font hỗ trợ để giảm rủi ro dấu tiếng Việt; tránh mono micro-label.
- Alignment: copy và tên căn trái; số liệu căn phải; các giá trị cùng currency thẳng cột.

### 5. Layout composition

Dashboard ưu tiên trục tài chính ở cột trái lớn, due-today/upcoming là cột phụ luôn nhìn thấy; cap meter được đặt cạnh tổng, không biến thành chart card trang trí. List thiên về ledger table với cột tên, cycle, next due, original price và monthly equivalent. Form chia rõ vùng nhập và vùng xem tác động tiền; phone xếp phần tiền ngay sau field amount.

### 6. Dashboard

- Mở bằng “Chi phí tháng quy đổi” cùng cap và số còn lại; cap meter trình bày tỷ lệ theo cap hiện tại.
- Bên cạnh hoặc ngay dưới là “Đến hạn hôm nay” để kết nối số tiền với hành động gần nhất.
- Upcoming hiển thị tối đa ba mục, theo đúng datetime rồi giá giảm dần; ngày/giờ luôn hiện dù ưu tiên dashboard là chi phí.
- Warranty expiring và active count là supporting values, không cạnh tranh với tổng/cap.

### 7. Subscription List

- Ledger table với tên dịch vụ, next billing datetime/timezone, cycle, status, original amount/currency và monthly equivalent.
- Original và converted figures được phân biệt bằng label, không dựa vào màu.
- Search và các range filters giữ ở hàng công cụ trên bảng; kết quả trống/error có message sát danh sách.
- Phone hiển thị mỗi service thành một financial record card: tên + trạng thái, due datetime, giá gốc, monthly equivalent.

### 8. Subscription Form

- Cột nhập trường chiếm phần lớn chiều rộng; panel tính toán bên cạnh trình bày giá gốc, account-currency equivalent, rate/time và cap impact.
- Amount + currency là cặp input; cycle hiển thị gần giá vì monthly/yearly thay đổi cách diễn giải chi phí.
- Budget warning làm rõ cap hiện tại và mức vượt sau khi lưu; không khóa submit.
- Phone đưa conversion details và cap impact ngay dưới amount/cycle, trước phần ghi chú.

### 9. Component styling

Table có header rõ, tabular figures và quy tắc căn phải cho số; border control đủ tương phản, border giữa rows nhẹ. Financial summary dùng surface có cấu trúc nhưng không lặp thẻ giống nhau. Buttons chắc, trạng thái rõ; status labels giữ semantic colors.

### 10. Micro-interactions

Khi user thay amount/cycle/currency, phần conversion preview cập nhật theo dữ liệu thực và hiển thị loading/error nếu tỷ giá chưa sẵn sàng. Cap meter chuyển state sau khi có giá trị mới; không animate số tiền liên tục. Save có pending state và chỉ báo success sau khi lưu thành công.

### 11. Responsive behavior

Desktop giữ ledger và 2 cột form; tablet có thể xếp due list xuống dưới financial summary; phone đổi table thành các record có cặp original/converted labels rõ, form một cột và CTA không che nội dung. Không cuộn ngang để xem số tiền.

**Ưu điểm:** mạnh về minh bạch currency/cap và phù hợp người dùng cần kiểm soát chi tiêu.

**Đánh đổi:** rủi ro sản phẩm bị cảm nhận như ngân hàng/expense tracker và ngày gia hạn bị yếu; cần giữ due-today cùng upcoming trong vùng nhìn đầu.

## Hướng C — Modern Creative SaaS

### 1. Triết lý thiết kế

Cho MyRenewals một giọng riêng: có năng lượng, sáng rõ và dễ nhớ nhưng vẫn như một công cụ cá nhân đáng tin. Tính sáng tạo đến từ nhịp nội dung, màu accent và hình học component — không phải trang trí hoặc chức năng mới.

### 2. Phong cách thị giác

Bố cục theo các content band lệch nhịp; Monthly Statement là điểm neo đầu trang, còn marker màu nhỏ nối chi phí với mốc gia hạn gần nhất. Mỗi màu accent có nhiệm vụ cụ thể. Không dùng bento grid đồng dạng hay gradient hero.

### 3. Color palette

| Màu | Hex | Vai trò đề xuất |
|---|---|---|
| Clear frost | `#F4F7FA` | Canvas giữ liên hệ với DS đã duyệt |
| Ink blue | `#183042` | Chữ/nav |
| Cobalt | `#356AE6` | Primary action và active state |
| Electric sky | `#B9D2FF` | Hình nền/marker trang trí, không dùng làm chữ nhỏ |
| Chartreuse | `#D6E85E` | Điểm nhận diện nhỏ, luôn đi cùng label/icon và ink khi có chữ |

Giữ Tide/amber/danger cho status semantics. Sky/chartreuse chỉ dành cho nhấn hình học và vùng selection, không dùng để tái gán success/overdue.

Kiểm tra sơ bộ: Cobalt `#356AE6` trên trắng đạt 4.82:1; Ink blue `#183042` trên Chartreuse `#D6E85E` đạt 10.10:1. Sky và Chartreuse ở đây là graphic accents, không phải chữ nhỏ.

### 4. Typography

- **Page title/section title:** Space Grotesk Semibold, tạo silhouette khác nhau giữa Dashboard/List/Form.
- **Body/control:** Source Sans 3, để form và metadata dễ đọc.
- **Ngày và tiền:** Source Sans 3 tabular numerals; có thể tăng cỡ date headline nhưng giữ mẫu căn phải cho tiền.
- Alignment: title và prose căn trái; các dải màu có thể đẩy section edge lệch nhau, nhưng grid field và data columns vẫn căn chuẩn.

### 5. Layout composition

Desktop giữ sidebar cố định nhưng nội dung tạo nhịp bất đối xứng bằng Monthly Statement và các content band ngắn/dài xen kẽ. Subscription List vẫn dùng table thay vì biến mọi record thành card; một date marker màu giúp nhận diện thời điểm. Form dùng section title nổi bật và vùng contextual FX/cap cạnh amount. Phone xếp tất cả thành một cột; accent thu về marker nhỏ để không chiếm viewport.

### 6. Dashboard

- Dùng bố cục Monthly Statement đã duyệt: chi phí tháng và hạn mức cùng tạo điểm neo đầu trang.
- “Đến hạn hôm nay” đứng thành một band riêng để phân biệt sự kiện cần chú ý với upcoming.
- Upcoming hiển thị tối đa ba dòng; dòng sắp đến nhất có marker Electric Sky/Chartreuse nhỏ, kế tiếp là ngày giờ, tên dịch vụ và giá.
- Category, trend và activity tiếp tục theo content bands, không chuyển thành lưới card đồng dạng.

### 7. Subscription List

- Title area có một mảng màu cobalt nhỏ neo vào tên page; search/filter nằm trong thanh điều khiển thống nhất.
- Desktop table sử dụng row height thoáng, date column có date marker, status có label và shape.
- Không tạo nhiều loại card theo từng subscription; phone dùng record card cùng anatomy chuẩn để giữ khả năng quét.
- “Sửa” luôn là action rõ ràng; vùng tên không giả lập route chưa nằm trong prototype.

### 8. Subscription Form

- Chia section với title lớn và số thứ tự bằng chữ thường chỉ khi đó là trình tự nghiệp vụ; nếu không thì dùng tên section, không đánh số trang trí.
- Amount/currency có visual group; FX/cap detail đặt cạnh nó trên desktop và ngay bên dưới trên phone.
- Required, helper, error và disabled states dùng color/status semantics hiện có; chartreuse không được dùng làm màu lỗi/cảnh báo.
- CTA giữ rõ Save/Cancel, không dùng biểu tượng hay motion để thay nhãn.

### 9. Component styling

Buttons có mép vuông nhẹ nhưng theo radius token; active nav dùng marker kèm text; event bands dùng mảng màu phẳng có ranh giới rõ. Tables và inputs giữ nền sáng, không dùng shadow cho mọi section. Icon SVG nhất quán, icon-only control có accessible name.

### 10. Micro-interactions

Action feedback dùng nhanh, gắn với kết quả: row highlight sau filter, marker đổi sau khi chọn, budget warning xuất hiện sau khi nhập đủ điều kiện. Không tự chạy nhiều entrance animation; tôn trọng reduced-motion và focus order.

### 11. Responsive behavior

Desktop cho phép content bands lệch nhịp; tablet gom thành lưới ít cột mà giữ tên destination đang active; phone chuyển sang bottom nav bốn mục, một cột, marker nhỏ và target chạm khoảng 44px. Search/filter có thể mở theo panel đã được UX duyệt; không dùng carousel hoặc horizontal page scroll.

**Ưu điểm:** cá tính thương hiệu rõ, có thể mở rộng thành một visual language nhất quán qua Dashboard, List và Form.

**Đánh đổi:** accent sáng cần kiểm soát mật độ và contrast; nếu dùng quá nhiều màu/shape, bảng dữ liệu sẽ khó đọc và độ tin cậy suy giảm.

## So sánh nhanh

| Tiêu chí | A · Editorial Minimalism | B · Premium Fintech | C · Modern Creative SaaS |
|---|---|---|---|
| Điểm nhận diện | Date typography và khoảng trắng | Cap/currency transparency | Monthly Statement và accent có chủ đích |
| Cách đọc Dashboard | Mốc gần nhất → chuỗi due dates | Cost/cap → due actions | Date lane → attention bands |
| Cách đọc List | Open register, ngày nổi bật | Financial ledger | Table có marker/nhịp row |
| Cách đọc Form | Cột đọc dài + context rail | Input và money impact cạnh nhau | Các section có nhịp và accent |
| Mạnh nhất ở | Thời gian và cảm giác tinh tế | Minh bạch tài chính | Nhận diện và khả năng ghi nhớ |
| Rủi ro chính | Quá thưa hoặc font yếu | Giống app ngân hàng, ngày bị lùi | Quá nhiều accent, giảm độ tin cậy |

## Ràng buộc áp dụng cho cả ba hướng

- Mọi hướng giữ nguyên logic active/paused/cancelled, sort/preview, due-today, search/filter, currency conversion, timezone/reminder, validation và cap warning đã duyệt.
- Status luôn có label; contrast, keyboard/focus, safe-area, target chạm và reduced-motion được giữ theo Design System/UX.
- Data labels, số tiền, currency gốc và conversion metadata không được đổi nghĩa để phục vụ bố cục.
- Không có chart lịch sử/forecast, calendar interaction, auto-cancel, notification center hay tính năng mới nào được giả định.
- Hướng C đã được chọn; các token nền và accent của hướng này hiện được ghi trong `design-system.md`. Monthly Statement là quyết định bố cục Dashboard về sau, giữ nguyên visual identity C.
