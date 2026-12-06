# LMS mini — Đặc tả nghiệp vụ và kỹ thuật Quiz

## 0. Chỉ dẫn dành cho Copilot / Codex

Tài liệu này là đầu vào triển khai BTL môn Lập trình Web nâng cao, đề 2 LMS mini. Phạm vi cá nhân: backend và frontend Quiz. Nguồn: đề `DeTai_BTL_CuoiKy_LTWNC_v2.pdf`, trang 1–4, 7 và yêu cầu bổ sung của nhóm.

Quy ước: **[ĐỀ]** yêu cầu bắt buộc của giảng viên; **[NHÓM]** yêu cầu bổ sung của người phụ trách; **[ĐỀ XUẤT]** thiết kế để hiện thực hóa yêu cầu, cần đối chiếu repo và xác nhận nếu ảnh hưởng nghiệp vụ; **[NÂNG CAO]** cộng điểm, không chặn MVP.

- Backend: https://github.com/maibui7879/lms-backend.git
- Frontend: https://github.com/maibui7879/lms-fe.git
- Trước khi code, đọc README, package.json, tsconfig, cấu trúc feature/module, schema/migration, API contract, auth/guard, component dùng chung, store, test config và quy ước Git của nhánh đang làm. Không giả định framework frontend, ORM, tên bảng, endpoint hay kiểu ID khi chưa kiểm tra.
- Liệt kê file hiện có, phần tái sử dụng, phần thiếu, kế hoạch sửa và phụ thuộc module khác. Không tạo lại Auth, Users, Courses, Enrollment, Progress, modal/toast nếu đã có.
- Không đổi schema/API dùng chung, dependency, kiến trúc, cấu hình toàn dự án hoặc xóa dữ liệu nếu chưa được đồng ý. Không commit secret; không tự push/merge. Không dùng mock/hardcode cho chức năng chính; mock chỉ dành cho test.
- Triển khai từng lát chức năng FE–BE, chạy typecheck/lint/test/build theo script thực tế; báo rõ lỗi, phần chưa chạy và file đã sửa. Không tuyên bố hoàn thành nếu chưa kiểm chứng. Giải thích code để sinh viên có thể bảo vệ.

## 1. Bối cảnh và phạm vi LMS

[ĐỀ] Giảng viên tạo khóa học gồm chương, bài học, bài kiểm tra trắc nghiệm; học viên ghi danh, học theo thứ tự và theo dõi tiến độ.

| Vai trò    | Chức năng toàn hệ thống                                                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Học viên   | Xem danh mục công khai, ghi danh, học video nhúng và Markdown, đánh dấu hoàn thành, làm quiz giới hạn thời gian, xem điểm và % tiến độ, hỏi đáp dưới bài học |
| Giảng viên | Tạo/sửa khóa học, chương, bài học; kéo thả sắp xếp; soạn ngân hàng câu hỏi; xem kết quả và tiến độ học viên trong khóa mình dạy; xuất bảng điểm CSV          |
| Admin      | Duyệt khóa học trước công khai, quản lý người dùng/vai trò, thống kê ghi danh                                                                                |

Phạm vi Quiz: quản lý đề, ngân hàng câu hỏi, trình làm bài, chấm điểm, kết quả, thống kê/xuất CSV liên quan Quiz. Tích hợp Auth, Course, Enrollment và Progress theo contract nhóm. Không tự triển khai lại toàn bộ LMS. Không mặc định Admin được xem/sửa mọi Quiz; xác nhận ma trận quyền nhóm.

## 2. Yêu cầu chức năng Quiz

Các mã FR dùng để truy vết triển khai/test; chi tiết không được đề quy định trực tiếp là đề xuất.

### 2.1 Giảng viên

