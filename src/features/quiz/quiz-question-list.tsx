"use client";

import { useEffect, useRef } from "react";
import { Plus, Trash2 } from "lucide-react";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { QuestionFormFields } from "@/components/courses/chapter-quiz-question-form";
import type { QuizData } from "@/lib/contracts/quiz";
import type { QuizQuestionsState } from "./use-quiz-questions";
import { QuestionNavigation } from "./question-navigation";

export function QuizQuestionList({
  quiz,
  state,
  disabled,
}: {
  quiz: QuizData;
  state: QuizQuestionsState;
  disabled: boolean;
}) {
  const rows = state.query.data;
  const total = rows?.length;
  const page = Math.min(state.page, Math.max(1, Math.ceil((total ?? 0) / 20)));
  const selected =
    state.selection === "new" ? undefined : (state.selection ?? undefined);
  const selectedIndex = selected
    ? (rows?.findIndex((row) => row.id === selected.id) ?? -1)
    : -1;
  const readOnly = disabled || !state.canWrite;
  const questionEditorRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (state.selection !== "new") return;
    requestAnimationFrame(() => {
      questionEditorRef.current?.scrollIntoView?.({
        behavior: "smooth",
        block: "start",
      });
    });
  }, [state.selection]);
  return (
    <div className="quiz-questions-workspace">
      <aside
        className={`quiz-questions-sidebar${rows?.length === 0 ? " is-empty" : ""}`}
        aria-label="Danh sách câu hỏi"
      >
        <div className="quiz-questions-sidebar-header">
          <h2>
            Danh sách câu hỏi{typeof total === "number" ? ` (${total})` : ""}
          </h2>
          <button
            type="button"
            className="quiz-reload-questions"
            disabled={state.pending || disabled}
            onClick={() => void state.reload()}
          >
            Tải lại danh sách
          </button>
        </div>
        {state.query.isPending ? (
          <LoadingSpinner label="Đang tải câu hỏi…" />
        ) : state.query.isError ? (
          <div role="alert">
            <p>{state.query.error.message}</p>
            <button type="button" onClick={() => void state.reload()}>
              Thử lại
            </button>
          </div>
        ) : (
          rows && (
            <>
              {rows.length === 0 ? (
                <div className="quiz-empty-question-state">
                  <p role="status">Quiz chưa có câu hỏi</p>
                  <span>
                    Bắt đầu từ nút “Thêm câu hỏi” ở khu vực soạn bên phải.
                  </span>
                </div>
              ) : (
                <QuestionNavigation
                  questions={rows.slice((page - 1) * 20, page * 20)}
                  offset={(page - 1) * 20}
                  selectedId={selected?.id}
                  disabled={state.pending || disabled}
                  onSelect={(id) => {
                    const question = rows.find((row) => row.id === id);
                    if (question) void state.choose(question);
                  }}
                >
                  <button
                    type="button"
                    className="quiz-question-add"
                    aria-label="Thêm câu hỏi mới"
                    title="Thêm câu hỏi mới"
                    aria-pressed={state.selection === "new"}
                    disabled={readOnly}
                    onClick={() => void state.choose("new")}
                  >
                    <Plus size={20} aria-hidden="true" />
                  </button>
                </QuestionNavigation>
              )}
              {(total ?? 0) > 20 && (
                <nav
                  className="quiz-course-pages"
                  aria-label="Phân trang câu hỏi"
                >
                  <button
                    type="button"
                    disabled={page <= 1 || state.pending}
                    onClick={() => state.setPage(page - 1)}
                  >
                    Trước
                  </button>
                  <span>
                    {page} / {Math.ceil((total ?? 0) / 20)}
                  </span>
                  <button
                    type="button"
                    disabled={page * 20 >= (total ?? 0) || state.pending}
                    onClick={() => state.setPage(page + 1)}
                  >
                    Sau
                  </button>
                </nav>
              )}
            </>
          )
        )}
      </aside>
      <section
        className="quiz-question-editor"
        ref={questionEditorRef}
        aria-labelledby="quiz-question-editor-title"
        aria-busy={state.pending}
      >
        <header>
          <h2 id="quiz-question-editor-title">
            {selected
              ? `Chỉnh sửa câu hỏi${selectedIndex >= 0 ? ` ${selectedIndex + 1}` : ""}`
              : "Thêm câu hỏi mới"}
          </h2>
          <div className="quiz-question-editor-actions">
            {state.selection !== null && (state.dirty || selected) && (
              <span role="status">
                {state.dirty ? "Chưa lưu" : selected ? "Đã lưu" : null}
              </span>
            )}
            {selected && (
              <button
                type="button"
                className="quiz-question-delete"
                aria-label={`Xóa câu hỏi ${selectedIndex + 1}`}
                disabled={readOnly}
                onClick={() => void state.remove(selected)}
              >
                <Trash2 size={16} aria-hidden="true" /> Xóa câu hỏi
              </button>
            )}
          </div>
        </header>
        {state.error && (
          <p className="quiz-form-error" role="alert">
            {state.error}
          </p>
        )}
        {state.skills.isError && (
          <p role="alert">
            Không tải được kỹ năng.{" "}
            <button type="button" onClick={() => void state.skills.refetch()}>
              Thử lại
            </button>
          </p>
        )}
        {state.selection === null ? (
          <div className="quiz-question-empty-state">
            <p>Chọn câu hỏi trong danh sách hoặc tạo câu hỏi mới.</p>
            <button
              type="button"
              className="course-action primary"
              disabled={readOnly}
              onClick={() => void state.choose("new")}
            >
              <Plus size={16} aria-hidden="true" />
              Thêm câu hỏi
            </button>
          </div>
        ) : (
          <QuestionFormFields
            form={state.form}
            variant="workspace"
            initial={selected}
            skills={state.skills.data ?? []}
            courseId={quiz.courseId}
            onSkillsChanged={async () => {
              await state.skills.refetch();
            }}
            skillsState={
              state.skills.isPending
                ? "loading"
                : state.skills.isError
                  ? "error"
                  : undefined
            }
            graded={quiz.policy.quizType === "GRADED"}
            disabled={readOnly}
            onSave={state.save}
            onCancel={() => void state.choose(null)}
          />
        )}
      </section>
    </div>
  );
}
