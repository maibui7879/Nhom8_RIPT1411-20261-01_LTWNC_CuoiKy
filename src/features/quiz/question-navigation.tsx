"use client";

import type { ReactNode } from "react";
import "./quiz-management.css";

// Used by both the question editor and the learner's quiz.
export function QuestionNavigation({
  questions,
  selectedId,
  onSelect,
  disabled = false,
  offset = 0,
  answeredIds = [],
  questionStates,
  children,
}: {
  questions: { id: string }[];
  selectedId?: string;
  onSelect: (id: string) => void;
  disabled?: boolean;
  offset?: number;
  answeredIds?: string[];
  questionStates?: Record<string, "correct" | "incorrect" | "unanswered">;
  children?: ReactNode;
}) {
  return (
    <nav aria-label="Chọn câu hỏi" className="quiz-question-navigation">
      {questions.map((question, index) => {
        const state = questionStates?.[question.id];
        const answered = answeredIds.includes(question.id);
        const label =
          state === "correct"
            ? "đúng"
            : state === "incorrect"
              ? "sai"
              : state === "unanswered"
                ? "chưa trả lời"
                : answered
                  ? "đã trả lời"
                  : "";
        return (
          <button
            key={question.id}
            type="button"
            className={`${answered ? "is-answered" : ""}${state ? ` is-${state}` : ""}`}
            aria-label={`Câu ${offset + index + 1}${label ? `, ${label}` : ""}`}
            aria-pressed={selectedId === question.id}
            disabled={disabled}
            onClick={() => onSelect(question.id)}
          >
            {String(offset + index + 1).padStart(2, "0")}
          </button>
        );
      })}
      {children}
    </nav>
  );
}