- FR-01 [ĐỀ/ĐỀ XUẤT] Xem danh sách và chi tiết Quiz thuộc khóa mình dạy; tạo/sửa/xóa Quiz, cấu hình tiêu đề, mô tả, thời lượng dương, câu hỏi. Quan hệ Quiz với course/chapter/lesson theo schema nhóm.
- FR-02 [ĐỀ] Soạn ngân hàng câu hỏi trắc nghiệm. [ĐỀ XUẤT] CRUD câu hỏi và lựa chọn, đánh dấu đáp án đúng, điểm câu hỏi; kiểm tra nội dung không rỗng, có ít nhất hai lựa chọn và đúng quy tắc loại câu hỏi. MVP ưu tiên single-choice nếu nhóm chưa thống nhất multiple-choice.
- FR-03 [ĐỀ XUẤT] Gắn/bỏ câu hỏi khỏi đề, sắp xếp thứ tự, xem trước; chỉ sử dụng câu hỏi được phép truy cập. Không công khai đề rỗng hoặc cấu hình sai. Nếu có trạng thái draft/published thì tuân theo lifecycle hiện có.
- FR-04 [ĐỀ] Xem kết quả học viên và tiến độ trong khóa mình dạy. [ĐỀ XUẤT] Danh sách lượt làm gồm học viên, quiz, trạng thái, thời điểm, điểm; lọc/phân trang theo nhu cầu; thống kê số lượt hoàn thành, điểm trung bình, cao/thấp khi có dữ liệu. Không chia cho 0.
- FR-05 [ĐỀ] Xuất bảng điểm CSV. [ĐỀ XUẤT] Phần Quiz cung cấp dữ liệu hoặc endpoint export theo phân công; chỉ xuất dữ liệu khóa thuộc quyền, header rõ ràng, UTF-8, escape dấu phẩy/nháy/xuống dòng và chống CSV formula injection. Không tự thay thế chức năng export toàn khóa nếu module khác phụ trách.

### 2.2 Học viên

- FR-06 [ĐỀ] Chỉ truy cập Quiz của khóa đã đăng nhập và ghi danh; tuân thủ thứ tự học/điều kiện mở bài theo module Courses/Progress.
- FR-07 [ĐỀ/ĐỀ XUẤT] Xem thông tin đề và thời lượng; xác nhận bắt đầu, server tạo lượt làm và trả câu hỏi/lựa chọn an toàn, thời hạn do server xác định. Không trả đáp án đúng hay dữ liệu suy ra đáp án.
- FR-08 [ĐỀ] Làm bài có giới hạn thời gian. [ĐỀ XUẤT] Chọn/đổi/bỏ lựa chọn, chuyển câu, xem số câu đã trả lời và đồng hồ đếm ngược; trạng thái bài đang làm được persist khi reload.
- FR-09 [ĐỀ/ĐỀ XUẤT] Xác nhận nộp bài, cảnh báo câu chưa trả lời; gửi attempt ID và lựa chọn, server kiểm tra quyền, thời hạn và tính điểm. Hết giờ server từ chối bài nộp; không dùng auto-submit sau deadline để lách yêu cầu.
- FR-10 [ĐỀ] Xem điểm sau khi nộp. [ĐỀ XUẤT] Hiển thị điểm đạt/tổng điểm, trạng thái, thời gian nộp; lịch sử lượt làm của chính mình nếu hệ thống hỗ trợ. Việc hiện đáp án/lời giải sau nộp phải theo chính sách nhóm, không mặc định công khai.
- FR-11 [ĐỀ] Xem % tiến độ học. Quiz tích hợp với Progress nếu nhóm quy định Quiz là điều kiện hoàn thành; không tự đặt công thức tiến độ hoặc ngưỡng đạt.

### 2.3 Quy tắc giao diện chung [NHÓM]

- Mọi hành động quan trọng (thêm, sửa, xóa, công khai/ẩn nếu có, bắt đầu/nộp bài, thay đổi có ảnh hưởng dữ liệu) phải mở confirmation modal **trước khi thực hiện**. Hủy modal không gọi API, không thay đổi dữ liệu. Không mở modal cho mỗi lần chọn đáp án hoặc chuyển câu.
- Tái sử dụng component modal đã có trong dự án; kiểm tra props và cách gọi trước khi code. Không tự tạo modal thứ hai hoặc dùng window.confirm thay thế.
- Sau hành động thành công/thất bại phải có toast tương ứng; tái sử dụng cơ chế toast chung nếu có. Chỉ báo thành công sau khi API xác nhận; lỗi hiển thị thông báo hữu ích, không lộ stack trace. Không spam toast khi render/timer tick.
- [ĐỀ XUẤT] Disable nút khi request đang chạy, tránh double submit; có loading, empty, error/retry; form hiển thị lỗi trường; responsive trên điện thoại, thao tác bàn phím và focus modal hợp lý.

