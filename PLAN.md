# Kế hoạch frontend Learning

Ngày lập: 01/12/2026. Nhánh thực hiện: `feat/learning/progress`.
Mã nguồn đang đọc: `d8413ee`, đã nhận bốn commit từ main.

**Bổ sung đầu Dashboard ngày 03/12/2026:** đã thêm lời chào theo displayName
Identity, ngày Việt Nam, tóm tắt số khóa/bài bắt buộc và nút học tiếp theo
nextStep thật. Ưu tiên khóa đã học gần nhất thay vì khóa vừa ghi danh. Khi
chưa học, nút là Bắt đầu học; không có bước tiếp thì không hiện nút giả.
Giữ toàn bộ file riêng trong `features/learning/dashboard/`; không thêm
thời khóa biểu/banner giảng viên. 29 kiểm thử, 6 request kiểm tra API/HTML,
TypeScript/lint và build đạt. Đã gửi mở Dashboard trong panel Codex; công
cụ điều khiển browser của chat báo không khả dụng nên chưa xác nhận ảnh UI
mới. Bàn giao phần bổ sung trong commit PRG-05 trên nhánh
`feat/learning/progress` theo yêu cầu; chi tiết cuối WORK.md.

**Rà trước bàn giao ngày 03/12/2026:** bộ file chuẩn bị commit đã qua 209
test FE (30 file), 34 kiểm tra API/HTML qua backend thật, ESLint/Prettier và
production build. Xuất CSV từ dữ liệu API vừa lấy đủ 105 học viên không trùng;
PDF tải qua FE khớp bản đã cấp. Bổ sung ba test đăng nhập trước/sau hydration.
Lọc tiến độ giữ khung trang; tốc độ mở đầu còn phụ thuộc API thật (khoảng
4–8 giây ở lượt này). Tách commit AUTH và PRG-02/03/05/08, chỉ nhánh
`feat/learning/progress`; không đưa env, AI agent hoặc Player vào lượt này.
Kết quả và giới hạn chi tiết ở mục bàn giao cuối WORK.md.

**Điều chỉnh hiệu năng 03/12/2026:** lọc/search/chọn khóa Progress xử lý trên
client, giữ query trong URL bằng History API. Chỉ lấy lại Dashboard khi bấm
Làm mới; chương tải và báo lỗi riêng, cache theo phạm vi người học/phiên bản.
15 test tập trung, lint và build đạt; một lượt lọc Chrome ~416ms kể cả công
cụ. Ảnh đối chiếu mới có Dashboard/Chứng chỉ; web Báo cáo chưa chụp do người
dùng dừng browser. Chưa push. Bản mô tả GET server ở dưới là bước đầu trước
lần tối ưu; xem mục mới cuối WORK.md.

**Bổ sung mới nhất ngày 03/12/2026:** theo yêu cầu rà phần Dashboard còn
thiếu, đã triển khai `/dashboard/progress` thành chi tiết Tiến độ cá nhân
thuộc nhóm Dashboard: danh sách/lọc khóa, số bài/quiz/nội dung, trạng thái
chương và học tiếp theo nextStep. Code gom trong `dashboard/progress/`; nối
API thật HTTPS, đã rà desktop/tablet/mobile và build. Chưa push. Phần
My Learning và player không được mở rộng trong lượt này. Xem cuối WORK.md.

**Cập nhật mới nhất ngày 02/12/2026 — địa chỉ backend:** FE đã chuyển sang
`https://savlivo.online` bằng cả `NEXT_PUBLIC_API_URL` và `API_GATEWAY_URL`;
đã khởi động lại local. 31 kiểm tra API/HTML và 136 test tự động đạt. Sửa lỗi
render trang xác minh CERT-05, kiểm tra lại bốn trạng thái đạt. TypeScript,
lint và production build đạt, thay thế giới hạn lỗi tải font ở ghi nhận cũ.
Chưa rà UI bằng browser trong lượt này do Computer Use bị dừng, chưa deploy
FE. Bàn giao source/tài liệu trên nhánh Learning; mọi file env và AI agent
giữ ngoài commit theo yêu cầu. Chi tiết phạm vi và bằng chứng ở cuối WORK.md.

**Phạm vi chốt lại ngày 02/12/2026 theo yêu cầu chủ dự án: đúng ba màn —
Dashboard học viên, Báo cáo học tập, Nhận và xem chứng chỉ. Học bài chi tiết
không thuộc phạm vi FE đang phụ trách.** Dashboard (PRG-05) và Báo cáo
(INS-03/06/07/09) đã triển khai. Trang Chứng chỉ đã nối API và hoàn tất kiểm thử CERT với dữ liệu thử riêng.
Code trang học đã làm được giữ để bàn giao, không tiếp tục phát triển trang
này trong kế hoạch ba màn. Các nhóm file Dashboard và Báo cáo nằm tại
`src/features/learning/dashboard/`, `src/features/learning/reports/`, dùng
Gateway đã deploy và phiên đăng nhập thật. Đã qua 138/138 ca kiểm thử tự động,
17/17 ca API qua frontend, kiểm tra TypeScript, ESLint các file thay đổi và
production build. Đã đối chiếu Figma, điều chỉnh bố cục và kết nối lại trình
duyệt để rà bản cuối trên desktop/tablet/mobile. Trang học còn chờ ghép trình
Quiz TV3 và hỏi đáp TV2 khi có component bàn giao. Lỗi 504 Dashboard đã được
sửa và cập nhật riêng Learning ngày 02/12/2026: 31/31 ca API sau deploy đạt,
UI desktop/tablet/mobile tải lại được. Đã mở Figma 68-3 đối chiếu; các khối
không có dữ liệu backend tiếp tục bỏ theo phạm vi chốt. Còn cần đưa bản sửa
nguồn vào lần phát hành chính thức; chưa xác nhận khả năng chịu tải lớn.
Xem [WORK.md](WORK.md) để tra vị trí file, luồng hoạt động, ví dụ và phạm vi
đã xác nhận. Ba màn đã push trước đợt sửa 504; bản sửa backend mới chưa push.

