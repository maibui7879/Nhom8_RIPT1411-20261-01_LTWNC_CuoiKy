"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookOpen, Search } from "lucide-react";
import type { LearningDashboardCourse } from "@/lib/contracts/learning";
import { paths } from "@/route/paths";
import { CourseCover } from "./course-cover";
import { CourseInstructor } from "./course-instructor";

type MyCourse = LearningDashboardCourse & {
  thumbnailUrl: string | null;
  instructorId: string | null;
};
const labels: Record<string, string> = {
  NOT_STARTED: "Chưa bắt đầu",
  IN_PROGRESS: "Đang học",
  COMPLETED: "Đã hoàn thành",
  OUTDATED: "Nội dung đã cập nhật",
  RESET: "Cần học lại",
};
const filters = [
  { value: "all", label: "Tất cả" },
  { value: "active", label: "Đang học" },
  { value: "new", label: "Chưa bắt đầu" },
  { value: "completed", label: "Đã hoàn thành" },
] as const;
type Filter = (typeof filters)[number]["value"];
function matches(course: MyCourse, filter: Filter) {
  return (
    filter === "all" ||
    (filter === "completed"
      ? course.status === "COMPLETED"
      : filter === "new"
        ? course.status === "NOT_STARTED"
        : course.status !== "COMPLETED" && course.status !== "NOT_STARTED")
  );
}

export function MyLearning({ courses }: { courses: MyCourse[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(12);
  const results = courses
    .filter(
      (course) =>
        matches(course, filter) &&
        course.title
          .toLocaleLowerCase("vi")
          .includes(search.trim().toLocaleLowerCase("vi")),
    )
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  return (
    <div className="my-learning-page">
      <header className="my-learning-heading">
        <h1>
          Khóa học của tôi <span>{courses.length}</span>
        </h1>
        <Link href={paths.courses} className="dashboard-text-link">
          Khám phá khóa học <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </header>
      {courses.length > 0 && (
        <div className="my-learning-toolbar">
          <div
            className="my-learning-filters"
            role="group"
            aria-label="Lọc theo tiến độ"
          >
            {filters.map((entry) => (
              <button
                key={entry.value}
                type="button"
                aria-pressed={filter === entry.value}
                onClick={() => {
                  setFilter(entry.value);
                  setLimit(12);
                }}
              >
                {entry.label}
                <span>
                  {
                    courses.filter((course) => matches(course, entry.value))
                      .length
                  }
                </span>
              </button>
            ))}
          </div>
          <label className="my-learning-search">
            <Search size={17} aria-hidden="true" />
            <span className="sr-only">Tìm trong khóa học của tôi</span>
            <input
              type="search"
              value={search}
              maxLength={200}
              placeholder="Tìm khóa học…"
              onChange={(event) => {
                setSearch(event.target.value);
                setLimit(12);
              }}
            />
          </label>
        </div>
      )}
      {results.length === 0 ? (
        <div className="reference-empty">
          <BookOpen size={30} aria-hidden="true" />
          <h2>
            {courses.length
              ? "Không tìm thấy khóa học phù hợp"
              : "Bạn chưa ghi danh khóa học nào"}
          </h2>
          {courses.length ? (
            <button
              type="button"
              className="dashboard-text-link"
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
            >
              Xóa bộ lọc
            </button>
          ) : (
            <Link href={paths.courses} className="course-action">
              Khám phá khóa học
            </Link>
          )}
        </div>
      ) : (
        <>
          <p className="sr-only" role="status">
            {results.length} khóa học
          </p>
          <ul className="my-learning-grid">
            {results.slice(0, limit).map((course) => (
              <li key={course.courseId} className="my-learning-card">
                <Link
                  href={paths.learn(course.courseId)}
                  tabIndex={-1}
                  aria-hidden="true"
                >
                  <CourseCover src={course.thumbnailUrl} title={course.title} />
                </Link>
                <div className="my-learning-card-body">
                  <span
                    className={`my-learning-status ${course.status === "COMPLETED" ? "is-completed" : ""}`}
                  >
                    {labels[course.status] ?? course.status}
                  </span>
                  <h2>
                    <Link href={paths.learn(course.courseId)}>
                      {course.title}
                    </Link>
                  </h2>
                  {course.instructorId && (
                    <CourseInstructor instructorId={course.instructorId} />
                  )}
                  <div className="my-learning-progress">
                    <div>
                      <span>Tiến độ</span>
                      <strong>{course.progressPercent}%</strong>
                    </div>
                    <progress
                      max={100}
                      value={course.progressPercent}
                      aria-label={`Tiến độ ${course.title}`}
                    />
                    <p>
                      {course.completedRequiredItems}/
                      {course.totalRequiredItems} nội dung bắt buộc
                    </p>
                  </div>
                  <Link
                    href={paths.learn(course.courseId)}
                    className="my-learning-action"
                  >
                    {course.status === "COMPLETED"
                      ? "Học lại"
                      : course.status === "NOT_STARTED"
                        ? "Bắt đầu học"
                        : "Tiếp tục học"}
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
          {results.length > limit && (
            <button
              className="reference-button my-learning-more"
              type="button"
              onClick={() => setLimit(limit + 12)}
            >
              Xem thêm khóa học
            </button>
          )}
        </>
      )}
    </div>
  );
}
