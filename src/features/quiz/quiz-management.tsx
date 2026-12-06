"use client";

import Link from "next/link";
import { ClipboardCheck, Plus } from "lucide-react";
import { paths } from "@/route/paths";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { QuizCourseSelect } from "./quiz-course-select";
import { QuizQueryProvider } from "./quiz-query-provider";
import { useInstructorQuizzes } from "./use-instructor-quizzes";
import { useQuizListLocation } from "./use-quiz-location";
import type { InstructorQuizListItemData } from "@/lib/contracts/quiz";
import { quizStatusLabels } from "./quiz-display";
import "./quiz-management.css";

function QuizLocationCells({ quiz }: { quiz: InstructorQuizListItemData }) {
  const { detail, context } = useQuizListLocation(quiz.id);
  const loading = detail.isPending || (detail.isSuccess && context.isPending);
  const error = detail.isError || context.isError;
  return (
    <>
      <td>
        {loading
          ? "Đang tải khóa học…"
          : (context.location?.courseTitle ?? "Không tải được tên khóa học")}
      </td>
      <td>
        {loading ? (
          <span>Đang tải vị trí…</span>
        ) : context.location ? (
          <>
            <span>{context.location.chapterTitle}</span>
            <small>{context.location.lessonTitle ?? "Cuối chương"}</small>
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
      </td>
    </>
  );
}

function QuizList() {
  const state = useInstructorQuizzes();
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
              <input
                type="search"
                placeholder="Nhập tên Quiz"
                value={state.searchInput}
                onChange={(event) => state.setSearchInput(event.target.value)}
              />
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
                <div className="quiz-table-scroll">
                  <table className="quiz-data-table">
                    <caption className="sr-only">
                      Danh sách Quiz của bạn
                    </caption>
                    <thead>
                      <tr>
                        <th>Quiz</th>
                        <th>Khóa học</th>
                        <th>Vị trí</th>
                        <th>Số câu hỏi</th>
                        <th>Thời lượng</th>
                        <th>Trạng thái</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {page.items.map((quiz) => (
                        <tr key={quiz.id}>
                          <td>
                            <span className="quiz-list-name">
                              <ClipboardCheck size={18} aria-hidden="true" />
                              {quiz.title}
                            </span>
                          </td>
                          <QuizLocationCells quiz={quiz} />
                          <td>{quiz.questionCount}</td>
                          <td>{quiz.policy.durationSeconds} giây</td>
                          <td>{quizStatusLabels[quiz.status]}</td>
                          <td>
                            <Link href={paths.editQuiz(quiz.id)}>
                              {quiz.status === "DRAFT"
                                ? "Chỉnh sửa Quiz"
                                : "Xem Quiz"}
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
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

export function QuizManagement() {
  return (
    <QuizQueryProvider>
      <QuizList />
    </QuizQueryProvider>
  );
}
