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

```powershell
cd traveling-app-react-native-backend
npm test
npm run lint
```

Frontend dùng Expo/TypeScript; chạy `npx tsc --noEmit` sau khi cài dependencies để kiểm tra kiểu.

## Cấu hình production

Không commit `.env`. Trước khi triển khai, thay `JWT_SECRET`, cấu hình SMTP nếu cần gửi email, đặt `EXPO_PUBLIC_API_URL` trỏ đến API HTTPS và dùng MongoDB có xác thực.
