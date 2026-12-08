# Lumina LMS — Bài tập lớn cuối kỳ Lập trình Web nâng cao

Lumina LMS quản lý quá trình từ biên soạn khóa học đến cấp chứng chỉ. Giảng viên tạo nội dung và bài kiểm tra, quản trị viên duyệt khóa học, học viên ghi danh, học và xem kết quả. Repository này chứa giao diện Next.js; dữ liệu và phân quyền do các dịch vụ NestJS phía sau API Gateway xử lý.

| Thành phần                  | Đường dẫn                                                           |
| --------------------------- | ------------------------------------------------------------------- |
| Mã nguồn giao diện          | [maibui7879/lms-fe](https://github.com/maibui7879/lms-fe)           |
| Mã nguồn API và script seed | [maibui7879/lms-backend](https://github.com/maibui7879/lms-backend) |
| Cấu hình frontend           | [.env.example](./.env.example)                                      |

## 1. Cài đặt và chạy

Cần Git, Node.js 24, npm và một API Gateway đang hoạt động. Với backend đã triển khai, chỉ cần chạy frontend. Các lệnh dưới đây dùng PowerShell:

```powershell
git clone https://github.com/maibui7879/lms-fe.git
cd lms-fe
npm ci
Copy-Item .env.example .env.local
```

Trong `.env.local`, đặt `NEXT_PUBLIC_APP_URL=http://localhost:5173`. Đặt cả `API_GATEWAY_URL` và `NEXT_PUBLIC_API_URL` thành **cùng địa chỉ gốc của Gateway**, không thêm `/api/v1` hoặc `/docs`. Nếu chạy backend trên máy, dùng `http://localhost:3000`. Nếu dùng backend từ xa, giữ hoặc thay địa chỉ trong file mẫu bằng Gateway của bản demo. Khởi động lại frontend sau khi đổi cấu hình.

```powershell
npm run dev
```

Mở [ứng dụng trên máy](http://localhost:5173). Để chạy bản build, dừng dev server, chạy `npm run build` rồi `npm run start`. Trên Linux/macOS, thay `Copy-Item` bằng `cp`. Tính năng tải ảnh/video cần cấu hình Cloudinary phía server theo file mẫu.

## 2. Tạo dữ liệu mẫu (seed)

Bỏ qua bước này nếu dùng môi trường demo đã có dữ liệu. Seed chạy trong **repository backend**, không chạy trong frontend. Dùng cơ sở dữ liệu demo riêng; cấu hình kết nối theo [Identity Service](https://github.com/maibui7879/lms-backend/tree/main/services/identity-service) và [Course Service](https://github.com/maibui7879/lms-backend/tree/main/services/course-service) trước khi chạy.

```powershell
git clone https://github.com/maibui7879/lms-backend.git
cd lms-backend
npm ci
npm run build
$env:NODE_ENV = 'development'
npm run migration:run -w @lms/identity-service
npm run migration:run -w @lms/course-service
npm run seed:admin -w @lms/identity-service
npm run seed:course -w @lms/course-service
```

[Seed quản trị viên](https://github.com/maibui7879/lms-backend/blob/main/services/identity-service/src/database/seeds/admin.seed.ts) tạo tài khoản quản trị. [Seed khóa học](https://github.com/maibui7879/lms-backend/blob/main/services/course-service/src/database/seeds/course.seed.ts) tạo một khóa **nháp** tên _Course development fixture_, không tạo tài khoản giảng viên tương ứng, quiz đã xuất bản hay lượt ghi danh. Vì vậy không dùng việc khóa nháp vắng mặt trong danh mục học viên để kết luận seed thất bại.

## 3. Tài khoản demo theo vai trò

Thông tin dưới đây phân biệt tài khoản do seed tạo và tài khoản cần chuẩn bị trên môi trường demo. Không dùng mật khẩu quản trị mẫu trên hệ thống công khai.

| Vai trò       | Đăng nhập / cách chuẩn bị                                                                                                                                                          | Chức năng để chấm                                                           |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Quản trị viên | Trên DB demo mới, seed mặc định: `maibui7879@gmail.com` / `12345678`.                                                                                                              | Duyệt yêu cầu giảng viên và khóa học.                                       |
| Giảng viên    | Đăng ký bằng email demo nhận được OTP, xác thực, gửi yêu cầu trở thành giảng viên và dùng tài khoản quản trị duyệt yêu cầu. Đăng nhập lại bằng chính email và mật khẩu đã đăng ký. | Tạo chương, bài đọc/video, câu hỏi và quiz; gửi khóa học đi duyệt.          |
| Học viên      | Đăng ký bằng một email demo khác, xác thực OTP và giữ vai trò học viên.                                                                                                            | Ghi danh khóa đã duyệt, học, làm quiz, xem lại đáp án và yêu cầu chứng chỉ. |

## 4. Chiến lược render và cache

Các trang được build bằng Next.js App Router. Có thể kiểm tra kết quả production bằng `npm run build`; ký hiệu trong bảng route của Next.js phân biệt trang static (`○`), Partial Prerender (`◐`) và dynamic (`ƒ`).

| Route                                                                                         | Kết quả build           | Dữ liệu / hành vi                                                                                                                     |
| --------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `/`, `/login`, `/register`, `/forgot-password`, `/verify-otp`, `/auth/restore`, `/robots.txt` | Static (`○`)            | HTML được prerender khi build.                                                                                                        |
| `/courses`                                                                                    | Partial Prerender (`◐`) | HTML shell được prerender; phần cần `searchParams` được render và stream theo request. Danh sách và gợi ý khóa học dùng cache server. |
| `/courses/[courseId]`                                                                         | Partial Prerender (`◐`) | Route nhận `courseId` động; chi tiết và metadata dùng cache server, không có danh sách ID khóa học được generate tại build.           |
| `/dashboard/**`, `/certificates/verify/**`                                                    | Partial Prerender (`◐`) | Static shell kết hợp nội dung server phụ thuộc dữ liệu/request.                                                                       |
| `/api/**`, `/sitemap.xml`                                                                     | Dynamic (`ƒ`)           | Xử lý trên server theo request.                                                                                                       |

`loadPublicCourses` và `loadPublicCourse` trong [`src/features/courses/public-catalog.server.ts`](./src/features/courses/public-catalog.server.ts) dùng `"use cache"` với `revalidate: 300` và `expire: 3600`: dữ liệu có thể được làm mới sau 300 giây và hết hạn tối đa sau 3600 giây. Đây là cache/revalidation ở cấp dữ liệu; không đồng nghĩa toàn bộ route `/courses` được build thành một trang static hoàn chỉnh hoặc được đánh dấu ISR cấp route.

Đã xác nhận bằng `npm run build`: Next.js 16.4.6 đánh dấu `/courses` và `/courses/[courseId]` là `◐`, đồng thời tạo `.next/server/app/courses.html`. Vì vậy danh mục có prerender theo chế độ Partial Prerender, nhưng không phải full-static (`○`). Nếu tiêu chí chấm yêu cầu toàn bộ HTML danh mục hoặc trang chi tiết được tạo sẵn ở build time / ISR cấp route, kết quả hiện tại chưa chứng minh đáp ứng tiêu chí nghiêm ngặt đó; build hiện chứng minh static shell kết hợp server-streaming và cache dữ liệu 300 giây.
