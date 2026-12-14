"use client";

import Link from "next/link";
import {
  ClipboardCheck,
  Clock3,
  ListChecks,
  Pencil,
  Plus,
  Search,
} from "lucide-react";
import { paths } from "@/route/paths";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { QuizCourseSelect } from "./quiz-course-select";
import { QuizQueryProvider } from "./quiz-query-provider";
import {
  useInstructorQuizzes,
  type QuizListSeed,
} from "./use-instructor-quizzes";
import { useQuizListLocation } from "./use-quiz-location";
import type { InstructorQuizListItemData } from "@/lib/contracts/quiz";
import { quizStatusLabels } from "./quiz-display";
import { formatQuizDuration } from "./quiz-duration.utils";
import "./quiz-management.css";

function QuizLocation({ quiz }: { quiz: InstructorQuizListItemData }) {
  const location = quiz.location;
  if (!location) return <LegacyQuizLocation quiz={quiz} />;
  return (
    <>
      <span>{location.courseTitle}</span>
      <div className="quiz-card-position">
        <span>{location.chapterTitle ?? "Chưa xác định được chương"}</span>
        <span>
          {" "}
          ·{" "}
          {quiz.lessonId
            ? (location.lessonTitle ?? "Chưa xác định được bài học")
            : "Cuối chương"}
        </span>
        {location.revisionId && <small>Bản sửa giáo trình</small>}
        {!location.chapterTitle && (
          <small>Không tìm thấy vị trí trong giáo trình hiện tại.</small>
        )}
      </div>
    </>
  );
}

function LegacyQuizLocation({ quiz }: { quiz: InstructorQuizListItemData }) {
  const { detail, context } = useQuizListLocation(quiz.id);
  const loading = detail.isPending || (detail.isSuccess && context.isPending);
  const error = detail.isError || context.isError;
  return (
    <>
      <span>
        {loading
          ? "Đang tải khóa học…"
          : (context.location?.courseTitle ?? "Không tải được tên khóa học")}
      </span>
      <div className="quiz-card-position">
        {loading ? (
          <span>Đang tải vị trí…</span>
        ) : context.location ? (
          <>
            <span>{context.location.chapterTitle}</span>
            <span> · {context.location.lessonTitle ?? "Cuối chương"}</span>
            {context.location.revisionId && <small>Bản sửa giáo trình</small>}
          </>
        ) : (
          <span>
            {quiz.lessonId ? "Quiz trong bài học" : "Quiz cuối chương"}
          </span>
        )}
        {context.positionMissing && (
          <small>Không tìm thấy vị trí trong giáo trình hiện tại.</small>
        )}
        {error && (
          <div role="alert">
            Không tải được tên vị trí.{" "}
            <button
              type="button"
              onClick={() => {
                if (detail.isError) void detail.refetch();
                else void context.refetch();
              }}
            >
              Thử lại
            </button>
          </div>
        )}
      </div>
    </>
  );
}

