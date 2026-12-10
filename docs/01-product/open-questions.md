# MyRenewals — Quyết định đã chốt và câu hỏi còn mở

Tài liệu này ghi lại các quyết định được chủ sản phẩm đưa ra trong hai vòng review và chỉ giữ các chi tiết cần làm rõ thêm. Khi quyết định mới mâu thuẫn với `docs/00–12`, quyết định trong tài liệu product này được ưu tiên; tài liệu nguồn chưa được đồng bộ.

## Các quyết định từ vòng review đầu

1. Phone dùng bottom navigation.
2. Search và các bộ lọc thuộc MVP.
3. Tablet nên được hỗ trợ nhưng có thể trì hoãn; ưu tiên desktop.
4. Sau đăng ký chuyển tới Login.
5. `reminderDays` dùng để gửi notification trước ngày đến hạn; chi tiết thời điểm/kênh được làm rõ ở bảng follow-up.
6. Upcoming có section riêng cho subscription đến hạn hôm nay.
7. Quy đổi về một currency mặc định do user chọn.
8. Có email verification, quên/reset password và change password.
9. Có một hạn mức chi tiêu tháng; cảnh báo khi khoản mới chạm hạn mức.
10. Có timezone cấp tài khoản và timezone riêng cho subscription.
11. User cập nhật nhãn status và hệ thống ghi timestamp.
12. Hồ sơ đã xóa có thể khôi phục.
13. Ranh giới reminder tính inclusive.
14. Cho phép ngày quá khứ; chỉ ngày mua/ngày bắt đầu bị cấm ở tương lai.
15. Sau chỉnh sửa có feedback notification.
16. Trường có giới hạn độ dài thường khoảng 30–50 ký tự, không quá ngắn.
17. Warranty hết hạn dùng `EXPIRED`; subscription và warranty xóa dùng lifecycle `DELETED` và giữ lịch sử.
18. Subscription và warranty có trang chi tiết riêng.
19. Dashboard hiển thị tối đa 3 mục theo thời gian, rồi giá giảm dần; có nút xem tất cả.
20. Xác nhận xóa hiển thị thông tin nhận diện record.
21. Màu/font trong tài liệu UX là baseline.
22. Prototype review do reviewer là con người thực hiện, chủ yếu theo cảm quan và nhu cầu cá nhân.
23. Accessibility kết hợp tiêu chí định tính và tiêu chí chuẩn/skill có sẵn.

## Các quyết định bổ sung đã chốt

