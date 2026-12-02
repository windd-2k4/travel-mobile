# Ảnh đại diện

Trong **Tài khoản**, chạm ảnh đại diện hoặc **Chỉnh sửa hồ sơ** → **Chọn ảnh** → xem trước → **Lưu**. Có thể đổi tên cùng lúc hoặc chọn **Xóa ảnh đại diện** để trở lại chữ cái đầu. **Hủy** và đóng bảng không thay đổi hồ sơ.

Ảnh hiển thị ở hồ sơ, trang chủ, tài khoản quản trị, danh sách người dùng và các đánh giá. Khi tải ảnh lỗi, ứng dụng hiển thị chữ cái đầu. Hai đường dẫn hồ sơ của Expo Router dùng chung bảng chỉnh sửa.

## Xử lý và lưu trữ

- Expo Image Picker chọn ảnh từ thư viện trên Android/iOS/web. Mobile hỗ trợ chỉnh vùng ảnh; web cắt vuông từ giữa ảnh. Ảnh gốc tối đa 20 MB được thu gọn thành JPEG 512 × 512 trước khi gửi.
- Backend nhận tối đa 5 MB, kiểm tra nội dung JPEG/PNG/WebP bằng Sharp, giới hạn 16 megapixel, tự xoay và mã hóa lại JPEG 512 × 512, loại bỏ EXIF. Không lưu tên file gốc.
- `PUT /v1/users/me/avatar`: multipart gồm `avatar` và `name` tùy chọn. `DELETE /v1/users/me/avatar`: JSON `name` tùy chọn. Cả hai yêu cầu access token; tài khoản chỉ thay đổi ảnh của chính mình, không nhận role hoặc ID tài khoản khác.
- MongoDB lưu trường `avatarUrl` tùy chọn, không cần migration hay seed lại. Đổi ảnh/xóa ảnh sẽ dọn file cũ do tính năng này tạo ra.
- File được phục vụ công khai tại `/uploads/avatars/<tên-ngẫu-nhiên>.jpg`, như các ảnh đại diện thông thường. URL dùng host API được cấu hình trong frontend, kể cả điện thoại qua LAN.
- Chạy trực tiếp: file nằm ở `traveling-app-react-native-backend/uploads/avatars`, hoặc `AVATAR_STORAGE_DIR` nếu cấu hình. Thư mục upload và `.env` không đưa vào Git/image Docker.
- Chạy Docker Compose: volume `avatar-data` lưu ảnh qua lần khởi động lại hoặc tạo lại container. Sao lưu cả MongoDB và volume ảnh; `docker compose down -v` xóa các volume, gồm cả dữ liệu và ảnh.

## Cài đặt / cập nhật

Dùng Node.js 22.13.1 trở lên. Khi chạy trực tiếp, chạy `npm ci` trong backend và frontend. Khởi động backend như bình thường, rồi tại frontend chạy `npm run web -- --clear` hoặc `npm start -- --clear` để mở Expo Go. Với bản native tự build, cần build lại để nhận module/config plugin mới.

Compose tách volume `api-dependencies` cho module Linux, tránh dùng module Sharp Windows bên trong container. Lần đầu áp dụng:

```powershell
cd D:\Travel\Travell-App\traveling-app-react-native-backend
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

Nếu volume dependencies đã tồn tại từ trước lần cập nhật package, làm mới riêng dependencies trong container (không xóa volume dữ liệu):

```powershell
docker compose -f docker-compose.yml -f docker-compose.dev.yml run --rm --no-deps node-app npm ci
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build --force-recreate node-app
```

## Kiểm tra

```powershell
cd D:\Travel\Travell-App\traveling-app-react-native-backend
npm test -- --runTestsByPath tests/integration/avatar.test.js tests/integration/user.test.js

cd ..\travelling-app-react-native-frontend
npx tsc --noEmit
```

Các test API dùng database test riêng và thư mục ảnh tạm: đăng nhập/quyền sở hữu, upload của user/admin, chuẩn hóa ảnh, lưu sau đăng nhập lại, thay/xóa file cũ, từ chối file giả hoặc quá giới hạn và chặn sửa role/ID. Jest 29 hỗ trợ module xử lý ảnh hiện tại.

Đã chạy toàn bộ backend: 11 bộ test, 136 test đạt; hai mock gửi email được cập nhật để trả về `messageId` đúng với kết quả Nodemailer.

Đã kiểm tra giao diện web ở 393 × 852: chọn ảnh, xem trước, hủy, lưu, tải lại trang, giữ ảnh sau khi restart backend và xóa ảnh thử để khôi phục hồ sơ. Đã xuất bundle Android/iOS; chưa kiểm thử trên điện thoại thật.