## 3. Quy tắc nghiệp vụ và tính toàn vẹn [ĐỀ + ĐỀ XUẤT]

### 3.1 Phân quyền

| Hành động            | Học viên                        | Giảng viên                    | Admin             |
| -------------------- | ------------------------------- | ----------------------------- | ----------------- |
| Quản lý Quiz/câu hỏi | Không                           | Chỉ tài nguyên thuộc quyền    | Theo ma trận nhóm |
| Bắt đầu/làm/nộp Quiz | Khóa đã ghi danh, lượt của mình | Không theo vai trò giảng viên | Không mặc định    |
| Xem kết quả cá nhân  | Chỉ của mình                    | Theo quyền xem khóa mình dạy  | Theo ma trận nhóm |
| Thống kê/xuất CSV    | Không                           | Chỉ khóa mình dạy             | Theo ma trận nhóm |

[ĐỀ] RolesGuard + @Roles và guard kiểm tra sở hữu/ghi danh; kiểm tra lại tại service/tầng truy cập dữ liệu. Không chỉ ẩn nút FE. Không tin userId/role/courseId từ client nếu có thể lấy từ phiên xác thực và quan hệ DB. Chống truy cập bằng cách đổi ID (IDOR).

### 3.2 Vòng đời lượt làm (đề xuất, dùng enum thực tế)

`IN_PROGRESS → SUBMITTED` hoặc `IN_PROGRESS → EXPIRED`. Không cho sửa đáp án của lượt đã nộp/hết hạn. Server lưu startedAt và expiresAt (UTC); thời lượng được chốt lúc bắt đầu. Điều kiện đề xuất: chỉ nhận khi serverNow < expiresAt; đúng thời điểm hết hạn cũng từ chối. Reload không tạo lượt mới hay gia hạn. Không tin đồng hồ, điểm, thời lượng hoặc trạng thái do client gửi.

Khi nộp: kiểm tra attempt thuộc người dùng, quyền ghi danh, trạng thái, thời hạn, question/option thuộc đề và không có ID trùng hoặc đáp án sai cấu trúc. Chấm và ghi kết quả nguyên tử (transaction hoặc cơ chế tương đương); chống hai request nộp đồng thời. Retry không tạo thêm điểm/lượt nộp; trả kết quả cũ hoặc conflict theo contract nhóm. Không làm mất kết quả đã lưu khi FE mất mạng.

### 3.3 Chấm điểm

[ĐỀ] Chấm hoàn toàn ở server. Không gửi correctOptionId, isCorrect, answer key, lời giải chứa đáp án hoặc entity thô có các trường này qua API dành cho học viên trước khi nộp. Kiểm tra cả nested response, SSR payload và cache. Dùng DTO/mapper riêng cho học viên và giảng viên.

[ĐỀ XUẤT] MVP single-choice: đúng được điểm câu, sai/bỏ trống 0; tổng điểm bằng tổng điểm các câu; phần trăm = điểm đạt / tổng điểm × 100 nếu tổng > 0. Không chấm đề rỗng; quy tắc làm tròn thống nhất. Không tự thêm điểm âm, partial credit, ngưỡng pass, giới hạn số lượt nếu chưa thống nhất.

Đề xuất snapshot/version đề, đáp án và điểm tại thời điểm bắt đầu hoặc khóa chỉnh sửa đề đã có lượt làm; tránh sửa/xóa câu hỏi làm thay đổi điểm lịch sử. Không tự chọn cách migration nếu schema nhóm đã quy định.

## 4. Backend và dữ liệu

