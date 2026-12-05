import Link from "next/link";
import { ClipboardCheck, Plus, Search } from "lucide-react";
import { paths } from "@/route/paths";
import "./quiz-management.css";

export function QuizManagement() {
  return (
    <main className="quiz-management">
      <header className="quiz-management-heading">
        <h1>Quản lý quiz</h1>
        <Link href={paths.newQuiz} className="course-action">
          <Plus size={18} aria-hidden="true" /> Tạo quiz
        </Link>
      </header>
      <section className="quiz-list-panel" aria-label="Danh sách quiz">
        <div className="quiz-list-controls">
          <label className="quiz-list-search">
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">Tìm kiếm Quiz</span>
            <input type="search" placeholder="Tìm kiếm Quiz…" disabled />
          </label>
          <label className="quiz-field">
            <span className="sr-only">Lọc theo khóa học</span>
            <select disabled defaultValue="">
              <option value="">Tất cả khóa học</option>
            </select>
          </label>
        </div>
        <div className="quiz-unavailable" role="status">
          <ClipboardCheck size={28} aria-hidden="true" />
          <p>Chưa thể tải danh sách Quiz.</p>
          <p>API hiện chưa hỗ trợ danh sách toàn bộ Quiz của giảng viên.</p>
        </div>
      </section>
    </main>
  );
}
