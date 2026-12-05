# Công việc frontend Learning

Cập nhật ngày **05/12/2026**. Bản PDF gần nhất xuất ngày 03/12/2026.
Nhánh làm việc: `feat/learning/progress`.

**Phản hồi tìm kiếm/làm mới ngày 04/12/2026:** danh sách Khám phá khóa học
đã chuyển sang client workspace cho tìm kiếm, sắp xếp, phân trang và xóa lọc;
giữ Dashboard khi gọi API danh sách. Có trạng thái tải trong khối danh sách.
Nút Làm mới Dashboard có icon xoay, nhãn Đang làm mới và phản hồi đến khi
nhận bản dữ liệu server mới. TypeScript/lint/build đạt, API/HTML thật đã
kiểm tra; chưa xác nhận thao tác trong browser Codex vì công cụ không kết
nối. Bàn giao theo hai commit tìm kiếm và PRG-05 Làm mới trên nhánh
feat/learning/progress theo yêu cầu; chi tiết cuối file.

**PRG-05 - xử lý lại 504 ngày 04/12/2026:** API Learning trên server đã được
khôi phục phần đọc theo lô sau đợt deploy backend thiếu commit tối ưu. API
trực tiếp và qua BFF hiện trả 200, đúng 8 khóa của tài khoản thử; trang
Progress, Tổng quan và Khóa học của tôi render lại được. FE bổ sung bắt lỗi
cho route My Learning để có nút thử lại thay vì hiện runtime overlay.
Chi tiết, giới hạn và yêu cầu đưa commit backend vào main ở mục cuối file.

## Trạng thái hiện tại và phạm vi bàn giao

