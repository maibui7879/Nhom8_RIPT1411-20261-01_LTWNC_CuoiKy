import Link from "next/link";
import { CheckCircle2, LockKeyhole, BookOpen, ArrowRight } from "lucide-react";
import type {
  ChapterAccessReason,
  ChapterAccessStatus,
  CourseChapterAccessData,
  LearningDashboardCourse,
} from "@/lib/contracts/learning";
import { paths } from "@/route/paths";
import {
  formatActivityDate,
  formatPercent,
  learningStatusLabels,
} from "../dashboard.utils";

const chapterLabels: Record<ChapterAccessStatus, string> = {
  LOCKED: "Chưa mở",
  UNLOCKED: "Đã mở",
  COMPLETED: "Đã hoàn thành",
};
const chapterReasons: Record<ChapterAccessReason, string> = {
  ENROLLMENT_REQUIRED: "Bạn cần ghi danh để học chương này.",
  COURSE_NOT_PUBLISHED: "Khóa học chưa được xuất bản.",
  PREVIOUS_CHAPTER_NOT_COMPLETED: "Cần hoàn thành điều kiện của chương trước.",
  PREREQUISITE_NOT_COMPLETED: "Cần hoàn thành điều kiện tiên quyết.",
};

export function ProgressDetail({
  course,
}: {
  course: LearningDashboardCourse;
}) {
  const pending = Math.max(
    0,
    course.totalRequiredAssessments - course.passedRequiredAssessments,
  );
  const needsReview = course.status === "OUTDATED" || course.status === "RESET";
  const activity =
    course.status !== "NOT_STARTED" &&
    formatActivityDate(course.lastActivityAt);
  const completed =
    course.status === "COMPLETED" &&
    course.completedAt &&
    formatActivityDate(course.completedAt);
  const step = course.nextStep;
  return (
    <section
      className="personal-progress-detail"
      id="course-progress"
      aria-labelledby="progress-detail-title"
    >
      <div className="personal-progress-detail-heading">
        <span className="personal-progress-status" data-status={course.status}>
          {learningStatusLabels[course.status]}
        </span>
        <span>Phiên bản {course.contentVersion}</span>
      </div>
      <h2 id="progress-detail-title">{course.title}</h2>
      <dl className="personal-progress-metrics">
        <div>
          <dt>Bài bắt buộc đã hoàn thành</dt>
          <dd>
            {course.completedRequiredLessons}/{course.totalRequiredLessons}
            <span>{formatPercent(course.lessonProgressPercent)}</span>
          </dd>
        </div>
        <div>
          <dt>Quiz bắt buộc đã đạt</dt>
          <dd>
            {course.passedRequiredAssessments}/{course.totalRequiredAssessments}
          </dd>
        </div>
        <div>
          <dt>Nội dung bắt buộc đã hoàn thành</dt>
          <dd>
            {course.completedRequiredItems}/{course.totalRequiredItems}
            <span>{formatPercent(course.progressPercent)}</span>
          </dd>
        </div>
      </dl>
      <p className="personal-progress-condition">
        {needsReview
          ? "Nội dung khóa học đã thay đổi. Bạn cần học lại những phần được yêu cầu theo phiên bản ghi danh."
          : course.status === "COMPLETED"
            ? "Bạn đã đáp ứng điều kiện hoàn thành khóa học."
            : course.lessonProgressPercent === 100 && pending > 0
              ? `Đã hoàn thành các bài học; còn ${pending} quiz bắt buộc chưa đạt. Chương tiếp theo chỉ mở khi đủ điều kiện của chương hiện tại.`
              : "Hoàn thành các bài học và đạt điều kiện quiz theo chính sách của khóa học để mở chương tiếp theo."}
      </p>
      <dl className="personal-progress-dates">
        <div>
          <dt>Lần học gần nhất</dt>
          <dd>
            {activity ? (
              <time dateTime={course.lastActivityAt}>{activity}</time>
            ) : course.status === "NOT_STARTED" ? (
              "Chưa bắt đầu học"
            ) : (
              "—"
            )}
          </dd>
        </div>
        {completed && course.completedAt && (
          <div>
            <dt>Hoàn thành khóa</dt>
            <dd>
              <time dateTime={course.completedAt}>{completed}</time>
            </dd>
          </div>
        )}
      </dl>
      <div className="personal-progress-actions">
        <Link
          className="personal-progress-primary"
          prefetch={false}
          href={paths.learn(
            course.courseId,
            step?.kind === "LEARNING_ITEM" ? step.learningItemId : undefined,
          )}
        >
          {course.status === "COMPLETED"
            ? "Xem lại khóa học"
            : needsReview
              ? "Xem phần cần học lại"
              : step?.kind === "LEARNING_ITEM"
                ? course.status === "NOT_STARTED"
                  ? "Bắt đầu học"
                  : "Học tiếp"
                : "Mở giáo trình"}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        {course.status === "COMPLETED" && (
          <Link
            href={`/dashboard/certificates?courseId=${encodeURIComponent(course.courseId)}`}
          >
            Xem chứng chỉ
          </Link>
        )}
      </div>
    </section>
  );
}

export function ProgressChapterList({
  access,
}: {
  access: CourseChapterAccessData;
}) {
  const chapters = [...access.chapters].sort((a, b) => a.order - b.order);
  return (
    <section
      className="personal-progress-chapters"
      aria-labelledby="progress-chapters-title"
    >
      <h3 id="progress-chapters-title">
        Tiến độ chương{" "}
        <span>
          {chapters.filter((chapter) => chapter.status === "COMPLETED").length}/
          {chapters.length} hoàn thành
        </span>
      </h3>
      {chapters.length ? (
        <ol className="personal-progress-chapter-list">
          {chapters.map((chapter) => {
            const Icon =
              chapter.status === "COMPLETED"
                ? CheckCircle2
                : chapter.status === "LOCKED"
                  ? LockKeyhole
                  : BookOpen;
            return (
              <li key={chapter.chapterId}>
                <div className="personal-progress-chapter-title">
                  <strong>Chương {chapter.order}</strong>
                  <span data-status={chapter.status}>
                    <Icon size={15} aria-hidden="true" />
                    {chapterLabels[chapter.status]}
                  </span>
                </div>
                <div className="personal-progress-ratio">
                  <span>
                    {chapter.completedLessons}/{chapter.totalLessons} bài
                  </span>
                  <strong>{formatPercent(chapter.progressPercent)}</strong>
                </div>
                <progress
                  aria-label={`Tiến độ bài học chương ${chapter.order}`}
                  value={chapter.progressPercent}
                  max={100}
                />
                {chapter.reason ? (
                  <p>{chapterReasons[chapter.reason]}</p>
                ) : chapter.status === "UNLOCKED" &&
                  chapter.progressPercent === 100 ? (
                  <p>
                    Đã xong bài học; chương còn điều kiện hoàn thành chưa đạt.
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : (
        <p>Khóa học chưa có chương trong phiên bản đang học.</p>
      )}
      <p className="personal-progress-footnote">
        Phần trăm theo bài học. Trạng thái mở và hoàn thành chương do hệ thống
        xét theo điều kiện khóa học.
      </p>
    </section>
  );
}