Trang báo cáo INS-03/06/07/09 đã kiểm thử với 105 học viên dữ liệu thử trên
Identity/Course/Learning/PostgreSQL thật. Đã sửa timeout tổng hợp ở Learning
và thứ tự phân trang ở Course theo hai lần phê duyệt riêng. Kết quả cuối:
27/27 kiểm tra API, 173/173 ca FE gồm 35 ca reports với capture API, 59/59
unit test Learning và 19/19 HTTP test Course. Sáu trang có đủ 105 mã riêng biệt;
CSV đọc 100+5 dòng, biểu đồ và chi tiết khớp fixture. Có thể đóng phạm vi báo
cáo đã chốt; giới hạn dữ liệu Quiz giả lập, bộ lọc lớp và hướng đưa bản sửa vào
CD tiếp theo được ghi trong WORK.md. Những số 138/17 phía trên là lượt cũ.

## Phạm vi ba màn chính đã chốt ngày 02/12/2026

Chủ dự án yêu cầu chỉ triển khai các trang do Learning làm chính; không tính
các khối Learning đặt trên trang của người khác thành trang riêng.

Cập nhật trực tiếp của chủ dự án ngày 02/12/2026 thay thế phần phân công
trước đây từng tính Học bài chi tiết vào Learning. Các tài liệu cũ dưới đây
được giữ để tra nghiệp vụ, không dùng để mở rộng lại phạm vi ba màn.

