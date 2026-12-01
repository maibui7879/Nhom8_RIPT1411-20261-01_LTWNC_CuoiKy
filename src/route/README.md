# Quản lý route

Next.js tạo URL từ `src/app/`. Thư mục này gom cấu hình để sidebar, tiêu đề và kiểm tra quyền dùng cùng dữ liệu.

- [paths.ts](./paths.ts): URL dùng chung và hàm tạo đường dẫn khóa học.
- [dashboard.ts](./dashboard.ts): title, icon, menu theo role và quyền truy cập.
- [index.ts](./index.ts): export chung; chỉ cần URL thì import `@/route/paths`.

## Luồng truy cập

- `/` luôn chuyển đến `/login`. Route đăng nhập hiện để trống; thành viên Identity triển khai UI.
- Không có landing page hoặc trang Explore. Đường dẫn Explore cũ không còn màn hình và không hiện trong menu.
- Tất cả `/dashboard/*` yêu cầu đăng nhập, kể cả danh sách và chi tiết khóa học.
- Proxy chuyển người thiếu access cookie đến login hoặc khôi phục phiên khi còn refresh cookie, kèm `next` để quay lại trang đang mở.
- Layout dashboard và Course tái sử dụng `AuthenticatedMainLayout` để xác minh phiên ở server. Page riêng vẫn gọi `requireUser(href, route.roles)` trước khi lấy dữ liệu để kiểm tra quyền và giữ đúng URL quay lại. Backend kiểm tra quyền trên dữ liệu.
- AuthProvider giữ thông tin user ở client, không thay thế guard server. Không có sidebar cho khách.
- Dashboard học viên chứa danh sách khóa học; tìm kiếm/phân trang tại `/dashboard?search=...&page=...`.
- Backend vẫn có API public cho dữ liệu khóa học; điều đó không làm trang frontend thành công khai.
- Không tự ghi danh sau login/đăng ký/OTP. Học viên xác nhận ghi danh bằng nút trên trang khóa học.

## Thêm màn hình

Các trang thuộc module Course đặt trong `src/app/(course)/`, không đặt lẫn vào `(dashboard)`. Route group không xuất hiện trong URL:

```text
app/
├── (dashboard)/dashboard/          # Tổng quan và khung trang module khác
└── (course)/
    ├── loading.tsx / error.tsx / not-found.tsx
    └── (workspace)/
        ├── layout.tsx             # Layout chung có header/sidebar và kiểm tra phiên
        └── dashboard/
            ├── courses/
            │   ├── page.tsx       # /dashboard/courses
            │   └── [courseId]/page.tsx
            └── instructor/courses/
                ├── page.tsx       # Quản lý khóa học
                └── new/page.tsx   # Tạo khóa học
```

Editor nằm trong `(course)/(editor)/dashboard/instructor/courses/[courseId]/edit/page.tsx`, ngang hàng với `(workspace)`. Page kiểm tra phiên INSTRUCTOR và quyền sở hữu khóa học; không mang sidebar chính vào editor. Không tạo hai page ở hai nhóm khác nhau cho cùng URL.

## Soạn và gửi duyệt khóa học

