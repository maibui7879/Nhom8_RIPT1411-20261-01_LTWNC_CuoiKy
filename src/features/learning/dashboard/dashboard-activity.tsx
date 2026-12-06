import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  ClipboardCheck,
} from "lucide-react";
import type { StudentDashboardData } from "./dashboard.types";
import { formatActivityDate, formatPercent } from "./dashboard.utils";
import "./dashboard.css";

export function DashboardActivity({ data }: { data: StudentDashboardData }) {
  const next = data.nextCourse;
  const courseTitles = new Map(
    data.dashboard.courses.map((course) => [course.courseId, course.title]),
  );
  return (
    <aside
      className="learning-dashboard-rail"
      aria-label="Bước học tiếp theo và kết quả gần đây"
    >
      <section
        className={`${"learning-dashboard-panel"} ${"learning-dashboard-nextStep"}`}
      >
        <h2>Bước học tiếp theo</h2>
        {next ? (
          <>
            <h3>{next.progress.title}</h3>
            <p>{next.action.description}</p>
            <Link
              className="learning-dashboard-textAction"
              href={next.action.href}
              prefetch={false}
            >
              {next.action.label}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </>
        ) : (
          <p>
            {data.dashboard.courses.length
              ? "Chưa có bước học tiếp theo. Bạn có thể xem lại các khóa đã học hoặc chọn khóa mới."
              : "Chọn và nhập học một khóa học để bắt đầu."}
          </p>
        )}
      </section>
      <section className="learning-dashboard-panel">
        <h2>
          <ClipboardCheck size={17} aria-hidden="true" />
          Kết quả quiz gần đây
        </h2>
        {data.dashboard.recentQuizzes.length === 0 ? (
          <p className="learning-dashboard-emptyNote">
            Chưa có kết quả quiz. Điểm sẽ xuất hiện sau khi lượt làm được chấm
            và đồng bộ.
          </p>
        ) : (
          <ul className="learning-dashboard-quizList">
            {data.dashboard.recentQuizzes.slice(0, 5).map((quiz) => {
              const date = formatActivityDate(quiz.gradedAt);
              const Icon = quiz.passed ? CheckCircle2 : CircleAlert;
              return (
                <li key={quiz.attemptId}>
                  <Icon
                    className={
                      quiz.passed
                        ? "learning-dashboard-passed"
                        : "learning-dashboard-pending"
                    }
                    size={17}
                    aria-hidden="true"
                  />
                  <div className="learning-dashboard-quizCopy">
                    <strong>
                      {courseTitles.get(quiz.courseId) ?? "Kết quả quiz"}
                    </strong>
                    <span>
                      {quiz.passed ? "Đạt" : "Chưa đạt"}
                      {date && (
                        <>
                          {" "}
                          · <time dateTime={quiz.gradedAt}>{date}</time>
                        </>
                      )}
                    </span>
                  </div>
                  <strong className="learning-dashboard-quizScore">
                    {formatPercent(quiz.scorePercent)}
                  </strong>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </aside>
  );
}
