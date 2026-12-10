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

Trong `.env.local`, đặt `NEXT_PUBLIC_APP_URL=http://localhost:5173`. Trên production, đặt biến này thành địa chỉ gốc chính thức của frontend để metadata, canonical URL và sitemap dùng đúng host. Đặt cả `API_GATEWAY_URL` và `NEXT_PUBLIC_API_URL` thành **cùng địa chỉ gốc của Gateway**, không thêm `/api/v1` hoặc `/docs`. Nếu chạy backend trên máy, dùng `http://localhost:3000`. Nếu dùng backend từ xa, giữ hoặc thay địa chỉ trong file mẫu bằng Gateway của bản demo. Khởi động lại frontend sau khi đổi cấu hình.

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

## 3. Tài khoản để chạy demo

Backend hiện có script `seed:admin` để tạo tài khoản quản trị; chưa có script `seed:demo` tạo sẵn đủ ba vai trò. Sau khi cấu hình kết nối và chạy migration cho Identity Service, chạy lệnh sau trong repository backend:

```powershell
npm run seed:admin -w @lms/identity-service
```

Nếu không đặt `ADMIN_EMAIL` và `ADMIN_PASSWORD`, script sử dụng thông tin mặc định sau khi tạo tài khoản mới:

| Vai trò | Email mặc định     | Mật khẩu mặc định | Luồng demo                                                      |
| ------- | ------------------ | ----------------- | --------------------------------------------------------------- |
| Admin   | `admin@lms.edu.vn` | `Admin@123456`    | Duyệt khóa học, xét duyệt đơn giảng viên và quản lý người dùng. |