[ĐỀ] NestJS tối thiểu 4 module toàn hệ thống: Auth, Users, Courses, Quizzes. Module–Controller–Service, DI. DTO + ValidationPipe hoặc Zod; HTTP status đúng, lỗi thống nhất; ít nhất một Interceptor và một Exception Filter toàn dự án.

[ĐỀ XUẤT] Phân trách nhiệm logic Quiz (cấu hình), QuizQuestion (ngân hàng), QuizAttempt (lượt làm/chấm), QuizStatistic (thống kê/export). Có thể là service/controller trong QuizzesModule hoặc module con tùy repo; không bắt buộc tạo bốn Nest module riêng.

Các thực thể khái niệm cần đối chiếu schema: Quiz (course/lesson, title, duration), Question (nội dung, điểm, chủ sở hữu), Option (question, nội dung, đáp án đúng — chỉ server/giảng viên), QuizQuestion (liên kết/thứ tự nếu ngân hàng tái sử dụng), Attempt (quiz, student, startedAt, expiresAt, status, score), AttemptAnswer (attempt, question, option). Đây không phải tên bảng/cột bắt buộc. Dùng ORM/DB hiện có, FK/index/unique phù hợp; không xóa dữ liệu lịch sử ngoài chính sách nhóm.

### API contract đề xuất (không phải endpoint đã tồn tại)

| Method           | Route minh họa                   | Mục đích                            |
| ---------------- | -------------------------------- | ----------------------------------- |
| GET/POST         | /courses/:courseId/quizzes       | Danh sách/tạo Quiz                  |
| GET/PATCH/DELETE | /quizzes/:quizId                 | Chi tiết/sửa/xóa theo quyền         |
| GET/POST         | /questions                       | Danh sách/tạo câu hỏi theo phạm vi  |
| PATCH/DELETE     | /questions/:questionId           | Sửa/xóa câu hỏi                     |
| PUT              | /quizzes/:quizId/questions       | Cấu hình câu hỏi trong đề           |
| POST             | /quizzes/:quizId/attempts        | Bắt đầu lượt làm                    |
| GET              | /quiz-attempts/:attemptId        | Khôi phục lượt làm, dữ liệu an toàn |
| POST             | /quiz-attempts/:attemptId/submit | Nộp bài và chấm server              |
| GET              | /quiz-attempts/:attemptId/result | Xem kết quả theo quyền              |
| GET              | /quizzes/:quizId/results         | Kết quả học viên cho giảng viên     |
| GET              | /quizzes/:quizId/statistics      | Thống kê                            |
| GET              | /quizzes/:quizId/results/export  | CSV                                 |

Thống nhất prefix/version, DTO, pagination và response envelope theo repo. Start/resume trả attemptId, expiresAt, serverNow, danh sách câu/lựa chọn an toàn; submit chỉ nhận lựa chọn và ID cần thiết; result trả điểm do server tính. Không dùng GET để tạo attempt.

HTTP: 400 input sai; 401 chưa xác thực; 403 không có quyền; 404 không tồn tại (hoặc 404 che tài nguyên theo chính sách); 409 đề xuất cho trạng thái xung đột/hết hạn/nộp trùng nếu phù hợp contract; 500 lỗi ngoài dự kiến. Dùng mã lỗi nghiệp vụ ổn định nếu dự án có. Không tự đổi format lỗi chung.

## 5. Frontend

### 5.1 Màn hình đề xuất

- Giảng viên: danh sách Quiz; form tạo/sửa; ngân hàng câu hỏi; cấu hình đề; danh sách kết quả/thống kê và export CSV.
- Học viên: thông tin trước khi làm; trình làm bài; kết quả; lịch sử nếu được hỗ trợ.
- Tích hợp route/layout/navigation, auth client, API client, modal/toast và design system hiện có. Không tạo frontend độc lập.

### 5.2 Compound Component [ĐỀ]

Trình làm bài phải thực sự áp dụng Compound Component, không chỉ đặt tên. Ví dụ:

```tsx
<Quiz>
  <Quiz.Timer />
  <Quiz.Question />
  <Quiz.Navigation />
  <Quiz.Submit />
</Quiz>
```

