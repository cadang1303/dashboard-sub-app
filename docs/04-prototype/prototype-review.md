# MyRenewals — Prototype review

## Phạm vi

Prototype chọn ba màn hình từ sitemap và page specifications đã duyệt:

1. **Dashboard** — trang chính, làm rõ subscription kế tiếp, phần đến hạn hôm nay, mức chi phí và ba mục sắp tới.
2. **Subscription list** — màn hình quản lý có tìm kiếm theo tên và bộ lọc theo khoảng giá/ngày.
3. **Add/edit subscription** — biểu mẫu nghiệp vụ để xem hệ thống ngày giờ, timezone, tiền gốc/tiền quy đổi và cảnh báo hạn mức cùng hoạt động.

Prototype độc lập nằm tại [prototype.html](prototype.html). Mở file trong trình duyệt để chuyển trang, nhập tìm kiếm/bộ lọc, mở biểu mẫu, xem cảnh báo hạn mức và đổi các trạng thái mẫu. Bộ chọn trạng thái ở đầu trang chỉ dành cho review, không phải chức năng sản phẩm.

## Bản phác bố cục và rà soát hướng thiết kế

Ba màn hình dùng chung sidebar trên desktop và bottom navigation trên phone. Nội dung và tên dịch vụ căn trái; ngày giờ và số tiền có vùng căn chỉnh riêng để quét nhanh.

```text
DASHBOARD
┌──────────────┬────────────────────────────────────────────┐
│ Navigation   │ Thứ / ngày · tiêu đề                       │
│              │ Chi phí / tháng     │ Hạn mức tháng          │
│              │ Đến hạn hôm nay    │ Sắp đến hạn (≤ 3)      │
└──────────────┴────────────────────────────────────────────┘

SUBSCRIPTIONS
┌──────────────┬────────────────────────────────────────────┐
│ Navigation   │ Tiêu đề                         Thêm mới   │
│              │ Tìm theo tên · Bộ lọc                       │
│              │ Tên · Ngày đến hạn · Chu kỳ · Giá · State   │
└──────────────┴────────────────────────────────────────────┘

ADD / EDIT SUBSCRIPTION
┌──────────────┬──────────────────────────┬─────────────────┐
│ Navigation   │ Thông tin dịch vụ        │ Quy đổi tiền    │
│              │ Chi phí · Ngày · Timezone│ Hạn mức tháng   │
│              │ Nhắc trước · Ghi chú     │                 │
│              │                     Hủy · Lưu              │
└──────────────┴──────────────────────────┴─────────────────┘
```

Dashboard dùng bố cục Monthly Statement đã duyệt: tổng chi phí và hạn mức tạo điểm neo, tiếp theo là mục đến hạn hôm nay và ba dòng upcoming theo ngày giờ. Bản sắc C được thể hiện bằng Space Grotesk cùng marker Electric Sky/Chartreuse nhỏ; không có date rail tương tác. Phần số liệu dùng một dải tóm tắt; danh sách giữ dạng hàng mở, còn thẻ chỉ dành cho nhóm sự kiện, form và cảnh báo có mục đích.

## Layout và visual hierarchy

### Dashboard

- Sidebar desktop cố định; thông tin user nằm cuối sidebar, tách khỏi vùng điều hướng cuộn.
- Monthly Statement đặt chi phí định kỳ và hạn mức cạnh nhau, theo đúng hierarchy của bố cục đã duyệt.
- “Đến hạn hôm nay” có band riêng; upcoming hiển thị tối đa ba dòng theo ngày giờ, dòng kế tiếp được đánh dấu bằng accent C.
- Cuối trang trình bày phân bổ, xu hướng và hoạt động bằng content bands có nhịp khác nhau.

### Subscription list

- Tiêu đề và hành động thêm nằm cùng hàng trên desktop.
- Tìm theo tên được đặt trước nút mở bộ lọc; bộ lọc chứa khoảng giá, ngày đến hạn và ngày bắt đầu.
- Bảng dùng tên dịch vụ, ngày đến hạn, chu kỳ, trạng thái và chi phí tháng. Ngày và tiền được căn theo cột; trạng thái luôn có nhãn chữ.
- Phone chuyển từng dòng thành thẻ theo thứ tự tên, trạng thái, ngày đến hạn, chu kỳ và chi phí.

