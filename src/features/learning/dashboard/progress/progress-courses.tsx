"use client";
import type { MouseEvent } from "react";
import { ArrowRight, Search } from "lucide-react";
import type { LearningDashboardCourse } from "@/lib/contracts/learning";
import { paths } from "@/route/paths";
import {
  formatPercent,
  learningStatusLabels,
} from "../../shared/learning-display";
import {
  progressHref,
  progressStatuses,
  readProgressQuery,
} from "./progress-query";

export function ProgressCourses({
  courses,
  selectedId,
  query,
  onNavigate,
}: {
  courses: LearningDashboardCourse[];
  selectedId?: string;
  query: ReturnType<typeof readProgressQuery>;
  onNavigate: (query: Parameters<typeof progressHref>[0]) => void;
}) {
  function localLink(
    event: MouseEvent<HTMLAnchorElement>,
    next: Parameters<typeof progressHref>[0],
  ) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    onNavigate(next);
  }
  return (
    <section
      className="personal-progress-courses"
      aria-labelledby="progress-courses-title"
    >
      <h2 id="progress-courses-title">
        Tiến độ theo khóa <span>{courses.length} khóa</span>
      </h2>
      <form
        key={`${query.q}:${query.status}`}
        action={paths.progress}
        method="get"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const next = readProgressQuery({
            q: String(form.get("q") ?? ""),
            status: String(form.get("status") ?? ""),
          });
          onNavigate({ q: next.q, status: next.status });
        }}
        className="personal-progress-filters"
      >
        <label>
          Tìm khóa học
          <span className="personal-progress-search">
            <Search size={16} aria-hidden="true" />
            <input
              name="q"
              type="search"
              defaultValue={query.q}
              maxLength={120}
            />
          </span>
        </label>
        <label>
          Trạng thái
          <select name="status" defaultValue={query.status}>
            <option value="ALL">Tất cả trạng thái</option>
            {progressStatuses.map((status) => (
              <option key={status} value={status}>
                {learningStatusLabels[status]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit">Lọc</button>
      </form>
      {!courses.length ? (
        <div className="personal-progress-empty">
          <p>Không có khóa học phù hợp với bộ lọc.</p>
          <a href={paths.progress} onClick={(event) => localLink(event, {})}>
            Xóa bộ lọc
          </a>
        </div>
      ) : (
        <ul className="personal-progress-course-list">
          {courses.map((course) => (
            <li key={course.courseId}>
              <a
                className="personal-progress-course"
                href={progressHref({ ...query, courseId: course.courseId })}
                aria-current={
                  course.courseId === selectedId ? "true" : undefined
                }
                onClick={(event) =>
                  localLink(event, { ...query, courseId: course.courseId })
                }
              >
                <span className="personal-progress-course-title">
                  {course.title}
                  <ArrowRight size={16} aria-hidden="true" />
                </span>
                <span
                  className="personal-progress-status"
                  data-status={course.status}
                >
                  {learningStatusLabels[course.status]}
                </span>
                <span className="personal-progress-ratio">
                  <span>
                    {course.completedRequiredLessons}/
                    {course.totalRequiredLessons} bài bắt buộc
                  </span>
                  <strong>{formatPercent(course.lessonProgressPercent)}</strong>
                </span>
                <progress
                  aria-label={`Tiến độ bài học: ${course.title}`}
                  value={course.lessonProgressPercent}
                  max={100}
                />
                <span className="personal-progress-course-quiz">
                  {course.passedRequiredAssessments}/
                  {course.totalRequiredAssessments} quiz bắt buộc đã đạt
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