Root cung cấp context/phối hợp các component con; các component chia sẻ trạng thái lượt làm qua store hoặc context phù hợp. Không duy trì hai nguồn state mâu thuẫn. Giải thích trong báo cáo: tách trách nhiệm, dễ tái sử dụng và ghép bố cục, giảm truyền props nhiều tầng.

### 5.3 State và persist [ĐỀ]

Dùng Redux Toolkit hoặc Zustand theo lựa chọn nhóm. State đề xuất: attemptId, quizId, user scope, expiresAt, answers, currentQuestionIndex. Persist dữ liệu cần khôi phục; không persist đáp án đúng, secret, token hoặc điểm tự tính. Namespace theo user/attempt, dọn khi logout/hoàn thành/hết hạn, kiểm tra dữ liệu cũ khi hydrate. Server là nguồn sự thật về trạng thái và deadline; reload gọi resume để đối chiếu. Timer tính từ expiresAt và độ lệch serverNow, không reset khi reload, không lưu mỗi tick. Hết giờ khóa thao tác nộp và hiển thị trạng thái phù hợp; server vẫn kiểm tra độc lập. Nếu mạng lỗi, giữ lựa chọn hợp lệ để retry trước hạn.

## 6. Tám nhóm yêu cầu kỹ thuật chung [ĐỀ]

Các chỉ tiêu số lượng là của toàn dự án, không phải mặc định mỗi thành viên phải làm đủ. Quiz cần đóng góp minh chứng phù hợp.

| #   | Nhóm                      | Tiêu chí bắt buộc                                                                                                                                                       | Áp dụng/đóng góp Quiz (đề xuất)                                                                                                                                                                                           |
| --- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | TypeScript                | strict: true; không any trừ khi chú thích lý do; ≥1 generic tự viết; utility type Partial/Pick/Omit/Record…; type guard; kiểu dữ liệu dùng chung giữa tầng              | DTO và response types rõ ràng, generic API/pagination nếu chưa có, type guard cho dữ liệu runtime; không chia sẻ entity chứa đáp án sang FE                                                                               |
| 2   | Kiến trúc & pattern React | Feature-based; ≥2 custom hook có kiểu generic; ≥1 HOC/Render Props/Compound Component, giải thích lý do                                                                 | Quiz bắt buộc Compound Component; tái sử dụng hoặc đóng góp hook generic như useAsync<T>, usePersistedState<T> nếu phù hợp; không tạo hook thừa chỉ để đủ số                                                              |
| 3   | State                     | Redux Toolkit (createSlice/createAsyncThunk hoặc RTK Query) hoặc Zustand cho global state; Context cho state ít thay đổi như theme/ngôn ngữ; báo cáo lý do              | Store bài đang làm + persist; Context dùng chung của nhóm; không cài hai state library nếu không cần                                                                                                                      |
| 4   | Hiệu năng                 | Code-splitting React.lazy/dynamic import; memo/useMemo/useCallback có lý do; danh sách ≥200 dòng dùng virtualization hoặc phân trang; ảnh Profiler/Lighthouse trước/sau | Lazy load màn hình nặng, phân trang ngân hàng/kết quả, timer không làm render toàn đề mỗi giây; đo thực tế trước/sau                                                                                                      |
| 5   | Kiểm thử                  | Jest/Vitest + React Testing Library; ≥15 test case gồm unit hàm/reducer, component tương tác, async mock API; coverage ≥50% thư mục logic chính                         | Test tính điểm, service mock repository, modal, timer, persist, submit; phối hợp coverage toàn nhóm                                                                                                                       |
| 6   | Xác thực & phân quyền     | Đăng ký/đăng nhập; ≥2 vai trò, ma trận RBAC; chặn route bằng Middleware/Guard và kiểm tra lại tầng dữ liệu                                                              | Tái sử dụng Auth, RolesGuard, ownership/enrollment guard; kiểm tra lại service                                                                                                                                            |
| 7   | Backend & API             | Validate server DTO + ValidationPipe hoặc Zod; 400/401/403/404 đúng; format lỗi thống nhất; NestJS Module–Controller–Service, DI, ≥1 Interceptor và ≥1 Exception Filter | Tái sử dụng infrastructure chung; validation nghiệp vụ và response an toàn                                                                                                                                                |
| 8   | Render & SEO              | Next.js: chọn CSR/SSR/SSG/ISR từng trang và ghi lý do, loading.tsx/error.tsx, Metadata API, sitemap, robots. Kiến trúc B: lazy route, lỗi/404, title động               | Quiz cá nhân cần auth và dữ liệu mới; không static/cache công khai dữ liệu cá nhân. Nếu Next.js, dùng client component cho tương tác/timer và bảo vệ dữ liệu server; danh mục khóa công khai SSG/ISR thuộc module Courses |