**Mốc đầu Dashboard đã bàn giao trước đây:** [b9f0743 - PRG-05 bổ sung đầu Dashboard bằng dữ liệu thật](https://github.com/maibui7879/lms-fe/commit/b9f074301ff998b1e39330ddd4da7eb6994f3fd3).
Trước đợt bàn giao 05/12, local và origin/feat/learning/progress cùng ở
096fdc1 (INS-03 chỉ lấy khóa đã duyệt). Nhánh vẫn giữ feat/learning/progress.
Phần cuối tài liệu ghi các cập nhật tiếp theo và phạm vi commit mới.

**Phân công hiện tại: đúng ba màn chính.** Tiến độ cá nhân là phần chi tiết
của Dashboard; xác minh QR thuộc nhóm Chứng chỉ. Trang Học bài chi tiết
không còn thuộc phần phụ trách, code Player giữ local để bàn giao riêng.

| Phần                                              | Đường dẫn FE                    | Nội dung đã triển khai                                                                       |
| ------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------- |
| Dashboard học viên - PRG-05/08                    | `/dashboard`                    | Tên học viên, tóm tắt thật, học bài gần nhất, thống kê, khóa đang học và kết quả gần đây.    |
| Tiến độ cá nhân thuộc Dashboard - PRG-02/03/05/08 | `/dashboard/progress`           | Lọc/chọn khóa, tiến độ bài/quiz/nội dung, trạng thái chương, học tiếp và liên kết chứng chỉ. |
| Báo cáo - INS-03/06/07/09                         | `/dashboard/instructor/reports` | Danh sách/chi tiết học viên, thống kê, kỹ năng yếu, phân tích quiz và xuất CSV nhiều trang.  |
| Nhận và xem chứng chỉ - CERT                      | `/dashboard/certificates`       | Cấp/xem chứng chỉ, bản thay thế, tên khóa, tải PDF thật và trạng thái.                       |
| Xác minh công khai thuộc Chứng chỉ - CERT-05      | `/certificates/verify`          | Nhập mã hoặc mở `/certificates/verify/{code}`, xem kết quả xác minh không cần đăng nhập.     |

### Cập nhật mới nhất đã bàn giao

- **PRG-05 - đầu Dashboard:** ngày theo múi giờ Việt Nam, displayName từ
  Identity, tổng khóa IN_PROGRESS/COMPLETED và bài bắt buộc đã xong từ API
  Learning. Không coi 100% bài là đủ điều kiện hoàn thành khóa. Nút học ngay
  ưu tiên khóa đã học gần nhất có nextStep; chỉ có khóa chưa học thì hiện
  Bắt đầu học, không có bước tiếp thì không hiện link giả. Tái sử dụng dữ
  liệu đang tải, không thêm request chỉ để lấy tên/tóm tắt. Bỏ lịch học và
  banner giảng viên trong phần đầu theo phạm vi dữ liệu/yêu cầu hiện tại.
- **PRG-02/03/05/08 - Tiến độ cá nhân:** đã thay màn giữ chỗ; có liên kết
  Xem tất cả tiến độ và Chi tiết tiến độ từ Dashboard. Lọc/search dùng dữ
  liệu đã tải và History API, không tải lại toàn trang. Chương tải riêng,
  cache theo tài khoản/ghi danh/phiên bản và hủy yêu cầu cũ khi đổi khóa.
- **CERT:** giao diện theo Figma, PDF cấp mới A4 dọc có watermark, tên khóa
  trong danh sách và trang xác minh HTML công khai. PDF đã cấp trước đó giữ
  nguyên. Trạng thái SUPERSEDED hiển thị đã thay thế theo contract; REVOKED
  không hợp lệ và bị từ chối tải PDF. Giới hạn ảnh QR cũ xem mục CERT-05.
- **INS:** đã kiểm tra danh sách 105 học viên, chi tiết, biểu đồ, CSV đủ
  dữ liệu và tên quiz đúng ID/assessmentVersion. Không bổ sung số liệu
  Figma mà API chưa cung cấp; chi tiết giới hạn trong các mục INS bên dưới.

### Kết quả kiểm thử gần nhất đã ghi nhận

| Đợt kiểm tra                                        | Kết quả                                                                            | Phạm vi và giới hạn                                                                                                                               |
| --------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bổ sung đầu Dashboard ngày 03/12                    | 29/29 test; 6 request API/HTML đều 200; TypeScript/lint/build đạt                  | Tên, số liệu và nextStep khớp Identity/Learning thật; header giảng viên giữ nguyên. Chưa rà ảnh mới trong Codex do công cụ browser không kết nối. |
| Rà bộ FE bàn giao ngày 03/12, trước khi thêm header | 209/209 test trong 30 file; 34/34 kiểm tra API/HTML; build đạt                     | Dashboard/Progress, Reports, CERT; CSV từ API đủ 105 học viên khác nhau, PDF tải về khớp bản đã cấp.                                              |
| Hiệu năng lọc Progress ngày 03/12                   | Không gọi lại Dashboard khi lọc; một lượt Chrome khoảng 416ms gồm thao tác công cụ | Giữ nguyên khung trang. Không phải benchmark p95; mở đầu vẫn phụ thuộc API, các lượt đã đo khoảng 4-8 giây.                                       |

Các con số trên thuộc các đợt khác nhau, **không cộng thành tổng test mới**.
Kết quả 43 ca API/41 ca CERT và các suite cũ ở dưới được giữ đúng thời điểm.
Chưa thực hiện kiểm thử tải nhiều người dùng hoặc xác nhận giao diện khớp
pixel đầy đủ ba màn sau mọi lần sửa. Ảnh đối chiếu mới có Dashboard và
Chứng chỉ; Báo cáo mới có frame Figma trong đợt chụp gần nhất.

### Cấu hình kết nối và các commit gần nhất

FE local dùng `http://localhost:5173`, backend đã deploy dùng
`https://savlivo.online`. Cấu hình ở `.env.local` gốc FE:

```env
NEXT_PUBLIC_API_URL=https://savlivo.online
API_GATEWAY_URL=https://savlivo.online
```

Không thêm `/docs` hoặc `/api/v1` vào hai biến. `/docs` là trang Swagger
để xem/thử API. Sau khi đổi địa chỉ phải khởi động lại FE hoặc build/deploy
lại. Browser gọi BFF của FE; token nằm trong cookie HttpOnly, không đưa vào
tài liệu hoặc biến NEXT_PUBLIC. Mọi file env, kể cả env mẫu, và file AI
agent đều không đưa vào các commit bàn giao theo yêu cầu.

| Commit FE | Nội dung đã push lên nhánh Learning                                          |
| --------- | ---------------------------------------------------------------------------- |
| `b9f0743` | PRG-05: bổ sung đầu Dashboard với tên, tóm tắt và nút học bằng dữ liệu thật. |
| `eb1e0da` | PRG-02/03/05/08: hoàn thiện Tiến độ cá nhân và lọc cục bộ.                   |
| `76e6154` | AUTH: dùng POST khi form chưa hydrate, tránh thông tin đăng nhập đi vào URL. |
| `eec6a43` | Ghi cấu hình backend savlivo.online và kết quả xác nhận.                     |

**Cách đọc phần còn lại:** các mục bên dưới giữ lịch sử triển khai theo
từng thời điểm, gồm cả trang học đã bỏ khỏi phạm vi. Những câu "chưa push",
"chưa triển khai" của đợt cũ không thay thế bản tổng hợp hiện tại ở trên.
Chi tiết file, API, ví dụ và bằng chứng nằm trong từng mục tương ứng.

## PRG-05 — Dashboard học viên

**Vị trí:** `src/features/learning/dashboard/`.
**Trang:** `/dashboard`, khi tài khoản có vai trò `STUDENT`.
**Thiết kế:** [Student Dashboard, frame 68-3](https://www.figma.com/design/YXRuMQQZ4iqVI1RioMs2bE/Untitled?node-id=68-3).
**Backend hiện tại:** Gateway `https://savlivo.online` đã deploy.

**Trạng thái hiện tại:** đã triển khai PRG-05 và xử lý lỗi 504 trên Learning
đang deploy ngày 02/12/2026. API và giao diện đã kiểm thử lại thành công.
Các ghi nhận 504 trong lượt cũ bên dưới được giữ làm lịch sử; xem mục cuối
file để tra kết quả sau sửa và giới hạn xác nhận. Code ba màn đã push trước
đợt này; bản sửa backend Dashboard mới chưa commit/push.

### Cấu trúc và tác dụng

```text
src/features/learning/dashboard/
  student-dashboard.tsx       # Ghép toàn bộ phần học viên, xử lý tải lỗi/rỗng
  dashboard-header.tsx        # Ngày, tên thật, tóm tắt và nút học gần nhất
  dashboard-header.test.tsx   # Kiểm thử header, số liệu và chọn khóa gần nhất
  dashboard.server.ts         # Lấy dữ liệu và xác định liên kết học tiếp
  dashboard.types.ts          # Kiểu dữ liệu hiển thị riêng của Dashboard
  dashboard.utils.ts          # Nhãn trạng thái, phần trăm, ngày và vị trí video
  dashboard-stats.tsx         # Các số liệu tổng quan
  dashboard-course-card.tsx   # Thẻ khóa đang học và tiến độ theo bài
  dashboard-activity.tsx      # Bước học tiếp theo và điểm quiz gần đây
  dashboard-refresh.tsx       # Nút làm mới dữ liệu qua Next router
  dashboard-states.tsx        # Skeleton tải và thông báo lỗi/thử lại
  dashboard.css              # CSS riêng, tên lớp có tiền tố learning-dashboard-
  dashboard.test.tsx         # Kiểm tra số liệu, rỗng, lỗi, hết phiên và ví dụ policy
```

Các component và xử lý cùng màn hình nằm chung một thư mục. Kiểu payload chung
vẫn lấy từ `src/lib/contracts/`, không chép lại hợp đồng backend. CSS dùng tiền
tố riêng vì quy tắc loader CSS hiện có của repo chưa giữ được tên lớp khi dùng
CSS Module. Không sửa cấu hình Next hoặc CSS của trang khác cho việc này.

Điểm ghép vào khung đã có:

- `src/app/(dashboard)/dashboard/page.tsx`: kiểm tra phiên, tiêu đề và Suspense.
- `src/components/layout/dashboard-overview.tsx`: chuyển vai trò Student sang
  `StudentDashboard`; giữ phần giảng viên/Admin ở vị trí cũ.
- `src/services/dashboard.server.ts`: gọi API Dashboard với thời gian chờ tối đa.
- Header/sidebar, nội dung ảnh khóa và danh mục dùng lại component của nhóm.

### API và luồng hoạt động

1. Học viên đăng nhập bằng luồng Identity hiện có. Access/refresh token nằm
   trong cookie HttpOnly; không gửi token xuống props hoặc lưu vào localStorage.
2. Trang gọi `GET /api/v1/learning/me/dashboard` qua Gateway. API trả các khóa,
   tiến độ, `nextStep`, hoạt động gần nhất và tối đa 10 kết quả quiz gần đây.
3. Lấy ảnh/danh mục qua `GET /api/v1/courses/{courseId}` cho tối đa ba thẻ khóa
   đang hiển thị. Nếu ảnh/danh mục lỗi, vẫn giữ dữ liệu tiến độ của Learning.
4. Nút học tiếp ưu tiên `nextStep` backend trả về:
   - `LEARNING_ITEM`: mở thẳng URL `/dashboard/courses/{id}/learn?item={itemId}`.
   - `COMPLETE_LESSON`: tìm bài trong outline đúng phiên bản và mở để người học
     xác nhận hoàn thành; Dashboard không tự đánh dấu thay người dùng.
   - `QUIZ`: mở nội dung tương ứng trong giáo trình khi tìm được; trình làm quiz
     vẫn do TV3 cung cấp. Không tự tạo lượt làm hoặc tự chấm điểm.
5. Với bước dạng lesson/quiz, đọc outline bằng tài khoản hiện tại và chỉ dùng
   ID nếu `outline.contentVersion === progress.contentVersion`. Nếu chưa khớp
   hoặc không tìm được, mở giáo trình để trang học kiểm tra quyền và phiên bản.
6. Bấm Làm mới đọc lại dữ liệu từ server; không tự cộng tiến độ.

### Quy tắc hiển thị

- Nhãn bài học dùng `completedRequiredLessons`, `totalRequiredLessons` và
  `lessonProgressPercent`, không lấy phần trăm item rồi đổi tên thành bài.
- Trạng thái hoàn thành khóa lấy từ backend. `100%` bài không tự đồng nghĩa
  khóa đã hoàn thành nếu quiz bắt buộc chưa đạt.
- Hiện đúng `NOT_STARTED`, `IN_PROGRESS`, `COMPLETED`, `OUTDATED`, `RESET`.
- Khóa đã có trạng thái `COMPLETED` nhưng backend còn trả bước xác nhận bài
  vẫn được đưa vào phần học tiếp, không tự bỏ qua `nextStep`.
- Số bài hoàn thành là tổng các bài bắt buộc đã hoàn thành. Điểm quiz trung
  bình chỉ tính trên các lượt gần đây API trả, không phải điểm mastery MST-03.
- Chưa có điểm hiển thị dấu “—”; có điểm 0 hiển thị `0%`.
- Ngày giờ hiển thị theo múi giờ Việt Nam. Ngày không hợp lệ không làm hỏng trang.
- Không đưa số giờ học, lịch học trực tiếp, mục tiêu tháng, huy hiệu hoặc điểm
  tăng trưởng từ dữ liệu mẫu Figma vào sản phẩm khi API chưa cung cấp.
- Danh mục Course dùng lại nhãn Khám phá khóa học; không gọi danh sách khóa
  công khai là đề xuất cá nhân khi chưa có cơ sở xếp hạng.

### Ví dụ dễ hiểu

**Mới đăng ký:** chưa ghi danh khóa nào thì các số đếm là 0, điểm quiz là “—”,
và có nút Khám phá khóa học. Không tạo tiến độ hay điểm giả để lấp chỗ trống.

**Đã ghi danh:** khóa có một bài bắt buộc, chưa học thì thẻ hiện
**0/1 bài · 0% · Chưa bắt đầu**. Nút Bắt đầu học trỏ đến nội dung mà backend
cho phép học đầu tiên, không tự chọn nội dung mới nhất của khóa.

**Học bài xong nhưng quiz chưa đạt:** thẻ có thể hiện **1/1 bài · 100%**,
đồng thời báo còn quiz bắt buộc chưa đạt. Trạng thái khóa vẫn theo backend;
Dashboard không tự cấp chứng chỉ hoặc tự mở chương kế tiếp.

**Quay lại video:** nếu `nextStep.positionSeconds = 125`, khối bước học tiếp
theo ghi tiếp tục từ **2:05**; trang học sử dụng checkpoint để khôi phục video.

### Kết quả xác nhận với backend thật

- Đã tạo và xác minh một tài khoản Student riêng bằng OTP do chủ dự án cung cấp.
  Thông tin đăng nhập chỉ nằm trong file env local được Git bỏ qua.
- API Dashboard thật trả đúng danh sách rỗng trước khi ghi danh.
- Đã ghi danh tài khoản thử vào các khóa test có sẵn. Ở bước kiểm tra ban đầu,
  khóa `test automated` trả phiên bản 5, `NOT_STARTED`, 0/1 bài, 0%, chưa có
  điểm quiz. Sau đó đã kiểm tra thêm khóa có bài đọc ở phiên bản 6.
- ID nội dung đầu tiên trong outline phiên bản 5 khớp `nextStep.learningItemId`.
- Đăng nhập qua `/api/auth/login` của frontend thành công; request có phiên tới
  `/dashboard` trả HTTP 200 và HTML chứa đúng khóa thử, số bài và phần học tiếp.
- Sau khi hoàn thành bài đọc/bài học ở khóa test, Dashboard trả đúng trạng thái
  `COMPLETED`, 1/1 bài, 100% và không còn bước học tiếp cho khóa đó.
- TypeScript toàn repo, ESLint các file thay đổi, 138 ca kiểm thử và production
  build đều qua. Ba fixture test cũ đã được cập nhật theo kiểu dữ liệu hiện có
  (`moderationStatus`, enrollment snapshot, `reason`); hai assertion Course
  cũ được sửa để nhận đúng các liên kết hiện có. Không đổi nghiệp vụ Course
  hay Identity vì những sửa đổi test này.
- Việc xem giao diện dùng bản HTML chỉ đọc do Next render sau khi đăng nhập,
  lấy dữ liệu thật; không thêm route bỏ qua đăng nhập vào sản phẩm.
- Đã xem ở các độ rộng 1440px, 768px và 390px; nội dung không tràn ngang.
  Trên màn hình nhỏ, bước học tiếp theo/điểm gần đây nằm trước danh mục Course.
  Bản xem chỉ đọc phục vụ kiểm tra bố cục, không thay kiểm thử tương tác toàn
  bộ các nút trên trình duyệt có phiên đăng nhập.

### Phần chưa chốt của Dashboard

- Đã kiểm tra khóa có quiz bắt buộc chưa đạt trên server; chưa có kết quả quiz
  đã chấm, khóa OUTDATED/RESET hoặc checkpoint video thật của tài khoản test.
  Các nhánh phù hợp được kiểm tra bằng test giả lập, không thay thế xác nhận
  trên hệ thống tích hợp.
- Trình Quiz, trang báo cáo, chứng chỉ và các phần việc FE khác chưa triển khai
  trong PRG-05 này.

## PRG-01/PRG-03/PRG-08 — Học bài chi tiết

**Phân công từ 02/12/2026:** ngoài phạm vi ba màn chủ dự án giao; giữ thông tin
và code hiện có để bàn giao. Các kết quả dưới đây mô tả phần đã làm trước đó.

**Vị trí:** `src/features/learning/player/`.
**Trang:** `/dashboard/courses/{courseId}/learn?item={learningItemId}`.
**Thiết kế:** [Trang học, frame 68-798](https://www.figma.com/design/YXRuMQQZ4iqVI1RioMs2bE/Untitled?node-id=68-798).
**Backend hiện tại:** Gateway `https://savlivo.online` đã deploy, dùng đăng nhập Identity thật.

**Trạng thái:** đã triển khai và kiểm thử phần Learning: học bài đọc/video,
hiển thị quyền mở chương, hoàn thành nội dung/bài, lưu và khôi phục vị trí.
Chưa chốt toàn bộ trang học sau tích hợp: còn chờ trình làm Quiz TV3 và hỏi đáp
TV2. Đã rà trực tiếp bản cuối bằng bài đọc thật ở desktop/tablet/điện thoại.

### Cấu trúc file và tác dụng

```text
src/features/learning/
  player/
    learning-page.tsx          # Kiểm tra phiên/quyền, ID, xử lý lỗi và ghép trang
    player.server.ts          # Lấy dữ liệu thật, so phiên bản và chọn nội dung
    player.types.ts           # Dữ liệu riêng của giao diện trang học
    player.utils.ts           # Chọn/sắp bài, tìm kiếm, giới hạn giây, giải thích lỗi
    learning-player.tsx       # Khung trang, tab, hoàn thành, trước/tiếp theo
    learning-curriculum.tsx   # Sidebar giáo trình, khóa chương, tìm bài, menu mobile
    use-learning-actions.ts   # Gọi API lưu vị trí/hoàn thành, chống gửi trùng/xung đột
    learning-video.tsx        # Phát video, khôi phục vị trí, lưu khi dừng/kết thúc
    learning-resources.tsx    # Tài liệu đính kèm thực tế, liên kết an toàn
    player-states.tsx         # Trạng thái đang tải, lỗi và thử lại
    player.css                # CSS riêng với tiền tố learning-player-
    test/
      player.utils.test.ts
      use-learning-actions.test.tsx
      learning-player.test.tsx
      learning-video.test.tsx
  shared/
    learning-display.ts       # Nhãn trạng thái/phần trăm dùng chung hai trang
    test/
      learning.fixture.ts     # Dữ liệu giả chỉ dành cho kiểm thử
```

Điểm ghép và phần tái sử dụng:

- `src/app/(course)/(learning)/dashboard/courses/[courseId]/learn/page.tsx`:
  route mỏng, bọc Suspense và gọi `LearningPage`.
- `src/features/learning/api.ts`: khai báo request. `src/services/learning.service.ts`:
  hàm để UI gọi; thao tác ghi nhận thêm tín hiệu hủy request.
- `src/lib/contracts/course.ts`, `src/lib/contracts/learning.ts`: kiểu payload
  dùng chung theo backend, không tạo hợp đồng API khác trong player.
- `src/components/courses/course-content.tsx`: hiển thị bài đọc HTML/plain text
  và kiểm tra URL media. `course-patch-notices.tsx`: thông báo cập nhật khóa học.
- Player cũ `src/components/courses/course-player.tsx` đã được thay thế; các file
  điều khiển cùng trang Learning được gom vào `player/` để dễ tìm.

### API sử dụng

Đường dẫn dưới đây là endpoint backend. Request trên trình duyệt đi qua
`/api/gateway/...` của frontend để dùng cookie HttpOnly; phần tải trang trên
server gọi Gateway bằng phiên hiện tại. FE không gọi endpoint `internal` và
không đưa service token vào trình duyệt.

| API                                                       | Công dụng và kết quả mong đợi                                                               |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `GET /api/v1/courses/{courseId}`                          | Tên khóa và thông tin hiển thị; không dùng để tự xét hoàn thành.                            |
| `GET /api/v1/learning/courses/{courseId}/progress`        | Lượt ghi danh, phiên bản, số bài và trạng thái khóa chính thức.                             |
| `GET /api/v1/courses/{courseId}/outline`                  | Giáo trình qua tài khoản học viên. Chỉ dùng nếu phiên bản khớp progress.                    |
| `GET /api/v1/learning/courses/{courseId}/chapters/access` | Chương nào mở/khóa/hoàn thành và lý do.                                                     |
| `GET /api/v1/learning/courses/{courseId}/resume`          | Vị trí gần nhất và revision; chưa lưu thì `null`.                                           |
| `GET /api/v1/learning/lessons/{lessonId}/progress`        | Trạng thái bài đang chọn và từng nội dung trong bài.                                        |
| `PUT /api/v1/learning/items/{itemId}/completion`          | `{ completed: true, contentVersion }`; hoàn thành bài đọc/video. Quiz bị chặn đánh dấu tay. |
| `PUT /api/v1/learning/lessons/{lessonId}/completion`      | Cùng payload; backend kiểm tra đủ nội dung bắt buộc trước khi hoàn thành bài.               |
| `PUT /api/v1/learning/courses/{courseId}/resume`          | Lưu lesson/item/version/vị trí và `expectedRevision`; revision cũ trả 409.                  |

### Cách chạy của trang

1. Route kiểm tra courseId, phiên đăng nhập và vai trò Student. Chưa ghi danh
   thì chuyển về trang khóa học; item không tồn tại trả trang 404.
2. `player.server.ts` đọc progress trước để biết phiên bản của lượt ghi danh,
   sau đó tải thông tin khóa, outline, quyền mở chương và checkpoint.
3. So `contentVersion` của outline/quyền mở chương với progress. Nếu lệch,
   hiện thông báo chưa đồng bộ và không đưa nội dung vào player để lưu nhầm.
   Progress của bài đang chọn cũng phải cùng phiên bản.
4. Chọn item trong URL; nếu không chỉ định thì ưu tiên checkpoint hợp lệ,
   sau đó nội dung mở đầu tiên theo thứ tự giáo trình. Checkpoint khác phiên
   bản hoặc trỏ sai bài không được dùng. URL trỏ chương khóa chỉ hiện lý do,
   không tự chuyển sang một bài khác rồi làm người học tưởng đã mở được.
5. Sidebar nhận bản tóm tắt giáo trình. Nội dung đầy đủ gửi xuống player chỉ
   là item đang chọn thuộc chương được mở. Thanh tiến độ dùng số bài; quyền
   mở chương lấy từ API, không suy từ phần trăm.
6. `CourseContent` hiển thị bài đọc; `LearningVideo` phát video và khôi phục vị
   trí khi tải được thông tin video. Tab tài liệu chỉ hiện file API có trả.
7. `use-learning-actions.ts` lưu hoàn thành với đúng version. Nội dung và bài
   học có trạng thái riêng; hoàn thành nội dung không giả thành hoàn thành bài.
   Sau thành công, đọc lại dữ liệu chính thức để cập nhật tiến độ/quyền mở chương.
8. Lưu vị trí bằng nút Lưu vị trí học hoặc khi video dừng/kết thúc. Bài đọc gửi
   `positionSeconds: null`; video gửi số giây hợp lệ. Khi chưa tải metadata video,
   không ghi số 0 đè vị trí trước đó. Lần đầu dùng revision 0, các lần sau dùng
   revision server vừa trả. Gặp 409 thì dừng lưu và yêu cầu tải lại dữ liệu.
9. Trong lúc đang ghi, chặn bấm lặp và chuyển nội dung thông thường; khi rời
   trang hủy request đang chờ. Sự kiện pause đến muộn sau khi đã chuyển trang
   không được ghi lại checkpoint của bài cũ.
10. Quiz không có nút hoàn thành bằng tay. Kết quả và quyền mở tiếp do backend
    xác nhận; nút Cập nhật kết quả chỉ đọc lại dữ liệu, chưa thay cho trình Quiz.

### Ví dụ cho người không chuyên code

**Học bài đọc:** bài A có hai nội dung bắt buộc. Học xong nội dung 1 và bấm
Hoàn thành nội dung thì nội dung 1 được tích hoàn thành; bài A chưa hoàn thành.
Bấm Hoàn thành bài học lúc này được backend từ chối. Sau khi xong cả hai nội
dung, bấm Hoàn thành bài học mới ghi nhận một bài vào thanh tiến độ.

**100% bài chưa chắc mở chương:** chương 1 có **1/1 bài · 100%**, nhưng policy
yêu cầu đạt quiz 70%. Nếu mới được 60%, chương 2 vẫn khóa. Khi kết quả đạt
được backend đồng bộ và xác nhận đủ policy, đọc lại quyền truy cập mới thấy
chương 2 mở. Mốc 70% ở đây chỉ là ví dụ do người tạo khóa cấu hình.

**Có quiz nhưng không bắt buộc:** một khóa test có bài đọc bắt buộc và quiz
tham khảo, policy trả `totalRequiredAssessments = 0`. Sau khi hoàn thành bài
đọc và bài học, backend có thể xác nhận khóa hoàn thành dù chưa làm quiz tham
khảo. Không được thấy một item Quiz rồi mặc định nó chặn hoàn thành khóa.

**Quay lại video:** đang xem ở 2 phút 05 giây, dừng video hoặc bấm Lưu vị trí
học. Lần mở sau, cùng item và phiên bản thì video trở về giây 125 sau khi tải
được metadata. Không tự khôi phục giây 125 cho một video khác hoặc phiên bản khác.

**Mở hai tab:** tab A và B cùng đọc revision 2. A lưu thành revision 3; B còn
gửi revision 2 nên nhận 409. Trang B báo tải lại, không âm thầm ghi đè vị trí
vừa lưu ở tab A.

**Khóa được sửa:** lượt ghi danh đang học phiên bản 5 nhưng outline trả phiên
bản 6 thì trang báo chưa đồng bộ và không cho tiếp tục dùng nội dung lệch phiên
bản. Server thật đã xác nhận outline có phiên đăng nhập khớp progress ở mẫu
test phiên bản 6; chưa có mẫu ghi danh phiên bản cũ phù hợp để khẳng định đầy
đủ hành vi snapshot cũ trên môi trường này.

## Đối chiếu Dashboard và trang học với Figma

- Dashboard dùng frame 68-3; trang học dùng frame 68-798. Đã xem trực tiếp hai
  thiết kế, giữ tông nền sáng, điểm nhấn cyan và cách chia nội dung chính/sidebar.
- Dashboard: bốn thẻ chỉ số, icon nền cyan/amber, ba thẻ khóa đang học, khu vực
  bước tiếp theo/quiz gần đây và danh mục khóa. Giữ header/sidebar có sẵn; màn
  hình nhỏ đưa khu vực học tiếp lên trước danh mục.
- Trang học: sidebar giáo trình, tiến độ theo bài, tìm kiếm, chương/bài đang chọn,
  thanh đầu trang, vùng video/bài đọc, tab nội dung/tài liệu và thao tác hoàn thành.
  CSS có menu giáo trình thu gọn cho màn hình nhỏ, hỗ trợ phím Escape/Tab và
  điều hướng tab nội dung bằng bàn phím.
- Dữ liệu không có API như giờ học, lịch trực tiếp, mục tiêu tháng, người ký,
  số người đang học hoặc ghi chú cá nhân mẫu không được tự đưa vào sản phẩm.
- Sau lần mất kết nối, đã mở lại trình duyệt để rà bản cuối. Dashboard đã xem
  ở 1280/768/390px, trang bài đọc ở 1280/1440/768/390px. Không thấy tràn ngang
  trong các màn đã đo; bố cục bài đọc và các nút vẫn dùng được trên điện thoại.
- Đã thử tab tài liệu rỗng, lưu vị trí bài đọc thành công, chuyển tới item Quiz,
  mở menu giáo trình mobile, tìm bài không có kết quả và đóng bằng Escape
  (focus trở về nút Giáo trình). Item Quiz không có nút hoàn thành nội dung tay.
- Rà trực tiếp phát hiện chữ cái ảnh đại diện bị quy tắc màu link đè lên làm
  khó đọc. Đã sửa selector trong `player.css`; xác nhận chữ trắng, căn giữa,
  hiển thị đúng trên desktop/mobile.
- Bám bố cục và màu của Figma cho dữ liệu thực có thể hiển thị. Không tuyên bố
  trùng từng pixel hay đã xác nhận giao diện video thật khi mẫu server hiện
  dùng chủ yếu là bài đọc/quiz tham khảo.

## Kiểm thử lại hai trang — 01/12/2026

| Nhóm kiểm tra                          | Kết quả                | Phạm vi                                                                                                                                                                   |
| -------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Toàn bộ bộ test frontend hiện có       | **138/138 đạt**, 0 lỗi | Bao gồm test cũ của repo và test mới Dashboard/player.                                                                                                                    |
| API qua frontend tới Gateway thật      | **17/17 đạt**, 0 lỗi   | Phiên Student thật, đọc trang và thao tác trên dữ liệu test của tài khoản thử.                                                                                            |
| TypeScript                             | Đạt                    | `tsc --noEmit` toàn repo.                                                                                                                                                 |
| ESLint                                 | Đạt                    | Các file thay đổi và nhóm Learning.                                                                                                                                       |
| Production build                       | Đạt                    | `next build`: biên dịch, TypeScript và tạo 20 trang tĩnh thành công. Sau đó chỉ sửa độ ưu tiên selector màu/căn chữ ảnh đại diện, đã xác nhận trực tiếp trên trình duyệt. |
| Rà giao diện bản cuối trên trình duyệt | Đạt trong phạm vi mẫu  | Hai trang trên desktop/tablet/mobile; tab tài liệu, menu mobile, tìm bài, Escape, lưu vị trí, chuyển item Quiz. Chưa có video thật phù hợp.                               |
| Độ ổn định API deploy khi rà UI        | **Còn lỗi gián đoạn**  | Dashboard có lần trả 504 `GATEWAY_TIMEOUT` sau khoảng 10,4 giây; ba lần đọc tiếp theo trả 200 sau khoảng 7,1–7,7 giây.                                                    |

Những ca đáng chú ý đã qua:

- Đăng nhập qua frontend không trả token vào payload cho UI; request Dashboard
  không có phiên trả 401. Trang Dashboard và trang bài đọc trả HTTP 200 có dữ
  liệu thật sau đăng nhập.
- API progress và outline của học viên cùng contentVersion 6; lưu sai version
  nhận 409 `CONTENT_VERSION_MISMATCH`.
- Lưu checkpoint thành công, đọc lại còn đúng item/revision; gửi lại revision
  cũ nhận 409 `REVISION_CONFLICT`.
- Lượt test đầu đã xác nhận hoàn thành bài trước nội dung bắt buộc nhận 409
  `COURSE_REQUIREMENTS_NOT_MET`. Sau khi hoàn thành, gọi lại bài trả 200 theo
  tính chất idempotent, không tự cộng thêm bài.
- Đánh dấu bài đọc hai lần giữ nguyên kết quả/thời điểm hoàn thành. Gọi đánh
  dấu item Quiz bằng tay nhận 403 `FORBIDDEN`.
- Khóa bài đọc đạt 1/1 bài, 100% và `COMPLETED` theo policy không yêu cầu quiz.
  Dashboard khớp dữ liệu này. Khóa khác có một quiz bắt buộc chưa đạt vẫn chưa
  hoàn thành.
- Test giả lập kiểm tra chương khóa, URL item không tồn tại, thiếu dữ liệu
  quyền thì không mở nội dung, checkpoint cũ, tìm bài tiếng Việt không dấu,
  giới hạn giây video, khôi phục video, tab bàn phím, gửi trùng/hủy request,
  xung đột hai phiên, số 0 khác thiếu điểm, lỗi/rỗng/hết phiên Dashboard.

Lượt dựng kiểm tra cuối từng gặp lỗi Turbopack khi khởi tạo tiến trình xử lý
CSS. Đã xóa riêng thư mục kết quả dựng tạm `.next` và chạy lại thành công;
không thay cấu hình Next hay mã nghiệp vụ để xử lý lỗi này.

Ở lượt chạy API đầu có một assertion sai vì giả định mọi quiz hiện trong bài
đều là quiz bắt buộc của policy. Đã đọc policy thật, sửa kỳ vọng của kiểm thử
và kiểm tra thêm khóa có quiz bắt buộc riêng. Không sửa nghiệp vụ backend để
làm ca test này qua.

Báo cáo và script kiểm chứng nằm ngoài `.next` để không mất khi build:

```text
D:/lms/learning-fe-checks/2026-12-01/
  learning-fe-test-results-final.json          # 138 ca test frontend
  learning-live-report.json                   # 17 ca API đạt
  learning-live-initial-expectation-report.json # Lượt đầu và kỳ vọng đã chỉnh
  verify-learning-live.ps1                    # Script gọi qua cookie proxy FE
  learning-page-live.html                     # HTML trang học đã đăng nhập
  dashboard-page-live.html                    # HTML Dashboard đã đăng nhập
```

### Kết luận và phần còn lại

Phần Learning của Dashboard/trang học đã chạy với backend deploy; bộ test và
17 ca API ở lượt kiểm thử trước đạt. Lượt rà giao diện bổ sung đã xác nhận các
thao tác nêu trên, sửa lỗi hiển thị ảnh đại diện và phát hiện lỗi thời gian chờ
gián đoạn trên môi trường deploy. Không kết luận toàn bộ đã đóng hoàn toàn vì còn:

1. Ghép trình Quiz TV3 và hỏi đáp TV2 khi có component bàn giao. Hiện UI thông
   báo rõ Quiz chưa sẵn sàng, không dựng kết quả hoặc đường dẫn làm bài giả.
2. Kiểm tra hiệu năng Learning và Gateway trên server: API Dashboard đôi lúc
   trả 504 `GATEWAY_TIMEOUT`. Bấm Thử lại đã tải thành công trên cả desktop và
   mobile, không mất dữ liệu; catalog vẫn hiển thị khi tiến độ lỗi. Đây là
   phản hồi lỗi từ upstream của Gateway, không phải timeout 20 giây do FE đặt.
   Chưa có quyền/log máy chủ trong đợt này để kết luận chính xác truy vấn hoặc
   lời gọi nội bộ nào chậm; không tự sửa BE hay tăng timeout để che vấn đề.
   Hai mã hỗ trợ quan sát trên UI: `032c485f-5376-4aa4-935e-175d6dfcb43a` và
   `96ef1abe-b99b-4f26-9598-cfd5ed976e8c`.
3. Kiểm thử tích hợp với video thật, ít nhất hai chương có khóa theo policy,
   kết quả quiz đã chấm và enrollment phiên bản cũ. Hiện các ca chưa có dữ liệu
   server phù hợp dùng test giả lập, không tuyên bố đã kiểm thử thật.

Toàn bộ thay đổi vẫn ở máy trên nhánh `feat/learning/progress`; chưa commit
hoặc push. Không đưa file AI agent hay thông tin đăng nhập test vào thay đổi.

## INS-03/INS-06/INS-07/INS-09 — Báo cáo Learning cho giảng viên

**Vị trí:** `src/features/learning/reports/`.
**Trang:** `/dashboard/instructor/reports`, vai trò `INSTRUCTOR`.
**Thiết kế:** [Báo cáo giảng viên, frame 100-1006](https://www.figma.com/design/YXRuMQQZ4iqVI1RioMs2bE/Untitled?node-id=100-1006).
**Dữ liệu:** API thật của Gateway đã deploy, cookie HttpOnly/Identity hiện có.

**Trạng thái sau lượt kiểm thử ngày 01/12/2026:** hoàn thành và có thể đóng
phạm vi trang báo cáo INS-03/06/07/09 với bộ dữ liệu học thử đã kiểm soát,
Identity/Course/Learning và PostgreSQL thật. Đã sửa, triển khai lại hai lỗi
phát hiện khi tăng lên 105 học viên; kết quả cuối và giới hạn ghi bên dưới.

### Chức năng và trạng thái từng mã

| Mã     | Công dụng                                                       | Kết quả cuối                                                                                                       |
| ------ | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| INS-03 | Danh sách tiến độ theo bài và chi tiết từng học viên            | 6 trang 20+20+20+20+20+5, đúng 105 mã khác nhau; chi tiết bài hoàn thành và hoạt động gần nhất khớp dữ liệu chuẩn. |
| INS-06 | Tổng số học viên, tỷ lệ hoàn thành khóa, tiến độ bài trung bình | 105 học viên, 2 người hoàn thành, tỷ lệ 1,90476%, trung bình 41,90476%; nhóm rỗng trả tỷ lệ `null`.                |
| INS-07 | Kỹ năng yếu theo người đủ bằng chứng                            | 8/10 người đủ bằng chứng = 80%; không tính 95 người thiếu bằng chứng là yếu.                                       |
| INS-09 | Biểu đồ và xuất tiến độ                                         | 176 bài toàn khoảng, 88 bài trong 7 ngày; quiz v1 và v2 tách riêng; CSV đọc 100+5 dòng, đủ 105 mã.                 |

Không tạo lại trang quản lý toàn bộ học viên INS-02 của Course. Trong thiết
kế có doanh thu, ghi danh theo tuần, phễu giữ chân từng chương, thống kê từng
câu hỏi và cảnh báo học viên “kẹt 7 ngày”; các API Learning hiện tại không
cung cấp đủ các số đó. Trang này dùng dữ liệu Learning thực có, không suy
doanh thu, tự gán học viên cần hỗ trợ hay tạo số liệu mẫu để giống ảnh.

### Cấu trúc và tác dụng từng file

```text
src/features/learning/reports/
  reports-workspace.tsx    # Chọn/tìm/phân trang khóa; bộ nhớ đệm riêng theo tài khoản
  course-report.tsx       # Ghép tổng quan và các khu vực báo cáo của một khóa
  report-filters.tsx      # Khoảng hoạt động 7/30/90 ngày và ngày tùy chọn
  report-charts.tsx       # Biểu đồ bài hoàn thành, phân bố tiến độ/điểm quiz
  weak-skills.tsx         # Bảng kỹ năng yếu và số học viên có đủ bằng chứng
  learner-table.tsx       # Danh sách tiến độ, phân trang, mở chi tiết, điều khiển CSV
  learner-detail.tsx      # Hộp chi tiết bài hoàn thành và hoạt động gần nhất
  reports-export.ts      # Đọc đủ các trang, kiểm tra trùng/đổi tổng và tạo CSV UTF-8
  reports.api.ts         # Khóa do giảng viên sở hữu, hồ sơ hiển thị, giới hạn thời gian gọi
  reports.utils.ts       # Ngày UTC, phần trăm/số, gộp ngày biểu đồ và giải thích lỗi
  report-states.tsx      # Đang tải, lỗi, thử lại và đăng nhập lại
  reports.css            # CSS riêng với tiền tố learning-reports-

src/app/(dashboard)/dashboard/instructor/reports/page.tsx
  # Route riêng: kiểm tra phiên/role, metadata, Suspense và ghép ReportsWorkspace
```

`src/features/learning/api.ts` và `src/services/learning.service.ts` bổ sung
hàm statistics, weak-skills, chi tiết học viên; các hàm báo cáo nhận tín hiệu
hủy request. Kiểu dữ liệu dùng lại `src/lib/contracts/learning.ts`,
`reporting.ts`, `identity.ts`; không tạo hợp đồng backend mới.

Repository chưa có QueryClientProvider toàn ứng dụng để tái sử dụng; trang
báo cáo dùng provider giới hạn trong feature. Query key gồm tài khoản và khóa;
không lưu dữ liệu báo cáo vào localStorage. Khi đổi khóa, các phần báo cáo
và thao tác xuất cũ được hủy/đặt lại. Không sửa root layout hay cài thư viện mới.

### API và luồng hoạt động

1. Server kiểm tra đăng nhập/vai trò giảng viên trước khi hiển thị trang.
   Học viên không mở được trang bằng cách nhập thẳng URL.
2. Đọc `GET /api/v1/instructor/courses?page=...&limit=20&search=...` để chọn
   khóa thuộc người đang đăng nhập. Nếu mở link có `courseId` nằm ngoài trang
   danh sách hiện tại, kiểm tra bằng `GET /api/v1/instructor/courses/{id}`.
3. Tải độc lập các khối của khóa đang chọn. Một khối lỗi có nút thử lại và
   không đổi thành dữ liệu 0 giả hoặc làm mất những khối đã tải được.

| API Learning                                                      | Ý nghĩa trên màn hình                                                                     |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `GET /api/v1/learning/courses/{id}/statistics`                    | Tổng quan hiện tại toàn khóa, không truyền ngày.                                          |
| `GET /api/v1/learning/courses/{id}/weak-skills`                   | Kỹ năng yếu trên bằng chứng hiện tại toàn khóa.                                           |
| `GET /api/v1/learning/courses/{id}/analytics?fromAt=...&toAt=...` | Hoạt động hoàn thành bài và quiz trong khoảng; phân bố tiến độ vẫn là hiện tại toàn khóa. |
| `GET /api/v1/learning/courses/{id}/learners?page=...&limit=20`    | Danh sách tiến độ theo bài, không lọc ngày vì API này không hỗ trợ.                       |
| `GET /api/v1/learning/courses/{id}/learners/{userId}`             | Chi tiết bài đã hoàn thành và hoạt động gần nhất.                                         |
| `GET /api/v1/users/{userId}`                                      | Hồ sơ công khai để hiển thị tên, chỉ gọi cho các ID đã nhận từ danh sách được phép xem.   |

4. Khoảng ngày nhập theo UTC để khớp cách backend nhóm biểu đồ. Ngày kết thúc
   được bao gồm trên UI; request gửi `toAt` là 00:00 UTC ngày kế tiếp vì API
   dùng cận trên không bao gồm. Khoảng tối đa 366 ngày; trên 60 ngày, biểu đồ
   gộp bài hoàn thành thành nhóm 7 ngày. Bảng số liệu kèm biểu đồ vẫn đọc được.
5. Điểm quiz lấy theo từng quiz/assessmentVersion từ Learning. Mỗi lượt hợp lệ
   được thống kê theo API; không đổi thành điểm cao nhất, không tính lại MST-03
   từ phần trăm và không dựng lại phần thống kê từng câu hỏi của Quiz.
6. INS-03 phân biệt bài và item. Nút chi tiết mới tải danh sách bài hoàn thành,
   không gọi chi tiết cho toàn bộ danh sách mỗi lần. Hồ sơ không có thì dùng
   mã học viên để vẫn xem được tiến độ; không tự đặt tên hoặc email giả.
7. CSV đọc toàn bộ danh sách với limit 100, không chỉ xuất 20 dòng đang hiển
   thị. Kiểm tra tổng không đổi, ID không trùng và đọc đủ số dòng trước khi tạo
   file; gặp lỗi thì không tải bản CSV dở dang. Có hủy khi xuất/rời khóa học.
   File có BOM UTF-8 cho tiếng Việt, dấu phẩy/xuống dòng/ngoặc kép được xử lý,
   chuỗi có thể bị spreadsheet hiểu là công thức được thêm dấu nháy bảo vệ.
   CSV nhận diện học viên bằng UUID và không cần tải hàng loạt hồ sơ để xuất.

API phân trang hiện chưa có mã snapshot cho toàn bộ lần xuất: kiểm tra trùng,
đổi tổng và thiếu dòng giúp phát hiện một số biến động roster, nhưng không bảo
đảm mọi trạng thái tiến độ được chụp đúng một thời điểm như một giao dịch DB.
Bộ lọc lớp chưa xuất hiện vì Course chưa có danh sách lớp để chọn trên FE.

### Ví dụ dễ hiểu

**Tỷ lệ hoàn thành:** khóa có 10 học viên, 3 người được Learning xác nhận đã
hoàn thành thì tỷ lệ là 30%. Một người hiện 1/1 bài · 100% nhưng còn quiz bắt
buộc chưa đạt vẫn chưa được tính vào 3 người hoàn thành.

**Kỹ năng yếu:** khóa có 30 người nhưng chỉ 10 người đủ bằng chứng đánh giá;
8 trong 10 người đó yếu kỹ năng A thì hiển thị 8/10 · 80%. Hai mươi người
thiếu bằng chứng không được tính là yếu để biến con số thành 28/30.

**Lọc 7 ngày:** biểu đồ có thể ghi 4 lượt hoàn thành bài trong tuần, trong khi
danh sách vẫn có 30 học viên và tiến độ hiện tại của họ. Màn hình ghi rõ phạm
vi ngày; không dùng ngày hoạt động để bỏ những người ghi danh từ trước.

**Xuất đủ danh sách:** bảng đang hiện học viên 1–20 trên tổng 45 người; bấm
Xuất CSV toàn bộ sẽ lấy đủ 45 dòng, kèm mã, phiên bản, số bài, tiến độ và trạng
thái. Nếu danh sách thay đổi và không đọc đủ, báo lỗi thay vì tải file thiếu.

### Lượt xác nhận ban đầu với dữ liệu rỗng

- Theo yêu cầu của chủ dự án, đã SSH vào máy chủ backend và seed một tài khoản
  `INSTRUCTOR` thử riêng bằng cấu trúc entity/hash mật khẩu hiện có của Identity.
  Không đổi role tài khoản học viên cũ, không tạo thêm quyền Admin.
- Email: `lev350904+learning-reports-20261201@gmail.com`. Mật khẩu chỉ lưu ở
  `.env.reports-test.local`, đã kiểm tra Git bỏ qua. Khóa SSH vẫn ở đường dẫn
  người dùng cung cấp, không sao chép vào repository.
- Tạo qua API một khóa nháp riêng `Learning reports test - 2026-12-01`, ID
  `4addd740-be6c-460a-896b-b3c37c62d83a`; chưa xuất bản và chưa có học viên.
- Đăng nhập FE thật thành công; bốn API statistics/weak-skills/analytics/learners
  đều trả 200 đúng dữ liệu rỗng. Khóa không sở hữu bị từ chối 403
  `NOT_COURSE_OWNER`; Student nhập route báo cáo bị chuyển về Dashboard.
- Đã mở trên trình duyệt thật bằng tài khoản giảng viên; chọn 7 ngày, tìm khóa
  không có kết quả và bỏ từ khóa để quay lại báo cáo hoạt động. Nhập ngày bắt
  đầu sau ngày kết thúc được chặn với thông báo rõ; sửa ngày hợp lệ thì tiếp
  tục xem báo cáo. Rà desktop và
  mobile 390px; màn rỗng không tràn ngang, số đếm 0 và tỷ lệ “—” hiển thị khác nhau.
- TypeScript toàn repo, ESLint các file bổ sung/thay đổi và production build
  đã qua; build tạo 21 trang, có route riêng `/dashboard/instructor/reports`.
  Không chạy
  lại Vitest trong đợt báo cáo này; 138 ca test và 17 ca API ở phần trước không
  được dùng để tuyên bố trang báo cáo mới đã kiểm thử đầy đủ.

Kết quả đọc API và ID khóa thử nằm ngoài repo tại
`D:/lms/learning-fe-checks/2026-12-01/reports-live-read.json` và
`reports-fixture.json`. Chưa commit/push.

### Kiểm thử có dữ liệu và kết luận — 01/12/2026

**Vị trí test FE:** `src/features/learning/reports/test/` gồm
`reports.fixture.ts`, `reports.utils.test.ts`, `reports-ui.test.tsx`,
`reports-export.test.ts` và `reports-export.live.test.ts`.

Khóa thử vẫn là khóa nháp riêng nêu trên. Đã seed 105 tài khoản STUDENT thử,
105 lượt ghi danh từ 01/10/2026, bốn bài bắt buộc, 176 lượt hoàn thành bài,
18 bản ghi kết quả kiểm thử và một checkpoint. Email các học viên dữ liệu
là địa chỉ `example.test`; không gửi mail. Kết quả Quiz là dữ liệu giả lập đã
chấm lưu vào Learning để kiểm thử báo cáo, không phải 18 lượt gọi Quiz thật.
Không sửa vai trò tài khoản học viên cũ hay dữ liệu khóa của người khác.

Ví dụ: học viên 101 đã xong **4/4 bài · 100%**, nhưng điểm quiz chỉ 20/100,
trong khi policy yêu cầu 80%, nên chi tiết và CSV vẫn ghi **Đang học**.
Học viên 104 đạt quiz và đủ bốn bài mới được ghi **Đã hoàn thành**. Trong mười
người học hết bài có tám người chưa đủ điều kiện hoàn thành khóa.

Hai lỗi thực tế đã sửa:

1. **Learning bị timeout khi tổng hợp 105 người.** Trước sửa, cả danh sách
   limit 100, statistics, weak-skills và analytics đều trả 504 sau khoảng
   8–10 giây. Đổi từ một giao dịch/chuỗi truy vấn cho mỗi người sang đọc cả
   nhóm trong một snapshot `REPEATABLE READ`. Giữ nguyên cách tính tiến độ,
   phiên bản ghi danh, phạm vi lần ghi danh, migration, bằng chứng Quiz và
   mastery. Đọc progress theo nhóm dùng bốn truy vấn dữ liệu; kỹ năng dùng ba.
2. **Course phân trang thiếu tiêu chí khi thời gian ghi danh trùng nhau.**
   Sáu trang có 105 dòng nhưng chỉ 104 mã riêng biệt. Đã xác nhận trực tiếp
   trên API Course, rồi được chủ dự án cho phép sửa riêng Course:
   `order: { enrolledAt: 'DESC', id: 'ASC' }`. Sau sửa, cả API và trình duyệt
   đều có đúng 105 mã khác nhau qua sáu trang, không lặp/thiếu học viên.

**Vị trí sửa BE trong `lms-backend`:**

- `services/learning-service/src/database/report-evidence.ts` và `.spec.ts`:
  đọc theo nhóm, tách đúng người/khóa/phiên bản/lần ghi danh; giữ ưu tiên bản
  ghi scope hiện tại so với legacy, bỏ kết quả ngoài thời điểm chụp.
- `services/learning-service/src/modules/progress/progress.service.ts`:
  `reportingProgressBatch`, tái sử dụng phép tính progress hiện có.
- `services/learning-service/src/modules/mastery/mastery.service.ts`:
  dùng chung `reportingEvidence` cho phép tính kỹ năng.
- `services/learning-service/src/modules/instructor-reports/instructor-reports.service.ts`:
  tổng hợp bằng dữ liệu nhóm thay vì gọi lần lượt từng người.
- `services/course-service/src/modules/courses/courses.service.ts` và
  `services/course-service/test/courses.e2e-spec.ts`: thứ tự phân trang ổn định
  và kiểm thử hồi quy tương ứng.

**Kết quả đối chiếu:**

- API công khai sau hai bản sửa: **27/27 kiểm tra đạt**. So sánh số bài và
  trạng thái của đủ 105 học viên với fixture; mở chi tiết sáu trường hợp;
  kiểm tra không hoạt động, chỉ có checkpoint, quiz chưa đạt và đã hoàn thành.
- INS-09: các khoảng tiến độ là **24 / 26 / 25 / 30** người. Cận đầu ngày
  được bao gồm, cận cuối không bao gồm; ngày thiếu hoạt động hiện 0. Quiz v1
  trong khoảng gần nhất có 11 lượt, trung bình **430/11 = 39,0909%**; v2 có
  một lượt **50%**. Không trộn practice, quiz khác, bản không thuộc snapshot,
  kết quả tương lai hoặc trước lần ghi danh vào thống kê Quiz hợp lệ.
- Quyền truy cập: chưa đăng nhập trả 401; Student và giảng viên xem khóa của
  người khác trả 403. Sai ngày/thiếu quizId khi truyền version trả 400; học viên
  không tồn tại trong khóa trả 404.
- Bốn request báo cáo chạy đồng thời qua Gateway thật trả 200; lượt đo cuối
  hoàn tất khoảng **4,8 giây**, không còn timeout trong bộ dữ liệu 105 người.
- Trình duyệt thật: duyệt đủ sáu trang, mở chi tiết, đóng bằng Escape, chọn
  7 ngày, đổi v1/v2, hủy xuất rồi xuất lại ở trang cuối đều hoạt động.
- FE tự động: **173/173 kiểm thử đạt**, gồm 35 ca thuộc reports khi bật capture
  API. Learning BE: **59/59 unit test đạt**; Course: **19/19 HTTP test với
  repository giả lập đạt**. TypeScript, ESLint reports và build FE/BE đều qua.
- CSV: nút xuất trên trình duyệt báo đủ 105 học viên, lấy hai trang 100+5.
  Test `reports-export.live.test.ts` chạy **chính hàm xuất của sản phẩm** với
  hai phản hồi API thật đã lưu, tạo file mẫu. Bộ đọc CSV riêng xác nhận 105 mã
  duy nhất, 12 cột, BOM UTF-8, đúng 2 người hoàn thành và 8 người 100% bài vẫn
  đang học. File mẫu này không được gọi là bản tải đã thu hồi từ trình duyệt.
  Test tự động bổ sung kiểm tra dấu ngoặc kép/xuống dòng, công thức spreadsheet,
  trùng mã, lệch khóa, thay tổng, thiếu trang, API lỗi và hủy trước khi tạo file.
- `OUTDATED`/`RESET` được kiểm tra hiển thị bằng test component; lượt fixture
  trên server này chưa tạo một chu trình sửa khóa/migration mới từ Course.

**Triển khai đã được phê duyệt:** cập nhật lần lượt Learning rồi Course,
không đổi schema hoặc migration database. Bảy container healthy; mỗi lần chỉ
container đã được phê duyệt bị tạo lại. Image cũ và hướng khôi phục vẫn giữ.
Hai image trên server là `lms-learning:ins-reports-20261201` và
`lms-course:roster-20261201`; hồ sơ nằm tại `/opt/lms-backend/hotfixes/`.
Course được vá đúng một câu sắp xếp trên bản đang chạy, giữ các thay đổi
moderation mới có trên server. Chưa commit/push mã nguồn; cần đưa hai bản sửa
vào lần phát hành chính thức tiếp theo để CD không thay chúng bằng bản cũ.

**Kết luận:** có thể đóng phần báo cáo Learning INS-03/06/07/09 trong phạm vi
giao diện, API và dữ liệu học thử đã chốt. Không còn lỗi tái hiện trong các ca
nêu trên sau sửa. Đây không phải kiểm thử tải lớn hoặc toàn bộ luồng làm quiz
thật. Bộ lọc lớp chưa có trên FE vì Course chưa cung cấp class membership;
API hiện trả 503 khi yêu cầu lọc lớp thiếu dữ liệu, không tự trả số liệu giả.

Bằng chứng ngoài repository ở `D:/lms/learning-fe-checks/2026-12-01/`:
`reports-data-fixture.json`, `reports-populated-api-results.json`,
`reports-ui-pagination.json`, `reports-full-fe-tests-final.json`,
`reports-export-105.csv`, `reports-export-105.verification.json` và ảnh trong
`screenshots/`. File fixture không chứa mật khẩu hoặc token.

## CERT-01 đến CERT-07 — Nhận và xem chứng chỉ, kiểm thử ngày 02/12/2026

**Vị trí code:** `D:/lms/lms-fe/src/features/learning/certificates/`.
**Route:** `src/app/(dashboard)/dashboard/certificates/page.tsx` →
`/dashboard/certificates`, dành cho STUDENT.
**Nhánh:** `feat/learning/progress`. Chưa commit/push trong lượt này.

**Kết quả nghiệp vụ:** 43/43 ca API thật và 41/41 ca tự động riêng CERT đạt.
Toàn FE: 213 ca đạt, 1 ca reports tùy chọn được bỏ qua do không bật capture.
Không dùng số ca reports cũ để cộng vào kết quả CERT.
TypeScript, ESLint phần CERT và `npm run build` chuẩn (Turbopack, 22 trang)
đều qua. Lỗi tiến trình CSS của lượt build đầu hết sau khi xóa riêng đầu ra
`.next` cũ và build lại; không sửa cấu hình build hoặc cài thêm thư viện.
**Có thể đóng CERT-01 đến CERT-07 trong phạm vi nghiệm thu được mô tả dưới đây.**

### Phạm vi dữ liệu và nguồn kết quả

- Đăng nhập qua Identity thật; gọi Gateway đã deploy `http://3.104.48.121`.
  Trình duyệt FE local gọi BFF `/api/gateway`, dùng cookie HttpOnly.
- Course, Learning và PostgreSQL trên máy chủ đều là thật. Tiến độ bài và
  kết quả quiz được tạo sẵn trong phạm vi khóa thử; không kiểm thử luồng làm
  quiz/nhận sự kiện từ Quiz trong lượt này.
- Có ba khóa mang tên rõ “Kiểm thử chứng chỉ … · 02/12/2026”, được xuất bản
  để đi qua điều kiện Course của Learning. Chúng có thể xuất hiện trong danh
  mục. Không sửa khóa cũ hoặc đổi vai trò học viên hiện có.
- Tạo một tài khoản học viên khác để thử quyền và một admin riêng để thử
  thu hồi. Admin thử đã được chuyển INACTIVE sau khi kiểm tra. Mật khẩu chỉ
  nằm trong `.env.certificates-test.local` đã được Git bỏ qua.

| Dữ liệu thử | Mã khóa                                | Mục đích                                                                 |
| ----------- | -------------------------------------- | ------------------------------------------------------------------------ |
| Cấp lại     | `94c18c25-a653-4c78-a327-060be5b89634` | Cấp v1, giữ v1 khi cập nhật/học dở v2, cấp v2, thu hồi v2                |
| Giao diện   | `8ca79fd2-1669-4e6f-b76a-ae6bd3b71bd7` | Thử policy tắt ở v1; cấp chứng chỉ đầu tiên qua nút FE khi hoàn thành v2 |
| Lịch sử     | `33524c3e-db02-475e-8fae-e81d49eb6ca4` | 21 bản lịch sử tạo sẵn để kiểm tra hai trang và liên kết bản thay thế    |

Tài khoản `lev350904@gmail.com` hiện có 24 chứng chỉ thử: **3 bản cấp qua API
thật** (v1/v2 khóa cấp lại và bản của khóa giao diện), **21 bản lịch sử seed**.
Không tuyên bố 21 bản seed đã đi qua nghiệp vụ cấp. Đối chiếu capture API cuối:
24 ID riêng biệt, 24 mã xác minh riêng biệt; truy vấn PostgreSQL cuối cũng
xác nhận không có bản trùng user/course/version. Trạng thái cuối: v1 SUPERSEDED,
v2 REVOKED; khóa giao diện còn ACTIVE. Cả 7 container vẫn healthy sau kiểm thử.

### Kết quả theo mã chức năng

| Mã / công dụng                | Tình huống đã kiểm tra                                                                                                                        | Kết quả                                                                                                                                   |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| CERT-01 — xét điều kiện cấp   | Không ghi danh; mới hoàn thành bài nhưng quiz chưa đạt; quiz đạt đúng ngưỡng policy 80/100; progress COMPLETED nhưng certificateEnabled=false | 403/409 đúng trường hợp; chỉ đủ điều kiện mới trả 201                                                                                     |
| CERT-02 — PDF thật            | Tải v1/v2, chữ tiếng Việt, đúng người/khóa/version, render trang và giải mã hình QR; so file tải bằng nút FE với file API                     | File `%PDF-`, MIME/attachment đúng; tên và dấu tiếng Việt hiển thị đủ; file tải FE giống từng byte với API (23.121 byte)                  |
| CERT-03 — danh sách và tải    | 24 bản qua hai trang; xem bản ở trang khác; tài khoản khác tải; phiên hết hạn; tải bản đã thu hồi                                             | Không thiếu/trùng ID; khác tài khoản 404; hết phiên có đường đăng nhập; REVOKED tải lại 409                                               |
| CERT-04 — mã duy nhất         | Cấp v1, cấp v2, trả lại bản đã có, đối chiếu capture cuối                                                                                     | V1/v2 có mã khác nhau; gửi lặp giữ nguyên ID và mã; 24 mã trong capture không trùng                                                       |
| CERT-05 — QR xác minh         | ACTIVE; SUPERSEDED; REVOKED; mã không tồn tại                                                                                                 | ACTIVE hợp lệ hiện hành; SUPERSEDED hợp lệ lịch sử; REVOKED không hợp lệ, dữ liệu công khai null; mã lạ HTTP 200 valid=false/status=null  |
| CERT-06 — chống trùng/cấp lại | Cùng key; key mới cùng version; 6 request đồng thời khi đã có bản; cập nhật Course chưa học lại; học dở v2; đạt v2; thử cấp lại bản REVOKED   | Cùng version chỉ trả một ID; v1 giữ ACTIVE đến khi v2 được cấp thành công; v1 liên kết v2; bản đã thu hồi không được cấp lại cùng version |
| CERT-07 — thu hồi             | Student và Instructor; admin lý do trắng/quá 500 ký tự; admin hợp lệ; gọi thu hồi lặp; QR/PDF sau thu hồi                                     | Student/Instructor 403; dữ liệu sai 400; admin 200 kèm audit; lần lặp giữ audit ban đầu; QR invalid và tải 409; v1 không tự ACTIVE lại    |

### Cấu trúc file và trách nhiệm

```text
src/features/learning/certificates/
  certificates-page.tsx             # QueryClient riêng theo tài khoản; chọn bản, phân trang, làm mới sau cấp
  certificates-data.ts             # Đọc danh sách/ghi danh, kiểm tra quyền sở hữu và tính đầy đủ của các trang
  certificate-list.tsx              # Ô chọn chứng chỉ, ngày/version/status; hiển thị rõ bản được liên kết ngoài trang
  certificate-detail.tsx            # Ghép PDF, metadata, xác minh, bản thay thế; không lùi trạng thái từ dữ liệu cũ
  certificate-pdf.tsx               # Tải bytes, kiểm tra PDF, tạo/dọn Blob URL; nút mở/tải dùng nguyên file server
  certificate-pdf-preview.tsx       # Đọc chính bytes PDF bằng PDF.js có sẵn trong unpdf, vẽ canvas và cung cấp text cho đọc màn hình
  issue-certificate.tsx             # Đọc ghi danh/progress đúng scope, chặn bấm liên tiếp, giữ key khi thử lại, kiểm tra kết quả cùng version
  certificate-verification.tsx      # Nhãn xác minh, kiểm tra lại, sao chép và mở link thật
  certificate-states.tsx            # Loading, lỗi/thử lại, request ID và đăng nhập lại
  certificates.utils.ts            # Nhãn trạng thái, ngày Việt Nam, timeout, khóa và thông báo lỗi
  certificates.css                 # Bố cục desktop/tablet/mobile, khung PDF và trạng thái
  test/
    certificates.fixture.ts         # Dữ liệu nhỏ có kiểu dùng riêng trong test
    certificates-data.test.ts       # 13 ca: sở hữu, đủ trang, tổng thay đổi, trùng ID, hủy và ghi danh
    certificate-pdf.test.tsx        # 4 ca: binary, URL, PDF lỗi/thử lại, response cũ đến muộn
    certificate-pdf-preview.test.tsx # 3 ca: render bytes/text, lỗi xem trước, hủy khi rời
    issue-certificate.test.tsx       # 12 ca: điều kiện, sai scope, double-click, retry cùng key, phiên bản mới
    certificate-detail.test.tsx      # 5 ca: thu hồi, dữ liệu cũ, bản thay thế và ô chọn khác trang
    certificates-page.test.tsx       # 4 ca: toàn luồng danh sách trống → cấp → chọn bản; URL không sở hữu; phân trang; hết phiên
```

Lớp request giữ ở `src/features/learning/api.ts`, lớp service ở
`src/services/learning.service.ts`. Course API/service chỉ bổ sung signal cho
danh sách ghi danh. Không thêm dependency hoặc đổi backend/contract trong lượt này.

### API, ví dụ và luồng người dùng

1. GET `/api/v1/learning/me/certificates?page=1&limit=20`: lấy 20 bản/trang.
   Chọn bản rồi GET `/api/v1/certificates/verify/{code}` và GET
   `/api/v1/learning/me/certificates/{id}/download`. Link tải không gắn token.
2. Mở Yêu cầu cấp → GET `/api/v1/enrollments/me` → GET
   `/api/v1/learning/courses/{id}/progress` của khóa được chọn. FE kiểm tra
   user/course/enrollment/version và trạng thái COMPLETED; backend vẫn xét
   certificateEnabled cùng policy của snapshot ghi danh, không dùng policy mới nhất.
3. Bấm nút → POST `/api/v1/learning/courses/{id}/certificate`, header
   `Idempotency-Key`, không tự gửi tên người học/điểm/trạng thái. Thành công 201,
   chọn bản trả về, tải PDF và làm mới danh sách. Không tự gửi POST khi mở trang.
4. Admin thu hồi qua PUT `/api/v1/admin/certificates/{id}/revocation`, body
   `{ "reason": "Lý do thu hồi" }`. Trang học viên không có nút quản trị này.

**Ví dụ cấp lại dễ hiểu:** bạn học xong v1 và nhận chứng chỉ A. Giảng viên đưa
khóa lên v2 thì A vẫn có hiệu lực. Bạn chọn học lại v2, còn thiếu quiz thì chưa
được cấp B và A vẫn giữ nguyên. Khi đạt yêu cầu v2 và yêu cầu cấp, có B mới;
A chuyển thành bản lịch sử và bấm Xem chứng chỉ thay thế sẽ tới B. Quét QR A
vẫn xác nhận bằng chứng lịch sử; không diễn giải thành bản hiện hành.

**Ví dụ chống cấp trùng:** gửi yêu cầu xong bị timeout, bấm Thử lại giữ cùng key.
Ngay cả gửi key khác hoặc sáu yêu cầu đồng thời khi đã có bản, backend vẫn trả
cùng chứng chỉ theo user/course/contentVersion. FE cũng chặn hai lần click
trong cùng một nhịp xử lý. Đây là hai lớp bảo vệ, database vẫn là lớp quyết định.

**Ví dụ sau thu hồi:** admin thu hồi B, API công khai trả:

```json
{
  "valid": false,
  "status": "REVOKED",
  "courseTitle": null,
  "recipientName": null,
  "issuedAt": null
}
```

Trang giữ bản ghi B, hiện Đã thu hồi, bỏ xem/tải PDF. Gọi download trực tiếp
vẫn 409 CERTIFICATE_REVOKED; gửi lại yêu cầu cấp v2 cùng key hay key mới đều 409. A không tự phục hồi ACTIVE. File PDF người dùng đã tải trước đó vẫn tồn
tại trên máy họ; quét QR là cách biết trạng thái hiện tại, không thể xóa file từ xa.

### Những lỗi đã phát hiện và sửa trong lượt kiểm thử

- Trình duyệt kiểm thử nhận được PDF nhưng phần nhúng object trống. Thay bằng
  canvas dựng từ PDF thật, không dựng giấy bằng HTML. Có lỗi xem trước rõ ràng
  và vẫn tải được file; dọn render task/document khi đổi bản hoặc rời trang.
- Cờ pending chưa đổi ngay có thể nhận hai click liên tiếp. Thêm chốt tức thì
  bằng ref; response cấp phải khớp cả user/course/contentVersion.
- Nhãn xác minh có thể nói ACTIVE trong khi danh sách đã REVOKED/SUPERSEDED.
  Nay cả khung PDF và nhãn xác minh dùng trạng thái chỉ tiến lên.
- Khi bấm bản thay thế nằm ngoài trang đang xem, ô chọn hiện placeholder dù
  phần chi tiết đã đổi. Nay ô chọn ghi rõ bản đang xem và “ngoài trang này”.

### Bằng chứng và giới hạn

Thư mục bằng chứng ngoài repo:
`D:/lms/learning-fe-checks/2026-12-02/certificates/`.

- `api-results-final.json`: 43 ca riêng biệt, không cộng lặp những lần chạy lại.
- `api-state.json`: capture trả về thật và trạng thái trước/sau, không lưu token.
- `qr-decoded.json`: URL giải mã bằng jsQR từ ảnh render của PDF v1/v2; đã đối
  chiếu đúng mã và endpoint được gọi trong kiểm thử ACTIVE/SUPERSEDED/REVOKED.
- `captured-evidence-audit.json`: đối chiếu ID/mã/trạng thái từ capture cuối.
- `qr-after-revocation.json`: gọi lại đúng URL đã giải mã từ hình QR của PDF,
  xác nhận trực tiếp v1 SUPERSEDED/valid=true và v2 REVOKED/valid=false.
- `certificate-v1.pdf`, `certificate-v2.pdf`, `certificate-ui.pdf` và ảnh render:
  chữ tiếng Việt rõ, tên khóa/người/phiên bản đúng, QR không bị cắt.
- `download-proof.json`: file bấm tải từ FE trùng từng byte với PDF API.
- `fe-test-results.json`: 213 ca FE đạt, 1 ca reports tùy chọn bỏ qua.
- `ui-production-final.jpg`: mở lại bản `npm run start` sau build chuẩn, PDF
  thật hiển thị và dữ liệu 24 chứng chỉ tải đúng; console không có lỗi.
- `ui-active-desktop.jpg`, `ui-active-tablet.jpg`, `ui-active-mobile.jpg`,
  `ui-revoked-desktop.jpg`, `ui-history-cross-page.jpg`: rà trình duyệt thật.
  Không tràn ngang ở 1280/768/390px; PDF và nút tải xuất hiện đúng khi ACTIVE,
  REVOKED không còn nút tải. Bản lịch sử và liên kết khác trang mở đúng bản.

Đây là nghiệm thu CERT với dữ liệu thử có kiểm soát, API triển khai thật và FE
local; không phải kiểm thử tải lớn hoặc toàn bộ chu trình Quiz/Course xuất bản.
QR hiện mở API JSON công khai như contract; chưa có trang xác minh HTML riêng.
Danh sách thiếu tên khóa/người nhận snapshot; dùng mã khóa/version/ngày để chọn,
không tự điền trường Figma thiếu backend. PDF do backend lưu là nguồn chính.

Lượt đối chiếu bổ sung ban đầu tạm dừng do phê duyệt tự động báo hết hạn mức;
sau đó đã được phê duyệt và chạy thành công, gồm truy vấn DB/health và gọi đúng
URL QR sau giải mã. Không còn bước kiểm tra bắt buộc bị chặn ở cuối lượt này.

## PRG-05 — sửa 504, kiểm thử API/UI và đối chiếu Figma, 02/12/2026

**Vị trí FE:** `src/features/learning/dashboard/`, route `/dashboard`.
**Vị trí bản sửa BE:** `services/learning-service/src/database/dashboard-evidence.ts`,
`src/modules/progress/progress.service.ts` và
`src/modules/progress/dashboard/dashboard.controller.ts` trong repo backend.
**Trạng thái:** đã sửa và deploy Learning, đạt lượt kiểm thử xác nhận bên dưới.
Các ghi chú 504 ở lượt cũ phía trên là lịch sử trước bản sửa này.

**Nguyên nhân và cách sửa.** Server tổng hợp tuần tự 7 khóa, đọc 35 lần bằng
chứng PostgreSQL và mất 11,536 giây trong lần đo. Trước sửa, 7/7 lượt qua
Gateway trả 504. Bản mới lấy cấu trúc đúng `enrollment.contentVersion` với tối
đa 4 tác vụ đồng thời rồi đọc cả nhóm trong một snapshot `REPEATABLE READ`.
Còn 5 truy vấn bằng chứng, 9 câu SQL khi tính cả giao dịch và thời gian
snapshot. Dùng lại luật tiến độ, policy, checkpoint và quiz hiện có.

**API:** `GET http://3.104.48.121/api/v1/learning/me/dashboard`, Bearer token
Identity thật. Trả `200` với `data.courses`, `data.recentQuizzes`, `data.updatedAt`.
Không token hoặc token sai trả `401`; học viên chưa ghi danh nhận hai mảng rỗng.

**Ví dụ dễ hiểu.** Học viên có 7 khóa. Trước đây hệ thống lần lượt tìm dữ liệu
khóa 1 rồi khóa 2 đến khóa 7, trang có thể chờ quá lâu và báo lỗi. Bây giờ đọc
theo nhóm nên vẫn trả đúng 7 khóa, số bài và vị trí học tiếp, nhưng giảm số lần
chờ database. Bản sửa không tự cộng tiến độ hoặc mở chương chưa đủ điều kiện.

| Kiểm tra                                                | Kết quả                                                                                                                                                    |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Test mới backend với provider giả                       | 14/14 unit và 8/8 HTTP audit đạt; build Learning đạt.                                                                                                      |
| Nest chạy tách biệt với Identity/Course/PostgreSQL thật | 3 lượt thường và 3 lượt đồng thời trả 200, kết quả trùng dữ liệu bản cũ; thường 3,9–4,5 giây.                                                              |
| API sau deploy                                          | 31/31 đạt: quyền truy cập, rỗng, 14 lượt Dashboard qua Gateway, 7 API tiến độ từng khóa để đối chiếu, đăng nhập FE, 4 lượt qua BFF và 2 lượt render trang. |
| Giao diện                                               | Thử lại, Làm mới và reload thành công; desktop 1440, tablet 768, mobile 390px không tràn ngang, console không có lỗi.                                      |
| Dữ liệu hiện trên trang                                 | 7 khóa ghi danh; 4 hoàn thành; 4 bài bắt buộc hoàn thành; 1 quiz gần đây 80%; 3 khóa chưa bắt đầu hiện trong phần học tiếp.                                |
| Triển khai                                              | Chỉ thay Learning; 7 container healthy, 6 container khác giữ nguyên ID. Không đổi schema hoặc dữ liệu.                                                     |

**Độ trễ và giới hạn.** Không có 504 trong lượt xác nhận. 14 lượt trực tiếp
qua Gateway có trung vị 5,769 giây, nhanh nhất 4,647 giây và một lượt chậm
11,357 giây vẫn trả 200. Bốn lượt BFF mất 4,159–4,501 giây. Đây là kiểm thử
chức năng với dữ liệu thử trên service/database thật, chưa phải kiểm thử tải
lớn hay toàn bộ chu trình làm quiz thật.

### Đối chiếu trực tiếp Figma frame 68-3

Đã mở thiết kế công khai ở mức 100%, đọc phần đầu và danh sách học tiếp.
Không chỉnh sửa file Figma. Giao diện tương đồng về nền nhạt, màu xanh, thẻ
trắng, nhóm 4 thống kê, thanh tiến độ, nút học và bố cục chính/cột phụ;
**chưa giống hoàn toàn về kích thước, nội dung và các khối**.

| Phần Figma                                                        | Giao diện hiện tại và lý do                                                                                                       |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Giờ học tuần, tăng trưởng, top 5%, mục tiêu tháng, lịch trực tiếp | Không có trường/API Learning tương ứng, tiếp tục bỏ theo yêu cầu chủ dự án. Không dựng số giả.                                    |
| Thẻ thống kê                                                      | Dùng số khóa đang học/hoàn thành, bài đã hoàn thành và điểm quiz gần đây; không đổi số bài thành số giờ.                          |
| Hoạt động hỗn hợp, forum/assignment/certificate                   | Cột phụ dùng bước học tiếp và quiz gần đây có dữ liệu API; không dựng timeline chưa có backend.                                   |
| Ảnh, tên khóa, danh mục và người dạy mẫu                          | Dùng dữ liệu Course thật. Khóa thiếu ảnh hiện biểu tượng thay thế; không dùng ảnh stock để giả dữ liệu.                           |
| Lời chào và banner mời làm giảng viên                             | Không thêm lời chào trang trí; banner thuộc luồng khác, không mở rộng phạm vi ba màn Learning.                                    |
| Header/sidebar và bộ lọc catalog                                  | Dùng thành phần chung hiện có; menu theo vai trò Student và catalog Course. Không nhận thêm các menu Admin/Instructor từ ảnh mẫu. |

**Bằng chứng:** thư mục `D:/lms/learning-fe-checks/2026-12-02/dashboard/`, gồm
`DASHBOARD-REPORT.md`, `public-api-summary.json`, `public-api-results.json`,
`dashboard-after-desktop.jpg`, `dashboard-after-tablet.jpg`,
`dashboard-after-mobile.jpg`, `figma-dashboard-top.jpg`,
`figma-dashboard-continue.jpg`. Không đưa token hoặc env vào báo cáo.

**Bàn giao:** hai repo vẫn ở `feat/learning/progress`; chưa commit/push bản sửa
backend trong lượt này. Server đang dùng `lms-learning:dashboard-20261202`
trên nền release `96eed2b`. Cần đưa bản sửa nguồn vào lần phát hành chính thức
để CD không ghi đè bản vá. Có thể khép lỗi 504 trong phạm vi đã kiểm thử; còn
theo dõi độ trễ khi có tải thật và không tuyên bố giao diện giống Figma 100%.

## INS-09 — tên Quiz và bổ sung dữ liệu thử, 02/12/2026

**Vị trí code:** `src/features/learning/reports/reports.api.ts`,
`course-report.tsx`, `report-charts.tsx`. Nhánh `feat/learning/progress`.

**Đã sửa:** nhãn quiz lấy tên từ `GET /api/v1/quizzes/{quizId}`, kiểm tra đúng
khóa và đúng `assessmentVersion`. Nếu phiên bản đó không còn metadata Quiz,
tra tên item QUIZ trong outline Course theo đúng cặp ID/phiên bản. Không dùng
title phiên bản mới để gắn cho bản cũ; nếu cả hai nguồn thiếu, giữ mã rút gọn.
Chỉ dùng API công khai với phiên giảng viên. Tên được tải độc lập, tối đa bốn
request đồng thời; lỗi metadata không làm mất biểu đồ/điểm đã tải. Cache có
viewer/khóa/quiz và phiên bản. Lượt này chỉ đổi tên và thêm dữ liệu, chưa đổi
khối chọn quiz thành bảng danh sách như Figma.

**Dữ liệu mới:** khóa nháp riêng `Learning · Báo cáo 3 Quiz thử · 02/12/2026`,
ID `ff10a09a-1677-4701-9565-a98407b05ba3`, thuộc tài khoản giảng viên thử.
Khóa ở contentVersion 11 sau khi soạn nội dung; bốn lượt ghi danh và tiến độ
được gắn đúng bản 11. Không xuất bản, không thay dữ liệu khóa/chứng chỉ cũ.
Quiz và item được tạo qua API Course/Quiz; chín hoàn thành bài và 13 kết quả
chấm được seed riêng để thử báo cáo, không phải lượt nộp Quiz thật.

| Quiz                       | Lượt đã chấm | Điểm TB toàn kỳ của dữ liệu thử |
| -------------------------- | -----------: | ------------------------------: |
| Quiz 1: Kiến thức nền tảng |            6 |                          73,33% |
| Quiz 2: Vận dụng kiến thức |            4 |                          76,25% |
| Quiz 3: Tổng kết khóa học  |            3 |                             60% |

**Ví dụ:** mở Báo cáo của khóa thử, chọn “Quiz 2: Vận dụng kiến thức · v1”;
phần thống kê nhận đúng bốn lượt, các khoảng điểm `[0,0,1,3]` và bảng điểm
theo ngày. Điểm trung bình toàn kỳ tính có trọng số theo số lượt từng ngày;
không lấy trung bình cộng các trung bình ngày khi số lượt khác nhau.

**Xác nhận:** ba API metadata trả 200 và đúng tên/khóa. API analytics trả 200
sau 6,169 giây, đúng 4 học viên, 3 quiz, đủ 13 lượt, các khoảng điểm và điểm
trung bình khớp fixture. TypeScript và ESLint ba file thay đổi đạt. Chưa chạy
lại bộ unit toàn FE trong lượt này. Build production bị lỗi cache CSS cũ;
sau khi xóa riêng `.next`, lỗi CSS hết nhưng tải Google Fonts lỗi DNS. FE đã
khởi động lại bằng `next dev` tại cổng 5173, dùng font dự phòng; `/login` và
route Reports trả 200. Không tuyên bố đã có production build mới thành công.

**Giới hạn phát hiện:** khóa báo cáo cũ 105 học viên trả 504 trên image server
hiện tại. Không sửa/triển khai lại backend báo cáo trong lượt thêm dữ liệu này.
Dataset mới không thay thế nghiệm thu 105 học viên. Không sửa backend/contract
và chưa commit/push thay đổi FE mới. Bằng chứng ngoài repo:
`D:/lms/learning-fe-checks/2026-12-02/report-quiz-names/fixture.json`,
`analytics-response.json`, `verification.json` và log FE.

## CERT-02/03/05 — giao diện Figma, PDF dọc và watermark, 02/12/2026

**Trạng thái:** đã sửa FE, đã triển khai riêng renderer PDF của Learning theo
phê duyệt và cấp thử thành công. Hai repo giữ `feat/learning/progress`; chưa
commit/push source mới trong lượt này. FE chạy local bằng `next dev` cổng 5173.

### Vị trí và công dụng

| File trong `src/features/learning/certificates/` | Tác dụng                                                                                                                                       |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `certificate-detail.tsx`                         | Vùng xem giấy và thông tin ở cột chính; cột phải chứa tải PDF, xác minh và yêu cầu cấp. Giữ luật ACTIVE/SUPERSEDED/REVOKED.                    |
| `certificate-pdf-context.tsx`                    | Tải một lần PDF thật cho chứng chỉ đang chọn; vùng xem và nút tải dùng chung Blob/URL. Hủy request và thu hồi URL khi đổi chứng chỉ/rời trang. |
| `certificate-downloads.tsx`                      | Nút tải PDF trong cột phải theo Figma, dung lượng tính từ file thật; có mở PDF lớn, không thêm tải PNG/LinkedIn giả.                           |
| `certificate-pdf.tsx`                            | Xem bản PDF và thanh mở bản lớn dưới giấy. Giữ kiểm tra chữ ký `%PDF-`, loading, lỗi và thử lại.                                               |
| `certificate-pdf-preview.tsx`                    | Vẽ trực tiếp PDF xuống canvas; tỷ lệ lấy từ trang PDF thực tế để hỗ trợ cả giấy ngang đã cấp và mẫu dọc mới.                                   |
| `certificates.css`                               | Màu/viền/khối tải/cột thông tin, picker gọn; tự xếp lại trên tablet/điện thoại. Không sửa shell chung.                                         |

**Backend:** `D:/lms/lms-backend/services/learning-service/src/modules/certificates/pdf/certificate-pdf.ts`.
Renderer mới A4 dọc, nhãn Lumina LMS, viền góc mảnh, tên người nhận, ô tên khóa,
ngày cấp/phiên bản và QR thật. Hình mờ vòng tròn/quyển sách được vẽ vector
phía sau nội dung, không phải con dấu pháp lý hoặc chữ ký người cấp. Font
Be Vietnam Pro nhúng trong PDF, không phụ thuộc Google Fonts lúc mở giấy.

**Những mục Figma tiếp tục bỏ:** điểm cuối khóa, xếp loại, số giờ/module,
chữ ký/tên người ký mẫu, blockchain, tải PNG và LinkedIn vì chưa có dữ liệu/
API tương ứng. Không sửa contract hay luật cấp/chống trùng/thu hồi.

### Luồng và ví dụ

1. Học viên chọn chứng chỉ; FE đọc danh sách của tài khoản và xác minh trạng thái.
2. Bản còn xem được tải qua `GET /api/v1/learning/me/certificates/{id}/download`.
   Vùng xem và nút tải sử dụng cùng file. Bản REVOKED không khởi tạo provider
   PDF, không có canvas hoặc nút tải.
3. Học viên đủ điều kiện yêu cầu cấp qua `POST /api/v1/learning/courses/{id}/certificate`
   với Idempotency-Key. Chỉ PDF mới cần dựng dùng mẫu dọc; file đã lưu trong
   database tiếp tục trả đúng bytes đã lưu, không tự thay theo UI.
4. QR trong PDF trỏ `GET /api/v1/certificates/verify/{code}`; không đổi đường
   dẫn QR hay quyền xác minh công khai.

**Ví dụ dễ hiểu:** An có giấy ngang được cấp hôm trước. Hôm nay hệ thống đổi
mẫu, An tải lại vẫn nhận nguyên giấy cũ. Khi An hoàn thành một khóa khác và
được cấp chứng chỉ mới, giấy mới có khổ dọc và watermark. Đổi mẫu giấy không
cho An xin thêm một chứng chỉ cho cùng phiên bản đã cấp.

### Kết quả đã xác nhận

- Build Learning đạt; TypeScript FE và ESLint các file thay đổi đạt. Không
  chạy lại toàn bộ unit/E2E của ba màn trong đợt sửa giao diện này.
- Đã render/quan sát bản tên ngắn và tên khóa dài: một trang A4 dọc, chữ Việt
  không mất dấu, không tràn khung, watermark không che nội dung.
- Server dùng `lms-learning:certificate-portrait-20261202` trên nền image
  Dashboard đã sửa 504. Overlay chỉ một `certificate-pdf.js`, không đổi DB
  schema, contract hoặc các hàm nghiệp vụ khác. 7 container healthy, 6 dịch
  vụ khác không đổi ID; rollback tại `/opt/lms-backend/hotfixes/certificate-portrait-20261202/`.
- Khóa có nhãn thử riêng `Chứng chỉ mẫu Figma · 02/12/2026`, ID
  `b0645e57-10ec-4522-bdd9-31fb78ad2a59`, phiên bản 5. Điều kiện hoàn thành bài
  được seed giả lập riêng sau khi API completion gặp 504; **không coi là
  kiểm thử hoàn thành bài qua API thành công**. Cấp chứng chỉ, gửi lặp, danh
  sách, download và verify chạy API thật với Student/Identity thật.
- Chứng chỉ mới ID `ab775ed3-47ed-44c7-b602-053acbcc9c82`: ACTIVE; gửi lại cùng
  key nhận cùng ID/code, có trong danh sách; PDF 25.369 bytes, A4 dọc 1 trang.
- Giải mã QR từ ảnh PDF vừa tải rồi gọi đúng URL: HTTP 200, valid=true, ACTIVE.
- PDF cũ ID `8f1cf05a-3eb8-462e-8b62-2793fcb0d0e6` trước/sau cập nhật trùng bytes;
  SHA-256 `5eed12df05b646ffd2db27a9cac703f7fb6f98d5326a4dc474f98f01bd31b8a2`.
- Browser thật đã kiểm tra 1280/768/390px, không tràn ngang. PDF ngang cũ vẫn
  đúng tỷ lệ. Chọn chứng chỉ REVOKED: không canvas, không link Tải PDF.
  Bấm tải từ cột phải mới: file trùng bytes PDF API. Console không có lỗi.

**Bằng chứng:** `D:/lms/learning-fe-checks/2026-12-02/certificate-figma-redesign/`
gồm `deployment.json`, `issued-verification.json`, `qr-check.json`,
`download-proof.json`, ảnh `ui-desktop-final.jpg`, `ui-tablet.jpg`,
`ui-mobile.jpg`, `ui-old-landscape.jpg`, `ui-revoked.jpg` và PDF thật
`output/pdf/certificate-issued-portrait.pdf`. Dữ liệu fixture/preview chỉ
phục vụ kiểm tra; không đưa token/env vào báo cáo hoặc Git.

**Giới hạn:** giao diện gần Figma trong các trường hiện có, không tuyên bố
giống từng pixel hoặc có chức năng Figma mà backend chưa hỗ trợ. Production
build FE vẫn chưa chạy lại thành công do DNS Google Fonts từ lượt trước;
trang hiện chạy dev. Cần đưa source renderer mới vào phát hành chính thức
để CD không thay bản vá trên server bằng mẫu cũ.

## CERT-03 — Hiển thị tên chứng chỉ trong danh sách (02/12/2026)

**Vị trí:** `src/features/learning/certificates/certificate-list.tsx`,
`certificate-detail.tsx` và `src/lib/contracts/learning.ts`.
**Trạng thái:** hoàn thành bổ sung tên trên FE local và API Learning đã deploy;
source vẫn ở `feat/learning/progress`, chưa commit/push trong lượt này.

Danh sách và tiêu đề dùng `courseTitle` được lưu tại thời điểm cấp, nên tên
vẫn đúng khi khóa đã đổi tên, chứng chỉ đã được thay thế hoặc bị thu hồi.
API danh sách của chủ chứng chỉ trả thêm trường này; bản FE vẫn có fallback
mã khóa nếu kết nối backend cũ chưa trả tên. Không gọi Course mới nhất hoặc
gọi API xác minh từng dòng để lấy tên.

**Ví dụ:** ô chọn trước đây là `Khóa b0645e57 · v5…`, nay hiển thị
`Chứng chỉ mẫu Figma · 02/12/2026 · v5…`. Bản đã thu hồi vẫn có tên để người
dùng nhận ra; việc có tên không mở lại quyền tải PDF.

**Đã xác nhận:** API thật trả đủ tên cho 25/25 chứng chỉ, gồm ACTIVE,
SUPERSEDED và REVOKED; browser sau tải lại hiển thị tên trong ô chọn và tiêu
đề. PDF chứng chỉ dọc đã cấp giữ nguyên bytes. TypeScript và ESLint các file
FE thay đổi đạt; không chạy thêm unit/E2E. Learning được cập nhật riêng,
7 container healthy, 6 container khác không thay ID. Bằng chứng:
`D:/lms/learning-fe-checks/2026-12-02/certificate-names/` gồm
`verification.json`, `deployment.json`, `ui-certificate-names.jpg`.

## CERT-05 — Trang xác minh chứng chỉ công khai (02/12/2026)

**Vị trí thư mục/file:**

- `src/app/certificates/verify/[code]/page.tsx`: route kết quả từ liên kết.
- `src/app/certificates/verify/page.tsx`: nhận mã từ form, chuyển sang route kết quả.
- `src/features/learning/certificates/public-verification/public-verification.tsx`:
  giao diện, đọc API không đăng nhập, trạng thái và form nhập mã.
- `src/features/learning/certificates/public-verification/public-verification.css`:
  giao diện riêng trong cùng folder, tương thích cấu hình CSS của dự án.
- `src/features/learning/certificates/certificates.utils.ts` và
  `certificate-verification.tsx`: liên kết FE và sao chép URL theo tên miền FE đang mở.

**Trạng thái:** hoàn thành FE local trên nhánh `feat/learning/progress`, chưa
commit/push hoặc deploy FE trong lượt này. Không thay backend/DB/PDF.

**Công dụng và luồng:** người nhận mở `/certificates/verify/{code}` mà không
cần tài khoản. Server FE gọi công khai
`GET /api/v1/certificates/verify/{code}` với timeout 12 giây, không gửi token
hay cookie người xem; API client dùng no-store. Kết quả nằm trong Suspense,
không lưu bằng use-cache. Trang không đi qua layout Dashboard hoặc proxy đăng
nhập; metadata noindex/no-referrer. Bấm Kiểm tra lại tải mới từ server.

- ACTIVE + valid: hiển thị có hiệu lực, tên khóa và ngày cấp.
- SUPERSEDED + valid: hiển thị bản đã thay thế, giải thích bằng chứng lịch sử.
- REVOKED: hiển thị không còn hợp lệ, không hiện thông tin chứng chỉ đã bị ẩn.
- Không tìm thấy/sai định dạng: hiển thị không tìm thấy; không coi là lỗi kết nối.
- Lỗi kết nối/timeout/429: chưa có kết luận, cho thử lại. Không gán là hợp lệ
  hoặc không hợp lệ khi chưa lấy được kết quả.

Form GET nhận mã 32 ký tự theo định dạng backend. Không tải PDF hoặc tra dữ
liệu riêng để bổ sung tên người nhận: API công khai hiện trả recipientName=null.
Mã hợp lệ, trạng thái, tên khóa và ngày cấp đều lấy từ phản hồi backend.

**Ví dụ dễ hiểu:** An gửi liên kết xác minh từ trang Chứng chỉ cho nhà tuyển
dụng. Họ mở được mà không đăng nhập, thấy tên khóa, ngày cấp và "Chứng chỉ có
hiệu lực". Nếu giấy đã bị thu hồi, cùng liên kết hiển thị "Chứng chỉ đã thu
hồi". Nếu khóa có bản cấp mới, giấy cũ hiển thị "Chứng chỉ đã được thay thế".

**Rà giao diện thực tế:** đã mở nút liên kết từ Dashboard và quan sát đủ
ACTIVE/SUPERSEDED/REVOKED/mã không tồn tại bằng API đang deploy. Form nhập mã
đã chuyển đúng trang. Mở bằng host 127.0.0.1 không có phiên localhost vẫn trả
ACTIVE. Bản 390px không tràn ngang; kích thước mặc định cũng đã quan sát.
Nút sao chép hiện thông báo thành công; công cụ đọc clipboard không đọc lại
được nội dung nên không ghi nhận đã đối chiếu bytes clipboard. TypeScript và
ESLint các file thay đổi đạt; không thêm/chạy bộ unit/E2E hoặc production build.
Ảnh tại `D:/lms/learning-fe-checks/2026-12-02/certificate-public-verification/`:
`ui-active.jpg`, `ui-mobile.jpg`, `ui-superseded.jpg`, `ui-revoked.jpg`.

**Giới hạn bàn giao:** trang mới hiện ở FE local. Khi deploy FE, nút chia sẻ
tự dùng tên miền FE đang mở. QR trong PDF đã cấp vẫn trỏ API như khi cấp, vì
file đã lưu không bị sửa. Muốn QR của giấy cấp mới mở trang FE cần cấu hình/
thay renderer URL sau khi có địa chỉ FE công khai; lượt này chưa làm thay đổi đó.

## Kiểm thử và kiểm kê chức năng trước khi push Learning — 02/12/2026

**Phạm vi:** ba màn riêng Dashboard, Báo cáo và Chứng chỉ; kèm trang xác minh
công khai thuộc CERT-05. Không đưa Học bài chi tiết, file AI agent hoặc env
vào đợt commit này. Thư mục lần lượt là `src/features/learning/dashboard/`,
`reports/`, `certificates/`; route xác minh ở `src/app/certificates/verify/`.

### Đối chiếu từng chức năng

| Mã / phần        | Đã có trong code                                                                                                                | Kết quả / phạm vi kiểm chứng                                                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PRG-05 Dashboard | Số khóa đang học/hoàn thành, số bài, điểm quiz gần đây; ba khóa học tiếp, bước kế tiếp, làm mới; rỗng/lỗi/hết phiên             | 8 test FE; API thật ba lượt trả 200, dữ liệu đúng tài khoản. Việc học bài/làm quiz nằm ở trang ghép của nhóm.                                                                 |
| INS-03           | Danh sách theo số bài hoàn thành, phân trang, mở chi tiết bài hoàn thành và lần học gần nhất                                    | API thật đọc 100+5 = 105 người riêng biệt, chi tiết 200; UI test sáu trang 20+20+20+20+20+5.                                                                                  |
| INS-06           | Số học viên, tỷ lệ hoàn thành, tiến độ bài trung bình                                                                           | API thật trả 200; tổng và trung bình đối chiếu lại với 105 dòng danh sách.                                                                                                    |
| INS-07           | Kỹ năng yếu, số người đủ bằng chứng, tỷ lệ yếu                                                                                  | API thật 200; tỷ lệ đối chiếu weakLearnerCount/assessedLearnerCount. Không tính người thiếu bằng chứng là yếu.                                                                |
| INS-09           | Lọc ngày/khóa, biểu đồ phân bố và bài hoàn thành, điểm theo quiz/assessmentVersion; tên quiz đúng phiên bản; CSV toàn danh sách | API ba quiz thử đúng tên, số lượt và phân bố. Hàm CSV thật đọc hai trang API vừa capture, xuất đủ 105 người với BOM UTF-8. Bộ Reports 35 test đạt.                            |
| CERT-01          | Yêu cầu cấp khi đủ điều kiện; kiểm tra bản ghi danh/version và thông báo từ policy server                                       | Có giao diện và 12 test nhóm issuance (gồm CERT-06), hồi quy mock backend. Không tạo chứng chỉ hoặc quiz mới trong lượt này.                                                  |
| CERT-02          | Xem PDF thật, tải/mở PDF cùng một bản, khổ dọc mới/khổ ngang cũ, font Việt, watermark                                           | Test hai tỷ lệ PDF, một request cho preview+nút tải, lỗi binary và hủy response cũ; PDF trên server trùng hash file đã cấp, 1 trang A4 dọc, chữ Việt và QR đọc được.          |
| CERT-03          | Danh sách, chọn giấy, tên snapshot, trang trước/sau, liên kết giấy ngoài trang hiện tại                                         | API đủ 25 bản có tên; test tên của bản thu hồi/chọn khác trang.                                                                                                               |
| CERT-04          | Mã xác minh do backend tạo, FE hiển thị đúng mã                                                                                 | FE không tự sinh mã xác minh; nhóm mock chống trùng và mã duy nhất đạt.                                                                                                       |
| CERT-05          | Trạng thái xác minh, mở/sao chép liên kết FE, trang public không đăng nhập, nhập mã, thử lại                                    | 10 test mới cho public/privacy/copy/tên; API thật ACTIVE/SUPERSEDED/REVOKED/unknown đúng. Copy URL được đối chiếu trong unit test với clipboard mock.                         |
| CERT-06          | Giữ giấy cũ khi chưa đạt bản mới; bấm yêu cầu có Idempotency-Key, retry cùng key; xem bản thay thế                              | Đã có, hồi quy issuance và backend mock đạt; API xác nhận giấy lịch sử SUPERSEDED. Không cấp lại v2 mới trong lượt này.                                                       |
| CERT-07          | FE phản ánh thu hồi và chặn preview/download; backend chỉ admin thu hồi                                                         | API xác minh invalid/REVOKED và tải trả 409. Quyền admin/mutation được kiểm tra ở mock và đợt API trước; không tạo trang quản trị admin trong ba màn học viên/giảng viên này. |

**Kết luận về tính năng:** đã có các luồng của ba màn theo API/phạm vi đã
chốt. Những phần Figma không có dữ liệu backend (doanh thu, khó từng câu,
đỗ lần đầu, chữ ký/xếp loại...) tiếp tục bỏ theo thống nhất. Biểu đồ quiz
hiện chọn từng quiz/phiên bản; chưa đổi thành bảng danh sách đúng bố cục Figma.
Không đánh đồng "có chức năng" với "giống từng pixel" hoặc "đã deploy FE".

### Lỗi tìm được và xử lý

1. Test giao diện báo cáo chưa mock export `reportQuizKey` sau khi thêm tên
   quiz: cập nhật partial mock, bổ sung đối chiếu tên v1/v2. Đây là lỗi test.
2. **504 thực trên server INS-03/06/07/09:** image hiện hành còn logic đọc từng
   học viên. Course trả 100 người khoảng 782ms, nhưng Learning 20 người mất
   17.616ms, 100 người quá 45 giây; Gateway trả 504 sau 8 giây. Source nhánh
   Learning đã có batch; image Dashboard trước đó chỉ mang bản sửa Dashboard.
   Áp dụng riêng ba file JS của Reports/Progress/Mastery bằng phương thức AST,
   giữ nguyên các method khác và các bản vá PDF/tên/Dashboard. Không sửa DB.
   Image mới `lms-learning:reports-batch-20261202`; 7 container healthy và 6
   container khác không đổi ID; rollback tại
   `/opt/lms-backend/hotfixes/learning-reports-batch-20261202/rollback.yml`.
3. Sau cập nhật: 23/23 API check trên Gateway trong máy chủ đạt, gồm 100+5
   học viên, detail, statistics, weak-skills, quiz và CERT. Trang 100 khoảng
   2,9 giây, trang 5 khoảng 2,4 giây; thống kê/kỹ năng yếu khoảng 3,1–3,4 giây.
   Dashboard ba lượt 200, khoảng 4–6 giây; không coi đây là kiểm thử tải lớn.
4. Kiểm tra lại qua IP công khai cũng đạt: verify 200 (~12,1s), đăng nhập
   giảng viên 200 (~8,9s), báo cáo 100 người 200 (~5,2s). Có độ trễ đường
   truyền máy–server; kết quả này không thay cho kiểm thử tải/độ ổn định dài hạn.

### Kiểm tra và giới hạn bàn giao

- FE: **96 test đạt** (Dashboard 8, Reports 35, Certificates 53), gồm một
  test CSV dùng capture 105 học viên mới đọc từ server sau sửa 504. Không chạy
  toàn bộ bài test các service/trang của thành viên khác.
- Backend: build Contracts và Learning đạt; mock HTTP **22/22** đạt. Lần chạy
  đầu bị môi trường chặn socket; chạy lại với quyền kết nối nội bộ đã đạt.
- TypeScript FE, ESLint phần thay đổi, Prettier và diff whitespace đạt.
- PDF: SHA-256 `783aeea16f25d46ed5a1d1a4888084dd0d98a4025b45a0df84e17ac11931d263`
  khớp bytes server; render và quan sát tiếng Việt/watermark; giải mã QR đúng
  code và API xác minh ACTIVE. Không sửa lại PDF đã cấp.
- **Production build FE chưa đạt:** tải hai font Google bị lỗi kết nối/time
  out trên máy. Đã thử DNS tạm thời, không đổi source/config font hoặc tắt TLS.
  Typecheck/test đạt không thay thế được production build.
- Trình duyệt của chat không còn khả dụng để rà lại toàn bộ UI trong lượt
  này. Ảnh UI/responsive của các lượt trước vẫn là bằng chứng cũ, không tính
  là vừa chụp lại. Chưa kiểm chứng lại thao tác tải CSV bằng browser hôm nay;
  đã chạy chính hàm xuất CSV với dữ liệu API mới và đọc file thu được.
- FE chưa deploy; URL chia sẻ dùng origin FE đang mở nên local chỉ dùng trên
  máy này. QR PDF hiện còn trỏ API, không tự chuyển thành trang public mới.
- Source được commit theo Báo cáo và Chứng chỉ vào đúng nhánh
  `feat/learning/progress`; chưa coi các mục triển khai/font/QR nêu trên là đã
  hoàn tất. Không đưa env, file AI agent, Dockerfile ngoài phạm vi hoặc player.

**Bằng chứng:** `D:/lms/learning-fe-checks/2026-12-02/final-learning-push/`
gồm `remote-api-results.json`, `reports-api-pages.json`, `learners-105.csv`,
`report-probe-results.json`, `report-deployment.json`, `report-patch-manifest.json`,
`pdf-check.json`, `portrait-verified.png`; không chứa mật khẩu/token trong báo cáo.

## Đổi địa chỉ backend FE sang HTTPS — 02/12/2026

**Mã chức năng/phạm vi:** PRG-05 Dashboard; INS-03/06/07/09 Báo cáo;
CERT-01–07 Chứng chỉ, gồm trang công khai CERT-05.

**Vị trí thư mục/file:**

- `.env.local`: cấu hình riêng trên máy, không theo dõi bằng Git.
- `.env.example`: mẫu địa chỉ backend đã đổi trên máy, giữ ngoài đợt commit
  theo yêu cầu không đẩy file env; người nhận code đặt biến theo README.
- `README.md`: hướng dẫn cấu hình hai biến gateway cùng địa chỉ.
- `src/lib/gateway-config.ts`: code hiện có đọc địa chỉ gateway từ env.
- `src/lib/api-client.ts` và `src/app/api/gateway/[...path]/route.ts`:
  luồng API hiện có, không cần đổi từng endpoint.
- `src/features/learning/certificates/public-verification/public-verification.tsx`:
  thêm `await connection()` trước khi đọc trạng thái chứng chỉ.
- `src/features/learning/certificates/test/public-verification.test.tsx`:
  thêm ca xác nhận không gọi xác minh trước khi nhận yêu cầu thực.

**Cấu hình và cách hoạt động:** hai biến `NEXT_PUBLIC_API_URL` và
`API_GATEWAY_URL` cùng là `https://savlivo.online`, không có `/api/v1` ở cuối.
FE đã khởi động lại để nạp cấu hình. Browser vẫn gọi `/api/gateway/...` cùng
origin của FE; lớp API phía server chuyển tiếp tới gateway HTTPS mới. Đăng
nhập và giữ phiên vẫn dùng cookie HttpOnly. Không đưa token vào HTML hoặc env
public. Source/config runtime không còn IP cũ; những địa chỉ IP trong ghi nhận
kiểm thử cũ bên trên là lịch sử.

**Ví dụ dễ hiểu:** người học mở Dashboard local, bấm làm mới. FE gửi yêu cầu
đến `/api/gateway/learning/me/dashboard`; FE server lấy dữ liệu từ
`https://savlivo.online/api/v1/learning/me/dashboard` và trả lại đúng người
đang đăng nhập. Không cần mở backend trên máy. Link tải chứng chỉ trong API
hiện cũng bắt đầu bằng `https://savlivo.online`.

### Kiểm tra Dashboard — PRG-05

- Đăng nhập học viên qua FE, giữ phiên và hai lượt dashboard API trả 200,
  khoảng 6,1–6,4 giây. Dữ liệu đúng user, không trùng khóa, phần trăm trong
  khoảng 0–100. HTML Dashboard có các khối tiến độ, không có thông báo lỗi.
- Người chưa đăng nhập gọi API bị 401. Không tái hiện 504 trong lượt này;
  đây là kiểm tra chức năng, chưa phải đo tải hoặc cam kết độ trễ dài hạn.

### Kiểm tra Báo cáo — INS-03/06/07/09

- Tài khoản giảng viên mở route báo cáo trả HTML 200; API danh sách đọc hai
  trang 100+5 = 105 mã học viên riêng biệt, khoảng 5,2 và 2,9 giây.
- Chi tiết có bài hoàn thành/lần học gần nhất; thống kê khớp danh sách,
  kỹ năng yếu đúng số người được đánh giá, tổng biểu đồ phân bố bằng 105.
- Khóa thử ba quiz trả đủ ba assessment và metadata đúng tên/phiên bản.
  Tài khoản học viên gọi báo cáo giảng viên bị 403.
- Hàm CSV đang dùng trong sản phẩm chạy với capture API mới, xuất file BOM
  UTF-8 đủ 105 người. Test component kiểm tra phân trang sáu trang. Không ghi
  nhận đã bấm tải CSV trong browser ở lượt này.

### Kiểm tra Chứng chỉ — CERT

- API danh sách trả 25 bản riêng biệt, đúng chủ sở hữu, có tên snapshot và
  downloadUrl HTTPS. Trang Chứng chỉ trả HTML 200.
- Tải PDF qua FE trả đúng `application/pdf`, bytes/hash bằng file dọc đã cấp
  trước đó; SHA-256
  `783aeea16f25d46ed5a1d1a4888084dd0d98a4025b45a0df84e17ac11931d263`.
- API và trang public phân biệt ACTIVE, SUPERSEDED, REVOKED và mã không tồn
  tại. Bản REVOKED ẩn dữ liệu công khai; tải PDF bị 409. Danh sách riêng khi
  chưa đăng nhập bị 401.
- Dò log tìm được lỗi Next.js prerender `Date.now()` trên trang public.
  Đã thêm `connection()` bên trong component dưới Suspense, trước API có
  timeout; kết quả xác minh chỉ đọc lúc có request, không cache kết luận.
  Sau sửa, bốn trang ACTIVE/thay thế/thu hồi/không tìm thấy trả đúng kết quả,
  không còn lỗi render mới. Thông báo cache bypass của Next dev là thông tin
  môi trường phát triển, được ghi tách khỏi lỗi.
- Không cấp, cấp lại hay thu hồi thêm chứng chỉ trên server trong lượt đổi
  URL này. Các nhánh mutation được kiểm tra lại qua test component hiện có;
  dữ liệu thật dùng các chứng chỉ đã tạo trong lần nghiệm thu trước.

### Kết quả và giới hạn của lượt này

- **31/31** kiểm tra API/HTML qua FE thật đạt; sau sửa CERT-05, thêm **4/4**
  kiểm tra trang public đạt, không có lỗi runtime mới.
- **136/136** test đạt: Dashboard 8, Reports 35, Certificates 54, cộng 39
  ca API client/đăng nhập/server Dashboard/route. Các test component dùng
  dữ liệu giả lập; riêng CSV dùng capture API vừa lấy từ server.
- TypeScript, ESLint file sửa, Prettier và **production build đạt**. Lỗi
  Google Fonts ở lần trước không còn tái hiện; build dùng `.env.local` mới.
- Công cụ Computer Use bị dừng vì không xác định được URL browser trên
  Windows để kiểm tra chính sách. Đã dừng toàn bộ thao tác UI; không dùng
  công cụ browser khác thay thế trong lượt này. HTML/component đạt không
  thay cho kiểm tra trực quan, hydration và thao tác bằng browser thực.
- FE vẫn chạy local. Liên kết chia sẻ xác minh lấy origin FE; chưa deploy
  FE lên tên miền công khai. QR trong PDF đã cấp giữ URL API cũ lúc cấp,
  không viết lại bytes PDF. Backend vẫn phục vụ địa chỉ cũ cho các giấy đó.
- Bàn giao đúng nhánh `feat/learning/progress`, tách commit sửa CERT-05 và
  hướng dẫn tên miền mới. Không đưa bất kỳ file env hoặc AI agent nào vào
  commit. Các thay đổi player có sẵn được giữ nguyên; không đổi backend,
  dữ liệu DB hoặc quyền tài khoản.

**Bằng chứng:** `D:/lms/learning-fe-checks/2026-12-02/domain-fe/` gồm
`summary.json`, `api-checks.json`, `component-tests.json`,
`certificate-runtime-retest.json`, `production-build.log`,
`reports-api-pages.json`, `learners-105.csv`, `certificate-from-fe.pdf`.
Không lưu cookie/token/mật khẩu trong các báo cáo này.

## PRG-02/03/05/08 — Tiến độ cá nhân thuộc Dashboard (03/12/2026)

**Vị trí thư mục/file:** tất cả file mới của phần này gom tại
`src/features/learning/dashboard/progress/`:

```text
src/app/(dashboard)/dashboard/progress/page.tsx   # Route thật, kiểm tra học viên và phiên
src/features/learning/dashboard/progress/
  progress-page.tsx      # Đọc dashboard thật, thống kê, lọc và chọn khóa
  progress-courses.tsx   # Form tìm/lọc, danh sách và thanh tiến độ bài
  progress-detail.tsx    # Số bài/nội dung/quiz, học tiếp và trạng thái từng chương
  progress-query.ts      # Đọc query, giữ lựa chọn trong URL, tạo link chi tiết
  progress.css           # CSS riêng desktop/tablet/mobile
```

File có sẵn được nối thêm: `dashboard/student-dashboard.tsx` có nút xem tất cả;
`dashboard/dashboard-course-card.tsx` có link chi tiết theo khóa;
`dashboard/dashboard-refresh.tsx` nhận nhãn chờ riêng cho trang tiến độ;
`src/route/paths.ts` và `src/route/dashboard.ts` dùng chung đường dẫn Progress.
Không đổi code player, API backend hoặc dữ liệu học tập.

### Rà các mục trong phạm vi Dashboard

| Phần            | Kết quả sau bổ sung                                                                                                                                       |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Khóa đang học   | Tổng quan vẫn hiển thị tối đa ba khóa cần bước học tiếp, số khóa còn lại và link sang toàn bộ tiến độ.                                                    |
| Tiến độ cá nhân | Đã có màn thật thay placeholder: mọi khóa của người học, tìm theo tên, lọc năm trạng thái, chọn khóa và xem chi tiết bài/quiz/nội dung/chương.            |
| Học tiếp        | Dùng nextStep backend; khi có learningItemId mở đúng nội dung, khi là quiz/xác nhận bài mở giáo trình. Không tự đánh dấu hoàn thành hay vượt khóa chương. |
| Kết quả gần đây | Giữ phần quiz trên Tổng quan: khóa, điểm, đạt/chưa đạt, thời gian chấm; không tạo biểu đồ theo ngày khi API không có chuỗi lịch sử.                       |

**Trạng thái:** phần FE tiến độ cá nhân đã bổ sung local và nối API thật.
Các số đếm/phần trăm do Learning trả, FE không tự tính lại điều kiện hoàn thành
PRG-02/03 hoặc ghi checkpoint PRG-08. Chưa nghiệm thu lại toàn bộ nghiệp vụ
backend PRG-01–08 trong lượt sửa giao diện này.

### API và luồng hoạt động

1. Học viên mở `/dashboard/progress`. Server kiểm tra phiên Identity và vai
   trò STUDENT; chỉ dùng token trong cookie HttpOnly, không gửi token vào HTML.
2. `dashboardServer.student()` gọi
   `GET https://savlivo.online/api/v1/learning/me/dashboard`, timeout 20 giây,
   no-store. Dữ liệu phải thuộc đúng viewerId. Một request trả danh sách mọi
   khóa trong contract; không giả lập tham số page/limit trên endpoint này.
3. FE hiển thị tổng số ghi danh, đã hoàn thành, cần học lại. Tổng này là của
   toàn tài khoản; số khóa tại tiêu đề danh sách là số khớp bộ lọc. Khóa chưa
   hoàn thành được đưa lên trước. Bộ lọc GET ghi `q` và `status` vào URL.
4. Chọn khóa ghi `courseId` vào URL. Chỉ chọn từ danh sách của tài khoản, không
   lấy khóa lạ bằng ID nhập tay. Form được đặt key theo query để Xóa bộ lọc và
   điều hướng không giữ nhãn cũ khác với dữ liệu server.
5. Chỉ với khóa đang chọn, server gọi
   `GET /api/v1/learning/courses/{courseId}/chapters/access`, timeout 15 giây.
   Khối chương nằm dưới Suspense nên phần tổng quan không phải chờ nó. Đối
   chiếu courseId/contentVersion của phản hồi và từng chương; lệch phiên bản
   thì yêu cầu làm mới, không ghép số liệu hai phiên bản.
6. Chương hiển thị bài đã xong/tổng bài và nhãn LOCKED/UNLOCKED/COMPLETED cùng
   lý do chặn do backend trả. API chưa có tên chương nên ghi "Chương 1" theo
   trường order, không lấy tên từ outline phiên bản mới nhất của Course.
7. Bấm Học tiếp dùng nextStep của đúng khóa. Khóa hoàn thành có link sang
   màn Chứng chỉ với courseId. Link chi tiết có anchor để trên điện thoại
   cuộn tới khóa đã chọn; bộ lọc/lựa chọn giữ trong URL khi tải lại/chia sẻ.

### Quy tắc hiển thị và ví dụ dễ hiểu

- "Bài bắt buộc" dùng completedRequiredLessons/totalRequiredLessons và
  lessonProgressPercent. "Nội dung" dùng số item và progressPercent. Quiz
  dùng passedRequiredAssessments/totalRequiredAssessments, không đổi tên item
  thành bài hoặc lấy điểm cao nhất suy ra đã vượt chính sách.
- Khóa hoàn thành chỉ khi backend trả COMPLETED. OUTDATED/RESET hiển thị cần
  học lại; 100% bài vẫn có thể thiếu quiz. Chương đã mở cũng có thể còn điều
  kiện chưa đạt; FE không đổi UNLOCKED thành COMPLETED theo phần trăm.
- NOT_STARTED hiển thị "Chưa bắt đầu học" ở lần học gần nhất. Không dùng
  lastActivityAt dự phòng là thời điểm ghi danh để nói người đó đã học.
  Quy tắc này cũng được áp dụng cho thẻ khóa trên Tổng quan khi rà lại.
- Có loading, danh sách chưa ghi danh, bộ lọc không có kết quả, khóa ngoài
  danh sách, lỗi tổng quan và lỗi riêng khối chương. Không dựng dữ liệu thay
  khi API lỗi. Không có chart/thời gian học/chuỗi tăng trưởng giả.

**Ví dụ:** An hoàn thành bài duy nhất của chương 1. Trang có thể ghi
`1/1 bài · 100%`, nhưng chương 1 vẫn "Đã mở" và chương 2 "Chưa mở" vì quiz
chưa đạt điều kiện. Sau khi An làm quiz đạt theo policy rồi bấm Làm mới,
backend trả chương 1 "Đã hoàn thành", chương 2 "Đã mở"; FE hiện đúng hai nhãn
này. Không dùng một ngưỡng cố định như 80% cho mọi khóa.

**Ví dụ thao tác:** trên Tổng quan, An bấm "Chi tiết tiến độ" của khóa A.
Trang Progress chọn đúng A, hiện `3/5 bài · 60%`, `1/2 quiz đã đạt` và chương
đang khóa. Bấm Học tiếp mở nội dung backend chỉ định. Nếu A chưa có hoạt động
học nào, lần gần nhất hiện "Chưa bắt đầu học" thay cho ngày ghi danh.

### Kiểm tra đã thực hiện trong lượt này

- Browser dùng phiên học viên thật qua FE local và HTTPS Gateway: 8 khóa,
  5 hoàn thành, 0 cần học lại; danh sách và chi tiết hiển thị đúng số liệu
  trả về. Đã mở cả khóa COMPLETED 1/1 bài và NOT_STARTED 0/1 bài, quiz 0/1;
  chương tương ứng hiện hoàn thành hoặc đã mở.
- Lọc NOT_STARTED có ba khóa; OUTDATED có 0 và thông báo rỗng; tìm "Chứng chỉ"
  có bốn khóa. Xóa bộ lọc khôi phục tám khóa và nhãn Tất cả trạng thái. Đã
  sửa nhãn select giữ giá trị cũ khi chuyển URL trong bản đầu.
- Đã chọn khóa khác trên mobile, thấy đúng contentVersion, tổng bài/quiz và
  nextStep; màn thật không còn thông báo "đang được hoàn thiện".
- Rà ảnh và nội dung browser tại desktop mặc định, 1440px, tablet 768px và
  mobile 390px. Ở 768/390, document.scrollWidth không vượt viewport; sidebar
  gập trên mobile, danh sách/chi tiết xếp dọc. Số liệu hiện trực tiếp, không
  chỉ xuất hiện khi hover.
- TypeScript, ESLint file sửa, Prettier và production build đạt. Không thêm
  hoặc chạy unit/E2E suite trong lượt này; kết quả 136 test ở mục ngày
  02/12/2026 là kết quả trước khi bổ sung màn tiến độ.
- Không sửa/deploy backend hoặc ghi dữ liệu hoàn thành/quiz/chứng chỉ. Chưa
  thử bằng tài khoản chưa ghi danh, OUTDATED/RESET có dữ liệu thực, lệch
  version hay lỗi mạng mô phỏng. Những nhánh này đã có xử lý nhưng không
  ghi nhận đã kiểm chứng bằng dữ liệu thật ở lượt hiện tại.
- Đây là giao diện chi tiết thuộc nhóm Dashboard hiện có. Giữ màu/font/shell
  Lumina theo bản Figma đã đối chiếu; không có frame Progress riêng được
  cung cấp, nên không khẳng định màn chi tiết khớp pixel một frame Figma mới.

**Môi trường/bằng chứng:** FE chạy `http://localhost:5173/dashboard/progress`;
log dev và build ở `D:/lms/learning-fe-checks/2026-12-03/personal-progress/`.
Source vẫn đúng `feat/learning/progress`; chưa commit/push lượt này. Tất cả
env và AI agent vẫn ngoài phạm vi bàn giao.

## PRG-05 — Sửa tải lại cả trang khi lọc tiến độ (03/12/2026)

**Nguyên nhân:** form GET và Link chọn khóa trước đây điều hướng server lại,
chạy xác thực/đọc Dashboard mỗi lần lọc; log đo được 5,9–10,3 giây cho các
lượt GET Progress. Đây là chi phí mở lại trang, không phải chi phí lọc tám
khóa trên máy người dùng.

**Các file bổ sung/điều chỉnh trong `dashboard/progress/`:**

- `progress-workspace.tsx`: client workspace, dùng dữ liệu server ban đầu,
  QueryClient riêng cho người học, đọc query và cập nhật History API.
- `progress-courses.tsx`: chặn submit/chọn link thông thường để lọc/chọn cục
  bộ. Ctrl/cmd-click vẫn có link thật để mở tab; Back/Forward dùng query URL.
- `progress-data.ts`: API đọc Dashboard khi bấm Làm mới và API chương cho
  khóa đang chọn; có timeout, signal hủy, kiểm tra owner và khóa trùng.
- `progress-chapters.tsx`: chỉ khối chương có loading/error/thử lại; cache
  30 giây theo userId, courseId, enrollmentId, contentVersion và updatedAt.
  Không hiện chương khác phiên bản; request khóa cũ bị hủy khi đổi lựa chọn.
- `progress-detail.tsx`: chỉ hiển thị chi tiết/list chương, không import API
  server vào client. `progress-page.tsx` giữ bước đọc ban đầu và quyền ở server.
- `test/progress-performance.test.tsx`: bảy ca tập trung vào không tải lại
  Dashboard khi lọc, dùng cache, hủy request cũ, tải riêng, retry, lệch version,
  giữ dữ liệu khi lỗi mạng và ẩn dữ liệu khi phiên bị từ chối.

**Hành vi sau sửa:** lọc không gọi backend Dashboard; nếu lựa chọn đổi sang
khóa chưa tải chương, chỉ đọc chapters/access. Làm mới gọi API qua BFF, giữ
khung/sidebar/thống kê/bộ lọc, nút và khối đang cập nhật có trạng thái chờ.
Không lưu dữ liệu hay token vào localStorage. Việc mở trang lần đầu vẫn cần
Identity/Dashboard thật, nên không coi tốc độ lọc là tốc độ API backend.

**Kết quả:** 15/15 test (bảy mới và tám Dashboard) đạt, TypeScript/build/lint
đạt. Trên Chrome, bấm Lọc IN_PROGRESS trả ngay danh sách 0 khóa; khung tóm
tắt vẫn giữ 8/5/0 và không xuất hiện màn tải toàn trang. Một lượt đo được
416ms gồm thao tác automation + đọc UI, chưa phải benchmark p95. Log không
ghi thêm GET Progress cho lần thay query này. Chương ban đầu qua BFF trả
200 khoảng 3,4 giây gồm ~1 giây compile dev; không khẳng định đã tối ưu thời
gian truy vấn backend. Dữ liệu/chức năng hoàn thành không bị sửa.

**Phát hiện khi chuẩn bị ảnh:** form đăng nhập chưa hydrate có thể submit
GET mặc định. Đã thêm method POST và action `/api/auth/login` trong
`src/features/auth/components/login-form.tsx` để không đưa thông tin đăng
nhập vào URL khi JavaScript chưa hoạt động. Luồng JS vẫn gửi JSON như cũ;
fallback native bị handler từ chối định dạng, không tạo phiên giả. Một lần
thử tài khoản giảng viên đã đi theo GET trước bản sửa; log local sinh ra đã
được che trường mật khẩu và FE khởi động lại. Không lưu mật khẩu vào ảnh hay
báo cáo; không thay thông tin xác thực tài khoản. Chưa kiểm chứng lại đăng
nhập giảng viên bằng UI sau sửa vì người dùng dừng thao tác browser bằng Escape.

**Ảnh đối chiếu:** `D:/lms/learning-fe-checks/2026-12-03/comparisons/`.
Ảnh web hiện tại bên trái, frame Figma tương ứng bên phải. Chỉ cắt khung và
thu/phóng giữ tỷ lệ, không thay số liệu hoặc vẽ lại UI. Có đủ hai cặp
Dashboard/Chứng chỉ và ảnh Progress riêng. Báo cáo có frame 100-1006, chưa
có ảnh web mới; không dùng ảnh cũ giả làm vừa chụp. Progress không có frame
Figma riêng đã cung cấp. Chưa push/deploy lượt sửa.

**Bằng chứng hiệu năng:** `D:/lms/learning-fe-checks/2026-12-03/progress-performance/`
gồm `tests.json`, `build.log`, `browser-filter.json` và log FE sau khởi động lại.

## Rà lỗi trước bàn giao FE Learning — 03/12/2026

**Phạm vi:** PRG-02/03/05/08 trong Dashboard/Tiến độ cá nhân; kiểm tra hồi
quy INS-03/06/07/09 và CERT. Sửa AUTH ở
`src/features/auth/components/login-form.tsx`, ba test mới nằm tại
`src/features/auth/components/test/login-form.test.tsx`.

**Cách kiểm tra bản bàn giao:** xuất đúng Git index sang thư mục kiểm tra
riêng; chạy bộ test và build trên bản này để các chỉnh sửa Player chỉ giữ
local không ảnh hưởng kết quả. Không sao chép env riêng. Dùng lại thư viện
đã cài qua junction; chỉ bản kiểm tra đặt `turbopack.root` là `D:/lms` để
resolve thư viện liên kết. Cấu hình này không sửa trong repo hoặc đưa lên Git.
Build có mạng để tải Google Fonts đạt; lần chạy hạn chế mạng đã dừng trước đó.

**Kết quả:**

- 209/209 test FE, 30 file kiểm thử đạt. Trong đó bảy ca Progress xác nhận
  lọc tại client, giữ khung/thống kê, dùng cache, hủy yêu cầu khóa cũ, thử lại
  riêng chương, chặn dữ liệu lệch phiên bản và xử lý lỗi mạng/hết phiên.
- Ba ca AUTH xác nhận HTML ban đầu dùng POST, đăng nhập sau hydration gửi
  dữ liệu qua hàm login và không đặt mật khẩu vào URL, sai mật khẩu không
  điều hướng. Kiểm tra POST form native qua FE trả 400 như dự kiến vì API
  yêu cầu JSON; không xem đây là luồng đăng nhập hỗ trợ khi tắt JavaScript.
- 34/34 kiểm tra API/HTML qua FE local và `https://savlivo.online` đạt:
  Dashboard, Progress, chương đúng contentVersion, Báo cáo, Chứng chỉ và
  trang xác minh công khai; thiếu phiên trả 401, sai quyền trả 403.
- Báo cáo lấy đủ 105 mã học viên khác nhau qua hai trang API (100 + 5).
  Chạy lại hàm xuất CSV thật với dữ liệu API vừa lấy: đủ 105 dòng học viên,
  có UTF-8 BOM. Đã đối chiếu chi tiết bài học, thống kê, kỹ năng yếu và ba
  tên quiz đúng phiên bản.
- Danh sách 25 chứng chỉ có tên; PDF tải qua BFF có bytes/hash khớp bản đã
  cấp. Xác minh ACTIVE hợp lệ; SUPERSEDED hiện trạng thái đã thay thế theo
  contract; REVOKED không hợp lệ; bản thu hồi
  không lộ thông tin người nhận và tải PDF trả 409. Không tạo thêm chứng
  chỉ hay thay đổi dữ liệu học tập trong lượt kiểm tra này.
- ESLint/Prettier cho file sửa, kiểm tra diff và production build (gồm
  TypeScript) đạt trên bản xuất bàn giao.

**Kết luận:** chưa phát hiện thêm lỗi chức năng trong phạm vi kiểm tra trên.
Sẵn sàng bàn giao thay đổi FE theo hai commit AUTH và Progress trên
`feat/learning/progress`. Lọc không gọi lại Dashboard; lúc mở đầu vẫn cần
Identity/Learning thật, các lần API/HTML Dashboard/Progress đo được khoảng
4–8 giây. Đây chưa phải kiểm thử tải nhiều người dùng. Lượt này kiểm tra API,
HTML server và component tự động; không ghi nhận đã chụp/rà browser mới cho
đủ ba màn. Giới hạn ảnh Figma ở mục trước vẫn giữ nguyên.

**Bằng chứng:**
`D:/lms/learning-fe-checks/2026-12-03/learning-handoff-check/` chứa
`tests.json`, `tests.log`, `api-checks.json`, `summary.json`,
`reports-api-pages.json`, `learners-105-fresh.csv`, `certificate-from-fe.pdf`
và `build-network.log`. Không đưa thư mục kiểm tra, env, AI agent hoặc thay
đổi Player vào commit lần này.

## PRG-05/08 — Bổ sung phần đầu Dashboard theo Figma (03/12/2026)

**Vị trí file:**

- `src/features/learning/dashboard/dashboard-header.tsx`: phần đầu trang,
  hiển thị ngày theo Asia/Ho_Chi_Minh, tên đã xác thực, tóm tắt và link học.
- `dashboard.css` cùng folder: bố cục chữ bên trái, hành động bên phải,
  nút xanh theo ảnh Figma; xếp dọc ở tablet/mobile, tên dài được xuống dòng.
- `student-dashboard.tsx`: ghép header với dữ liệu đã tải, giữ header tên
  khi Learning lỗi nhưng không điền số 0 hoặc link học giả.
- `dashboard.utils.ts`: chọn khóa có nextStep, ưu tiên khóa đã bắt đầu,
  rồi chọn lastActivityAt mới nhất. Nếu chỉ có NOT_STARTED, chọn khóa mới
  nhất để bắt đầu; không đổi thứ tự mảng dữ liệu gốc.
- `dashboard.server.ts`: tái sử dụng action đã xác định cho khóa được chọn.
- `src/app/(dashboard)/dashboard/page.tsx` và
  `src/components/layout/dashboard-overview.tsx`: truyền displayName từ
  requireUser vào StudentDashboard; thay header cũ chỉ cho STUDENT, giữ
  header giảng viên/admin. Loading chưa có dữ liệu chỉ hiện tên và khung chờ.
- `dashboard-header.test.tsx`: mười ca tên, số liệu, trạng thái, điều hướng
  và chọn khóa gần nhất; `dashboard.test.tsx` thêm đối chiếu truyền tên.

**Dữ liệu và luồng:** requireUser xác thực tài khoản qua Identity, lấy
displayName sẵn có. Một lần loadStudentDashboard đọc
`GET /api/v1/learning/me/dashboard` như trước. Header dùng chung response
với thống kê/thẻ khóa, không thêm request Identity/Dashboard chỉ để lấy tên
và số liệu. Khóa đang học đếm theo IN_PROGRESS, khóa đã xong theo COMPLETED,
bài đã xong cộng completedRequiredLessons. Không gọi tất cả bài/chương để
tính lại và không coi lessonProgressPercent=100 là khóa đã hoàn thành.

Nút LEARNING_ITEM của khóa đã học hiện **Học ngay bài gần nhất**, dẫn đến
`/dashboard/courses/{courseId}/learn?item={learningItemId}` từ nextStep. Khóa
NOT_STARTED dùng **Bắt đầu học**. Nếu nextStep là QUIZ/COMPLETE_LESSON, dùng
action Mở giáo trình/Mở bài học đã có thay vì tự đặt ID bài hoặc mở khóa.
nextStep null cho mọi khóa thì không hiện nút học tiếp. Khi thiếu tên, dùng
tiêu đề Tổng quan học tập, không lấy email hoặc tên giả để thay thế.

**Ví dụ dễ hiểu:** An có hai khóa đang học, một khóa hoàn thành và tổng bảy
bài bắt buộc đã xong. Đầu trang hiện tên An cùng tóm tắt `đang học 2 khóa,
đã hoàn thành 1 khóa và 7 bài học bắt buộc`. Hôm qua An học khóa A, hôm nay
học khóa B rồi vừa ghi danh khóa C nhưng chưa học. Nút học tiếp dẫn đúng bài
của B; việc ghi danh C không đẩy B khỏi vị trí học gần nhất. Nếu An mới ghi
danh C và chưa học khóa nào, nút là Bắt đầu học. Đã xong bài nhưng quiz chưa
đạt vẫn tính khóa đang học, không tăng số khóa hoàn thành.

**Kiểm thử lượt này:**

- 29/29 ca thuộc header, Dashboard, Progress và dashboard.server service
  đạt; bao gồm lỗi mạng, hết phiên và 100% bài nhưng thiếu quiz đã có.
- Sáu request kiểm tra qua FE local và backend thật đều 200. Tên header
  khớp Identity; tóm tắt khớp Learning: 0 đang học, 5 khóa hoàn thành, 5 bài
  bắt buộc hoàn thành. Tài khoản thử còn khóa NOT_STARTED nên nút Bắt đầu
  học trỏ đúng courseId/itemId từ API. Không ghi thêm tiến độ lên server.
- Trang Dashboard giảng viên vẫn có header cũ và không nhận header học viên.
- ESLint, TypeScript noEmit, Prettier và production build đạt. Build trên
  bản xuất HEAD riêng cộng đúng chín file bổ sung/sửa của lượt này, không
  mang thay đổi Player/env local sang bản build. Thư viện liên kết và
  turbopack.root=D:/lms chỉ đặt trong thư mục kiểm tra, không sửa config repo.
- Chưa có dữ liệu thời khóa biểu trong luồng này nên bỏ nút lịch; không
  thêm banner đăng ký giảng viên theo phạm vi người dùng yêu cầu.

**Giao diện và trình duyệt:** giữ màu/font/shell hiện có, đưa ngày/lời chào,
tóm tắt và hành động vào đầu trang theo ảnh Figma được gửi. Người dùng yêu
cầu dùng browser Codex; đã gửi mở `http://localhost:5173/dashboard` bằng
open_in_codex (trạng thái queued). Công cụ điều khiển browser báo
`Local browser access is unavailable for this chat`; không ghi nhận đã
kiểm tra trực quan responsive hoặc chụp được ảnh mới trong Codex. Kiểm thử
HTML server và component đã đạt, không dùng kết quả đó thay cho ảnh browser.

**Trạng thái:** code PRG-05/08 của phần đầu đã bổ sung và push trong commit
`b9f0743` (PRG-05) trên nhánh feat/learning/progress, không sửa/deploy backend, không
động vào env, AI agent hoặc Player. FE local vẫn chạy cổng 5173.
Bằng chứng API và build nằm tại
`D:/lms/learning-fe-checks/2026-12-03/dashboard-header/`.

## Cập nhật WORK và xuất PDF - 03/12/2026

Đã cập nhật bản tổng hợp đầu file với phạm vi ba màn, trạng thái đã push
PRG-05, các commit liên quan, kết quả kiểm thử của từng đợt và cách dùng
tên miền backend. Bản tổng hợp phân biệt dữ liệu thật với các ví dụ/test
giả lập, giữ rõ giới hạn kiểm thử browser và hiệu năng mở trang.

PDF được xuất từ toàn bộ nội dung WORK.md sau cập nhật, giữ thứ tự lịch sử,
file/folder, API và ví dụ. Tên bản xuất:
`WORK_Frontend_Learning_03-12-2026.pdf`, đặt tại Downloads theo yêu cầu.
Lượt này không thay đổi code và chưa commit/push riêng lần sửa tài liệu.

## Đồng bộ main vào FE Learning và kiểm tra ảnh hưởng - 04/12/2026

**Kết quả Git:** đã fetch main mới nhất quan sát được là `3dc1c8f`
(`feat(courses): align staff learning access and review history`), 12 commit
sau b9f0743. Nhánh Learning local được cập nhật fast-forward tới main, không
chuyển nhánh, không tạo merge commit, không push hoặc deploy. So sánh
HEAD...origin/main trả 0/0; HEAD...origin/feat/learning/progress đang ahead 12.

**Ảnh hưởng trực tiếp:**

| Phần                             | Khác biệt từ main                                                                                      | Kết luận kiểm tra source                                                                                                                                             |
| -------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard, Reports, Certificates | Ba thư mục feature, trang Dashboard/Reports và contracts Learning/Reporting giữ nguyên so với b9f0743. | Không bị ghi đè code chức năng đã bàn giao, gồm cả header PRG-05.                                                                                                    |
| Tiến độ và Chứng chỉ             | Route cho phép STUDENT/INSTRUCTOR/ADMIN vào thay vì chỉ STUDENT. Menu/quyền dùng chung đổi theo.       | Đây là thay đổi từ main; dữ liệu vẫn lấy theo phiên và API backend, không biến thành quyền xem mọi học viên. Chưa kiểm tra lại API cho đủ ba vai trò trong lượt này. |
| Giao diện chung                  | Đổi font sang Lexend hỗ trợ tiếng Việt, thêm density.css, đổi khoảng cách/sidebar/menu tài khoản.      | Ba màn Learning sẽ nhận font/khung chung mới dù file CSS riêng không đổi. Chưa đối chiếu ảnh trực quan mới trong lượt này.                                           |
| API Learning                     | Thêm getCourseSkills với view=LEARNING.                                                                | Giữ API mới của main đồng thời bảo toàn optional AbortSignal của các hàm ghi completion/resume local.                                                                |
| Cấu hình Gateway                 | Không còn tự rơi về localhost khi thiếu env.                                                           | Env riêng giữ nguyên, hai biến địa chỉ Learning vẫn là https://savlivo.online; không cần cài lại thư viện vì package.json/lockfile không đổi.                        |
| Màn Học bài của Course           | Course cập nhật route và course-player.tsx, thêm trao đổi/luồng người dạy.                             | Giữ bản main đang được nhóm phát triển; bản Player Learning cũ vẫn ở folder riêng và backup để bàn giao.                                                             |

**Bảo toàn thay đổi trên máy:** trước cập nhật đã sao lưu 22 đường dẫn
thay đổi/xóa local và giữ một Git stash không xóa sau khôi phục. Khi apply
stash có ba xung đột: .env.example, route learn/page.tsx và
components/courses/course-player.tsx. Đã giữ main cho hai file Course để
tránh khôi phục route cũ và xóa player mới; env mẫu giữ hai địa chỉ HTTPS
của Learning cùng các dòng mới của main. WORK, service, folder player và
fixture local được khôi phục; đối chiếu 18 file không đổi nội dung (bỏ qua
khác biệt LF/CRLF). api.ts được ghép cả hai thay đổi. Hash tất cả env riêng
khớp trước/sau, không sao chép giá trị bí mật vào báo cáo.

**Kiểm tra:** ESLint phạm vi Learning đạt. Lượt TypeScript/build đầu nhận
validator từ cache .next/dev/types còn trỏ đến thư mục (course)/(workspace)
đã được main di chuyển. Đã cất riêng type cache cũ vào backup; không sửa
source/tsconfig để né kiểm tra. TypeScript noEmit và production build sau
làm mới cache đều đạt, build sinh đủ 35 trang tĩnh. Không chạy unit/E2E/API
suite hoặc browser trong lượt đồng bộ này; không dùng các kết quả cũ để
khẳng định đã nghiệm thu lại giao diện/logic toàn hệ thống sau main.

**Bằng chứng và khôi phục:**
`D:/lms/learning-fe-checks/2026-12-04/main-update/` có local-manifest.json,
local-files, local-tracked.patch, stash-id.txt, env-hashes.json, lint.log,
typecheck-after-cache.log và build-after-cache.log. Git stash có nhãn
`Learning local backup before main 2026-12-04`. Không apply lại nguyên stash
này một cách tự động vì sẽ đụng vào hai file Course mới.

**Kết luận:** chưa thấy lỗi biên dịch/lint của Learning sau nhận main.
Logic trong ba thư mục feature được bảo toàn; ảnh hưởng cần lưu ý là font,
khung trang và quyền vào route. WORK lần này chưa commit/push; PDF ngày
03/12 trong Downloads chưa được xuất lại theo thay đổi ngày 04/12.

## PRG-05 - Khắc phục 504 sau triển khai backend ngày 04/12/2026

**Phát hiện thực tế:** ảnh người dùng ở /dashboard/progress có mã hỗ trợ
`d0c24581-c2bf-49fa-a83d-3acc6cab4cfa`; ảnh tiếp theo tại My Learning hiện
Runtime ApiClientError: Upstream timed out. Gọi cùng tài khoản thử xác nhận
API qua BFF trả 504 sau 8.457ms và trực tiếp Gateway trả 504 sau 8.695ms,
code GATEWAY_TIMEOUT. Trang Progress trả HTML 200 nhưng chỉ có khối lỗi,
không phải dữ liệu tiến độ. Đăng nhập vẫn thành công.

**Nguyên nhân:** backend vừa deploy release `6b9c1c0` lúc 17:40 ngày 04/12
(giờ Việt Nam). Learning của release này chưa chứa commit tối ưu PRG-05
`0867e4d4784d55395028d2062f9c444f0af98276` trên nhánh backend Learning.
Controller đang tính lần lượt từng khóa; helper dashboard-evidence chưa có
trong image. Đây là lỗi API dùng chung cho Dashboard/Progress/My Learning,
không phải do danh sách khóa trống hoặc mất code giao diện khi pull main FE.
Trang Khóa học của tôi vẫn thuộc Course; lỗi API không đổi phân công FE.

**Xử lý server:** khôi phục riêng bốn file/hàm Dashboard trên image Learning
đang chạy, giữ nguyên mọi hàm ngoài Dashboard theo đối chiếu AST. Dùng cấu
trúc Course theo phiên bản ghi danh, giới hạn bốn request đồng thời và đọc
toàn bộ bằng chứng trong một snapshot PostgreSQL. Không đổi contract, tăng
timeout Gateway hoặc tự cộng tiến độ. Image mới
`lms-learning:dashboard-20261204`; bảy container healthy và ID sáu container
khác không đổi. Không chạy migration hay thay dữ liệu học tập. Có bản quay
lại tại /opt/lms-backend/hotfixes/dashboard-20261204/rollback-command.json.

**Bổ sung FE đang local:**

- `src/app/(dashboard)/dashboard/my-learning/page.tsx`: bắt lỗi lấy
  Dashboard, giữ unstable_rethrow cho điều hướng của Next, hiển thị thông
  báo/nút thử lại/mã hỗ trợ thay vì để exception lên runtime overlay.
- `src/features/learning/dashboard/dashboard-states.tsx`: thêm title tùy
  chọn cho khối lỗi dùng chung, giữ nhãn mặc định của Progress và cách xử
  lý hết phiên/sai quyền. Không thay nghiệp vụ hay dữ liệu của My Learning.

**Kiểm tra đã đạt trong lượt sửa:**

- 14/14 kiểm thử backend sẵn có cho batch và bộ đọc bằng chứng, dùng provider
  giả lập. Không chạy lại toàn bộ suite FE/BE.
- Tiến trình Nest tách biệt trên server với Identity/Course/PostgreSQL thật:
  không token trả 401; ba lượt thường và ba lượt đồng thời trả 200, toàn bộ
  data khớp đường xử lý cũ cho 8 khóa. Lượt thường 4.005-4.672ms; đồng thời
  5.372-6.318ms. Mỗi lượt thường có 9 câu SQL. Bộ đếm ở lượt đồng thời chồng
  lấn nên không dùng số đếm từng lượt làm số query riêng.
- Sau triển khai, hai lượt kiểm tra qua Gateway/BFF và Progress đều đạt.
  Lượt cuối API BFF 6.746ms, trực tiếp Gateway 7.056ms, cùng 8 khóa đúng
  owner. Progress 7.824ms có nội dung thật và không có khối lỗi. Đơn vị ms
  theo log, tức khoảng 6,7-7,8 giây; chưa phải benchmark hay thử tải lớn.
- Tổng quan /dashboard trả 200 trong 7.675ms; My Learning trả 200 trong
  7.234ms, đều render danh sách/nội dung, không còn timeout/runtime fallback.
- ESLint hai file FE sửa và TypeScript noEmit đạt. Lượt này kiểm tra API,
  HTML server và kiểm thử backend; chưa chụp/rà UI mới trong browser.

**Việc nhóm cần làm để tránh tái phát:** đưa commit backend PRG-05
`0867e4d` từ feat/learning/progress vào nhánh phát hành/main qua quy trình
của nhóm, rồi build image chuẩn. Chỉ sửa server mà tiếp tục deploy main
chưa có commit sẽ làm mất bản tối ưu. Không tự push main trong lượt này.
Bản xử lý lỗi FE và cập nhật tài liệu còn local, chưa commit/push.

**Bằng chứng:**
`D:/lms/learning-fe-checks/2026-12-04/progress-load-error/` chứa
diagnosis-before.json, diagnosis.json, backend-checks.log,
isolated-api-results.json, overlay-manifest.json, deploy-result.json,
pages-after.json và fe-types.log; không ghi mật khẩu/token vào các kết quả.

## PRG-05 và danh sách Course - Tải cục bộ, phản hồi làm mới (04/12/2026)

**Vấn đề:** form tìm kiếm Khám phá khóa học gửi GET theo cách mở lại trang,
nên cả Dashboard và bước đọc Learning/Identity bị tải theo. Nút Làm mới
trước đó chưa có animation hoặc phản hồi dễ thấy trong thời gian chờ.

**Các file và thư mục thay đổi:**

- `src/features/courses/catalog/catalog-workspace.tsx`: quản lý dữ liệu
  danh sách bằng QueryClient riêng, dùng dữ liệu server ban đầu, đọc query
  URL và cập nhật History API. Khi tìm/sắp xếp/phân trang chỉ gọi API Course.
  Cache 30 giây, không tự retry/fetch khi focus; request cũ có AbortSignal
  để hủy khi đổi query. Refresh từ server cập nhật lại snapshot trong cache.
- `src/features/courses/catalog/catalog-view.tsx`: giao diện danh sách
  chuyển từ component cũ, giữ thẻ/tên/ảnh/giảng viên và phân trang; xử lý
  submit/chọn trang/xóa lọc tại client sau khi JS nạp. Form vẫn có GET và
  link thật để mở tab mới hoặc dùng khi JS chưa hoạt động. Bảo toàn cả
  category/level khi tìm; kết quả chờ giữ nhãn query cũ cho đúng dữ liệu.
- `src/features/courses/catalog/catalog.css`: trạng thái đang tìm, icon
  xoay, danh sách đang cập nhật và nút thử lại; tôn trọng reduced motion.
- `src/components/courses/course-catalog.tsx`: giữ wrapper đọc lần đầu
  phía server, truyền dữ liệu/query vào workspace; vẫn export CatalogView
  để các caller cũ dùng được. Lỗi tải ban đầu có thể thử lại riêng danh sách.
- `src/features/courses/api.ts` và `src/services/course.service.ts`: thêm
  tham số signal tùy chọn cho list/listCourses; không đổi URL/contract hoặc
  hành vi các phương thức Course khác.
- `src/features/learning/dashboard/dashboard-refresh.tsx`: đổi nhãn thành
  Đang làm mới, xoay icon, aria-busy/live feedback và khóa bấm lặp. Khi có
  refreshVersion, giữ trạng thái đến lúc payload server mới đến thay vì
  chỉ dựa vào khoảng chuyển trạng thái của router.
- `student-dashboard.tsx` cùng folder: cấp mốc phản hồi mới sau mỗi lần
  đọc server; `dashboard.css` cùng folder: CSS phản hồi/icon xoay. Mốc này
  chỉ xác nhận lần đọc mới, không thay thời điểm hoạt động/hoàn thành học.

**API và luồng:** mở trang vẫn lấy dữ liệu server có kiểm tra phiên như
trước. Sau đó tìm kiếm/sắp xếp/phân trang dùng
`GET /api/v1/courses?page=...&limit=6&search=...&sort=...&direction=...`
qua BFF `/api/gateway/courses`. URL vẫn giữ bộ lọc để reload/chia sẻ và
Back/Forward; không gọi Dashboard chỉ vì tìm trong danh sách. Nhấn lại cùng
query chủ động đọc mới. Trong lúc chờ, chỉ nút/khối danh sách có trạng thái
tải và giữ dữ liệu cũ; lỗi mạng có thông báo và thử lại, không giả kết quả
rỗng hoặc thay số liệu Dashboard. Nút Làm mới Dashboard vẫn dùng router.refresh
để lấy dữ liệu thật, không thêm request trùng hoặc thời gian chờ giả.

**Ví dụ:** học viên đang thấy 17 khóa và các thống kê cá nhân phía trên.
Nhập React rồi Tìm kiếm: nút đổi thành Đang tìm, khối danh sách báo Đang cập
nhật; thống kê/sidebar không được điều hướng lại bởi thao tác tìm. Kết quả
mới về thì thay riêng danh sách. Bấm Làm mới: nút đổi nhãn, icon xoay và có
dòng Đang cập nhật dữ liệu học tập; khi server gửi dữ liệu mới về, nút trở
lại bình thường. Không làm thay đổi tiến độ hoặc đánh dấu hoàn thành.

**Kiểm tra lượt này:** TypeScript noEmit, ESLint file sửa, Prettier và
production build bản cuối đạt. API thật qua BFF: trang 1 có 6/17 khóa trong
701ms, trang 2 sắp tên có 6/17 khóa trong 678ms, tìm từ khóa không tồn tại
có 0 kết quả trong 506ms; ba request đều 200. HTML Dashboard và trang danh
sách với query tìm rỗng đều 200, có form/kết quả rỗng và không có server
runtime fallback. Những số đo API này không phải số đo click-to-paint hoặc
p95. Không thêm/chạy unit/E2E suite trong lượt này. Công cụ browser Codex
báo không khả dụng nên chưa xác nhận trực quan spinner, Back/Forward hay
hủy request trên browser thật. Đã gửi mở Dashboard#catalog vào panel Codex.

**Phạm vi và bàn giao:** chỉ sửa trải nghiệm component danh sách dùng
chung và phản hồi PRG-05; không đổi phân công màn Course sang Learning.
Giữ nhánh feat/learning/progress; không đổi backend, env hoặc AI agent.
Bàn giao theo hai commit riêng: tìm kiếm/phân trang danh sách và PRG-05
phản hồi Làm mới. Hai commit mới chỉ gồm source liên quan và mục báo cáo
này; không đưa các cập nhật WORK khác đang giữ local vào lần bàn giao.
Lịch sử main đã nhận trước đó được giữ nguyên khi cập nhật nhánh remote.
Bằng chứng local tại
`D:/lms/learning-fe-checks/2026-12-04/`: catalog-api.json,
catalog-typecheck.log, catalog-build.log và catalog-build-final.log.

## INS - Cố định tiêu đề bảng số liệu biểu đồ (04/12/2026)

**Vị trí:** `src/features/learning/reports/reports.css`, áp dụng cho bảng
trong `LessonTrend` ở `report-charts.tsx` cùng thư mục.

**Thay đổi:** chuyển vùng cuộn từ toàn bộ phần mở rộng sang riêng khung
bảng, giới hạn cao 320px. Dòng Xem bảng số liệu biểu đồ luôn nằm ngoài vùng
cuộn; hai tiêu đề Ngày / khoảng ngày UTC và Bài hoàn thành dùng sticky ở
đầu khung, nền trắng che các dòng đi qua phía dưới. CSS giới hạn trong
`.learning-reports-data`, giữ nguyên các bảng báo cáo khác và dữ liệu API.

**Ví dụ:** mở bảng của khoảng nhiều ngày rồi cuộn xuống các ngày cuối:
ngày/số liệu thay đổi theo hàng, còn hai tên cột vẫn hiển thị ở đầu bảng.
Giảng viên vẫn có thể bấm đóng bảng mà không phải kéo ngược lên đầu.

**Bàn giao:** commit INS riêng trên `feat/learning/progress`, chỉ gồm CSS
liên quan và mục báo cáo này. Không đưa env, AI agent hoặc các thay đổi
khác đang giữ local vào commit; không push main. Kiểm tra định dạng CSS,
WORK và diff đạt; không thêm/chạy test tự động trong lượt này. Chưa xác
nhận cuộn trực tiếp vì công cụ trình duyệt Codex hiện không kết nối được.

## INS-03/INS-09 - Thu gọn bộ lọc và bố cục Báo cáo giảng viên (05/12/2026)

**Vị trí:** `src/features/learning/reports/`; trang mở tại
`src/app/(dashboard)/dashboard/instructor/reports/page.tsx`.

**Đồng bộ trước khi sửa:** đã fetch main và nhánh Learning. Main ở
`830ef0b`, Learning ở `223587f` đã chứa đầy đủ main; merge báo Already up
to date. Không kéo BE hoặc đổi nhánh. Bản local trước khi sửa được sao lưu
tại `D:/lms/learning-fe-checks/2026-12-05/reports-compact/local-backup/`.

**Thiết kế đối chiếu:** trang Báo cáo có frame Figma `100-1006`. Không mở
được bản live trong lượt này; dùng ảnh frame lưu ngày 03/12 và ảnh tham
chiếu gọn do chủ dự án cung cấp. Giữ giao diện chung, dữ liệu API và các
khu vực nghiệp vụ hiện có; không tuyên bố giống Figma từng pixel.

**File và công dụng:**

- `report-course-picker.tsx`: một nút chọn khóa học, bấm mới mở ô tìm và
  danh sách có phân trang. Tìm trên API Course, không giới hạn vào trang
  đang tải; hỗ trợ phím lên/xuống, Escape, Tab và đóng khi bấm bên ngoài.
- `reports-workspace.tsx`: ghép thanh tiêu đề, chọn khóa và Làm mới. Chờ
  300ms sau khi nhập để tìm, dùng cache và hủy request cũ như API hiện có.
  Tìm hoặc chuyển trang trong picker giữ nguyên báo cáo đang đọc; chỉ đổi
  báo cáo khi chọn một khóa. Lỗi tìm kiếm có thông báo và thử lại.
- `report-filters.tsx`: giữ 7/30/90 ngày, gom hai ô Từ/Đến và Áp dụng vào
  bảng mở từ nút lịch. Khoảng đang áp dụng hiển thị ngay trên nút. Chọn
  nháp rồi đóng không áp dụng; Escape hoặc bấm ngoài đóng bảng. Kiểm tra
  ngày thật, thứ tự ngày và giới hạn 366 ngày vẫn giữ nguyên.
- `report-refresh.tsx`: dùng lại query cache để đọc mới báo cáo đang mở,
  hiển thị trạng thái đang làm mới, khóa bấm lặp và dùng toast chung để báo
  thành công/thất bại. Không báo thành công khi một request refetch lỗi.
- `course-report.tsx`: ba số liệu thật gồm học viên, đã hoàn thành và tiến
  độ bài trung bình nằm chung một khối. Bộ lọc ngày nằm ở khu Hoạt động học
  tập; danh sách học viên đặt ngay sau khu biểu đồ. Vẫn giữ quiz và kỹ năng.
- `report-charts.tsx`: cho phép hai biểu đồ nằm trong cùng khối Hoạt động,
  giữ cách tính, dữ liệu bảng và tiêu đề cố định khi cuộn đã làm trước đó.
- `learner-table.tsx`: xuất CSV dùng `useAlertModal` của nhóm trước khi bắt
  đầu, xác nhận rõ toàn khóa và không lọc ngày; dùng toast chung sau khi
  thành công/thất bại. Giữ đủ trang, hủy xuất và xem chi tiết học viên.
- `reports.css`: bố cục, picker và lịch mở nổi chỉ áp dụng trong Reports;
  có trạng thái focus, tải và giảm chuyển động. Màn nhỏ xếp lại các khối.

**API giữ nguyên:** Course
`GET /api/v1/instructor/courses?page=...&limit=20&search=...`; Learning
`GET /api/v1/learning/courses/{id}/statistics`, `/analytics`, `/weak-skills`,
`/learners` và `/learners/{userId}`. Chỉ analytics/quiz chịu bộ lọc ngày;
thống kê tổng quan, kỹ năng và tiến độ học viên tính toàn khóa như trước.

**Ví dụ:** đang đọc khóa A, mở nút chọn và nhập React: danh sách gợi ý thay
đổi, báo cáo A vẫn giữ nguyên. Chọn khóa B mới chuyển báo cáo sang B. Bấm
7 ngày chỉ đổi hoạt động theo thời gian; ba số liệu toàn khóa và danh sách
học viên không bị hiểu thành số liệu của 7 ngày. Bấm lịch mới xuất hiện hai
ô nhập ngày. Bấm Xuất CSV rồi Hủy ở modal sẽ không bắt đầu tải; xác nhận
mới đọc đủ các trang để xuất và báo kết quả.

**Giới hạn từ API:** danh sách học viên chưa cung cấp điểm quiz từng người
hoặc tham số tìm tên học viên; không thêm cột điểm giả hoặc ô tìm chỉ lọc
âm thầm một trang. Không thêm doanh thu, tăng trưởng hoặc mục tiêu mẫu.

**Kiểm tra và trạng thái:** TypeScript noEmit, ESLint file sửa, định dạng và
diff đã kiểm tra. Đăng nhập BFF local bằng tài khoản giảng viên thử trả 200;
trang Reports trả 200, có heading/picker mới, không có server error. Lượt
gọi đầu thiếu header Origin nên bị BFF chặn 403 đúng; gửi cùng Origin như
form thật thì thành công. Trình duyệt Codex và truy cập cửa sổ native không
kết nối được; chưa xác nhận trực tiếp picker/lịch/modal/toast trên browser.
Không thêm/chạy test tự động trong lượt này. Code còn local trên
`feat/learning/progress`, chưa commit/push; không sửa env hoặc AI agent.

## INS-03/INS-09 - Kiểm thử bộ lọc, Làm mới và CSV sau thu gọn (05/12/2026)

**Vị trí:** `src/features/learning/reports/`; kiểm thử tại
`test/reports-compact.test.tsx`, `test/reports-ui.test.tsx`,
`test/reports-export.test.ts`, `test/reports-export.live.test.ts` cùng nhóm.
Các component picker/lịch/Làm mới và luồng CSV được mô tả ngay phía trên.

**Kết quả:** test thao tác bằng React Testing Library/jsdom xác nhận:
chọn khóa B mới đổi báo cáo; gõ tìm hoặc Escape vẫn giữ khóa A; preset ngày
chỉ gọi lại analytics, không gọi lại thống kê toàn khóa/danh sách học viên;
ngày đảo thứ tự không đi tới API; khoảng đúng dùng mốc cuối ngày loại trừ.
Làm mới chờ đủ request mới báo thành công, lỗi có toast và không báo thành
công giả. Modal CSV có Hủy/Xuất; Hủy không gọi hàm xuất, xác nhận mới xuất,
lỗi xuất có toast. Cập nhật wrapper test cũ để có provider modal như app.

**API thật:** đăng nhập BFF local với tài khoản giảng viên thử, gọi Course
và Learning đang deploy qua BFF. 11 request đều 200: danh sách khóa, tìm
đúng/không có kết quả, statistics hai lần, analytics 7/30/90 ngày và hai
trang learners. Khóa thử `4addd740-be6c-460a-896b-b3c37c62d83a` có 105 học
viên, 2 người hoàn thành, tiến độ bài trung bình khoảng 41,9%. Các API dữ
liệu trong lượt đo mất khoảng 0,6-5,8 giây; đây là lượt đo riêng, không phải
cam kết độ trễ khi nhiều người dùng đồng thời.

**CSV thật:** chính hàm xuất của sản phẩm xử lý hai trang API vừa capture
và tạo `learners-105.csv`: 105 dòng, 105 mã học viên khác nhau, 12 cột,
BOM UTF-8. Bộ test xuất còn kiểm tra phân trang, trùng/thiếu/lệch khóa,
thay đổi tổng, ký tự tiếng Việt, dấu nháy/xuống dòng và công thức CSV.

**Bằng chứng:** `D:/lms/learning-fe-checks/2026-12-05/reports-compact/`
chứa `live-api.json`, `live-pages.json`, `learners-105.csv`,
`csv-verification.json`, `learning-check-final.json`, `issue-final.json` và
`build.log`. Dữ liệu capture/CSV nằm ngoài repo; không đưa tài khoản/token
vào kết quả hoặc Git. Trình duyệt Codex vẫn không kết nối được nên không
nhận các ca jsdom này là thao tác/screenshot trên browser thật.

**Bàn giao:** commit riêng INS trên `feat/learning/progress`, chỉ source
Reports, test liên quan và các mục WORK INS mới; không push main/env/AI.

## PRG-05 - Toast kết quả Làm mới Dashboard và Tiến độ (05/12/2026)

**Vị trí:** `src/features/learning/dashboard/dashboard-refresh.tsx`,
`dashboard-states.tsx`, `progress/progress-workspace.tsx`. Test ở
`dashboard-refresh.test.tsx` và `progress/test/progress-performance.test.tsx`.

**Thay đổi:** Làm mới là thao tác đọc nên không mở modal xác nhận. Dashboard
chỉ toast thành công sau khi nhận payload server có mốc mới; kết quả lỗi
có toast lỗi, kể cả khi nhánh lỗi thay thế component cũ. Không dùng timer
để giả thành công. Tiến độ chờ tải lại dashboard/chương, giữ dữ liệu đã tải
khi lỗi và thông báo đúng khi chỉ phần chương chưa đọc lại được.

**Ví dụ:** bấm Làm mới thấy icon xoay và nút khóa. Khi server còn trả mốc
cũ chưa có toast thành công. Mốc mới về thì báo Đã làm mới dữ liệu học tập;
nếu server trả lỗi sẽ báo chưa làm mới được. Bấm bộ lọc vẫn cập nhật cục bộ,
không có modal/toast gây cản trở cho việc xem dữ liệu.

**Kết quả:** các ca thành công, lỗi, thay nhánh component và giữ cache đã
qua kiểm thử. Chỉ đưa phần bổ sung feedback trong `dashboard-states.tsx`
vào commit; các sửa xử lý lỗi My Learning đã giữ local trước đó không đi
kèm. API và logic hoàn thành/mở khóa bài học giữ nguyên.

## CERT-01/CERT-05 - Xác nhận cấp chứng chỉ và phản hồi thao tác (05/12/2026)

**Vị trí:** `src/features/learning/certificates/issue-certificate.tsx`,
`certificates-page.tsx`, `certificate-detail.tsx`,
`certificate-verification.tsx`, `certificate-downloads.tsx`; test trong
`test/issue-certificate.test.tsx`, `test/certificate-feedback.test.tsx` và
`test/certificates-page.test.tsx` cùng nhóm.

**Thay đổi:** yêu cầu cấp chứng chỉ dùng `useAlertModal` chung của nhóm,
hiện đúng tên khóa/phiên bản trước khi gửi POST. Hủy không gửi API. Trong
lúc hỏi xác nhận không cho đổi khóa hoặc bấm lặp. Khi rời màn hoặc điều
kiện học thay đổi trong lúc modal mở, xác nhận cũ không gửi yêu cầu. Giữ
Idempotency-Key cũ khi thử lại kết quả mạng chưa chắc chắn; không thay luật
chống trùng hoặc cấp lại của backend.

**Toast:** cấp chứng chỉ thành công/thất bại, làm mới danh sách, kiểm tra
lại trạng thái QR và sao chép liên kết đều có phản hồi chung. Kiểm tra QR
đã thu hồi chỉ báo đã kiểm tra trạng thái, vẫn hiện không hợp lệ. Nút tải
PDF báo Đã bắt đầu tải, không khẳng định trình duyệt đã lưu file xong.
Đây là hành động đọc/tải nên không có modal thay đổi dữ liệu.

**Ví dụ:** bấm Yêu cầu cấp chứng chỉ, modal ghi khóa A v2. Bấm Hủy không
phát sinh chứng chỉ. Bấm Gửi yêu cầu mới gọi API, đủ điều kiện thì nhận
chứng chỉ và toast; lỗi chính sách thì báo lỗi, không báo đã cấp. Nếu tiến
độ chuyển về đang học khi modal mở, xác nhận đó bị bỏ qua.

**Kết quả và phạm vi:** đã kiểm thử hủy, xác nhận, bấm lặp, thay điều kiện,
rời màn, lỗi mạng/Idempotency-Key và phản hồi QR/sao chép. Dùng provider giả
cho các ca CERT để kiểm soát lỗi/thành công; không tạo hoặc thu hồi dữ liệu
chứng chỉ thật trong lượt rà UX. Toàn nhóm Learning có 132 ca qua trong
lượt chung, thêm một ca đổi điều kiện trong lúc xác nhận qua ở lượt CERT
cuối: 133 ca khác nhau, không cộng trùng các ca chạy lại. TypeScript,
ESLint và định dạng qua. Bàn giao theo commit CERT riêng trên Learning.

## INS-03 - Ẩn dòng mã dưới tên học viên (05/12/2026)

**Vị trí:** `src/features/learning/reports/learner-table.tsx`.
Đã bỏ dòng Mã dưới tên ở bảng tiến độ học viên theo yêu cầu giao diện.
Ví dụ: hàng Học viên thử Learning chỉ hiển thị tên ở ô học viên.
Phần này thuộc đợt bàn giao INS-03 trên `feat/learning/progress` theo yêu cầu.

## INS-03 - Phân biệt màu trạng thái khóa trong báo cáo (05/12/2026)

**Vị trí:** `src/features/learning/reports/learner-table.tsx` và `reports.css`.
Nhãn chưa bắt đầu dùng xám, đang học dùng xanh dương, đã hoàn thành dùng
xanh lá; có nội dung cần học lại/cần học lại dùng cam. Màu lấy từ
`progress.status` do API trả về, không suy trạng thái hoàn thành từ phần
trăm bài học. Nhãn chữ vẫn hiển thị để nhận biết mà không phụ thuộc màu.
Ví dụ: hai hàng 0% chưa bắt đầu và 100% đã hoàn thành có nhãn xám và xanh
lá tương ứng. Hai thay đổi INS-03 này được bàn giao cùng nhau trong đợt
push ngày 05/12/2026.

## INS-09 - Biểu đồ hoàn thành bài dạng đường theo mẫu (05/12/2026)

**Vị trí:** `src/features/learning/reports/report-charts.tsx`, component
`LessonTrend`. Chuyển cột thành đường nối thẳng màu xanh và các điểm dữ
liệu như ảnh tham chiếu Báo cáo do chủ dự án cung cấp. Mỗi điểm có tooltip
ngày và số bài. Trục ngày có tối đa năm nhãn, luôn có ngày đầu và ngày cuối.
Giữ dữ liệu API, cách bổ sung ngày 0, gộp khoảng dài và bảng số liệu dưới
biểu đồ; tiêu đề bảng vẫn cố định khi cuộn.

**Ví dụ:** nếu toàn khoảng chỉ có một lượt hoàn thành, đường nằm ở 0 vào
các ngày còn lại và nhô lên đúng ngày có lượt đó; không tạo thêm dữ liệu
để giống số liệu mẫu. Khoảng một ngày hiển thị một điểm ở giữa biểu đồ.

Phần biểu đồ được đưa vào đợt bàn giao INS-09 ngày 05/12/2026 theo yêu cầu;
giữ đúng nhánh `feat/learning/progress`, loại env và file AI agent.

**Đối chiếu lại mẫu sau phản hồi:** bản đầu chỉ đổi cột sang đường, còn
thừa tiêu đề và mô tả ở khu Hoạt động. Bản điều chỉnh dùng nhãn nhỏ Lượt
hoàn thành ở trái, Phân bố tiến độ/Toàn khóa ở phải; số liệu mô tả vẫn có
cho trình đọc màn hình. Dùng ResizeObserver đo vùng biểu đồ để giữ chiều
cao khoảng 184px và chữ trục ổn định khi màn hình rộng, bỏ min-width gây
cuộn ngang. Trục tung dùng các mốc nguyên phù hợp dữ liệu; đường/điểm xanh
ngọc, phân bố dùng các sắc cùng màu như mẫu. Nút preset được chọn có nền
xanh đậm/chữ trắng. Không tạo số liệu giả để sao chép dáng đường mẫu.

Đã xem trực tiếp ảnh mẫu chủ dự án đính kèm để đối chiếu. Sau đó đã chụp
biểu đồ web thật bằng Chrome và đặt cạnh mẫu trong bản đối chiếu bên dưới.

## INS-06/09 - Dữ liệu thử hoạt động trải đều 30 ngày (05/12/2026)

**Phạm vi:** thêm một khóa thử riêng trên backend đã deploy, không thay đổi
khóa học thật hoặc dữ liệu tiến độ có sẵn. Khóa có tên Kiểm thử biểu đồ học
tập · 30 ngày, mã `70b85d8a-fe92-4aeb-a4e3-bdd5ea30133a`, trạng thái DRAFT,
thuộc giảng viên thử; dùng lại 105 tài khoản học viên giả lập có sẵn.

**Vị trí dữ liệu và bằng chứng:** ngoài repository, trong
`D:/lms/learning-fe-checks/2026-12-05/chart-data/`: `fixture.json`,
`course-seed.cjs`, `learning-seed.cjs`, các kết quả seed và
`api-verification.json`. Ảnh web `chart-comparison/web-chart.png`, ảnh mẫu
gốc `chart-comparison/reference.png` và bản đối chiếu
`chart-comparison/comparison.html` nằm cùng thư mục ngày kiểm tra.

**Dữ liệu:** 8 bài đọc bắt buộc, 105 lượt ghi danh. Nhóm học viên lần lượt
hoàn thành 1/8, 3/8, 5/8 và 8/8 bài; số người là 15, 22, 26 và 42.
Tổng 547 lượt hoàn thành phân bổ trên đủ 30 ngày từ 06/11 đến 05/12/2026
(UTC), mỗi ngày 10–28 lượt, vẫn giữ thứ tự học bài của từng học viên.
Không thêm lượt quiz hoặc cấp chứng chỉ trong bộ này.

**API và luồng:** mở trang Báo cáo với query `courseId` của khóa thử. FE
gọi `GET /api/v1/learning/courses/{courseId}/statistics`,
`GET /api/v1/learning/courses/{courseId}/analytics?fromAt=2026-11-06T00:00:00Z&toAt=2026-12-06T00:00:00Z`
và `GET /api/v1/learning/courses/{courseId}/learners?page=1&limit=20`.
Ví dụ: điểm ngày 08/11 hiện 17 lượt hoàn thành; đường biểu đồ nối số lượt
thực tế của các ngày, còn phân bố bên phải đếm số học viên theo tiến độ.
Đây là hai đại lượng khác nhau, không phải số học viên mới từng ngày.

**Đối chiếu kết quả:** cả ba API trả 200; chuỗi số từng ngày khớp fixture,
đủ 30 ngày, tổng 547 lượt. Thống kê trả 105 học viên, 42 hoàn thành (40%),
tiến độ bài học trung bình 65,119%; phân bố khớp 15/22/26/42. Đã nhìn thấy
biểu đồ lên xuống trên web và chụp lại; không dựng đường biểu đồ giả ở FE.

**Đối chiếu hình ảnh:** web và mẫu có đường/điểm xanh, trục ngày, bộ chọn
khoảng ngày và phân bố bên phải. Khi đặt cùng chiều rộng, khung web vẫn
cao hơn mẫu và có thêm mục mở bảng số liệu; chưa khẳng định giống từng
pixel. Dữ liệu thử không cần trùng số liệu của ảnh mẫu. Không chạy thêm
test suite trong lượt tạo dữ liệu này. Source biểu đồ và tài liệu thuộc
đợt bàn giao INS-09 trên `feat/learning/progress`; dữ liệu thử đã nằm trong
database của khóa thử, các script seed và ảnh bằng chứng giữ ngoài Git.

## INS-03 - Chỉ chọn khóa đã được admin duyệt để xem báo cáo (05/12/2026)

**Vị trí:** `src/features/learning/reports/reports.api.ts`,
`reports-workspace.tsx`, `report-course-picker.tsx`.

**Vấn đề:** danh sách khóa báo cáo chưa lọc trạng thái, nên có thể tự chọn
khóa nháp hoặc chờ duyệt. Số liệu trống của khóa chưa mở dễ gây hiểu nhầm
rằng báo cáo không có dữ liệu.

**Cách hoạt động:** FE gọi
`GET /api/v1/instructor/courses?status=PUBLISHED&page=1&limit=20&sort=title&direction=asc`.
Tham số trạng thái được giữ cho cả tìm kiếm và chuyển trang; Course lọc
trước khi phân trang nên tổng số khóa và số trang tính trên các khóa đã
duyệt. Theo contract và luồng duyệt của Course, admin APPROVE chuyển khóa
sang PUBLISHED. DRAFT, IN_REVIEW và REJECTED không xuất hiện trong bộ chọn.

FE tiếp tục kiểm tra `course.status === "PUBLISHED"` trước khi dựng
`CourseReport`. Nếu mở trực tiếp link có `courseId` chưa duyệt, trang hiện
thông báo và không gọi statistics/analytics/learners/weak-skills của khóa
đó. Nếu chưa có khóa đã duyệt, hiện trạng thái rỗng rõ ràng; nút Làm mới
vẫn dùng được để tải lại danh sách sau khi admin duyệt khóa.

**Ví dụ:** có khóa A mới tạo đang chờ duyệt và khóa B đã xuất bản, trang
Báo cáo chỉ liệt kê/chọn B. Nếu chỉ có A thì hiện Bạn chưa có khóa học đã
được duyệt. B đã duyệt nhưng chưa có học viên vẫn được xem báo cáo với số
liệu 0 đúng thực tế. Không lọc theo số học viên hay tự tạo số liệu.

**Dữ liệu thử:** khóa Kiểm thử biểu đồ học tập · 30 ngày hiện là DRAFT nên
không còn nằm trong danh sách báo cáo theo quy tắc mới, dù đã có dữ liệu
giả lập. Muốn xem bộ đó cần duyệt khóa theo quy trình của nhóm. Không sửa
trạng thái Course hoặc xóa dữ liệu trong lượt chỉnh FE này.

Phần thay đổi thuộc đợt bàn giao INS-03 trên `feat/learning/progress`
ngày 05/12/2026 theo yêu cầu chủ dự án.
Lượt sửa ban đầu kiểm tra source, kiểu dữ liệu và định dạng. Sau đó chủ dự
án yêu cầu kiểm thử lại; kết quả bổ sung được ghi ở mục bên dưới.

## INS-03 - Kiểm thử lại bộ lọc khóa đã duyệt (05/12/2026)

**Vị trí kiểm thử:** `src/features/learning/reports/test/reports-api.test.ts`
và `reports-compact.test.tsx`. Fixture khóa của các ca UI cũ đã bổ sung đầy
đủ trường Course, gồm trạng thái PUBLISHED; không nới điều kiện trong code
để chấp nhận khóa thiếu trạng thái.

**Kết quả component/API adapter và hồi quy Báo cáo:** 56 ca qua, 0 ca lỗi;
1 ca xuất CSV từ capture bên ngoài được bỏ qua do không cấu hình biến
REPORTS_CAPTURE_PATH trong lượt này. Các ca CSV thông thường vẫn chạy và
qua. Bộ kiểm thử gồm 6 file trong folder test của Reports; có 14 ca mới
cho quy tắc duyệt khóa và adapter gọi danh sách.

Đã kiểm tra chọn mặc định chỉ PUBLISHED, ẩn ba trạng thái chưa được duyệt,
chặn link trực tiếp DRAFT/IN_REVIEW/REJECTED trước mọi request báo cáo,
chọn được khóa hợp lệ sau khi bị chặn, link tới khóa đã duyệt ngoài trang
danh sách, lỗi xác minh khóa, danh sách không có khóa đã duyệt, làm mới
sau khi có khóa được duyệt, phân trang không tự đổi báo cáo đang đọc và
khóa đã duyệt có 0 học viên vẫn xem được. Bốn ca adapter xác nhận luôn gửi
status=PUBLISHED ở trang 1/trang 2, có/không có từ khóa; lỗi danh sách được
truyền ra thay vì tự lấy danh sách không lọc. Các ca sẵn có về tìm kiếm,
lọc ngày, làm mới/toast, CSV/modal, chi tiết học viên và biểu đồ vẫn qua.

**API thật qua FE local -> Gateway HTTPS:** 14 request HTTP đều trả 200,
gồm đăng nhập tài khoản giảng viên thử, danh sách đã lọc, trang sau, tìm
kiếm có/không có kết quả, đọc trạng thái khóa thử và statistics/analytics/
learners của một khóa PUBLISHED. Tài khoản hiện có 4 khóa đã duyệt; phân
trang limit=1 thu đủ 4 ID khác nhau và tổng nhất quán. Khóa thử 105 học viên
vẫn DRAFT, không xuất hiện khi tìm trong danh sách đã duyệt. Thống kê khóa
đã duyệt được chọn trả 2 học viên/1 hoàn thành; tổng các nhóm biểu đồ và
danh sách học viên khớp thống kê. Các API báo cáo trong lượt này mất
khoảng 3,5-3,9 giây; đây không phải kiểm thử tải.

**Bằng chứng:** `D:/lms/learning-fe-checks/2026-12-05/reports-approved-tests.json`
và `reports-approved/live-api.json`; script gọi API nằm ngoài repository.
Không ghi mật khẩu, token hoặc cookie vào file kết quả.

**Kết luận:** chưa phát hiện lỗi trong phạm vi component và API đã kiểm
tra; TypeScript và ESLint qua. Lượt này chưa điều khiển browser để kiểm
thử E2E trực quan. Không đổi dữ liệu/trạng thái duyệt trên server, không
deploy. Source, kiểm thử và tài liệu được đưa vào đợt bàn giao INS-03 trên
`feat/learning/progress`; env và file AI agent giữ ngoài commit.


## INS-03 và INS-09 Duyệt khóa thử biểu đồ ngày 05/12/2026

Theo yêu cầu chủ dự án, khóa thử `70b85d8a-fe92-4aeb-a4e3-bdd5ea30133a`
(Kiểm thử biểu đồ học tập · 30 ngày) đã được gửi duyệt bằng API Course của
chủ khóa, rồi admin được cấu hình phê duyệt qua endpoint review. Không
update status trực tiếp trong database, không đổi quyền tài khoản.
Trạng thái đi qua DRAFT -> IN_REVIEW -> PUBLISHED; version quản lý 1 -> 3,
contentVersion giữ nguyên 1. Có bản ghi review APPROVE trong Course.

Sau duyệt, danh sách instructor/courses với status=PUBLISHED và tìm theo
đúng tên trả về khóa thử. API statistics/analytics xác nhận 105 học viên,
42 hoàn thành, 547 lượt trên 30 ngày từ 06/11 đến 05/12/2026, phân bố
15/22/26/42; chuỗi số từng ngày khớp fixture. Dữ liệu cũ được giữ nguyên.
Các đoạn trên ghi khóa còn DRAFT là trạng thái trước đợt duyệt này.

Bằng chứng: D:/lms/learning-fe-checks/2026-12-05/chart-data/approval-result.json.
Tài liệu cây thư mục và công dụng từng file BE/FE được lưu ở
D:/lms/CAU_TRUC_LEARNING_BE_FE.md, có phân biệt Player FE cũ còn local với
ba nhóm màn đang phụ trách. Lượt này không sửa source, không deploy,
không commit/push.


## MST và INS-07 Kiểm thử kỹ năng cần cải thiện với khóa 105 học viên ngày 05/12/2026

**Khóa dữ liệu thử:** `70b85d8a-fe92-4aeb-a4e3-bdd5ea30133a`, Kiểm thử biểu
đồ học tập · 30 ngày. Thêm ba kỹ năng ACTIVE: Đọc hiểu, Vận dụng kiến thức,
Phân tích tình huống. Dùng API Learning/Quiz để tạo kỹ năng, bốn Quiz và 18
câu hỏi có skillIds. Ba Quiz có 5 câu, Quiz còn lại chỉ có 3 câu để kiểm
tra trường hợp chưa đủ bằng chứng.

**Cách tạo bằng chứng:** 191 lượt làm giả lập của 90 tài khoản học viên thử
được ghi vào Quiz, có snapshot câu hỏi và đáp án. Chạy bộ chấm Quiz đang
deploy để tính điểm/skillScores/questionCount và tạo outbox thật. Sau đó
outbox/broker/consumer chuyển sang Learning; đã xác nhận 191 attempt và
191 receipt SYNCED. Đây là dữ liệu giả lập chạy qua bộ chấm và đồng bộ
thật, không phải 90 người thực thao tác trình làm Quiz qua browser. Không
thay mật khẩu/quyền học viên và không ghi kết quả vào khóa khác.

**Snapshot thử:** gắn bốn Quiz không bắt buộc vào đúng nội dung v1 của khóa
fixture bằng thao tác dữ liệu có kiểm tra courseId/title/namespace/owner/
105 enrollment và lưu bản trước khi ghi. Cách gắn này chỉ phục vụ fixture,
không dùng làm luồng chỉnh sửa khóa đã xuất bản ngoài thực tế. Giữ nguyên
contentVersion của enrollment, tám bài đọc, completion policy và dữ liệu
hoàn thành cũ; không triển khai thay đổi code Course/Quiz lên server.

**Ngưỡng và công thức:** server đang dùng Developing từ 40%, Proficient từ
70%; dưới 40% là BEGINNER. INS-07 chỉ đếm kỹ năng ACTIVE có lượt chấm và
tổng questionCount ít nhất 5. Điểm kỹ năng bằng tổng score chia tổng
maxScore nhân 100, không lấy trung bình các phần trăm. Mẫu số tỷ lệ yếu
là số học viên đủ bằng chứng cho chính kỹ năng đó, không phải 105.

| Kỹ năng | Đủ bằng chứng | Yếu | Tỷ lệ API trả |
| --- | ---: | ---: | ---: |
| Đọc hiểu | 80 | 20 | 25% |
| Vận dụng kiến thức | 60 | 30 | 50% |
| Phân tích tình huống | 40 | 10 | 25% |

**Ví dụ và các biên đã đối chiếu:** 10 người có Đọc hiểu 0 điểm nhưng mới
có 3 câu không vào cả số yếu lẫn mẫu số. 15 người chưa có lượt Quiz không
bị tự gán là yếu. Một người có hai lượt Đọc hiểu 2/10 và 0/10 được tính
mastery 2/20 = 10%, có 10 câu, nhưng vẫn chỉ là một người yếu. Có nhóm đạt
đúng 40% và 70% để kiểm tra biên; hai nhóm này không bị tính yếu.

**API và dữ liệu nguồn:** phép tính độc lập từ 191 bản ghi chấm trong Quiz
được đối chiếu với GET /api/v1/learning/courses/{id}/weak-skills qua BFF FE
local và Gateway HTTPS thật. 11 điều kiện kiểm tra đều qua; 14 request đều
HTTP 200, gồm weak-skills đọc lại, statistics, analytics, learners và dữ
liệu bốn Quiz/câu hỏi. Đọc lại không tăng số học viên. Analytics có đủ bốn
Quiz/191 lượt. Tiến độ cũ vẫn đúng 105 học viên, 42 hoàn thành, 547 lượt
hoàn thành bài trong 30 ngày, phân bố 15/22/26/42 và trung bình như trước.

**Kiểm thử:** 30/30 ca backend cho weak-skills và mastery-level qua. Nhóm
Reports FE cuối đạt 57 ca, 0 lỗi; một ca CSV lấy capture bên ngoài bỏ qua
do không cấu hình REPORTS_CAPTURE_PATH, các ca CSV thường vẫn chạy. Test
weak-skills.live.test.tsx dùng JSON API thật vừa thu, render component
WeakSkills và kiểm tra đúng tên kỹ năng/số người/tỷ lệ trên từng hàng.
Đây là kiểm thử component, không thay cho kiểm tra trực quan browser.
TypeScript, ESLint và định dạng các file sửa qua.

**Lỗi kèm theo đã sửa local:** một lượt hồi quy đầu có 30 ca qua/1 lỗi,
phát hiện debounce tìm kiếm ban đầu tự reset trang bộ chọn khóa sau 300ms
dù từ khóa không đổi. reports-workspace.tsx nay bỏ qua khi input.trim()
bằng search. Ca phân trang trong reports-compact.test.tsx đợi vượt 300ms
để bắt lại tình huống này. Sau sửa 17/17 ca compact và toàn bộ 57 ca
Reports qua; không đổi luật tổng hợp kỹ năng yếu.

**Vị trí:** BE dùng modules/mastery/mastery.service.ts,
modules/recommendations/rules/weak-skills.ts và
modules/instructor-reports/instructor-reports.service.ts (đều dưới
services/learning-service/src). FE dùng
src/features/learning/reports/weak-skills.tsx, reports-workspace.tsx,
test/reports-compact.test.tsx và test/weak-skills.live.test.tsx.

**Bằng chứng ngoài Git:**
D:/lms/learning-fe-checks/2026-12-05/weak-skills/ có fixture.json,
authoring-create-result.json, authoring-publish-result.json,
link-course-result.json (bản trước của dữ liệu Course),
quiz-grades-capture.json, check-sync-latest.json,
api-verification.json, weak-skills-live.json, backend-rules-tests.json,
frontend-regression.json (lượt đầu có lỗi), picker-regression-fixed.json
và frontend-final.json. Không ghi credential/token/cookie vào kết quả.

**Giới hạn thực hiện:** kết nối SSH chấm dữ liệu thử từng hết hạn sau 180s;
đã kiểm tra giao dịch vẫn chạy, không chạy trùng. Sau commit mới thu lại đủ
191 kết quả từ Quiz rồi đợi đủ receipt SYNCED để nghiệm thu. Công cụ UI
Windows dừng vì không xác định chắc URL; không tiếp tục điều khiển browser
và không xác nhận có ảnh/rà UI trực quan mới trong lượt này. Đã gửi mở lại
link khóa thử trong Codex; người dùng có thể Làm mới và xem bảng kỹ năng.

**Kết luận:** dữ liệu thử đã sẵn sàng, số người và tỷ lệ kỹ năng yếu khớp
kết quả mong đợi trong API và component. Không có thay đổi source BE,
không deploy, không commit/push. Hai repo giữ feat/learning/progress;
file env và AI agent giữ ngoài thay đổi bàn giao.

## ADP-02/03/04/05 – Gợi ý học tập trên Dashboard ngày 05/12/2026

**Vị trí:** `src/features/learning/dashboard/recommendations/`. Đây là
khối trong Dashboard học viên, dưới Tiếp tục học tập và trước Khám phá
khóa học, không tạo thêm một trang riêng.

| File | Công dụng |
| --- | --- |
| `dashboard-recommendations.tsx` | Hiển thị tối đa ba gợi ý, lý do và nút Ôn bài/Làm Quiz; tải riêng, có trạng thái rỗng/lỗi, nút Làm mới xoay và khóa tạm trong lúc lấy dữ liệu. |
| `recommendations-data.ts` | Gọi Recom, kiểm tra phạm vi khóa đã ghi danh; lấy tên và ID nội dung từ outline cùng phiên bản ghi danh để tạo liên kết. |
| `recommendations.types.ts` | Kiểu dữ liệu khóa và gợi ý đã có tên/đường dẫn dùng để render. |
| `recommendations.css` | Bố cục danh sách và hiển thị trên màn hình nhỏ. |

`student-dashboard.tsx` gắn khối vào Dashboard; `dashboard.css` thêm vùng
grid recommendations. `src/features/learning/api.ts` và
`src/services/learning.service.ts` truyền AbortSignal để hủy request khi
khối unmount hoặc yêu cầu bị thay thế. Giữ nguyên các thay đổi local khác
có sẵn trong hai file API/service này.

**API:** `GET /api/v1/learning/me/recommendations?page=1&limit=3` qua BFF
đăng nhập hiện có, trỏ backend HTTPS `https://savlivo.online`. FE lấy tối
đa ba kết quả đã được Learning xếp hạng, hiển thị nguyên explanation;
không tự tính điểm, ngưỡng yếu hay thêm gợi ý giả.

**Luồng:** khi Dashboard có dữ liệu ghi danh, khối gọi API Recom riêng.
Với mỗi khóa xuất hiện trong ba kết quả, đọc outline một lần; chỉ dùng tên
và item ID khi courseId và contentVersion khớp enrollment. Gợi ý lesson
mở nội dung không phải Quiz đầu tiên của đúng lesson; gợi ý item mở đúng
item. Nút dùng route player hiện có
`/dashboard/courses/{courseId}/learn?item={itemId}`. Nếu metadata lỗi hoặc
phiên bản khác, giữ lý do backend và chuyển sang nút Xem khóa học; không
dùng ID từ phiên bản khác. Không đưa service token/internal API vào FE.

**Ví dụ dễ hiểu:** Learning trả gợi ý ôn bài Đọc hiểu vì kỹ năng mới đạt
30% và đã có đủ số câu đánh giá. Khối hiện tên bài, tên khóa, lý do đó và
nút Ôn bài. Nhấn nút đi vào đúng nội dung của bài trong player. Người chưa
có kết quả đủ bằng chứng có thể không nhận gợi ý; trang sẽ hiện trạng thái
chưa có đề xuất, không tự coi họ là yếu.

**Tải và làm mới:** lỗi/chậm Recom chỉ ảnh hưởng khối Gợi ý học tập. Nút
Làm mới gọi lại riêng khối, có biểu tượng xoay, disabled và toast kết quả.
Làm mới Dashboard cũng cập nhật query của gợi ý. Request giới hạn 25 giây,
không tự retry nền hay gọi lại khi focus cửa sổ. GET/làm mới/điều hướng
không thay đổi dữ liệu nên không yêu cầu modal xác nhận.

**Sửa chậm API:** trước sửa, hai lần qua Gateway đều 504 khoảng 8,7–8,8s;
gọi trực tiếp Learning trả 200 sau 15,432s. Đã chuẩn bị bản sửa
RecommendationsService đọc tối đa bốn khóa song song, giữ nguyên xếp hạng,
phân trang và luật nội dung. Người dùng đã cho phép cập nhật riêng Learning;
đã triển khai image `lms-learning:recommendations-20261205`. Giữ nguyên
guard canLearn của bản server hiện hành; các container khác không đổi,
cả bảy container healthy. Không thay database/schema hay cấu hình env.

**Xác nhận thực tế:** hai lần GET qua tên miền sau sửa đều HTTP 200,
7,295s và 7,421s, total 0 với tài khoản Học viên thử Learning. Trong trình
duyệt Codex đã thấy khối dưới Tiếp tục học tập, trạng thái chưa có gợi ý;
nhấn Làm mới có trạng thái tải riêng rồi trở lại bình thường. ESLint,
TypeScript FE/BE, Prettier các file sửa và kiểm tra cú pháp bản deploy qua.
Không chạy hay thêm unit test trong lượt này theo quy tắc local của dự án.

**Trạng thái:** hoàn thành phần UI/nối API/trạng thái rỗng và làm mới.
Chưa nghiệm thu luồng có gợi ý thật, tên bài/Quiz và điều hướng end-to-end
vì tài khoản đang dùng chưa có kết quả đề xuất. API vẫn mất khoảng bảy
giây nên chưa kết luận ổn định khi tải cao. Chưa commit/push; hai repo giữ
`feat/learning/progress`, không đưa env hoặc AI agent vào thay đổi bàn giao.

Bằng chứng ngoài Git tại
`D:/lms/learning-fe-checks/2026-12-05/dashboard-recommendations/`:
api-before.json, api-direct-response.json, api-after-first.json,
api-response.json, overlay-manifest.json, deploy-result.json và deploy.log.
Server lưu rollback tại
`/opt/lms-backend/hotfixes/recommendations-20261205/rollback-command.json`.

### Điều chỉnh hiển thị ADP trên Dashboard ngày 05/12/2026

Theo yêu cầu mới, Gợi ý học tập chỉ xuất hiện khi có ít nhất một kết quả.
Khi chưa có dữ liệu, đang tải lần đầu, lỗi lần đầu hoặc API trả danh sách
rỗng, component trả null: ẩn cả tiêu đề, nút và khung thông báo trống.
API vẫn được gọi nền; nút Làm mới Dashboard có thể lấy lại gợi ý. Khi khối
đang có kết quả, làm mới riêng vẫn giữ danh sách cũ và trạng thái xoay;
nếu làm mới lỗi thì giữ kết quả đã tải và báo toast, nếu trả rỗng thì ẩn.

File sửa: dashboard/recommendations/dashboard-recommendations.tsx,
recommendations.css và dashboard/dashboard.css dưới src/features/learning.
Grid chỉ thêm hàng recommendations khi section thực sự có trong DOM;
khi ẩn, khôi phục các hàng cũ, không chừa khoảng trống thừa trên desktop
hoặc màn hình nhỏ. Đã xem trực tiếp browser Codex: không còn khối trống,
grid màn hình nhỏ trở về courses/rail/catalog. Không sửa BE/deploy thêm,
không chạy unit test, chưa commit/push.

### PRG-05 – Thanh tìm kiếm khóa học theo ảnh mẫu ngày 05/12/2026

**Vị trí:** src/features/courses/catalog/catalog-search.tsx và
catalog-search.css. catalog-view.tsx chỉ dùng component mới khi basePath
là /dashboard; các trang danh sách khác vẫn dùng thanh tìm kiếm trước đó.

Ô tìm kiếm và nút Tìm lọc nằm cùng một hàng trên nền trắng bo góc. Bên
dưới có radio dạng nút cho Tất cả chuyên ngành/Lập trình/Khoa học dữ
liệu/Thiết kế, lấy tên từ categorySuggestions dùng chung với Course.
Đây là lựa chọn nhanh, không phải danh sách thống kê chuyên ngành từ API.
Nếu URL đang chọn chuyên ngành khác thì bổ sung đúng giá trị đang chọn.
Thêm Sắp xếp và Cấp độ dạng bộ chọn gọn ở hàng tiếp theo. Trên màn hình
nhỏ, các nút chuyên ngành cuộn ngang, bộ chọn tự xuống hàng.

Giữ GET /api/v1/courses qua courseService/CatalogWorkspace hiện có.
Tìm lọc hoặc Enter gửi search/category/level/order, đưa về trang một.
Đổi chuyên ngành/cấp độ/sắp xếp cũng áp dụng cùng bộ lọc đang nhập. URL
và phân trang giữ bộ lọc; request vẫn chỉ cập nhật danh sách, giữ kết quả
cũ trong lúc tải, nút hiển thị Đang tìm… cùng biểu tượng xoay. Phím / đưa
con trỏ vào tìm kiếm, trừ khi đang nhập trong ô khác hoặc dùng phím tổ hợp.

Không thêm Phổ biến nhất/Học phí vì CourseQuery chưa hỗ trợ. Placeholder
chỉ nêu tìm theo tên/nội dung; không quảng bá tìm giảng viên/kỹ năng khi
API chưa có chức năng đó. Không đổi tiêu đề sang khóa học đề xuất cá nhân.

Đã qua ESLint/TypeScript/định dạng các file thay đổi và đã xem giao diện
thật trong browser Codex. Không chạy hoặc thêm unit test trong lượt này.
Chưa commit/push; giữ feat/learning/progress, không sửa env hoặc AI agent.