| # | Quyết định | Trạng thái |
|---:|---|---|
| 01 | `reminderDays` là số ngày trước ngày đến hạn để gửi notification. | Đã chốt; gửi theo đúng giá trị cấu hình. |
| 02 | Notification gửi qua tất cả kênh đã nêu: in-app, email và push. | Đã chốt; không tự thêm SMS/kênh khác. |
| 03 | Gửi lúc 00:00 theo timezone tài khoản. Với `reminderDays=0`, phải đến trước due datetime; nếu due time là mặc định 00:00 thì gửi 00:00 ngày trước đó. | Đã chốt theo quy tắc due datetime. |
| 04 | Email verification và reset password có thể triển khai sau; link/token hết hạn sau 15 phút. | Đã chốt; ưu tiên P1 theo thời gian. |
| 05 | Mật khẩu tối thiểu 8 ký tự, có chữ hoa, chữ thường và chữ số. Đổi mật khẩu thu hồi mọi session còn hiệu lực. | Đã chốt. |
| 06 | Dùng API [fawazahmed0/exchange-api](https://github.com/fawazahmed0/exchange-api); lưu tỷ giá và thời điểm cập nhật cuối. Khi API không khả dụng, dùng tỷ giá lưu gần nhất. | Đã chốt. README mô tả dữ liệu cập nhật hàng ngày và endpoint JSON theo base currency. |
| 07 | Khi hiển thị tiền đã quy đổi, hiển thị cả số tiền gốc, tỷ giá và thời điểm áp dụng. | Đã chốt. |
| 08 | Hạn mức tháng chỉ tính subscription ACTIVE và bao gồm cả chi tiêu một lần. | Đã chốt. |
| 09 | Nếu khoản mới chạm/vượt hạn mức, cảnh báo trước khi lưu nhưng vẫn cho lưu; sau lưu hiển thị số tiền vượt hạn mức. | Đã chốt. |
| 10 | Chỉ có một hạn mức tháng, lưu theo currency mặc định tài khoản. Khi đổi currency mặc định, tự quy đổi hạn mức. | Đã chốt. |
| 11 | Ngày quá khứ được phép; chỉ ngày mua và ngày bắt đầu bị cấm ở tương lai. | Đã chốt; ngày đến hạn/ngày hết hạn có thể ở tương lai. |
| 12 | Subscription và warranty đều có ngày + giờ cụ thể; giờ trống mặc định 00:00. Warranty dùng quy tắc timezone như subscription. | Đã chốt; mỗi record có thể dùng timezone riêng, fallback về timezone tài khoản. |
| 13 | Hồ sơ không bị xóa vĩnh viễn; khôi phục trong 7 ngày đầu, sau đó vẫn lưu để tra cứu lịch sử. | Đã chốt. |
| 14 | Lịch sử ghi tất cả thay đổi đã nêu: dữ liệu trước/sau, người thực hiện, thời điểm, đổi trạng thái, gia hạn, xóa và khôi phục. | Đã chốt. |
| 15 | `DELETED` áp dụng cho cả subscription và warranty; tách lifecycle này khỏi các trạng thái nghiệp vụ. | Đã chốt. |
| 16 | Giới hạn độ dài thường khoảng 30–50 ký tự, không quá ngắn. | Nguyên tắc đã chốt; giá trị chính xác tùy trường còn mở. |
| 17 | Subscription và warranty dùng giờ cụ thể; thiếu giờ thì là 00:00. Khi các mục trùng thời điểm, giá tiền sắp giảm dần. | Đã chốt. |
| 18 | Cảnh báo hạn mức phải xuất hiện trước khi lưu. | Đã chốt; vẫn cho phép lưu. |
| 19 | Search theo tên. Filter gồm tên, khoảng giá, khoảng ngày đến hạn và khoảng ngày bắt đầu. | Đã chốt; áp dụng field tương ứng cho subscription/warranty. |
| 20 | Người review prototype là reviewer con người; đánh giá chủ yếu theo cảm quan và nhu cầu cá nhân. | Đã chốt; scorecard/tiêu chí quy chuẩn là thông tin tham khảo. |
| 21 | Các tính năng mới xếp P1 theo thời gian triển khai. | Đã chốt; có thể trì hoãn theo nguồn lực. |

## Quyết định ngày 2026-12-10 (đóng OQ-01, 02, 03, 04, 08, 09, 10)

| OQ | Quyết định |
|---|---|
| OQ-01 | Chi tiêu một lần (MVP tối thiểu): tên, số tiền, tiền tệ, thời điểm chi `spentAt` (datetime + timezone như record khác) và ghi chú. Có danh sách, tạo/sửa/xóa; xóa mềm, khôi phục trong 7 ngày, lưu lịch sử như subscription. Tính vào hạn mức của tháng lịch chứa `spentAt`. |
| OQ-02 | Hạn mức dùng tháng lịch theo timezone tài khoản. Subscription ACTIVE tính đủ monthly equivalent (năm ÷ 12), không prorate. |
| OQ-03 | Khi đổi currency mặc định, quy đổi hạn mức bằng tỷ giá lưu gần nhất và làm tròn half-up về minor unit của currency mới. |
| OQ-04 | Tính chính xác, chỉ làm tròn half-up một lần về minor unit ở giá trị cuối (từng mục hiển thị và từng tổng). |
| OQ-08 | Lấy ngày đến hạn theo timezone record, trừ `reminderDays` theo lịch đó, rồi nhắc lúc 00:00 ngày đó theo timezone tài khoản. `reminderDays=0` với giờ đến hạn 00:00 thì nhắc 00:00 ngày trước đó. |
| OQ-09 | Chưa từng có tỷ giá: vẫn cho lưu, hiển thị số tiền gốc kèm “chưa có tỷ giá”, loại khỏi tổng quy đổi và báo tổng chưa đầy đủ. |
| OQ-10 | Không snapshot tỷ giá theo record; mọi hiển thị/tổng dùng tỷ giá lưu mới nhất và hiển thị tỷ giá cùng thời điểm áp dụng. |
| Kênh nhắc | MVP chỉ làm nhắc trong ứng dụng (tính khi đọc, không scheduler); email và push tạm hoãn. |

## Câu hỏi còn mở

| ID | Câu hỏi cần quyết định | Lý do/ảnh hưởng |
|---|---|---|
| OQ-01 | One-time expense được tạo, sửa, xóa và xem như thế nào? Các trường cần lưu gồm amount, currency, thời điểm và ghi chú nào? | Chi tiêu một lần được tính vào hạn mức nhưng form/list/lifecycle chưa có mô tả. |
| OQ-02 | Hạn mức dùng tháng lịch theo timezone tài khoản hay chu kỳ 30 ngày? Khi subscription bắt đầu giữa tháng, tính toàn bộ monthly equivalent hay prorate? | Cần nhất quán giữa một lần chi tiêu, recurring cost và tháng hiện tại. |
| OQ-03 | Khi đổi currency mặc định, dùng tỷ giá đang lưu gần nhất để quy đổi hạn mức hay lấy tỷ giá mới; làm tròn theo minor unit nào? | Tự quy đổi cap đã chốt, nhưng cần quy tắc chuyển đổi và làm tròn xác định. |
| OQ-04 | Làm tròn monthly equivalent của yearly subscriptions và số tiền FX thế nào khi kết quả có phần nhỏ hơn minor unit? | API giữ decimal/money theo minor units; quy tắc rounding chưa được chọn. |
| OQ-05 | Cần giới hạn chính xác theo từng trường là bao nhiêu trong khoảng 30–50 ký tự? Có trường ghi chú nào được phép dài hơn không? | Chủ sản phẩm đã chốt cần giới hạn nhưng chưa gán số cụ thể. |
| OQ-06 | Giới hạn giá trị tối đa cho subscription/one-time expense/warranty purchase price và danh mục subscription là gì? | Cần để validation UI/API và dữ liệu tiền tệ nhất quán. |
| OQ-07 | Cách báo lỗi/retry khi notification channel không giao được hoặc push không khả dụng trên browser là gì? | Các kênh in-app/email/push đã chốt; delivery failure và retry chưa mô tả. |
| OQ-08 | Khi timezone của subscription khác timezone tài khoản, `reminderDays` được trừ theo ngày lịch của timezone nào trước khi chọn 00:00 tài khoản? | Due time được xét theo timezone record, còn notification gửi theo timezone account; cần quy tắc chuyển mốc chính xác. |
| OQ-09 | Nếu API chưa từng trả tỷ giá thành công và chưa có tỷ giá lưu gần nhất, cho phép lưu/hiển thị khoản tiền khác currency mặc định theo cách nào? | Quy tắc fallback chỉ xác định trường hợp đã có tỷ giá cache. |
| OQ-10 | Tỷ giá hiển thị cho mỗi record là snapshot lúc tạo/sửa hay được cập nhật lại khi có tỷ giá mới? | Ảnh hưởng số đã quy đổi, giá trị lịch sử và thời điểm tỷ giá hiển thị. |

## Xung đột tài liệu nguồn cần đồng bộ

Các quyết định đã thống nhất ở trên thay thế các phần tương ứng trong tài liệu gốc:

- `docs/03-user-flows.md` đề xuất bottom navigation, nhưng `docs/04`, `docs/09`, `docs/12` mô tả drawer.
- Charter/PRD/API cũ loại trừ quy đổi currency; architecture/PRD cũ cũng loại thông báo nền/outbound.
- Data model/API cũ lưu business date dạng `YYYY-MM-DD` date-only; quyết định mới yêu cầu datetime và timezone cho subscription/warranty.
- Flow cũ tự tạo session sau đăng ký; quyết định mới chuyển tới Login.
- PRD cũ đánh search/filter là P1, còn quyết định mới đưa vào MVP; tablet vẫn được hỗ trợ nhưng có thể trì hoãn.
- Data/API cũ xóa trực tiếp; quyết định mới yêu cầu `DELETED`, khôi phục trong 7 ngày và lưu lịch sử vô thời hạn.

## Nguồn API tỷ giá đã chọn

README của [fawazahmed0/exchange-api](https://github.com/fawazahmed0/exchange-api) mô tả endpoint GET JSON theo base currency, dữ liệu cập nhật hàng ngày và URL dạng `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@{date}/v1/currencies/{base}.json` (với `{date}` là `latest` hoặc ngày cụ thể). README cũng nêu một host fallback; chính sách sản phẩm đã chốt trong tài liệu này là dùng tỷ giá đã lưu gần nhất khi nguồn API không khả dụng.
