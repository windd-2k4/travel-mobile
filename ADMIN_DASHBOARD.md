# Admin dashboard

Trang `/admin` dùng Expo React Native hiện có, không thêm thư viện giao diện hoặc biểu đồ. Mobile có giao diện riêng trong `MobileAdminDashboard.tsx`: header gọn, hàng đợi xử lý ưu tiên, thẻ tiền thanh toán, chỉ số ngắn gọn, thao tác nhanh, danh sách đơn dạng thẻ và thanh điều hướng dưới với mục quản lý mở dạng bottom sheet. Biểu đồ nằm trong phần mở rộng. Nội dung cuộn độc lập với header và thanh điều hướng, có safe area và kéo để làm mới.

Native luôn dùng bố cục mobile. Trên web, viewport rộng dưới 1.000px **hoặc cạnh ngắn dưới 600px** dùng bố cục mobile, để điện thoại xoay ngang không bị nhận thành desktop. Landscape thu gọn header/thanh điều hướng và xếp tiền thanh toán với chỉ số cạnh nhau. Bản desktop giữ menu cạnh trái khi có đủ không gian. Dùng `useWindowDimensions` để phản hồi ngay khi xoay máy.

## Nội dung

- Bộ lọc 30 ngày / 90 ngày / tất cả dựa trên thời điểm tạo đơn, tính đến thời điểm API xử lý.
- Tiền đã thanh toán: tổng `totalPrice` khi `paymentStatus=paid` và `status!=cancelled`.
- Giá trị đặt tour: tổng giá trị đơn chưa hủy, gồm đơn chưa thanh toán; không phải doanh thu ghi nhận kế toán.
- Lượt khách: tổng số người trên đơn chưa hủy.
- Biểu đồ hiển thị 6 tháng gần nhất theo múi giờ Việt Nam, giao với bộ lọc đã chọn. Desktop chọn tháng để xem số tiền; mobile mở mục “Hiệu quả kinh doanh”, xem từng tháng bằng thanh ngang và số tiền dễ đọc. Chưa có trường ngày thu tiền nên không coi đây là dòng tiền theo ngày thanh toán.
- Đơn gần đây: mobile hiện 3 đơn và nút xem tất cả; desktop hiện 5 đơn mới nhất trong thời gian chọn và tìm kiếm trong danh sách này. Bấm đơn mở chi tiết ở trang quản lý.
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

Kiểm tra bundle native (đầu ra nằm trong `.expo`, không commit):

```powershell
npx expo export --platform android --output-dir .expo/admin-mobile-check
npx expo export --platform ios --output-dir .expo/admin-ios-check
```

Giao diện mobile được kiểm tra qua giả lập viewport 375×667, 393×852 và chiều ngang trên Chrome. Kiểm tra bundle không thay thế kiểm thử trên thiết bị Android/iOS thật.

## Báo cáo thống kê `/admin/statistics`

Trang báo cáo dùng cùng `getDashboard` và API tổng hợp với dashboard, bao gồm kiểm tra tài khoản admin, hủy request cũ khi đổi bộ lọc/rời trang, loading, lỗi/thử lại, làm mới và trạng thái không có đơn/đánh giá. Không còn tải 1.000 bản ghi của từng loại về điện thoại để cộng.

Lưới chỉ số dùng các hàng flex hai cột, không lưu `Dimensions.get('window')` tại thời điểm import. Header và safe area phù hợp mobile; chiều ngang đặt khối tiền và chỉ số cạnh nhau. Dùng chung `MobileRevenueChart` với dashboard để hiển thị số tiền theo tháng.

Đã bỏ các nhãn tăng trưởng “+0 tuần này”: API danh sách hiện loại bỏ `createdAt` qua plugin toJSON, nên trước đây các phép lọc tuần đó không có dữ liệu hợp lệ. Chỉ số danh mục/điểm đánh giá ghi rõ là tổng hệ thống, không phụ thuộc bộ lọc thời gian. Tiền đã thanh toán và giá trị đặt tour là hai số riêng theo cùng định nghĩa ở trên.

Đối chiếu dữ liệu demo: 25.300.000đ đã thanh toán, 37.750.000đ giá trị đặt tour, 3 đơn và 5 lượt khách. Kiểm tra trực tiếp bộ lọc, lưới hai cột và xu hướng trên viewport 375×667, 393×852, 852×393.