### Add/edit subscription

- Biểu mẫu chia thành ba nhóm đã có trong yêu cầu: thông tin dịch vụ; chi phí và ngày thanh toán; nhắc trước ngày đến hạn.
- Trên desktop, trường dữ liệu nằm ở cột chính; quy đổi tiền và tác động lên hạn mức nằm ở cột phụ. Cột phụ xếp dưới biểu mẫu trên tablet/phone.
- Tỷ giá, thời điểm cập nhật, giá gốc và số tiền quy đổi được trình bày riêng, tránh gộp thành một con số khó kiểm tra.
- Cảnh báo hạn mức xuất hiện trước khi lưu; người dùng có thể quay lại xem hoặc tiếp tục lưu.

## Design System được áp dụng

Prototype áp dụng Hướng C và Design System hiện hành: Frost `#F4F7FA`, Ink `#183042`, Cobalt `#356AE6`, Tide `#2F7F76`, Amber `#A85A24`, Electric Sky `#B9D2FF`, Chartreuse `#D6E85E`; dùng Space Grotesk cho tiêu đề/điểm nhấn và Source Sans 3 cho nội dung/control. Hai accent chỉ là dấu hiệu thị giác, không thay màu trạng thái. Nút, input, viền, focus ring, radius, trạng thái và breakpoint theo [design-system.md](../03-design/design-system.md) và [component-guidelines.md](../03-design/component-guidelines.md).

Prototype ưu tiên ngày giờ và cột dữ liệu thay vì lặp lại các card giống nhau. Bảng phẳng dùng đường phân cách; card chỉ xuất hiện cho khối sự kiện, form và tóm tắt có mục đích. Biểu đồ đường dùng trục 0–700.000 ₫; trên phone đổi thành sáu hàng giá trị và thanh so sánh đọc được.

## Responsive behavior

| Kích thước | Hành vi |
|---|---|
| Desktop ≥1024px | Sidebar có nhãn, dashboard theo lưới, subscription dạng bảng, biểu mẫu hai cột |
| Tablet 768–1023px | Sidebar gọn, vẫn hiện nhãn điểm đến đang active; dashboard đổi sang ít cột hơn, biểu mẫu xếp cột phụ xuống dưới |
| Phone <768px | Bottom navigation 4 điểm đến, danh sách thành thẻ, form một cột, action form nằm trên bottom nav và có safe-area spacing |

Ưu tiên các mốc nghiệm thu UX 360px, 390px, 1024px và 1440px; trang không cuộn ngang. Trạng thái focus nhìn thấy; thao tác không phụ thuộc hover; animation tôn trọng reduced-motion.

## UI states

Bộ chọn trạng thái ở thanh prototype cho phép xem các state của từng màn hình. Nội dung mẫu dưới đây mô tả cách state được thể hiện:

| State | Dashboard | Subscription list | Add/edit subscription |
|---|---|---|---|
| Default | Monthly Statement, đến hạn hôm nay, ba mục upcoming, phân bổ, xu hướng và hoạt động | Bảng, tìm kiếm và bộ lọc | Form, preview quy đổi và hạn mức động |
| Loading | Skeleton cho khu vực nội dung | Skeleton danh sách | Skeleton form; thao tác lưu trong demo cũng chuyển qua trạng thái tải |
| Empty | Chưa có mục đến hạn, hướng tới thêm subscription | Chưa có subscription; tìm kiếm không có kết quả có thông báo riêng | Biểu mẫu trống sẵn sàng nhập |
| Error | Lỗi tải dữ liệu, có thao tác thử lại | Lỗi danh sách, có thao tác thử lại | Lỗi validation cạnh nội dung; giữ giá trị đã nhập |
| Success | Xác nhận dữ liệu tổng quan đã cập nhật | Xác nhận danh sách đã cập nhật | Xác nhận lưu thành công sau cảnh báo |
| Disabled | Nội dung/điểm đến không khả dụng khi đang cập nhật | Thao tác lọc và danh sách tạm khóa | Trường và nút lưu tạm khóa khi đang xử lý |

Các trạng thái dữ liệu trong prototype được giả lập để review; chúng không gọi API và không biểu thị kết quả thật.

## Interactions trong prototype

