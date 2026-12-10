# MyRenewals — Product Brief

## Mục đích tài liệu

Tóm tắt định hướng và phạm vi sản phẩm từ tài liệu trong `docs/`, đã cập nhật theo 23 quyết định của chủ sản phẩm. Các quyết định này được ưu tiên hơn nội dung cũ mâu thuẫn trong tài liệu nguồn; chi tiết còn thiếu nằm trong `open-questions.md`.

## Tầm nhìn sản phẩm

**Nguồn — `docs/00-project-charter.md`, `docs/01-product-requirements.md`:** MyRenewals là ứng dụng web cá nhân, responsive, tập trung thông tin đăng ký dịch vụ định kỳ và bảo hành tài sản. Người dùng có thể xem các ngày quan trọng và chi phí định kỳ dự kiến ở một nơi, thay vì tìm trong email, hóa đơn, ghi chú hoặc trí nhớ.

Thông điệp sản phẩm hiện có: **“Never miss a renewal. Never lose a warranty.”**

## Mục tiêu

### Mục tiêu sản phẩm

Theo `docs/00-project-charter.md` và `docs/01-product-requirements.md`:

1. Cho phép một người dùng quản lý các đăng ký định kỳ của riêng mình.
2. Cho phép người dùng lưu thông tin tài sản cá nhân và ngày hết hạn bảo hành.
3. Làm rõ các ngày quá hạn, đến hạn, sắp đến và đã hết hạn.
4. Tóm tắt chi phí định kỳ theo một tiền tệ mặc định do người dùng chọn, có quy đổi từ các tiền tệ khác.
5. Cung cấp trải nghiệm nhất quán trên trình duyệt máy tính, máy tính bảng và điện thoại.
6. Bảo vệ dữ liệu theo tài khoản: người dùng chỉ được đọc và thay đổi hồ sơ của mình.
7. Theo dõi hạn mức chi tiêu trong một tháng và cảnh báo khi thêm dịch vụ mới chạm hạn mức.

### Mục tiêu học tập được nêu riêng

**Nguồn — `docs/00-project-charter.md`:** Dự án cũng là bài tập học fullstack với Nuxt/Nitro, SQL/Drizzle, xác thực, kiểm thử, responsive UI và các quyết định kiến trúc. Đây là mục tiêu của quá trình xây dựng, không phải chức năng sản phẩm cho người dùng cuối.

## Người dùng mục tiêu và vai trò

| Vai trò | Có trong tài liệu | Quyền/phạm vi được mô tả |
|---|---|---|
| Người dùng đã đăng ký | Có | Quản lý đăng ký và bảo hành thuộc tài khoản của mình; không có không gian chia sẻ. |
| Khách truy cập | Có | Truy cập đăng nhập, đăng ký, xác minh email và khôi phục mật khẩu; trang/API riêng tư yêu cầu xác thực. |
| Quản trị viên | Không có trong MVP | PRD nói rõ không có vai trò admin. |

**Đối tượng mục tiêu — nguồn:** Cá nhân có nhiều dịch vụ số trả phí và sở hữu thiết bị/đồ gia dụng có thời hạn bảo hành. Tài liệu không mô tả phân khúc theo tuổi, nghề nghiệp, mức độ am hiểu công nghệ hay quy mô người dùng.

## Phạm vi MVP

### Tính năng cốt lõi

1. **Tài khoản:** đăng ký rồi chuyển tới Login; xác minh email và đặt lại mật khẩu có hiệu lực 15 phút; mật khẩu tối thiểu 8 ký tự, gồm chữ hoa, chữ thường và số; đổi mật khẩu thu hồi mọi session đang hoạt động; hỗ trợ timezone tài khoản.
2. **Đăng ký dịch vụ:** tạo, xem danh sách/chi tiết riêng, sửa, xóa có xác nhận, khôi phục trong 7 ngày và truy xuất lịch sử lâu dài; tạm dừng/hủy qua trạng thái do user cập nhật, có timestamp; đánh dấu đã gia hạn; chu kỳ tháng/năm; số ngày nhắc và timezone riêng.
3. **Thông báo:** gửi theo `reminderDays` qua in-app, email và push; thời điểm là 00:00 theo timezone tài khoản. Với `reminderDays=0`, gửi vào ngày trước để bảo đảm thông báo đến trước due datetime 00:00.
4. **Bảo hành tài sản:** CRUD, trang chi tiết riêng, xóa có xác nhận, khôi phục trong 7 ngày và giữ lịch sử lâu dài; ngày mua, ngày hết hạn và giờ cụ thể; giờ bỏ trống mặc định 00:00; timezone theo quy tắc như subscription.
5. **Chi phí và hạn mức:** quy đổi về currency mặc định tài khoản; lưu tỷ giá cùng thời điểm cập nhật và dùng tỷ giá lưu cuối cùng nếu API không khả dụng; có một hạn mức tháng và ghi nhận chi tiêu một lần. Tính hạn mức gồm subscription ACTIVE và các khoản chi tiêu một lần.
6. **Dashboard và Upcoming:** có section riêng “đến hạn hôm nay”; Dashboard xem trước tối đa 3 mục, sắp ngày/giờ rồi giá giảm dần, có nút xem tất cả; cảnh báo trước khi lưu nếu khoản mới chạm hạn mức và sau khi lưu báo số tiền vượt.
7. **Tìm kiếm và lọc:** search theo tên; filter theo tên, khoảng giá, khoảng ngày đến hạn và khoảng ngày bắt đầu.
8. **Trải nghiệm responsive:** desktop ưu tiên; tablet được hỗ trợ nhưng có thể triển khai sau; điện thoại dùng bottom navigation; bảng rộng chuyển thành thẻ/danh sách trên màn hình hẹp.

