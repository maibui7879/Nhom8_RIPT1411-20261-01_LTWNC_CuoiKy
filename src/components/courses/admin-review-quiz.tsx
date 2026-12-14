"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ClipboardCheck } from "lucide-react";
import { quizService } from "@/services/quiz.service";

export function AdminReviewQuiz({
  courseId,
  quizId,
  assessmentVersion,
  title,
  label,
  summaryId,
}: {
  courseId: string;
  quizId: string;
  assessmentVersion: number;
  title: string;
  label: string;
  summaryId?: string;
}) {
  const [open, setOpen] = useState(false);
  const preview = useQuery({
    queryKey: ["admin-review-quiz", courseId, quizId, assessmentVersion],
    enabled: open,
    queryFn: async () => {
      const [quiz, questions] = await Promise.all([
        quizService.get(quizId),
        quizService.loadQuestions(quizId),
      ]);
      if (
        quiz.id !== quizId ||
        quiz.courseId !== courseId ||
        quiz.assessmentVersion !== assessmentVersion
      )
        return null;
      return { quiz, questions };
    },
  });
  return (
    <details
      className="admin-review-preview"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="admin-review-item-trigger" id={summaryId}>
        <ClipboardCheck size={16} aria-hidden="true" />
        <span>{title}</span>
        <small>{label}</small>
        <ChevronDown
          className="admin-review-chevron"
          size={15}
          aria-hidden="true"
        />
      </summary>
      <div className="admin-review-item-body">
        {open &&
          (preview.isPending ? (
            <p role="status">Đang tải Quiz…</p>
          ) : preview.isError || !preview.data ? (
            <p role="status">
              Không tải được Quiz phiên bản {assessmentVersion} của giáo trình
              này.{" "}
              <button type="button" onClick={() => void preview.refetch()}>
                Thử lại
              </button>
            </p>
          ) : (
            <QuizContent {...preview.data} />
          ))}
      </div>
    </details>
  );
}

function QuizContent({
  quiz,
  questions,
}: {
  quiz: Awaited<ReturnType<typeof quizService.get>>;
  questions: Awaited<ReturnType<typeof quizService.loadQuestions>>;
}) {
  const { policy } = quiz;
  return (
    <>
      <p>
        <strong>{quiz.title}</strong> · Phiên bản {quiz.assessmentVersion}
      </p>
      <p>
        Điểm đạt {policy.passingScorePercent}% · Thời lượng{" "}
        {Math.floor(policy.durationSeconds / 60)} phút{" "}
        {policy.durationSeconds % 60} giây · Tối đa {policy.maxAttempts} lượt
      </p>
      {questions.length ? (
        <ol className="admin-review-quiz-questions">
          {questions.map((question) => (
            <li key={question.id}>
              <strong>{question.prompt}</strong> · {question.points} điểm
              <ul>
                {question.choices.map((choice) => (
                  <li key={choice.id}>
                    {choice.text}
                    {question.correctChoiceIds.includes(choice.id) && (
                      <strong> · Đáp án đúng</strong>
                    )}
                  </li>
                ))}
              </ul>
              {question.explanation && (
                <p>Giải thích: {question.explanation}</p>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p>Quiz chưa có câu hỏi.</p>
      )}
    </>
  );
}
