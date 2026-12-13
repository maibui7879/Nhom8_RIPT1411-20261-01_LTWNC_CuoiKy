import Link from "next/link";
import { ArrowRight, Clock3 } from "lucide-react";
import { CourseCover } from "@/components/courses/course-cover";
import { paths } from "@/route/paths";
import type { DashboardCourse } from "./dashboard.types";
import {
  formatActivityDate,
  formatPercent,
  learningStatusLabels,
} from "./dashboard.utils";
import "./dashboard.css";

export function DashboardCourseCard({
  course,
  thumbnailUrl,
  category,
}: {
  course: DashboardCourse;
  thumbnailUrl?: string | null;
  category?: string;
}) {
  const { progress, action } = course;
  const needsReview =
    progress.status === "OUTDATED" || progress.status === "RESET";
  const lessonsFinished =
    progress.status === "IN_PROGRESS" && progress.lessonProgressPercent === 100;
  const pendingQuiz =
    lessonsFinished &&
    (progress.nextStep?.kind === "QUIZ" ||
      progress.passedRequiredAssessments < progress.totalRequiredAssessments);
  const date =
    progress.status !== "NOT_STARTED" &&
    formatActivityDate(progress.lastActivityAt);
  const progressId = `lesson-progress-${progress.courseId}`;
  return (
    <article className="learning-dashboard-courseCard">
      <Link
        href={action.href}
        className="learning-dashboard-coverLink"
        tabIndex={-1}
        aria-hidden="true"
        prefetch={false}
      >
        <CourseCover src={thumbnailUrl} title={progress.title} />
      </Link>
      <div className="learning-dashboard-courseCopy">
        <div className="learning-dashboard-courseMeta">
          {category && (
            <span className="learning-dashboard-category">{category}</span>
          )}
          <span
            className={`${"learning-dashboard-status"} ${needsReview ? "learning-dashboard-reviewStatus" : ""}`}
          >
            {pendingQuiz
              ? "Còn Quiz bắt buộc"
              : lessonsFinished
                ? "Chưa hoàn thành khóa"
                : learningStatusLabels[progress.status]}
          </span>
        </div>
        <h3>
          <Link href={action.href} prefetch={false}>
            {progress.title}
          </Link>
        </h3>
        <div className="learning-dashboard-progressHeading">
          <label htmlFor={progressId}>
            {progress.completedRequiredLessons}/{progress.totalRequiredLessons}{" "}
            bài bắt buộc
          </label>
          <strong>{formatPercent(progress.lessonProgressPercent)}</strong>
        </div>
        <progress
          id={progressId}
          className="learning-dashboard-progress"
          value={progress.lessonProgressPercent}
          max={100}
        />
        {needsReview ? (
          <p className="learning-dashboard-notice">
            Nội dung đã thay đổi. Học lại phần được yêu cầu để hoàn thành khóa.
          </p>
        ) : pendingQuiz ? (
          <p className="learning-dashboard-notice">
            Đã xong các bài học. Điều kiện Quiz của khóa vẫn chưa được đáp ứng.
          </p>
        ) : null}
        <div className="learning-dashboard-courseFooter">
          {date ? (
            <span className="learning-dashboard-activityDate">
              <Clock3 size={13} aria-hidden="true" />
              <time dateTime={progress.lastActivityAt}>{date}</time>
            </span>
          ) : progress.status === "NOT_STARTED" ? (
            <span className="learning-dashboard-activityDate">
              Chưa bắt đầu học
            </span>
          ) : null}
          <Link
            className="learning-dashboard-primaryAction"
            href={action.href}
            prefetch={false}
          >
            {action.label}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        <Link
          className="learning-dashboard-courseDetail"
          href={`${paths.progress}?courseId=${encodeURIComponent(progress.courseId)}#course-progress`}
          prefetch={false}
        >
          Chi tiết tiến độ
        </Link>
      </div>
    </article>
  );
}
