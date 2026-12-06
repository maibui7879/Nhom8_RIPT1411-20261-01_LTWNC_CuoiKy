import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import type { StudentDashboardData } from "./dashboard.types";
import "./dashboard.css";

const dayFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});

export function DashboardHeader({
  displayName,
  data,
}: {
  displayName?: string;
  data?: StudentDashboardData;
}) {
  const name = displayName?.trim();
  const today = new Date();
  const courses = data?.dashboard.courses;
  const studying = courses?.filter(
    (course) => course.status === "IN_PROGRESS",
  ).length;
  const completed = courses?.filter(
    (course) => course.status === "COMPLETED",
  ).length;
  const lessons = courses?.reduce(
    (sum, course) => sum + course.completedRequiredLessons,
    0,
  );
  const next = data?.nextCourse;
  const label =
    next?.progress.nextStep?.kind === "LEARNING_ITEM" &&
    next.progress.status !== "NOT_STARTED"
      ? "Học ngay bài gần nhất"
      : next?.action.label;

  return (
    <header className="learning-dashboard-heading">
      <div className="learning-dashboard-headingCopy">
        <time
          className="learning-dashboard-today"
          dateTime={today.toISOString()}
        >
          Ngày {dayFormatter.format(today)}
        </time>
        <h1>{name ? `Chào mừng trở lại, ${name}!` : "Tổng quan học tập"}</h1>
        {courses && (
          <p>
            {courses.length ? (
              <>
                Bạn đang học <strong>{studying} khóa</strong>, đã hoàn thành{" "}
                <strong>{completed} khóa</strong> và{" "}
                <strong>{lessons} bài học bắt buộc</strong>.
              </>
            ) : (
              "Bạn chưa nhập học khóa học nào."
            )}
          </p>
        )}
      </div>
      {next && (
        <Link
          className="learning-dashboard-start"
          href={next.action.href}
          prefetch={false}
          aria-label={`${label}: ${next.progress.title}`}
        >
          <BookOpen size={17} aria-hidden="true" />
          <span>{label}</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      )}
    </header>
  );
}