Kiến trúc được phép: A Next.js full-stack (Route Handler/Server Action, Auth.js v5); B React + Vite/React Router + NestJS REST/JWT/Guard; C Next.js App Router + NestJS REST/Auth.js hoặc JWT. LMS gợi ý C; yêu cầu riêng chỉ định NestJS và danh mục công khai SSG/ISR, cần xác nhận cách đáp ứng nếu nhóm dùng B. Không tự đổi framework. DB/ORM tự chọn theo nhóm. Git commit theo feature, .env.example không secret, responsive điện thoại.

## 7. Kế hoạch kiểm thử và tiêu chí nghiệm thu

[ĐỀ] Unit test hàm tính điểm và tiến độ (cả biên), NestJS service với mock repository. Progress test phối hợp người phụ trách Progress. Các test dưới đây là đề xuất cho Quiz, không phải kết quả đã chạy.

| ID  | Loại                         | Kịch bản / kết quả mong đợi                               |
| --- | ---------------------------- | --------------------------------------------------------- |
| T01 | Unit                         | Tất cả đúng → điểm tối đa                                 |
| T02 | Unit                         | Sai hoặc bỏ trống → 0 cho câu tương ứng                   |
| T03 | Unit                         | Đúng một phần số câu, trọng số khác nhau → tổng chính xác |
| T04 | Unit                         | Đề rỗng/tổng điểm 0 → xử lý hợp lệ, không NaN             |
| T05 | Service mock                 | Giảng viên khác khóa → từ chối sửa/xóa                    |
| T06 | Service mock                 | Học viên chưa ghi danh → từ chối bắt đầu                  |
| T07 | Service mock                 | Start/resume không chứa đáp án đúng kể cả nested          |
| T08 | Service mock                 | Nộp trước hạn → chấm và lưu đúng                          |
| T09 | Service mock                 | Nộp đúng/sau deadline → từ chối                           |
| T10 | Service mock                 | Attempt người khác → từ chối                              |
| T11 | Service mock                 | Option ngoài câu/đề hoặc ID trùng → từ chối               |
| T12 | Service mock                 | Nộp lại → không ghi điểm hai lần                          |
| T13 | RTL                          | Chọn/đổi đáp án, chuyển câu → state đúng                  |
| T14 | RTL                          | Hủy confirmation → không gọi API                          |
| T15 | RTL + mock API               | Xác nhận submit thành công → toast + kết quả              |
| T16 | RTL + mock API               | Submit lỗi → toast lỗi, giữ dữ liệu nếu còn hạn           |
| T17 | Store/RTL                    | Reload/hydrate → khôi phục đáp án và deadline cũ          |
| T18 | RTL                          | Timer hết giờ → khóa nộp, không tự gia hạn                |
| T19 | Service mock                 | Giảng viên export khóa khác → từ chối                     |
| T20 | Unit                         | CSV escape ký tự đặc biệt và công thức                    |
| T21 | Integration (nếu có DB test) | Hai request submit đồng thời → chỉ một kết quả được ghi   |

Nghiệm thu demo: giảng viên tạo câu hỏi/đề → học viên đã ghi danh bắt đầu → chọn đáp án → F5 vẫn giữ bài/thời hạn → xác nhận nộp → server chấm → xem điểm → giảng viên xem kết quả/xuất CSV. Demo thêm trường hợp quá giờ, truy cập trái quyền, modal hủy, toast lỗi. Kiểm tra network response không lộ đáp án. Không chỉ dựa vào UI để chứng minh bảo mật.

