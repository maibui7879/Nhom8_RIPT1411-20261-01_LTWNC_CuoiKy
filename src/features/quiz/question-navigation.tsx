"use client";

import "./quiz-management.css";

// Used by both the question editor and the learner's quiz.
export function QuestionNavigation({
  questions,
  selectedId,
  onSelect,
  disabled = false,
  offset = 0,
  answeredIds = [],
}: {
  questions: { id: string }[];
  selectedId?: string;
  onSelect: (id: string) => void;
  disabled?: boolean;
  offset?: number;
  answeredIds?: string[];
}) {
  return (
    <nav aria-label="Chọn câu hỏi" className="quiz-question-navigation">
      {questions.map((question, index) => (
        <button
          key={question.id}
          type="button"
          className={answeredIds.includes(question.id) ? "is-answered" : ""}
          aria-label={`Câu ${offset + index + 1}${answeredIds.includes(question.id) ? ", đã trả lời" : ""}`}
          aria-pressed={selectedId === question.id}
          disabled={disabled}
          onClick={() => onSelect(question.id)}
        >
          {String(offset + index + 1).padStart(2, "0")}
        </button>
      ))}
    </nav>
  );
}