- Điều hướng giữa Dashboard, Subscription list và Add/edit subscription.
- Tìm kiếm theo tên; áp dụng khoảng giá, ngày đến hạn và ngày bắt đầu; xóa điều kiện lọc; phân biệt không có dữ liệu với không có kết quả.
- Mở form từ nút thêm hoặc nút sửa trên dòng/thẻ.
- Submit biểu mẫu kiểm tra tên, số tiền, ngày đến hạn và ngày bắt đầu; lỗi gắn với trường tương ứng, có thông báo tổng hợp và focus vào lỗi đầu tiên.
- Preview quy đổi và hạn mức cập nhật theo giá, currency, cycle và trạng thái; cảnh báo/modal chỉ xuất hiện khi khoản đang hoạt động chạm hoặc vượt cap.
- Sau khi tiếp tục, prototype hiển thị trạng thái loading rồi success; không ghi dữ liệu lâu dài.
- Ngày tiêu đề, ngày đến hạn mẫu và ngày validation lấy theo runtime trong timezone tài khoản mẫu; xu hướng vẫn dùng sáu giá trị minh họa với nhãn tháng động.
- Có thể chọn loading, empty, error, success hoặc disabled từ thanh review để xem riêng từng state.

## Requirement mapping

| Màn hình | Requirement mapping | Flow |
|---|---|---|
| Dashboard | DASH-01…05, UXR-FX, UXR-BUDGET, UXR-DASH | F-11 |
| Subscription list | SUB-02, SUB-07, SUB-09, UXR-LIST, UXR-LIFECYCLE | F-05 |
| Add/edit subscription | SUB-01, SUB-03, SUB-05…07, SUB-10, BR-03…07, BR-09, BR-11…13, UXR-DATETIME, UXR-FX, UXR-BUDGET | F-06, F-08 |

Tên requirement và flow được tham chiếu từ [page-specifications.md](../02-ux/page-specifications.md), [information-architecture.md](../02-ux/information-architecture.md) và [user-flows.md](../02-ux/user-flows.md).

## Giới hạn và điểm cần review

- Dữ liệu và tài khoản trong prototype là minh họa; timezone tài khoản mẫu là Asia/Ho_Chi_Minh, tiền tệ tài khoản là VND. Không có dữ liệu cá nhân thật.
- Không có backend, lưu trữ, gọi API tỷ giá hay gửi notification. Tỷ giá USD/VND 25.596 và giờ cập nhật 08:00 là ví dụ tĩnh; phép quy đổi và cảnh báo được tính lại từ input để review.
- Danh mục subscription đang là text field vì danh sách giá trị chưa được chốt. Danh sách timezone và tiền tệ trong sản phẩm cũng chưa được xác định đầy đủ.
- Bộ lọc giá đang minh họa theo số tiền tháng quy đổi sang VND; yêu cầu chưa chốt bộ lọc tiền áp dụng trên giá gốc hay số tiền quy đổi.
- Warranties, Upcoming, cài đặt tài khoản, authentication và one-time expenses không được dựng thành page trong phạm vi ba màn hình. Warranties, Upcoming và Đã xóa được hiển thị là mục chưa dựng, không nhận click; danh sách dashboard có đúng ba mục nên không hiện action “Xem tất cả”.
- HTML độc lập chưa tích hợp Nuxt UI. Các trường ngày vẫn dùng native date picker; thay bằng Nuxt UI DatePicker khi đưa page vào ứng dụng Nuxt.
- Prototype nạp Space Grotesk và Source Sans 3 từ Google Fonts; cần có mạng để tải đúng font, nếu không browser dùng fallback hệ thống. Ứng dụng phát hành cần tự cung cấp font để tránh phụ thuộc mạng ngoài.

## Review checklist

- Thứ tự ưu tiên Dashboard: chi phí tháng/hạn mức, khu vực đến hạn hôm nay, danh sách ba mục tới hạn.
- Bố cục desktop bảng/biểu mẫu và cách thu gọn trên phone.
- Nhãn/copy tiếng Việt, độ nổi bật của trạng thái và thông tin quy đổi.
- Cách biểu diễn cảnh báo hạn mức trước khi lưu và xác nhận sau khi lưu.
- Các điểm chưa chốt ở phần “Giới hạn và điểm cần review”, đặc biệt là cơ sở lọc giá.