### Ngoài phạm vi MVP

Theo quyết định hiện tại: ứng dụng native iOS/Android, dịch vụ NestJS tách riêng, tích hợp ngân hàng/thanh toán, tự hủy dịch vụ, AI/OCR, tải tệp/chứng từ, cộng tác/household workspace, kế toán/hóa đơn/thuế. Thông báo và quy đổi tiền tệ không còn bị loại khỏi phạm vi; người dùng yêu cầu các năng lực này nhưng chi tiết vận hành còn mở.

## Yêu cầu nghiệp vụ chính

**Nguồn — `docs/01-product-requirements.md`, `docs/06-data-model.md`, `docs/07-api-contract.md`:**

- Mỗi đăng ký và bảo hành thuộc một người dùng đã xác thực; mọi truy vấn riêng tư phải giới hạn theo người dùng đó.
- Chỉ đăng ký `ACTIVE` góp vào chi phí định kỳ và danh sách gia hạn sắp đến; `PAUSED` và `CANCELLED` bị loại khỏi các phép tính/danh sách này. Người dùng cập nhật nhãn trạng thái và hệ thống ghi thời điểm cập nhật.
- Chu kỳ đăng ký hỗ trợ `MONTHLY` và `YEARLY`; trạng thái hỗ trợ `ACTIVE`, `PAUSED`, `CANCELLED`.
- Chi phí năm được quy đổi thành tương đương tháng bằng cách chia 12. Chi phí được quy đổi về tiền tệ mặc định tài khoản bằng [exchange-api](https://github.com/fawazahmed0/exchange-api); lưu tỷ giá và thời điểm cập nhật. API công bố dữ liệu cập nhật hàng ngày và endpoint JSON theo base currency. Khi nguồn không khả dụng, dùng tỷ giá đã lưu gần nhất. Giao diện hiển thị tiền gốc, tỷ giá và thời điểm.
- Có một hạn mức chi tiêu tháng theo currency mặc định tài khoản. Tính gồm subscription ACTIVE và khoản chi tiêu một lần. Nếu user đổi currency mặc định, tự quy đổi hạn mức đã lưu.
- Khi thêm khoản chi mới mà tổng chạm hạn mức, cảnh báo trước khi lưu nhưng cho phép lưu; sau khi lưu, hiển thị số tiền vượt hạn mức.
- Số tiền đăng ký lớn hơn 0; dữ liệu tiền được lưu dạng số nguyên đơn vị nhỏ nhất, API dùng chuỗi thập phân và kiểm tra số chữ số lẻ theo tiền tệ.
- Thời gian nhắc mặc định 7 ngày, cho phép từ 0 đến 90 ngày; mốc 90 ngày được tính bao gồm. Gửi thông báo vào 00:00 theo timezone tài khoản, `reminderDays` ngày trước due date; với giá trị 0, đảm bảo thông báo đến trước mốc due datetime.
- Khi gia hạn sớm, lấy ngày đến hạn hiện tại làm mốc; khi đã quá hạn, lấy `renewedAt` làm mốc. Cộng một tháng/năm theo lịch và chặn ngày cuối tháng vào ngày cuối hợp lệ. Chỉ gia hạn đăng ký ACTIVE; không lưu lịch sử giao dịch gia hạn.
- Subscription và warranty dùng ngày + giờ cụ thể; giờ bỏ trống mặc định là 00:00. User có timezone tài khoản và timezone riêng cho subscription/warranty; dùng timezone bản ghi khi kiểm tra đến hạn, nếu không đặt thì dùng timezone tài khoản. Mặc định là `Asia/Ho_Chi_Minh`. Notification gửi lúc 00:00 theo timezone tài khoản; với ngày đến hạn lúc 00:00 và `reminderDays=0`, gửi vào đầu ngày trước đó.
- Trạng thái bảo hành được suy ra từ ngày: đã hết hạn, hết hạn hôm nay, sắp hết trong 30 ngày hoặc còn bảo hành; không lưu như trạng thái chỉnh sửa được.
- Ngày kết thúc bảo hành không được trước ngày mua. Giá mua là tùy chọn; nếu có giá thì tiền tệ là bắt buộc.
- Ngày quá khứ được chấp nhận; ngày mua/ngày bắt đầu không được ở tương lai. Ngày đến hạn tiếp theo có thể ở tương lai.
- Warranty hết hạn mang trạng thái `EXPIRED`. Cả subscription và warranty có lifecycle `DELETED`; khôi phục trong 7 ngày, sau đó vẫn giữ hồ sơ/lịch sử và không xóa vĩnh viễn.
- Lịch sử ghi tất cả thay đổi: giá trị cũ/mới, người sửa, thời điểm đổi trạng thái, gia hạn, xóa và khôi phục. Hồ sơ không bị xóa vĩnh viễn; chỉ khôi phục trong 7 ngày đầu.
- Giới hạn độ dài thường khoảng 30–50 ký tự; cần chốt số cụ thể cho từng trường.
- Search theo tên; filter theo tên, khoảng giá, khoảng ngày đến hạn và ngày bắt đầu. Dashboard cùng thời điểm xếp giá giảm dần.
- Các tính năng mới được xác nhận trong vòng review này có mức ưu tiên P1 theo thời gian triển khai.

## Trải nghiệm người dùng được định hướng

**Nguồn và quyết định chủ sản phẩm:** giao diện cá nhân, gọn, rõ thứ bậc thông tin; tránh vẻ dày đặc kiểu hệ thống quản trị doanh nghiệp. Phone dùng bottom navigation; desktop được ưu tiên, tablet có thể trì hoãn. Dashboard hiển thị riêng mục đến hạn hôm nay và tối đa 3 mục preview, sắp theo thời gian rồi giá giảm dần. Thêm khoản chạm hạn mức sẽ có cảnh báo trước khi lưu và báo số vượt sau khi lưu. Form có nhãn rõ, báo lỗi gần trường, loading/empty/error/success state; xác nhận xóa hiển thị thông tin nhận diện. Màu/font hiện tại là baseline. Accessibility kết hợp tiêu chí định tính và định lượng theo chuẩn/skill.

Các tài liệu đề xuất các mốc kiểm tra 360×800, 390×844, 768×1024, 1024×768 và 1440×900. Bộ màu, font và bố cục hiện tại là baseline đề xuất; tài liệu prototype nói cần review trước khi chốt.

## Ràng buộc và giả định đã ghi trong nguồn

- **Ràng buộc MVP:** web responsive qua trình duyệt; một ứng dụng Nuxt/Nitro; SQLite + Drizzle; một instance ứng dụng với tệp dữ liệu bền vững; không xuất bản dạng static site.
- **Quyết định công nghệ:** Nuxt 4.6+, Node.js 22 LTS+, Nuxt UI v4/Tailwind CSS v4 là hướng prototype; việc dùng Nuxt UI trong production còn qua cổng chấp nhận prototype. Các phiên bản cần xác nhận khi triển khai.
- **Múi giờ/ngôn ngữ:** timezone có thể đặt ở cấp tài khoản và subscription; mặc định ban đầu `Asia/Ho_Chi_Minh`. Nội dung ban đầu ưu tiên tiếng Việt; cấu trúc chuỗi nên hỗ trợ bản địa hóa sau này.
- **Giới hạn tải:** SQLite được chọn cho workload cá nhân, ít ghi và single-instance; tài liệu không coi đây là lựa chọn cho hệ thống ghi nhiều hoặc chạy nhiều instance.
- **Kế hoạch:** MVP dự kiến trong bảy ngày tập trung, được nêu là lịch học tăng tốc và có thể kéo dài nếu độ phức tạp thực tế yêu cầu.
- **Giả định còn lại từ nguồn:** chỉ hỗ trợ chu kỳ tháng/năm. Các tài liệu gốc cần đồng bộ về notification, FX, budget, auth recovery, datetime/timezone, lưu trữ/xóa, search/filter và tablet.

## Chỉ số thành công được tài liệu đề xuất

Theo `docs/00-project-charter.md`, `docs/08-test-plan-and-acceptance.md` và quyết định review: đăng ký/đăng nhập thành công; CRUD, khôi phục và lịch sử đăng ký/bảo hành; phép tính ngày/tiền chính xác ở các ranh giới; dashboard khớp dữ liệu, quy đổi theo currency tài khoản và cảnh báo đúng hạn mức; không truy cập chéo tài khoản; luồng chính hoạt động ở các kích cỡ màn hình mục tiêu; production build thành công; SQLite tồn tại qua lần khởi động lại và có hướng dẫn backup/restore.

Tài liệu chưa đặt mục tiêu định lượng về thời gian hoàn thành tác vụ, tỷ lệ duy trì, số người dùng, độ chính xác được đo theo tập dữ liệu hay chỉ tiêu vận hành.

## Tài liệu nguồn đã rà soát

`docs/INDEX.md` và toàn bộ tài liệu được liệt kê tại đó: `00` đến `12` (Project Charter, Product Requirements, Scope and Roadmap, User Flows, UX/UI Responsive, Technical Architecture, Data Model, API Contract, Test Plan and Acceptance, AI Agent Working Agreement, Seven-day Plan, Technology Decision, UI Prototype Plan).