function QuizList({ initial }: { initial?: QuizListSeed }) {
  const state = useInstructorQuizzes(initial);
  const { quizzes, courses } = state;
  const page = quizzes.data;
  return (
    <main className="quiz-management">
      <header className="quiz-management-heading">
        <h1>Quản lý Quiz</h1>
        <Link href={paths.newQuiz} className="course-action">
          <Plus size={18} aria-hidden="true" />
          Tạo Quiz
        </Link>
      </header>
      <section className="quiz-list-panel" aria-label="Danh sách Quiz">
        <div className="quiz-list-controls">
          <form
            className="quiz-search-form"
            onSubmit={(event) => {
              event.preventDefault();
              state.search();
            }}
          >
            <label className="quiz-field">
              Tìm kiếm Quiz
              <span className="quiz-list-search">
                <Search size={18} aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Nhập tên Quiz"
                  value={state.searchInput}
                  onChange={(event) => state.setSearchInput(event.target.value)}
                />
              </span>
            </label>
            <button type="submit" className="instructor-secondary-action">
              Tìm kiếm
            </button>
          </form>
          <div>
            <QuizCourseSelect
              courses={courses.data?.items ?? []}
              selectedCourse={state.selectedCourse}
              search={state.courseSearch}
              page={state.coursePage}
              total={courses.data?.total ?? 0}
              loading={state.coursesLoading}
              error={courses.error?.message ?? null}
              disabled={false}
              onSearch={state.searchCourses}
              onPage={state.setCoursePage}
              onSelect={state.chooseCourse}
              onRetry={() => void courses.refetch()}
            />
            {state.selectedCourse && (
              <button type="button" onClick={state.clearCourse}>
                Bỏ lọc khóa học
              </button>
            )}
          </div>
        </div>
        {quizzes.isPending ? (
          <LoadingSpinner label="Đang tải danh sách Quiz…" />
        ) : quizzes.isError ? (
          <div className="quiz-list-state" role="alert">
            <p>{quizzes.error.message}</p>
            <button type="button" onClick={() => void quizzes.refetch()}>
              Thử lại
            </button>
          </div>
        ) : (
          page && (
            <>
              <p className="quiz-list-count">{page.total} bài kiểm tra</p>
              {quizzes.isFetching && (
                <p role="status">Đang cập nhật danh sách…</p>
              )}
              {page.items.length === 0 ? (
                <p className="quiz-list-state" role="status">
                  {state.query.search || state.query.courseId
                    ? "Không tìm thấy Quiz phù hợp."
                    : "Bạn chưa có Quiz."}
                </p>
              ) : (
                <ul className="quiz-management-cards" aria-label="Quiz của bạn">
                  {page.items.map((quiz) => (
                    <li key={quiz.id} className="quiz-management-card">
                      <div className="quiz-card-main">
                        <span className="quiz-card-icon">
                          <ClipboardCheck size={24} aria-hidden="true" />
                        </span>
                        <div>
                          <h2>{quiz.title}</h2>
                          <div className="quiz-card-location">
                            <QuizLocation quiz={quiz} />
                          </div>
                        </div>
                      </div>
                      <span className="quiz-edit-status">
                        {quizStatusLabels[quiz.status]}
                      </span>
                      <div className="quiz-card-metrics">
                        <span>
                          <ListChecks size={16} aria-hidden="true" />
                          {quiz.questionCount} câu hỏi
                        </span>
                        <span>
                          <Clock3 size={16} aria-hidden="true" />
                          {formatQuizDuration(quiz.policy.durationSeconds)}
                        </span>
                      </div>
                      <div className="quiz-card-actions">
                        <Link
                          className="instructor-secondary-action"
                          href={paths.editQuiz(quiz.id)}
                        >
                          <Pencil size={16} aria-hidden="true" />
                          {quiz.status === "DRAFT"
                            ? "Chỉnh sửa Quiz"
                            : "Xem Quiz"}
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <nav className="quiz-course-pages" aria-label="Phân trang Quiz">
                <button
                  type="button"
                  disabled={state.query.page <= 1 || quizzes.isFetching}
                  onClick={() => state.setPage(state.query.page - 1)}
                >
                  Trước
                </button>
                <span>
                  Trang {page.page} /{" "}
                  {Math.max(1, Math.ceil(page.total / page.limit))} ·{" "}
                  {page.total} Quiz
                </span>
                <button
                  type="button"
                  disabled={
                    page.page * page.limit >= page.total || quizzes.isFetching
                  }
                  onClick={() => state.setPage(state.query.page + 1)}
                >
                  Sau
                </button>
              </nav>
            </>
          )
        )}
      </section>
    </main>
  );
}

export function QuizManagement({ initial }: { initial?: QuizListSeed }) {
  return (
    <QuizQueryProvider>
      <QuizList initial={initial} />
    </QuizQueryProvider>
  );
}