Đây là giá trị mặc định trong [script tạo Admin](https://github.com/maibui7879/lms-backend/blob/main/services/identity-service/src/database/seeds/admin.seed.ts), không phải xác nhận tài khoản đang tồn tại hoặc dùng mật khẩu này trên bản triển khai. Có thể đặt `ADMIN_EMAIL`, `ADMIN_PASSWORD` và `ADMIN_DISPLAY_NAME` trước khi chạy script để chọn thông tin khác. Nếu tài khoản đã tồn tại, chạy lại script không đặt lại mật khẩu.

Để chuẩn bị đủ vai trò cho demo:

1. Đăng nhập bằng tài khoản Admin đã tạo.
2. Đăng ký và xác thực email cho hai tài khoản riêng; tài khoản đăng ký mới có vai trò STUDENT. Dùng địa chỉ email nhận được thư để hoàn thành bước xác thực.
3. Giữ một tài khoản làm học viên. Với tài khoản còn lại, gửi đơn đăng ký giảng viên để Admin duyệt hoặc để Admin đổi vai trò sang INSTRUCTOR.
4. Dùng giảng viên tạo khóa học và quiz, Admin duyệt khóa học, sau đó dùng học viên ghi danh, học và làm quiz.

Các địa chỉ `admin@demo.example`, `instructor@demo.example` và `student@demo.example` trong hướng dẫn cũ chỉ là ví dụ, không phải danh sách tài khoản demo đã được tạo. Tài khoản dùng để chấm/demo cần được ghi lại theo dữ liệu thực tế của môi trường chạy.

## 4. Chiến lược render và cache

Ứng dụng sử dụng Next.js App Router với `cacheComponents: true`. Bảng dưới đây mô tả cách triển khai trong mã nguồn hiện tại; kết quả phân loại route của bản production cần được kiểm tra lại bằng `npm run build` sau khi thay đổi code.

| Trang                                           | Chiến lược render                                              | Dữ liệu và hành vi                                                                                                                                                                                                                                                       |
| ----------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/`                                             | Chuyển hướng                                                   | Trang gốc chuyển người dùng sang `/login`, không hiển thị một trang chủ nội dung riêng.                                                                                                                                                                                  |
| `/courses` (danh mục)                           | Prerender nội dung mặc định + làm mới cache + tương tác client | Danh mục và gợi ý mặc định được cache trên server bằng `use cache` và `cacheLife`. Client xử lý tìm kiếm, lọc và phân trang.                                                                                                                                             |
| `/courses/[courseId]` (chi tiết khóa học)       | SSG + ISR                                                      | `generateStaticParams` lấy danh sách ID khóa học đã xuất bản để prerender khi build. Nội dung chi tiết được cache bằng `use cache` và `cacheLife`; metadata được tạo từ dữ liệu khóa học.                                                                                |
| `/login`, `/register`                           | Khung tĩnh + form tương tác client                             | Khung trang có thể tạo sẵn; client xử lý nhập liệu và gửi form. Riêng đăng nhập còn đọc tham số URL và kiểm tra trạng thái phiên phía client.                                                                                                                            |
| `/dashboard/become-teacher`                     | PPR + CSR                                                      | Layout kiểm tra phiên trên server; client tải hồ sơ, trạng thái đơn và xử lý gửi đơn đăng ký giảng viên.                                                                                                                                                                 |
| `/dashboard/courses/[courseId]/learn`           | PPR + tương tác client                                         | Server kiểm tra phiên, lấy dữ liệu tiến độ, giáo trình và quyền truy cập nội dung theo ghi danh. Client điều khiển trình học và các tương tác học tập.                                                                                                                   |
| Quiz trong trình học                            | CSR trong trang học                                            | Client xử lý chọn đáp án, đếm ngược, lưu nháp tại trình duyệt và đồng bộ bài làm với server. Các yêu cầu API mặc định không dùng cache của `fetch`.                                                                                                                      |
| `/dashboard` (tổng quan)                        | PPR + dữ liệu server + truy vấn client                         | Server tải tổng quan theo người đăng nhập. Một số khu vực, như gợi ý học tập, truy vấn phía client; thao tác làm mới tổng quan gọi `router.refresh()` để server tải lại dữ liệu.                                                                                         |
| `/dashboard/progress` (tiến độ)                 | PPR + dữ liệu ban đầu từ server + truy vấn client              | Server kiểm tra phiên và tải tiến độ ban đầu. Client dùng React Query để quản lý dữ liệu, tải chi tiết và làm mới khi người dùng yêu cầu.                                                                                                                                |
| `/certificates/verify/[code]`                   | PPR + tra cứu động trên server                                 | Khung chờ được prerender; server tra cứu mã theo từng yêu cầu. API không cache mặc định để lấy trạng thái chứng chỉ tại thời điểm kiểm tra.                                                                                                                              |
| `/dashboard/instructor/*`, `/dashboard/admin/*` | PPR + server/client tùy trang                                  | Layout chung kiểm tra đăng nhập trên server. Các trang instructor và một số trang admin kiểm tra thêm vai trò trước khi tải nội dung; các trang admin khác tải dữ liệu phía client. Kiểm tra đăng nhập ở layout chung chưa đồng nghĩa với kiểm tra vai trò ở từng trang. |
| `/api/**`, `/sitemap.xml`                       | Xử lý động trên server                                         | Xử lý yêu cầu hoặc tạo phản hồi trên server theo request.                                                                                                                                                                                                                |

SSG là tạo sẵn trang khi build; ISR là làm mới nội dung đã lưu theo chính sách cache; PPR (Partial Prerender) là tạo sẵn một phần trang và xử lý phần động khi có yêu cầu; CSR là xử lý giao diện phía trình duyệt. Một trang có thể kết hợp nhiều cách này. Client Component vẫn có thể được server tạo HTML ban đầu; dùng `use client` không có nghĩa toàn bộ trang chỉ render trong trình duyệt.

[`loadPublicCourses` và `loadPublicCourse`](./src/features/courses/public-catalog.server.ts), [danh mục mặc định](./src/components/courses/public-course-catalog.tsx) và [nội dung chi tiết khóa học](<./src/app/(public)/courses/[courseId]/page.tsx>) dùng `use cache` với `cacheLife({ revalidate: 300, expire: 3600 })`. Mốc 300 giây cho phép làm mới cache nền khi có truy cập; mốc 3.600 giây là ngưỡng hết hạn phía server, sau đó yêu cầu tiếp theo cần chờ dữ liệu mới. Đây không phải lịch tự động cập nhật toàn bộ trang sau mỗi 5 phút. Trang chi tiết đã có `generateStaticParams` để cung cấp ID lúc build, khác với phiên bản chỉ cache dữ liệu theo ID động trước đây.

Để kiểm tra bản production, chạy `npm run build` khi API Gateway và Course Service có thể truy cập được: bước tạo danh sách ID và prerender danh mục cần đọc API khóa học. Đọc bảng route do lần build hiện tại tạo ra để xác nhận phần nào được tạo sẵn và phần nào xử lý theo request. Không dùng kết quả build của phiên bản code cũ để kết luận cho phiên bản hiện tại.
