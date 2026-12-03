import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  LibraryBig,
} from "lucide-react";
import type { LearningDashboardData } from "@/lib/contracts/learning";
import { formatPercent } from "./dashboard.utils";
import "./dashboard.css";

export function DashboardStats({ data }: { data: LearningDashboardData }) {
  const completed = data.courses.filter(
    (course) => course.status === "COMPLETED",
  ).length;
  const average = data.recentQuizzes.length
    ? data.recentQuizzes.reduce((sum, quiz) => sum + quiz.scorePercent, 0) /
      data.recentQuizzes.length
    : null;
  const stats = [
    {
      label: "Đang học",
      value: data.courses.filter((course) => course.status === "IN_PROGRESS")
        .length,
      note: `${data.courses.length} khóa đã ghi danh`,
      icon: BookOpen,
    },
    {
      label: "Đã hoàn thành",
      value: completed,
      note: "Đủ điều kiện của khóa học",
      icon: CheckCircle2,
    },
    {
      label: "Bài học đã hoàn thành",
      value: data.courses.reduce(
        (sum, course) => sum + course.completedRequiredLessons,
        0,
      ),
      note: "Bài bắt buộc trong các khóa đã ghi danh",
      icon: LibraryBig,
    },
    {
      label: "Điểm quiz trung bình",
      value: average === null ? "—" : formatPercent(average),
      note:
        average === null
          ? "Chưa có kết quả"
          : `${data.recentQuizzes.length} lượt chấm gần đây`,
      icon: ClipboardCheck,
    },
  ];
  return (
    <section
      className="learning-dashboard-stats"
      aria-label="Tổng quan học tập"
    >
      {stats.map(({ label, value, note, icon: Icon }) => (
        <article className="learning-dashboard-stat" key={label}>
          <div className="learning-dashboard-statLabel">
            <h2>{label}</h2>
            <span className="learning-dashboard-statIcon">
              <Icon size={17} aria-hidden="true" />
            </span>
          </div>
          <strong className="learning-dashboard-statValue">{value}</strong>
          <p>{note}</p>
        </article>
      ))}
    </section>
  );
}