## 8. Nâng cao (không bắt buộc MVP)

- [NÂNG CAO] Trộn thứ tự câu hỏi/đáp án mỗi lần làm; lưu thứ tự hoặc seed theo attempt để F5 không đổi thứ tự, chấm theo ID thay vì vị trí.
- [NÂNG CAO] Swagger tài liệu API, mô tả auth/DTO/status; không lộ secret hoặc answer key trong API học viên.
- [NÂNG CAO] Chứng chỉ PDF khi hoàn thành 100% khóa học: ngoài phạm vi Quiz trừ khi nhóm phân công, chỉ tích hợp dữ liệu tiến độ cần thiết.
- Deploy được tính điểm nâng cao theo đề. Không tự thêm proctoring, AI sinh câu hỏi, thanh toán, WebSocket hay microservice nếu chưa được yêu cầu.

## 9. Thứ tự triển khai đề xuất

1. Khảo sát repo, xác nhận schema/API/auth và các quyết định còn mở.
2. Backend quản lý Quiz/câu hỏi, DTO, quyền sở hữu, test.
3. Frontend giảng viên, modal/toast, tích hợp API thật.
4. Backend start/resume/submit, deadline, chấm điểm, chống lộ đáp án, test.
5. Frontend học viên Compound Component, store persist, timer, kết quả, test.
6. Thống kê/export CSV, tích hợp Progress, test end-to-end luồng chính.
7. Tối ưu có đo lường, kiểm tra coverage, responsive, typecheck/lint/build; nâng cao nếu còn thời gian.

## 10. Các quyết định cần xác nhận trước khi thay đổi nghiệp vụ

- Framework frontend, ORM, schema/enum/ID và API contract thực tế; nhánh triển khai.
- Quiz gắn course/chapter/lesson nào; điều kiện mở đề; liên kết với Progress.
- Single-choice hay multiple-choice; điểm trọng số, làm tròn, ngưỡng đạt, số lượt làm, chọn điểm lần nào.
- Trạng thái draft/published, quyền chỉnh sửa/xóa đề có lượt làm, snapshot/version, phạm vi ngân hàng câu hỏi.
- Chính sách xem đáp án sau nộp; xử lý lượt hết hạn; quyền Admin; phạm vi export CSV.
- Store và cách persist nhóm đang dùng; tên/path component confirmation modal, toast; quy ước test.

Không tự biến các quyết định chưa xác nhận thành yêu cầu giảng viên. Nếu repo đã có quy tắc rõ, ưu tiên quy tắc đó nếu không trái đề; nếu xung đột, báo người phụ trách trước khi sửa.

## 11. Sản phẩm nộp và minh chứng bảo vệ [ĐỀ]

Toàn nhóm: repo tên `<MãNhóm>_LTWNC_CuoiKy`, README cài/chạy, tài khoản demo mỗi vai trò, seed; báo cáo PDF tối đa 20 trang nội dung (không tính bìa/mục lục/tài liệu tham khảo), A4, đánh số trang, hình/bảng có chú thích; video demo 5–10 phút; link deploy khuyến khích. Hai repo hiện có cần thống nhất cách nộp với nhóm, không tự đổi tên.

Báo cáo: giới thiệu, vai trò/chức năng và phần chưa hoàn thành; kiến trúc A/B/C, sơ đồ hệ thống/CSDL, cấu trúc thư mục; ma trận quyền và các lớp bảo vệ; lý do chọn state/pattern/render; minh chứng Profiler/Lighthouse trước/sau, test/coverage; ảnh UI; phân công và % đóng góp; kết luận/hạn chế/hướng phát triển. Chỉ trích code ngắn kèm path.

Phần Quiz cần lưu minh chứng commit, API/DTO không lộ đáp án, kiểm soát deadline ở server, Compound Component, persist sau F5, test và ảnh giao diện/modal/toast. Điểm cá nhân phụ thuộc đóng góp Git và trả lời bảo vệ. Không bịa kết quả test, coverage hoặc ảnh hiệu năng.
