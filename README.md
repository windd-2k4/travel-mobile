# Travel Mobile

Ứng dụng đặt tour du lịch gồm REST API Node.js/Express/MongoDB và ứng dụng mobile Expo React Native.

## Kiến trúc

- `traveling-app-react-native-backend/`: backend Express, xác thực JWT, MongoDB/Mongoose, Swagger tại `/v1/docs`.
- `travelling-app-react-native-frontend/`: mobile app Expo Router, TypeScript, SQLite cache và AsyncStorage.
- `docker-compose.yml` trong backend: chạy API cùng MongoDB.

## Yêu cầu

- Node.js 22+ và npm 10+ cho frontend.
- Node.js 12+ cho backend; Node.js 22 được khuyến nghị.
- MongoDB cục bộ hoặc Docker Desktop.

## Chạy backend bằng Docker

```powershell
cd traveling-app-react-native-backend
Copy-Item .env.example .env
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

API chạy tại `http://localhost:3000`; Swagger chạy tại `http://localhost:3000/v1/docs`.

## Chạy backend trực tiếp

```powershell
cd traveling-app-react-native-backend
npm ci
Copy-Item .env.example .env
npm run dev
```

Đảm bảo MongoDB đang chạy và `MONGODB_URL` trong `.env` trỏ đến MongoDB đó. Backend không dùng migration SQL; Mongoose tạo/cập nhật collection khi ứng dụng sử dụng model.

## Chạy mobile app

```powershell
cd travelling-app-react-native-frontend
npm install
Copy-Item .env.example .env
npm start
```

Chọn URL API phù hợp trong `.env`:

- Web hoặc iOS simulator: `http://localhost:3000/v1`
- Android emulator: `http://10.0.2.2:3000/v1`
- Điện thoại thật: `http://<IP-máy-tính-trong-LAN>:3000/v1`

Có thể dùng `start.ps1` trong thư mục frontend để khởi động Expo từ đúng thư mục dự án.

## Kiểm tra

Để chỉ tạo/cập nhật hai tài khoản demo, cấu hình `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_USER_EMAIL`, `SEED_USER_PASSWORD` trong `.env` backend rồi chạy `npm run seed:accounts` tại thư mục backend. Lệnh này giữ ID tài khoản demo cũ và dữ liệu booking/review/thông báo; chạy lại không nhân bản tài khoản. `npm run seed` cũng dùng cùng cấu hình. Không đưa email cá nhân hoặc mật khẩu thực vào mã nguồn/repository.

Trang admin tổng quan đã có bộ lọc thời gian, biểu đồ, bảng đặt tour và menu responsive. Xem [ADMIN_DASHBOARD.md](ADMIN_DASHBOARD.md) để biết định nghĩa chỉ số và cách kiểm tra API quản trị.

```powershell
cd traveling-app-react-native-backend
npm test
npm run lint
```

Frontend dùng Expo/TypeScript; chạy `npx tsc --noEmit` sau khi cài dependencies để kiểm tra kiểu.

Ảnh đại diện có thể chọn, xem trước, lưu và xóa trong hồ sơ. Xem [AVATARS.md](AVATARS.md) về cài đặt, lưu trữ Docker và kiểm thử.

## Cấu hình production

Không commit `.env`. Trước khi triển khai, thay `JWT_SECRET`, cấu hình SMTP nếu cần gửi email, đặt `EXPO_PUBLIC_API_URL` trỏ đến API HTTPS và dùng MongoDB có xác thực.

## Chatbot du lịch Tripi (Gemini)

Nút **Hỏi Tripi** xuất hiện ở góc dưới màn hình khách hàng, trên web và mobile. Khung chat hỗ trợ thu gọn/phóng to (web), câu hỏi gợi ý, gửi bằng Enter trên web (Shift+Enter để xuống dòng), thử gửi lại, chat mới và thẻ mở chi tiết tour. Lịch sử chỉ giữ trong bộ nhớ khi ứng dụng đang mở; không lưu hội thoại vào MongoDB.

Trong `traveling-app-react-native-backend/.env`, điền key lấy từ [Google AI Studio](https://aistudio.google.com/apikey):

```dotenv
GEMINI_API_KEY=your-key-here
GEMINI_MODEL=gemini-2.5-flash
CHAT_TIMEOUT_MS=25000
```

Không đặt key trong frontend hoặc biến `EXPO_PUBLIC_*`. Chỉ nhập key vào `.env` cục bộ, không commit. Có thể đổi `GEMINI_MODEL` theo model được tài khoản Gemini của bạn hỗ trợ.

Áp dụng cấu hình Docker (lệnh `restart` đơn thuần không nạp lại environment của Compose):

```powershell
cd D:\Travel\Travell-App\traveling-app-react-native-backend
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --force-recreate node-app
```

Nếu chạy backend trực tiếp, khởi động lại `npm run dev`. Frontend dùng `EXPO_PUBLIC_API_URL` sẵn có:

```powershell
cd D:\Travel\Travell-App\travelling-app-react-native-frontend
npm run web
```

Kiểm tra chế độ chatbot:

```powershell
Invoke-RestMethod http://localhost:3000/v1/chat/status
```

`mode: gemini` nghĩa là đã cấu hình key (chưa xác nhận key hợp lệ). Gửi tin nhắn tại `POST /v1/chat/messages` với `{ "message": "Tư vấn tour Đà Nẵng", "history": [] }` để kiểm tra thực tế: câu trả lời có `mode: gemini` mới xác nhận gọi Gemini thành công. Khi thiếu key hoặc nhà cung cấp lỗi/hết hạn mức, trả `mode: catalog` cùng thông báo rõ ràng và gợi ý từ dữ liệu tour, không giả làm câu trả lời AI.

Backend gửi nội dung chat cùng dữ liệu danh mục tour/khách sạn/dịch vụ công khai tới Gemini; không đọc booking, tài khoản hoặc thanh toán. Mỗi request đọc tối đa 200 tour mới nhất, đưa tối đa 30 tour phù hợp và 20 khách sạn/20 dịch vụ vào ngữ cảnh. Chế độ danh mục lọc theo điểm đến có trong dữ liệu và ngân sách/người, không thay thế tư vấn ngôn ngữ tự nhiên của Gemini. Với danh mục lớn hơn, cần bổ sung tìm kiếm hoặc truy xuất chuyên dụng.

API chat công khai cho khách chưa đăng nhập, giới hạn 20 tin nhắn/15 phút/IP, 2.000 ký tự/tin và 12 lượt lịch sử. Khi triển khai nhiều replica, cần dùng kho rate limit dùng chung; cấu hình proxy tin cậy theo hạ tầng nếu đặt sau reverse proxy. Chatbot chỉ tư vấn, không thực hiện đặt chỗ/thanh toán.

Kiểm tra riêng tính năng:

```powershell
cd traveling-app-react-native-backend
npm test -- --runTestsByPath tests/unit/services/chat.service.test.js
```

Tích hợp sử dụng [Gemini GenerateContent REST API](https://ai.google.dev/api/generate-content), có timeout và lọc ID tour trả về theo danh mục thật.