- Tạo khóa học xong chuyển thẳng đến `/dashboard/instructor/courses/{courseId}/edit`.
- Category nhận nhiều danh mục. Form dùng component nhập nhiều mục: Enter/Thêm để thêm, nút xóa trên từng mục. Gửi mảng, tối đa 50 mục x 100 ký tự; xóa hết gửi category: []. Backend vẫn nhận dữ liệu chuỗi cũ và chuẩn hóa response thành mảng. Chưa có API danh mục độc lập để làm dropdown tìm kiếm/tạo danh mục.
- Editor gồm cây chương/bài/nội dung và form chỉnh sửa. Sửa thông tin, thêm/sửa/xóa chương/bài, video/bài đọc/tham chiếu quiz, đổi thứ tự bằng nút lên/xuống. Kéo thả chưa triển khai.
- Không nhập Quiz ID hoặc assessmentVersion thủ công. Với learning item QUIZ đã có, editor giữ nguyên tham chiếu, chỉ cho đổi tên hiển thị và required. Thêm quiz mới tạm khóa vì chưa tích hợp trình soạn Quiz và backend chưa có API liệt kê quiz để chọn. Khi tích hợp, truyền courseId/chapterId/lessonId của vị trí đang soạn cho module Quiz; dùng kết quả tạo để gắn tham chiếu vào Course trước khi publish Quiz. Quiz cuối chương dùng SECTION_END và endSectionQuiz riêng, không tạo learning item giả trong lesson.
- Sau mỗi mutation, tải lại Course và outline để dùng version mới. Xung đột hoặc mutation thành công nhưng refresh thất bại sẽ khóa thao tác ghi cho đến khi tải lại. Nội dung đang nhập được giữ khi mutation lỗi.
- Khi chuyển mục hoặc rời trang, cảnh báo nếu còn thay đổi hoặc upload chưa xong. Chương/bài còn nội dung con không được xóa; backend trả CONTENT_NOT_EMPTY.
- Gửi duyệt có màn kiểm tra, dùng expectedVersion mới nhất. Khóa IN_REVIEW chỉ xem. Khóa PUBLISHED có thể tạo bản sửa giáo trình (NORMAL, KEEP_ENROLLED_VERSION), sửa chương/bài/nội dung và gửi duyệt lại; học viên tiếp tục dùng bản đang xuất bản. Editor tự mở revision DRAFT/IN_REVIEW hiện có, hoặc bản REJECTED cùng baseContentVersion để sửa và gửi lại. Revision IN_REVIEW chỉ xem.
- Dữ liệu editor lấy course riêng theo ID và outline theo revision; mutation nội dung kèm revisionId, reorder/gửi duyệt dùng version của revision. Thông tin tổng quan của course PUBLISHED chỉ đọc vì backend chưa hỗ trợ lưu thông tin đó vào revision. Upload video kiểm tra quyền và trạng thái revision ở server.
- Trang học và chi tiết khóa học có quyền đọc outline hiển thị mục Cập nhật khóa học, lấy danh sách patch-notices có phân trang và cho đánh dấu đã đọc. Không suy ra trạng thái chưa đọc vì API danh sách chưa trả trạng thái đọc theo người dùng. Backend tạo notice khi duyệt revision nhưng hiện chỉ có thông báo phiên bản mới; muốn ghi rõ đã sửa gì cần bổ sung mô tả thay đổi vào revision, nhận qua API và dùng nội dung đó khi xuất bản notice. API changes hiện chỉ cho owner/admin đọc nên frontend không dùng để lấy chi tiết cho học viên.
- [course-authoring.server.ts](../services/course-authoring.server.ts) lấy khóa học qua GET /api/v1/instructor/courses/{id}, kiểm tra ownership; lấy outline revision qua GET /api/v1/course-revisions/{id}/outline.
- API đọc editor: `GET /api/course-authoring/{courseId}`. Upload ký/xác minh: `POST /api/courses/{courseId}/upload`. Cấu hình theo [Cloudinary README](../lib/cloudinary/README.md).

## Thông tin khóa học và trang học

- `/dashboard/courses/[courseId]`: tổng quan khóa học đã xuất bản, mục tiêu, kiến thức đầu vào, đối tượng và ghi danh. Chỉ hiện giáo trình khi API cho phép đọc; backend hiện yêu cầu ghi danh/ownership để đọc outline.
- `/dashboard/courses/[courseId]/learn?item=...`: đặt trong `(course)/(learning)`, không dùng sidebar dashboard. Page xác minh STUDENT và kiểm tra quyền qua API Learning trước khi trả nội dung.
- Trang học dùng tiến độ, quyền mở chương và vị trí học từ Learning. Chỉ đưa nội dung mục đang mở thuộc chương được phép truy cập xuống client. Thông tin điều hướng còn lại chỉ gồm ID, tên và loại nội dung.
- Nếu phiên bản outline khác phiên bản ghi danh, trang báo chưa đồng bộ thay vì dùng nhầm nội dung. Chưa có API frontend đọc đầy đủ nội dung snapshot cũ.
- Video dùng trình phát HTML5 và có liên kết mở URL gốc; URL từ nền tảng yêu cầu trình nhúng riêng có thể cần mở trực tiếp. Bài đọc hỗ trợ Markdown/HTML đã lọc bằng rehype-sanitize.
- Lưu vị trí bằng nút hoặc khi tạm dừng video; khôi phục checkpoint khi vào lại. Lưu vị trí dùng expectedRevision, hoàn thành dùng contentVersion từ Learning.
- Quiz hiện chỉ hiển thị trạng thái chưa tích hợp. Không tự đánh dấu quiz hoàn thành; chờ trình làm quiz của module Quiz và kết quả backend.

Thêm menu vào nhóm `STUDENT`, `INSTRUCTOR` hoặc `ADMIN` trong [dashboard.ts](./dashboard.ts). Sidebar và trang catch-all dùng cùng cấu hình role. Profile/notifications không hiện sidebar nhưng vẫn yêu cầu phiên.

Màn hình riêng tạo `page.tsx` trong `src/app/`; không chỉ dựa vào việc ẩn menu để bảo vệ trang.

```tsx
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";

await requireUser(paths.course(courseId));
```
