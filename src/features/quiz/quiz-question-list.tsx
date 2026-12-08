"use client";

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
  return (
    <div className="quiz-questions-workspace">
      <aside className="quiz-questions-sidebar" aria-label="Danh sách câu hỏi">
        <h2>
          Danh sách câu hỏi{typeof total === "number" ? ` (${total})` : ""}
        </h2>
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
              {rows.length === 0 && <p role="status">Quiz chưa có câu hỏi.</p>}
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
                  aria-pressed={state.selection === "new"}
                  disabled={readOnly}
                  onClick={() => void state.choose("new")}
                >
                  <Plus size={20} aria-hidden="true" />
                </button>
              </QuestionNavigation>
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
        <button
          type="button"
          className="quiz-reload-questions"
          disabled={state.pending || disabled}
          onClick={() => void state.reload()}
        >
          Tải lại danh sách
        </button>
      </aside>
      <section
        className="quiz-question-editor"
        aria-labelledby="quiz-question-editor-title"
        aria-busy={state.pending}
      >
        <header>
          <h2 id="quiz-question-editor-title">
            {selected
              ? `Chỉnh sửa câu hỏi${selectedIndex >= 0 ? ` ${selectedIndex + 1}` : ""}`
              : "Soạn câu hỏi"}
          </h2>
          <div className="quiz-question-editor-actions">
            {state.selection !== null && (
              <span role="status">
                {state.dirty ? "Chưa lưu" : selected ? "Đã lưu" : "Câu hỏi mới"}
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
          <p>Chọn câu hỏi trong danh sách hoặc thêm câu hỏi mới.</p>
        ) : (
          <QuestionFormFields
            form={state.form}
            variant="workspace"
            initial={selected}
            skills={state.skills.data ?? []}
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
