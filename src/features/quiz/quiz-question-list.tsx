"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { quizService } from "@/services/quiz.service";
import { LoadingSpinner } from "@/components/shared/loading-spinner";

export function QuizQuestionList({ quizId }: { quizId: string }) {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["quiz-questions", quizId, page],
    queryFn: () => quizService.listQuestions(quizId, { page, limit: 20 }),
  });
  const data = query.data;
  return (
    <section className="quiz-list-panel" aria-labelledby="quiz-questions-title">
      <div className="quiz-list-heading">
        <h2 id="quiz-questions-title">Danh sách câu hỏi</h2>
        <button
          type="button"
          className="instructor-secondary-action"
          disabled
          title="Chưa hỗ trợ thêm câu hỏi."
        >
          Thêm câu hỏi
        </button>
      </div>
      <p>Chức năng thêm câu hỏi chưa được triển khai.</p>
      {query.isPending ? (
        <LoadingSpinner label="Đang tải câu hỏi…" />
      ) : query.isError ? (
        <div role="alert">
          <p>{query.error.message}</p>
          <button type="button" onClick={() => void query.refetch()}>
            Thử lại
          </button>
        </div>
      ) : (
        data && (
          <>
            {data.items.length === 0 ? (
              <p role="status">Quiz chưa có câu hỏi.</p>
            ) : (
              <ol
                className="quiz-question-items"
                start={(data.page - 1) * data.limit + 1}
              >
                {data.items.map((question) => (
                  <li key={question.id}>
                    <p>{question.prompt}</p>
                    <small>
                      {question.type === "SINGLE_CHOICE"
                        ? "Chọn một đáp án"
                        : "Chọn nhiều đáp án"}{" "}
                      · {question.points} điểm · {question.choices.length} lựa
                      chọn
                    </small>
                  </li>
                ))}
              </ol>
            )}
            {data.total > 0 && (
              <nav
                className="quiz-course-pages"
                aria-label="Phân trang câu hỏi"
              >
                <button
                  type="button"
                  disabled={page <= 1 || query.isFetching}
                  onClick={() => setPage((value) => value - 1)}
                >
                  Trước
                </button>
                <span>
                  Trang {data.page} /{" "}
                  {Math.max(1, Math.ceil(data.total / data.limit))} ·{" "}
                  {data.total} câu hỏi
                </span>
                <button
                  type="button"
                  disabled={
                    data.page * data.limit >= data.total || query.isFetching
                  }
                  onClick={() => setPage((value) => value + 1)}
                >
                  Sau
                </button>
              </nav>
            )}
          </>
        )
      )}
    </section>
  );
}
