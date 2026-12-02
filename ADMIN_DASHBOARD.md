# Admin dashboard

Trang `/admin` dùng Expo React Native hiện có, không thêm thư viện giao diện hoặc biểu đồ. Menu cố định khi viewport từ 1.100px; màn hình nhỏ dùng menu trượt. Thẻ chỉ số và bảng đặt tour thích ứng theo `useWindowDimensions`, thay phép tính chiều rộng cố định lúc import trước đây.

## Nội dung

- Bộ lọc 30 ngày / 90 ngày / tất cả dựa trên thời điểm tạo đơn, tính đến thời điểm API xử lý.
- Tiền đã thanh toán: tổng `totalPrice` khi `paymentStatus=paid` và `status!=cancelled`.
- Giá trị đặt tour: tổng giá trị đơn chưa hủy, gồm đơn chưa thanh toán; không phải doanh thu ghi nhận kế toán.
- Lượt khách: tổng số người trên đơn chưa hủy.
- Biểu đồ hiển thị 6 tháng gần nhất theo múi giờ Việt Nam, giao với bộ lọc đã chọn. Chọn tháng để xem số tiền. Chưa có trường ngày thu tiền nên không coi đây là dòng tiền theo ngày thanh toán.
- Đơn gần đây: 5 đơn mới nhất trong thời gian chọn; tìm kiếm chỉ áp dụng cho danh sách này. Bấm đơn mở chi tiết ở trang quản lý.
- Tour phổ biến: số đơn chưa hủy trong thời gian chọn.
- Hàng đợi xác nhận và đơn sắp khởi hành: toàn hệ thống, độc lập bộ lọc; phạm vi có ghi trên giao diện.
- Tổng số tài khoản, tour, khách sạn, dịch vụ và đánh giá là số toàn hệ thống.

API mới: `GET /v1/admin/dashboard?period=30|90|all`. Yêu cầu JWT có cả quyền `getUsers` và `manageBookings` (vai trò admin). Dữ liệu tổng hợp trong MongoDB, không tải 1.000 booking và 100 review về thiết bị để cộng như trước. Không đổi schema hay dữ liệu hiện tại.

## Thiết kế

Nền sáng, navy cho điều hướng, teal cho tác vụ/chỉ số chính; màu trạng thái đi cùng chữ. Icon thống nhất Ionicons. Số liệu dùng tabular numbers. Có loading skeleton, lỗi và nút thử lại, trạng thái rỗng, làm mới, xác nhận đăng xuất. Các đường dẫn tới màn hình quản lý hiện có được giữ; đợt này thiết kế lại trang tổng quan, không thay toàn bộ màn hình CRUD.

Tham khảo cách tổ chức chỉ số, bộ lọc và thời điểm cập nhật của [Perk Travel reporting](https://support.perk.com/hc/en-us/articles/26987524275100-Explore-travel-reporting); nội dung và công thức được điều chỉnh theo mô hình dữ liệu Travel Mobile.

## Chạy và kiểm tra

```powershell
cd D:\Travel\Travell-App\traveling-app-react-native-backend
docker compose -f docker-compose.yml -f docker-compose.dev.yml restart node-app
npm test -- --runTestsByPath tests/integration/dashboard.test.js

cd ..\travelling-app-react-native-frontend
npx tsc --noEmit
npm run web
```

Các kiểm thử tích hợp dùng cơ sở dữ liệu có hậu tố `-test` theo thiết lập dự án: quyền truy cập, validation, công thức tiền/khách, bộ lọc, thời gian tương lai và tham chiếu đã xóa.