Căn cứ tham khảo: [README mục 2](README.md#2-chia-việc-theo-nhánh)
và [README mục 8](README.md#8-tv4--module-learning). Bảng tính gốc ở
`C:/Users/LENOVO/Downloads/Lms hay cjd tuong tu.xlsm`, sheet `Phân công` dòng 5
chốt TV4 là Learning; sheet `Function List` dòng 143 yêu cầu trang xác minh
công khai, dòng 146–149 giao phần báo cáo tiến độ cho Learning. Hai bảng tính
hiện có trên máy khớp các dòng này; bản `(2).xlsm` từng nhắc trong chat không
còn ở đường dẫn đã cung cấp.

| Trang do Learning làm chính                          | Figma / căn cứ            | Phạm vi trang                                                                                                                                                                             |
| ---------------------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard học viên — Tổng quan học tập               | 68-3; README mục 8        | Tiến độ cá nhân, khóa đang học, học tiếp, điểm tổng hợp và bước học tiếp theo. Chỉ khu vực Student, không nhận toàn bộ dashboard Instructor/Admin.                                        |
| Báo cáo thống kê và phân tích học tập của giảng viên | 100-1006; INS-03/06/07/09 | Báo cáo tiến độ, hoàn thành, kỹ năng yếu và biểu đồ; xem tiến độ chi tiết học viên trong màn này. Số liệu ghi danh/doanh thu Course và thống kê câu hỏi Quiz do owner tương ứng cung cấp. |
| Nhận và xem chứng chỉ                                | 100-525; CERT-01–07       | Xem chứng chỉ, trạng thái, cấp khi đủ điều kiện và tải PDF. Danh sách và chi tiết thuộc cùng nhóm chứng chỉ, không mặc định đếm thành hai màn Figma.                                      |

Kết quả: **đúng ba màn chính** trong bảng trên. Xác minh công khai theo mã/QR
là luồng thuộc nhóm Chứng chỉ (CERT-05), không liệt kê thành một màn chính
thứ tư. Chưa có frame riêng cho luồng xác minh; cần chốt thiết kế trước khi code.

Đính chính danh sách đã trả lời trong chat:

- README có nhắc `My Learning` và `Progress` ở mục TV4, nhưng Figma đang xem
  chưa có frame riêng cho hai màn đó. Không khẳng định `My Learning` thuộc
  Course, và cũng không tự bổ sung hai trang này vào phạm vi trang riêng đã chốt.
- `INS-02` — danh sách học viên ghi danh — thuộc Course (Function List dòng 67).
  Learning phụ trách `INS-03` — tiến độ chi tiết — trong trang báo cáo;
  không nhận toàn bộ trang quản lý học viên chỉ vì có cột tiến độ.
- Các phần chọn kỹ năng trong editor Course/Quiz, gợi ý sau quiz và số liệu
  tiến độ trên dashboard giảng viên là phần phối hợp, chưa triển khai trong
  đợt chỉ làm trang riêng này.

Thứ tự của phạm vi hiện tại: **Dashboard học viên → Báo cáo Learning →
Chứng chỉ**. Các ghi chú tích hợp bên dưới
giữ để tham khảo, không tự mở rộng phạm vi sang trang do người khác làm chính.

## Căn cứ thiết kế và API

Đã xem trực tiếp bốn khung Figma:

| Màn hình           | Khung tham chiếu                                                                          | Phạm vi Learning                                                 |
| ------------------ | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Dashboard học viên | [68-3](https://www.figma.com/design/YXRuMQQZ4iqVI1RioMs2bE/Untitled?node-id=68-3)         | Khóa đang học, tiến độ, học tiếp, kết quả gần đây                |
| Báo cáo giảng viên | [100-1006](https://www.figma.com/design/YXRuMQQZ4iqVI1RioMs2bE/Untitled?node-id=100-1006) | Tiến độ học viên, tỷ lệ hoàn thành, kỹ năng yếu, biểu đồ học tập |
| Chứng chỉ          | [100-525](https://www.figma.com/design/YXRuMQQZ4iqVI1RioMs2bE/Untitled?node-id=100-525)   | Cấp, xem, tải PDF và xác minh; trạng thái thay thế/thu hồi       |

Đã đối chiếu danh mục API tại [Swagger của server](https://savlivo.online/docs)
và [OpenAPI đang triển khai](https://savlivo.online/docs-json). Sau bước lập kế
hoạch, đã kiểm thử Dashboard/trang học với tài khoản Student thật và dữ liệu
test trên server; kết quả chi tiết ghi trong [WORK.md](WORK.md).

Giữ bố cục, màu sắc và khoảng cách của Figma, dùng lại header/sidebar hiện có.
Các con số mẫu trong Figma không phải dữ liệu để đưa vào sản phẩm. Giờ học,
lịch học trực tiếp, mục tiêu tháng và một số huy hiệu chưa có dữ liệu tương ứng
trong API Learning đã đối chiếu; ghi rõ phần cần phối hợp hoặc ẩn khối chưa đủ
dữ liệu. Không thêm lời chào trang trí hay nhãn chỉ để lấp chỗ trống.

## Phần hiện có để tái sử dụng

- `src/features/learning/api.ts`: đã có một phần API progress, resume,
  dashboard, điểm, chứng chỉ và báo cáo.
- `src/services/learning.service.ts`: lớp giao diện gọi để nhận dữ liệu API.
- `src/lib/contracts/learning.ts` và `reporting.ts`: có các kiểu dữ liệu miền.
- `src/components/layout/dashboard-overview.tsx`: dashboard học viên đã gọi
  Learning, có thẻ khóa đang học và tiến độ.
- `src/app/(course)/(learning)/dashboard/courses/[courseId]/learn/page.tsx`
  ghép trang học từ `src/features/learning/player/`. Player cũ trong
  `src/components/courses/course-player.tsx` đã được thay thế để gom phần
  Learning vào cùng folder. Nội dung Course và thông báo cập nhật vẫn dùng
  component của Course.
- Các route My Learning, Progress, Certificates, Learners và Reports hiện phần
  lớn đi qua trang placeholder. Sự tồn tại của route không xác định người phụ
  trách hoặc có nghĩa tất cả đều nằm trong đợt triển khai trang riêng này.

Không viết lại đăng nhập, video/Markdown, danh mục khóa hay trình làm quiz.

## Thứ tự thực hiện

### Bước 0 Chuẩn bị kết nối và dữ liệu

Chưa thuộc mã chức năng nghiệp vụ. Khi bắt đầu triển khai:

- Dùng env local với `API_GATEWAY_URL=https://savlivo.online`, không thêm `/api/v1`
  hay `/docs` vào URL gốc. Giữ FE ở cổng 5173.
- Dùng phiên đăng nhập sẵn có, cookie HttpOnly và Next.js Gateway proxy.
  Không đưa token vào localStorage hoặc tự tạo bộ xác thực Learning.
- Chuẩn bị tài khoản test học viên, giảng viên và admin; một khóa test có bài
  đọc, video, quiz bắt buộc và ít nhất hai chương. Thao tác ghi dữ liệu sau này
  chỉ thực hiện trong phạm vi dữ liệu test được xác định.
- Rà lại kiểu dữ liệu và bổ sung hàm API còn thiếu theo từng bước bên dưới.

### Bước 1 PRG-05 Dashboard tiến độ cá nhân — đã triển khai

**Làm đầu tiên.** API chính: `GET /api/v1/learning/me/dashboard`.

- Hoàn thiện phần học tập trên `/dashboard` theo khung Student Dashboard.
- Hiển thị khóa đang học, trạng thái, tiến độ, hoạt động gần nhất và kết quả
  quiz gần đây bằng dữ liệu thật; ghép thông tin ảnh/tên khóa từ Course.
- Nút học tiếp dựa vào `nextStep` hoặc checkpoint backend trả về. Nếu bước
  tiếp theo là quiz, dùng điểm vào trình Quiz của TV3 khi đã được bàn giao.
- Có trạng thái đang tải, chưa ghi danh khóa nào, chưa có điểm và lỗi kết nối.
- Các thẻ chỉ số ghi đúng ý nghĩa: điểm quiz gần đây khác điểm mastery; số khóa
  hoàn thành khác số chứng chỉ đã cấp.

Điều kiện hoàn thành: học viên thấy đúng dữ liệu của mình và mở đúng khóa/vị trí
học tiếp. Đây là bước đọc dữ liệu, chưa cần thay đổi quy tắc hoàn thành.

Kết quả: đã nối dữ liệu thật, kiểm tra các trạng thái rỗng/lỗi/hết phiên và
đối chiếu tiến độ với trang học. Bản đầu đã xem desktop/tablet/điện thoại;
bản điều chỉnh cuối đã rà trực tiếp desktop/tablet/mobile. Ngày 02/12/2026 đã
sửa và deploy Learning cho lỗi 504; 31/31 ca API sau cập nhật đạt. Độ trễ phổ
biến 4–7 giây, một lượt 11,357 giây trả 200; tiếp tục theo dõi khi có tải thật.
Xem WORK.md.

### PRG-02/03/05/08 Tiến độ cá nhân — bổ sung ngày 03/12/2026

Theo yêu cầu mới, đã bổ sung Tiến độ cá nhân tại `/dashboard/progress` như
phần chi tiết của Dashboard, thay màn giữ chỗ. `My Learning` vẫn chưa triển
khai riêng trong phạm vi này; không nhận thêm màn học của thành viên khác.

Các file mới nằm trong `src/features/learning/dashboard/progress/`; route
server kiểm tra vai trò STUDENT. Danh sách dùng một API dashboard thật,
khối chương gọi chapters/access cho đúng khóa đang chọn, đối chiếu phiên bản.

- Endpoint dashboard không có tham số phân trang, không giả định nó hỗ trợ
  `page`/`limit`. Tìm/lọc danh sách hiện có bằng query GET trên FE, giữ lựa
  chọn trong URL. Không fetch từng khóa/chương cho cả danh sách.
- Nếu nhãn UI ghi "bài học", dùng `completedRequiredLessons`,
  `totalRequiredLessons`, `lessonProgressPercent`; nhãn "nội dung" mới dùng
  số item và `progressPercent`.
- Hiển thị đúng `NOT_STARTED`, `IN_PROGRESS`, `COMPLETED`, `OUTDATED`, `RESET`.
- Mở được khóa học tiếp và vị trí gần nhất, có trạng thái chưa có checkpoint.

Điều kiện hoàn thành: danh sách không nhầm phần trăm item với phần trăm bài và
không báo khóa hoàn thành chỉ dựa vào thanh tiến độ đạt 100%.

Đã có loading, rỗng/lỗi, lọc năm trạng thái, chọn khóa, tiến độ chương và
liên kết học tiếp/xem chứng chỉ. Browser thật xác nhận danh sách, tìm/lọc,
khóa đã hoàn thành/chưa bắt đầu và responsive; TypeScript/lint/build đạt.
Chưa chạy bộ unit/E2E hoặc mô phỏng dữ liệu lệch version/lỗi mạng. Chi tiết
ví dụ, file và các giới hạn kiểm chứng ở mục ngày 03/12/2026 của WORK.md.

### Tham khảo bàn giao PRG-01 PRG-03 PRG-08 — ngoài phạm vi ba màn từ 02/12/2026

Route hiện có: `/dashboard/courses/[courseId]/learn`.

- Ghép nội dung Course đã có, giữ phiên bản giáo trình đúng lượt ghi danh.
  Kiểm tra `contentVersion` giữa outline, progress và chapter access trước khi
  gửi dữ liệu. Backend Course hiện có cách đọc snapshot theo học viên; cần xác
  nhận hành vi đó trên server bằng tài khoản test có phiên bản cũ.
- Đọc trạng thái/lý do khóa chương từ API. FE không tự quyết định điều kiện mở.
- Đánh dấu hoàn thành item/bài bằng `{ completed: true, contentVersion }`;
  sau khi lưu thành công đọc lại tiến độ và quyền mở chương.
- Checkpoint gửi đúng lesson/item/version, giây video và `expectedRevision`.
  Lần đầu dùng 0; lần tiếp theo dùng revision server trả; gặp 409 đọc lại.
- Khôi phục vị trí video và tránh ghi nhầm checkpoint khi chuyển bài hoặc
  nhận phản hồi từ một request cũ.
- Ghép phần hỏi đáp của TV2 với đúng courseId/lessonId khi đã có component.

Kết quả: đã triển khai giáo trình, khóa chương theo API, bài đọc/video, hoàn
thành nội dung/bài và checkpoint có kiểm tra version/revision. Đã kiểm thử
API bài đọc thật; video và ca chương khóa/phiên bản cũ hiện được kiểm thử bằng
dữ liệu giả lập trong test. Chưa có mẫu video nhiều chương phù hợp để xác
nhận các ca đó trên server. Trình làm Quiz và phần hỏi đáp chưa có component
bàn giao trong repo, nên chưa chốt toàn bộ trang học sau tích hợp.

Ví dụ cần thể hiện đúng: **chương 1 có thể hiện 1/1 bài · 100%, nhưng chương 2
vẫn khóa vì quiz bắt buộc chưa đạt ngưỡng trong policy**.

### Tham khảo ghép Quiz PRG-04 PRG-06 PRG-07 — ngoài phạm vi ba màn

- Ghép trình làm Quiz do TV3 cung cấp; việc chấm điểm và quyền bắt đầu lượt làm
  thuộc backend/Quiz. Learning FE đọc lại trạng thái sau khi nộp.
- Bổ sung API đọc `/api/v1/learning/attempts/{id}/sync` và giao diện đang đồng bộ,
  đồng bộ xong, lỗi hoặc quá thời gian chờ; polling có giới hạn và dọn khi rời trang.
- Đọc điểm tổng hợp từ `me/quiz-scores`; phân biệt điểm cao nhất, số lượt hợp lệ
  và trạng thái đạt. `SYNCED` chỉ xác nhận Learning đã lưu kết quả.
- Khi đồng bộ xong, làm mới progress, chapter access, dashboard và dữ liệu
  liên quan. Không tự cộng phần trăm cho mỗi event hoặc lần refresh.

Điều kiện hoàn thành: nộp quiz, refresh và mở lại trang đều hiển thị cùng kết quả;
chương chỉ mở sau khi backend xác nhận đủ policy. PRG-06/07 là logic backend,
phần FE cung cấp trạng thái và việc đọc lại dữ liệu, không xây consumer event.

### Bước 2 INS-03 INS-06 INS-07 INS-09 Báo cáo Learning — đã kiểm thử và khép phạm vi

Route chính: `/dashboard/instructor/reports`. INS-03 được ghép thành khu vực
xem tiến độ chi tiết học viên trong báo cáo. Không tự nhận route quản lý
toàn bộ học viên `/dashboard/instructor/learners` thuộc luồng INS-02 của Course.

- Chọn khóa giảng viên có quyền xem trước khi tải dữ liệu.
- INS-03: danh sách phân trang theo bài; chi tiết gồm bài đã hoàn thành và
  lần hoạt động gần nhất. Ghép hồ sơ/tên từ API phù hợp của Identity/Course.
- INS-06: tỷ lệ hoàn thành chính thức và tiến độ trung bình. Giá trị `null`
  do nhóm rỗng hiển thị thiếu dữ liệu, không đổi thành 0%.
- INS-07: kỹ năng yếu và số người có đủ bằng chứng. Thiếu bằng chứng không
  đồng nghĩa kỹ năng yếu.
- INS-09: biểu đồ tiến độ, số bài hoàn thành và điểm quiz; bộ lọc theo phạm vi
  API hỗ trợ. Thống nhất ý nghĩa khoảng thời gian của từng biểu đồ.
- Bộ lọc lớp chỉ bật khi Course thực sự cung cấp classId.
- CSV xuất đủ các trang thuộc dữ liệu và bộ lọc có thể đọc từ API; xử lý dấu
  phẩy, xuống dòng và giá trị có thể bị hiểu là công thức. Chưa có API xuất CSV riêng.
- Bổ sung hàm API chi tiết học viên, statistics và weak-skills đang thiếu ở FE.

Giữ bố cục báo cáo Figma. Bảng thống kê chuyên sâu từng quiz dùng phần TV3 cung
cấp; thống kê ghi danh của Course dùng phần TV2. Không triển khai lại hai phần đó.

Kết quả: đã có route, chọn khóa/phân trang khóa, tổng quan, biểu đồ hoạt động,
phân bố tiến độ, kỹ năng yếu, kết quả quiz tổng hợp, danh sách/chi tiết học viên
và CSV toàn bộ. Khoảng ngày chỉ lọc hoạt động bài/quiz; tổng quan, kỹ năng và
danh sách dùng toàn khóa để tránh nhầm bộ lọc ngày ghi danh với ngày hoàn thành.
Đã xác nhận với 105 học viên: 27/27 kiểm tra API đạt, sáu trang đủ 105 mã khác
nhau, chi tiết/biểu đồ/CSV khớp dữ liệu chuẩn. Khóa thử giữ nháp; không sửa
vai trò tài khoản cũ. Chi tiết bằng chứng và giới hạn được ghi trong WORK.md.

### Bước 3 CERT-01 đến CERT-07 Chứng chỉ — hoàn thành nghiệm thu với dữ liệu thử

**Cập nhật ngày 02/12/2026:** code tại `src/features/learning/certificates/`,
nối API deploy thật và dùng PDF thật. Đã tạo dữ liệu thử riêng: 3 chứng chỉ
cấp qua API và 21 bản lịch sử seed để thử phân trang; không tính bản seed là
đã đi qua nghiệp vụ cấp. 43/43 ca API và 41/41 ca tự động CERT đạt, toàn FE
213 ca đạt/1 ca reports tùy chọn bỏ qua. TypeScript, lint và build chuẩn qua.
Đã thử cấp v1, gửi lặp/đồng thời, Course cập nhật chưa học lại, học lại v2 chưa
đạt/đạt, PDF tiếng Việt, tải từ nút FE trùng bytes API, QR sau thu hồi,
phân trang/khác tài khoản/hết phiên. PostgreSQL xác nhận 24 bản và 24 mã riêng
biệt; 7 container healthy; admin thử đã INACTIVE. Không đổi backend/contract.
**Đóng CERT trong phạm vi nghiệm thu này**, chưa push FE. Không bao gồm toàn
luồng làm Quiz/xuất bản Course hoặc kiểm thử tải lớn. Chi tiết: WORK.md mục CERT.

**Trang chính:** `/dashboard/certificates`, cho học viên đã đăng nhập. Danh
sách, lựa chọn và xem chứng chỉ nằm cùng nhóm màn này; không nhận lại trang
Học bài chi tiết hoặc tạo trang quản trị chứng chỉ của người khác.

**Căn cứ đã đọc:** [Figma frame 100-525](https://www.figma.com/design/YXRuMQQZ4iqVI1RioMs2bE/Untitled?node-id=100-525),
[OpenAPI đang deploy](https://savlivo.online/docs-json), contract FE và controller,
service, repository, mẫu PDF của Learning trong backend. Trước khi seed dữ liệu, đã gọi GET danh sách bằng tài khoản Student thử và nhận 0 chứng chỉ. Mã xác minh
không tồn tại trả HTTP 200, `valid: false`, các thông tin còn lại `null`.
Không dùng kết quả này để khẳng định đã thử chứng chỉ ACTIVE hay PDF thật.

#### Đối chiếu từng phần Figma với backend

| Mục trong Figma                                                      | Backend thực sự có gì                                                                                                                                                         | Cách xử lý đề xuất                                                                                                                                                               |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tên học viên trên giấy chứng chỉ                                     | PDF có tên lấy từ Identity và lưu trong bản PDF đã cấp. API danh sách không trả tên; code xác minh công khai hiện trả `recipientName: null`.                                  | Xem đúng PDF. Không dùng tên hồ sơ hiện tại để giả làm tên đã in trên chứng chỉ cũ.                                                                                              |
| Tên khóa học                                                         | PDF và dữ liệu lưu trong DB có tên khóa tại thời điểm cấp. `CertificateData` của danh sách chưa có `courseTitle`; API xác minh trả tên cho ACTIVE/SUPERSEDED, ẩn khi REVOKED. | Chỉ gọi xác minh cho bản đang chọn nếu cần metadata. Khi thiếu, nhận diện bằng mã/phiên bản; không lấy tên khóa mới nhất thay cho tên bản chứng chỉ cũ.                          |
| Ngày cấp, mã, phiên bản, trạng thái                                  | Có `issuedAt`, `verificationCode`, `contentVersion`, `status`, `supersededByCertificateId`.                                                                                   | Dùng dữ liệu thật; mã mẫu `LUMINA-CERT-8942-VN-2025` không phải định dạng backend đang sinh.                                                                                     |
| Giấy chứng chỉ dọc, mẫu Lumina Academy                               | **Cập nhật 02/12/2026 theo phê duyệt:** mẫu cấp mới là A4 dọc, Lumina LMS, viền mảnh và watermark. PDF ngang đã lưu giữ nguyên.                                               | Hiện PDF thật đúng tỷ lệ; nút tải ở cột phải, thông tin dưới giấy. Không thêm điểm/xếp loại/chữ ký mẫu khi backend không có.                                                     |
| Xếp loại Xuất sắc/High Distinction                                   | Không có trường xếp loại hoặc quy tắc phân loại chứng chỉ.                                                                                                                    | Ẩn ở bản đầu, không suy ra từ mastery/quiz.                                                                                                                                      |
| Điểm cuối khóa 94,5/100                                              | Không có `finalScore` cho chứng chỉ.                                                                                                                                          | Ẩn, không tự lấy trung bình các quiz để điền.                                                                                                                                    |
| 60 giờ chuyên sâu, 8 module đồ án                                    | Không có khối lượng đào tạo đã xác nhận gắn với chứng chỉ.                                                                                                                    | Bỏ số mẫu; tổng thời lượng video hoặc số chương hiện tại không tương đương nội dung ghi trên giấy này.                                                                           |
| Chữ ký, GS. Hoàng Minh Tuấn/Elena Rostova, chức danh người cấp       | Không có signer/signature/issuer metadata tương ứng; PDF hiện không có chữ ký.                                                                                                | Không chép tên/chữ ký mẫu. Logo, viền trang trí là tài nguyên tĩnh, không nhất thiết cần trường DB; chỉ dùng nhận diện đã được dự án xác nhận.                                   |
| Token ID, Block blockchain                                           | Không có token, blockchain, NFT hay sổ cái chứng chỉ trên chuỗi.                                                                                                              | Bỏ toàn bộ mục này; mã xác minh ngẫu nhiên không phải Token ID.                                                                                                                  |
| Tải PDF sắc nét, dung lượng 4,2 MB                                   | Có API tải PDF; không có kích thước file cố định trong danh sách.                                                                                                             | Giữ nút tải PDF. Chỉ hiện dung lượng nếu đã biết từ Blob thực, không ghi cứng 4,2 MB.                                                                                            |
| Tải PNG chia sẻ, dung lượng 1,8 MB                                   | Không có API xuất PNG.                                                                                                                                                        | Ẩn ở bản đầu; không tạo nút bấm giả.                                                                                                                                             |
| Thêm LinkedIn tự động, Organization ID và License Number đã xác thực | Không có LinkedIn integration/organizationId/licenseNumber tương ứng.                                                                                                         | Ẩn chức năng tự động. Có thể cung cấp thao tác sao chép mã/link xác minh thật; chia sẻ LinkedIn cần kế hoạch riêng.                                                              |
| Độ phân giải 4096×2896 px, 300 DPI                                   | Backend trả PDF vector A4 ngang, không khai báo ảnh ở kích thước này.                                                                                                         | Không dùng thông số ảnh mẫu để mô tả PDF. Có thể giữ nút mở bản PDF lớn/toàn màn hình.                                                                                           |
| Thành tích bài 18/18, quiz 3/3                                       | Progress có số bài bắt buộc đã hoàn thành và số đánh giá bắt buộc đã đạt của lần học hiện tại. Không có snapshot thành tích lúc cấp chứng chỉ.                                | Bản đầu chưa đưa khối thành tích này vào giấy chứng chỉ. Nếu bổ sung bên ngoài PDF, ghi rõ là tiến độ lần học hiện tại, kiểm tra phiên bản/phạm vi; không trộn vào chứng chỉ cũ. |
| Quiz điểm trung bình 92%, Capstone 95/100                            | Không có điểm trung bình cấp chứng chỉ hoặc điểm Capstone với ý nghĩa như thiết kế.                                                                                           | Ẩn, chờ quy tắc và trường dữ liệu rõ ràng.                                                                                                                                       |
| QR xác minh                                                          | PDF chứa QR thật trỏ `GET /api/v1/certificates/verify/{code}`.                                                                                                                | Giữ QR backend, không dùng hình QR trong Figma. Hiện QR mở JSON API; muốn mở trang FE phải chốt URL/định tuyến trước, không tự đổi QR đã cấp.                                    |
| Lời chúc mừng, khẳng định chuẩn quốc tế, số liệu mẫu                 | Không phải dữ liệu nghiệp vụ đã được chứng minh; quy tắc dự án không dùng lời chào trang trí.                                                                                 | Chỉ giữ thông báo có ích như cấp thành công/chưa đủ điều kiện/đã thu hồi.                                                                                                        |

**Hai trường đáng bổ sung tối thiểu nếu muốn danh sách có tên đầy đủ:**
`courseTitle` và `recipientName` vào API danh sách chứng chỉ **của chủ sở hữu**,
lấy từ snapshot `Certificate`/`CertificateDocument` đã lưu. Đây là đề xuất,
chưa sửa contract hay backend. Cách này giúp thẻ chứng chỉ không phải gọi xác
minh từng dòng và vẫn có tên khóa khi chứng chỉ đã thu hồi. Public verification
đang hạn chế tên người nhận; không tự thay đổi quy tắc riêng tư của API công
khai để phục vụ giao diện đã đăng nhập.

#### Bố cục và cấu trúc dự kiến

- Dùng lại shell/sidebar/header học viên hiện có. Sidebar giáo trình ở Figma
  là ngữ cảnh trang học, không đưa việc xây trang học vào nhóm màn này.
- Phía trên có danh sách/chọn chứng chỉ của mình theo trang; mặc định chọn
  bản mới nhất, không mặc định người dùng đã có chứng chỉ.
- Khối chính bên trái xem PDF, bên phải là ngày cấp, phiên bản, trạng thái,
  mã, tải PDF và xác minh. Màn nhỏ xếp thành một cột, không co giấy đến mức
  không đọc được; có thao tác mở PDF lớn.
- Chưa có GET chi tiết riêng theo certificate ID. Bản đang chọn lấy từ danh
  sách của chủ sở hữu. Nếu cần tìm bản thay thế nằm ở trang khác, đọc tiếp
  các trang có kiểm soát và hủy được; không gọi một endpoint tự đặt.

```text
src/features/learning/certificates/     # Đã tạo
  certificates-page.tsx                # Ghép chọn chứng chỉ và các khối
  certificates-data.ts                 # Đọc danh sách/ghi danh và tìm bản khác trang
  certificate-list.tsx                # Danh sách/phân trang/chọn bản
  certificate-detail.tsx              # Metadata và trạng thái bản đang xem
  certificate-pdf.tsx                 # Xem/tải PDF Blob thật, dọn URL khi rời
  issue-certificate.tsx               # Yêu cầu cấp và quản lý Idempotency-Key
  certificate-verification.tsx        # Kết quả xác minh theo mã
  certificate-states.tsx               # Loading, lỗi, retry và đăng nhập lại
  certificates.utils.ts              # Định dạng ngày, nhãn và lỗi
  certificates.css                    # Style giới hạn trong tính năng

src/app/(dashboard)/dashboard/certificates/page.tsx   # Route mỏng
src/features/learning/api.ts                       # Tái dùng/bổ sung request
src/services/learning.service.ts                   # Tái dùng service hiện có
```

Không tạo thêm lớp `certificates.api.ts` lặp lại các endpoint đã có trong
`learningApi`. Không tự tạo giao diện giấy có số liệu khác bản PDF chính thức.

#### API đã có trên backend deploy

Gốc API: `https://savlivo.online`. Trình duyệt gọi qua BFF `/api/gateway` của FE
và cookie HttpOnly; không gắn Bearer token vào URL tải hoặc để lộ service token.

| Mã chức năng  | API                                                    | Dùng trên màn                                                                                                                                  |
| ------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| CERT-03       | `GET /api/v1/learning/me/certificates?page=1&limit=20` | Danh sách bản của mình; ACTIVE/SUPERSEDED/REVOKED. Chỉ hỗ trợ page/limit, chưa có search/filter status phía server.                            |
| CERT-01/04/06 | `POST /api/v1/learning/courses/{courseId}/certificate` | Yêu cầu cấp/cấp lại, không gửi body thông tin người nhận/điểm; có header `Idempotency-Key`. Backend sinh mã và xét phiên bản/điều kiện.        |
| CERT-02/03    | `GET /api/v1/learning/me/certificates/{id}/download`   | Nhận PDF cho xem trước/tải; chứng chỉ không thuộc tài khoản trả 404, đã thu hồi trả 409.                                                       |
| CERT-05       | `GET /api/v1/certificates/verify/{code}`               | Công khai; ACTIVE hiện hành, SUPERSEDED là bằng chứng lịch sử, REVOKED không hợp lệ. Mã không tồn tại vẫn trả 200 với valid=false/status=null. |
| CERT-07       | `PUT /api/v1/admin/certificates/{id}/revocation`       | Admin thu hồi có reason; không đưa nút thu hồi vào trang học viên. Trang quản trị toàn bộ chứng chỉ nằm ngoài phạm vi này.                     |

FE đã có hàm danh sách, tải PDF và xác minh. Khi triển khai mới bổ sung hàm
cấp với idempotency, tín hiệu hủy và xử lý lỗi. Không gọi API internal từ FE.

#### Thứ tự triển khai đề xuất và tiêu chí hoàn thành

Trước bước code đầu tiên, chốt các mục Figma được giữ/ẩn và phương án metadata
snapshot. Khi được cho phép triển khai/kiểm thử, chuẩn bị tài khoản, khóa và
chứng chỉ thử riêng đủ trạng thái để bước xem PDF không chỉ được xác nhận với
danh sách rỗng; không tự cấp/thu hồi trên dữ liệu người dùng đang sử dụng.

1. **CERT-03 + phần hiển thị CERT-06: danh sách và lựa chọn.** Làm route,
   phiên/quyền học viên, loading, danh sách rỗng, lỗi/thử lại và phân trang.
   Hiển thị đúng phiên bản/trạng thái từ API. Chốt cách bổ sung hai trường
   snapshot ở trên hoặc dùng thông tin tối thiểu hiện có trước khi dựng thẻ.
2. **CERT-02/03: xem và tải PDF.** Fetch PDF qua phiên đăng nhập, tạo Blob URL
   để xem/mở/tải cùng một tài liệu. Hủy request cũ khi đổi bản; revoke URL khi
   thay hoặc rời trang. Không lấy URL backend riêng tư gắn trực tiếp vào iframe
   rồi kỳ vọng trình duyệt tự có Bearer token. Thu hồi hoặc lỗi thì có thông
   báo đúng, không tiếp tục hiển thị bản PDF của lựa chọn trước.
3. **CERT-01/04/06: yêu cầu cấp và cấp lại.** Chọn khóa từ ghi danh của chính
   tài khoản (`GET /api/v1/enrollments/me`), đọc progress khóa khi cần. Nút ghi
   Yêu cầu cấp, không tự khẳng định đủ điều kiện chỉ từ thanh 100%. Hiện chưa
   có endpoint eligibility riêng; backend còn kiểm tra policy bật chứng chỉ
   và phiên bản đã ghi danh. Cùng một thao tác/retry mạng giữ cùng key; thao
   tác cấp cho phiên bản mới dùng key mới. Cấp thành công mới làm mới danh sách
   và chọn bản trả về. Không tự gọi POST chỉ vì người dùng mở trang.
4. **CERT-06: lịch sử và liên kết thay thế.** Cùng phiên bản trả bản đã có,
   không tạo thẻ trùng. Khóa sửa nhưng người dùng chưa học lại thì chứng chỉ cũ
   vẫn giữ trạng thái backend trả. Chỉ khi học lại bản mới đủ yêu cầu và cấp mới
   thành công, bản cũ mới chuyển SUPERSEDED và liên kết qua
   `supersededByCertificateId`. Không đổi trạng thái cũ từ suy đoán ở FE.
5. **CERT-05 và hiển thị CERT-07: xác minh và thu hồi.** Tách ba trạng thái rõ:
   bản hiện hành, bản lịch sử đã thay thế, đã thu hồi. `valid=true` cùng
   SUPERSEDED không được ghi là chứng chỉ hiện hành. Chứng chỉ thu hồi vẫn có
   trong lịch sử nhưng không tải PDF mới. Luồng xác minh công khai thuộc nhóm
   Chứng chỉ, không đếm thành màn chính thứ tư. Route FE công khai nếu cần là
   `/certificates/verify/[code]`, chỉ làm sau khi chốt giao diện và URL QR.
6. **Kiểm thử khi được yêu cầu triển khai/kiểm thử.** Chuẩn bị dữ liệu riêng
   cho danh sách rỗng/nhiều trang, cấp lần đầu, gửi lặp, thiếu điều kiện,
   cùng phiên bản, cập nhật khóa nhưng chưa học lại, cấp v2, SUPERSEDED/REVOKED,
   PDF tiếng Việt, tài khoản khác tải bị 404, hết phiên, mất mạng và đổi bản
   khi đang tải. Đối chiếu màn với PDF/QR và kiểm tra desktop/mobile. Không
   sửa dữ liệu hiện tại để làm cho một ca được coi là đã đạt.

**Ví dụ luồng:** An có chứng chỉ v1. Course ra v2 thì trang vẫn cho xem v1 theo
trạng thái backend, không tự thu hồi. An học lại đủ điều kiện rồi bấm yêu cầu
cấp: API trả bản v2 ACTIVE, danh sách v1 hiện SUPERSEDED và có liên kết tới v2.
Nếu admin thu hồi v2 thì v2 vẫn nằm trong lịch sử với REVOKED, tải PDF bị 409,
xác minh báo không hợp lệ; không tự làm v1 trở lại ACTIVE.

**Tiến độ thực hiện:** các luồng FE ở bước 1–5 đã có code theo API hiện tại.
Không tạo route HTML xác minh công khai riêng hoặc trang Admin. Phương án
metadata đã chọn là giữ nguyên backend, dùng mã/phiên bản/ngày ở bộ chọn và
xác minh/PDF của bản đang xem; chưa bổ sung hai trường snapshot vào contract.
Bước còn lại trước khi chốt là dữ liệu chứng chỉ thử và kiểm thử các nhánh ở
bước 6. Không tạo test tự động khi chưa được yêu cầu.

### Tham khảo tích hợp MST-01 đến MST-07 — chưa triển khai phần nhúng trên trang khác

- MST-01: danh sách kỹ năng; component quản lý kỹ năng cho chủ khóa/admin,
  phối hợp TV2 ghép vào trang soạn khóa.
- MST-02: bàn giao phần chọn kỹ năng cho câu hỏi với TV3. Kiểm tra mã kỹ năng
  nội bộ do backend Quiz/Learning xử lý, FE không gọi endpoint nội bộ.
- MST-03/04/05: hiển thị scorePercent và mức độ backend trả; thiếu bằng chứng
  có thông báo phù hợp. Không lấy trung bình các phần trăm attempt để tính lại mastery.
- MST-06/07: làm mới sau đồng bộ quiz và đọc lịch sử theo dữ liệu server.
- Đặt biểu đồ vào trang Progress/chi tiết khóa phù hợp; không tạo thêm dashboard
  trùng chức năng khi Figma chưa yêu cầu một màn riêng.

### Tham khảo tích hợp ADP-01 đến ADP-07 — chưa triển khai phần nhúng trên trang khác

- Hiển thị bài bổ trợ, quiz ôn tập, thứ tự và lý do từ API recommendations.
- Khi người dùng chọn gợi ý, kiểm tra quyền mở bài và phiên bản trước điều hướng.
- Không tự sinh thuật toán gợi ý hay sắp xếp khác với thứ tự backend đã trả.
- ADP-06: component chỉnh quan hệ kỹ năng tiên quyết cho chủ khóa/admin, dùng
  danh sách kỹ năng và expectedVersion; xử lý lỗi chu trình và xung đột từ backend.
- Những component quản lý gắn trong trang của Course được ghi là phần Learning
  bàn giao để ghép, không tính cả trang Course thành công việc của mình.

## Cấu trúc dự kiến cho phần bổ sung

Giữ cấu trúc repository hiện có; tập trung UI Learning mới trong feature của mình:

```text
src/features/learning/
  api.ts
  dashboard/                 # Đã có: UI, lấy dữ liệu, CSS và test Dashboard
  player/                    # Đã có: trang học, giáo trình, video, thao tác học
    test/
  shared/                    # Đã có: nhãn/định dạng chung và fixture test
    test/
  reports/                   # Đã có: giao diện, biểu đồ, chi tiết, API hỗ trợ và CSV
  certificates/              # Đã có: danh sách, cấp/xem PDF, xác minh, test/

src/services/learning.service.ts
src/lib/contracts/learning.ts
src/lib/contracts/reporting.ts
src/app/.../page.tsx
```

Chỉ tạo folder khi tới bước cần dùng. Trang trong app ghép component và kiểm tra
phiên/quyền; service xử lý dữ liệu nhận về; api.ts chứa request; contracts là nơi
định nghĩa payload chung. Không sao chép kiểu dữ liệu sang nhiều file khác nhau.
Các thao tác Progress và điều khiển video của trang học nằm trong `player/`;
trình hiển thị nội dung và thông báo cập nhật của Course vẫn được tái sử dụng
từ `src/components/courses/`. Không tạo bản sao riêng của các component đó.

## Tiêu chí chốt từng bước

- Có vị trí file, mã chức năng, nguồn API và trạng thái hoàn thành/chưa hoàn
  thành rõ ràng khi báo tiến độ.
- Có loading, empty, lỗi kết nối, hết phiên và sai quyền.
- Dữ liệu trên các màn khớp nhau; refresh không làm mất trạng thái đã lưu.
- Bám Figma trên desktop, bố cục đọc được trên điện thoại, tên dài và bảng nhiều dòng.
- Ca kiểm tra nghiệp vụ gồm: không ghi danh, chương khóa, quiz chưa đạt,
  contentVersion cũ, resume null/409, thiếu bằng chứng mastery, giảng viên xem
  sai khóa, cấp trùng/cấp lại/thu hồi chứng chỉ và CSV đủ dữ liệu.
- Lập và chạy kiểm thử khi được yêu cầu. Chủ dự án đã yêu cầu kiểm thử cả
  Dashboard và trang học; kết quả, dữ liệu test và giới hạn ghi trong WORK.md.

## Kết quả bàn giao đầu tiên

**Rà đủ chức năng và kiểm thử trước push, 02/12/2026:** đã đối chiếu PRG-05,
INS-03/06/07/09 và CERT-01–07 trong ba màn; bảng chi tiết cuối WORK.md. 96
test FE, 22 mock backend và 23 API check server đạt. Đã sửa việc server chạy
Reports cũ gây 504 bằng overlay riêng Learning; CSV mới đủ 105 người. Chưa
đóng việc triển khai FE: production build còn lỗi tải Google Fonts, browser
chat không khả dụng để rà UI mới, QR PDF còn dẫn API. Không push player/env/AI.

**Bổ sung CERT-05 ngày 02/12/2026:** đã tạo trang xác minh FE công khai
`/certificates/verify/{code}` và form nhập mã, nối API thật không cần đăng
nhập. Nút mở/sao chép trên màn Chứng chỉ dẫn sang FE. Đã rà ACTIVE, thay thế,
thu hồi, mã không tồn tại và bố cục 390px; TypeScript/lint đạt. Chưa push/deploy
FE; QR PDF đã cấp vẫn giữ API cũ. Chi tiết, file và ví dụ nằm cuối WORK.md.

**Bổ sung CERT-03 ngày 02/12/2026:** ô chọn và tiêu đề chứng chỉ dùng tên
khóa đã lưu lúc cấp qua `CertificateData.courseTitle`. API server đã trả đủ
tên cho 25 chứng chỉ, bao gồm bản thu hồi/thay thế; giao diện đã xác nhận.
Không đổi PDF đã lưu. Source FE/BE và contract chưa commit/push. Xem WORK.md.

**Cập nhật CERT-02/03/05 ngày 02/12/2026:** đã làm lại bố cục Chứng chỉ theo
Figma 100-525, cập nhật riêng renderer PDF của Learning lên server sau phê
duyệt, mẫu cấp mới A4 dọc có watermark. Đã cấp một chứng chỉ thử mới qua API,
gửi lặp cùng key trả cùng chứng chỉ, giải mã QR xác minh ACTIVE; PDF đã lưu
cũ giữ nguyên. UI đã rà desktop/tablet/mobile, bản ngang cũ và thu hồi. FE
đang chạy local; source FE/BE chưa commit/push trong lượt này. Xem WORK.md.

**Bổ sung INS-09 ngày 02/12/2026:** đã nối tên quiz từ metadata Quiz hoặc item
Course đúng ID/assessmentVersion, thêm khóa nháp thử riêng có 3 quiz/4 học
viên/13 kết quả giả lập. API đã đối chiếu tên, số lượt, phân bố và điểm đúng.
Lượt này chưa đổi bố cục chọn quiz sang bảng Figma, không sửa backend/contract,
chưa push FE. Xem WORK.md mục INS-09 cuối file để tra dữ liệu và giới hạn.

Trong ba màn phụ trách, đã triển khai **PRG-05 — Dashboard tiến độ cá nhân**
và **INS-03/06/07/09 — trang báo cáo Learning**. Code trang học đã làm chỉ
giữ để bàn giao, không tính vào danh sách ba màn.
Đã khép lượt kiểm thử báo cáo với 105 học viên và CERT-01 đến CERT-07 với dữ
liệu thử riêng, API triển khai thật và FE local. Cả ba màn chính đã có code;
nghiệm thu CERT gồm 43 ca API, 41 ca CERT tự động, PDF/QR và trạng thái sau
thu hồi; build chuẩn đã qua. Các phần như làm Quiz trọn luồng và kiểm thử tải
lớn được ghi trong WORK.md. Trang xác minh HTML đã được bổ sung local theo
mục CERT-05 ngày 02/12/2026 ở trên.
Đợt bàn giao tách theo Dashboard, Báo cáo và Chứng chỉ, chỉ push nhánh
`feat/learning/progress`; giữ code Học bài chi tiết ở máy để bàn giao riêng.
Không đưa env riêng hoặc thay đổi file AI agent vào ba commit này.
