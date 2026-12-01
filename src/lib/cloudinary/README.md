# Cloudinary

Điền các biến trong `.env.local` theo `.env.example`. API secret chỉ dùng trong `server.ts`; không dùng `NEXT_PUBLIC_` cho secret. Khởi động lại Next.js sau khi đổi env.

- Tạo hai upload preset **signed** trên Cloudinary: một cho ảnh, một cho video. Giới hạn loại file, dung lượng và các tùy chọn xử lý tại preset.
- [server.ts](./server.ts): tạo chữ ký SHA-256, public ID riêng cho từng asset trong khóa học, không cho ghi đè. Chỉ gọi sau khi xác minh phiên, role giảng viên và quyền sở hữu khóa học. Hàm này không tự kiểm tra quyền.
- [client.ts](./client.ts): upload file trực tiếp; video trên 20 MiB được chia chunk 20 MiB. Có AbortSignal để hủy và callback tiến độ theo chunk đã gửi thành công; ảnh/file nhỏ chỉ báo bắt đầu và hoàn tất.
- [types.ts](./types.ts): dữ liệu ký và metadata asset; không chứa API secret.

Đã có `POST /api/courses/{courseId}/upload` với action `sign` hoặc `verify`. Route kiểm tra origin, phiên giảng viên, ownership, trạng thái khóa học và giới hạn 60 request/người/phút trong một Node process. Body tối đa 4 KiB. Không nhận tùy ý các tham số cần ký từ browser. UI upload nằm trong editor thông tin khóa học và nội dung video. Rate limit này chưa dùng bộ đếm phân tán.

Upload video cho khóa PUBLISHED phải kèm revisionId. Server kiểm tra revision thuộc khóa học, người dùng có quyền và revision đang DRAFT/REJECTED ở cả bước sign và verify. Không upload ảnh bìa qua revision vì backend chưa hỗ trợ sửa thông tin tổng quan trong revision.

Cloudinary không ký resource_type trong upload signature, nên cần cấu hình preset đúng loại tài nguyên. Action verify gọi Admin API ở server để lấy URL, loại và thời lượng thật; không dùng thời lượng browser gửi lên. API secret không được trả về trình duyệt. Backend Course hiện vẫn nhận URL trực tiếp, chưa có registry asset để bắt buộc mọi request tạo LearningItem phải qua bước verify.

Sau upload, dùng `secure_url` cho `videoUrl`, lấy thời lượng từ `duration` và chuyển theo ràng buộc số nguyên của contract nếu cần. Metadata trả về browser không thay thế bước xác minh asset ở backend. API tạo LearningItem chỉ nhận JSON, không nhận file/base64. Không gửi video qua BFF gateway đang giới hạn body 2 MiB.

Upload bị hủy/lỗi có thể để lại asset hoặc upload chưa hoàn tất; chưa có cơ chế xóa asset thừa hoặc tiếp tục upload qua phiên mới. Delivery URL hiện theo preset; util chưa tạo URL xem video theo quyền ghi danh.

Tài liệu: [chữ ký](https://cloudinary.com/documentation/authentication_signatures), [upload từ trình duyệt](https://cloudinary.com/documentation/client_side_uploading).
