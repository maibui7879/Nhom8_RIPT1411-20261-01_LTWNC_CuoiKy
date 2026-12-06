import { Check } from "lucide-react";

export function QuizStepper({ step }: { step: 1 | 2 }) {
  return (
    <ol className="quiz-steps" aria-label="Các bước tạo quiz">
      {["Vị trí", "Cấu hình", "Câu hỏi", "Xác nhận"].map((label, index) => (
        <li key={label} aria-current={index + 1 === step ? "step" : undefined}>
          <span
            className={
              index + 1 === step
                ? "is-current"
                : index + 1 < step
                  ? "is-complete"
                  : ""
            }
          >
            {index + 1 < step ? (
              <Check size={20} aria-hidden="true" />
            ) : (
              index + 1
            )}
          </span>
          {label}
        </li>
      ))}
    </ol>
  );
}
