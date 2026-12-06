"use client";
import { useId, useState, type FormEvent } from "react";
import type {
  CreateQuestionRequest,
  QuestionAuthoringDTO,
} from "@/lib/contracts/quiz";
import type { CourseSkillData } from "@/lib/contracts/learning";
import { quizQuestionSchema } from "@/features/quiz/quiz-question-schema";

export function ChapterQuizQuestionForm({
  initial,
  skills,
  disabled,
  graded,
  onSave,
  onCancel,
  onDirty,
  variant = "course",
  skillsState,
}: {
  initial?: QuestionAuthoringDTO;
  skills: CourseSkillData[];
  disabled: boolean;
  graded: boolean;
  onSave: (body: CreateQuestionRequest) => Promise<boolean>;
  onCancel: () => void;
  onDirty: () => void;
  variant?: "course" | "workspace";
  skillsState?: "loading" | "error";
}) {
  const prefix = useId();
  const [type, setType] = useState<CreateQuestionRequest["type"]>(
    initial?.type ?? "SINGLE_CHOICE",
  );
  const [prompt, setPrompt] = useState(initial?.prompt ?? "");
  const [points, setPoints] = useState(initial?.points ?? 1);
  const [choices, setChoices] = useState(
    () =>
      initial?.choices ?? [
        { id: crypto.randomUUID(), text: "" },
        { id: crypto.randomUUID(), text: "" },
      ],
  );
  const [correct, setCorrect] = useState(initial?.correctChoiceIds ?? []);
  const [skillIds, setSkillIds] = useState(initial?.skillIds ?? []);
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [error, setError] = useState<string | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    const parsed = quizQuestionSchema.safeParse({
      type,
      prompt,
      choices,
      points,
      correctChoiceIds: correct,
      skillIds,
      explanation: explanation.trim() || null,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    if (variant === "course" && graded && !skillIds.length) {
      setError("Chọn kỹ năng được đánh giá.");
      return;
    }
    setError(null);
    await onSave(parsed.data);
  }
  return (
    <form
      className={`editor-form chapter-quiz-question-form${variant === "workspace" ? " quiz-question-compose" : ""}`}
      onSubmit={submit}
      onChange={onDirty}
      noValidate={variant === "workspace"}
    >
      <fieldset disabled={disabled}>
        <legend>{initial ? "Sửa câu hỏi" : "Thêm câu hỏi"}</legend>
        <label htmlFor={`${prefix}-type`}>Loại câu hỏi</label>
        <select
          id={`${prefix}-type`}
          value={type}
          onChange={(event) => {
            setType(event.target.value as typeof type);
            setCorrect([]);
          }}
        >
          <option value="SINGLE_CHOICE">Một đáp án đúng</option>
          <option value="MULTIPLE_CHOICE">Nhiều đáp án đúng</option>
        </select>
        <label htmlFor={`${prefix}-prompt`}>Nội dung câu hỏi</label>
        <textarea
          id={`${prefix}-prompt`}
          required
          maxLength={variant === "course" ? 10000 : undefined}
          rows={3}
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
        />
        <fieldset className="chapter-quiz-choices">
          <legend>Các lựa chọn — đánh dấu đáp án đúng</legend>
          {choices.map((choice, index) => (
            <div
              key={choice.id}
              className={`chapter-quiz-choice${correct.includes(choice.id) ? " is-correct" : ""}`}
            >
              <label className="chapter-quiz-correct">
                <input
                  type={type === "SINGLE_CHOICE" ? "radio" : "checkbox"}
                  name={`${prefix}-correct`}
                  checked={correct.includes(choice.id)}
                  onChange={(event) =>
                    setCorrect(
                      type === "SINGLE_CHOICE"
                        ? [choice.id]
                        : event.target.checked
                          ? [...correct, choice.id]
                          : correct.filter((id) => id !== choice.id),
                    )
                  }
                />
                <span className="sr-only">
                  Lựa chọn {index + 1} là đáp án đúng
                </span>
              </label>
              <label className="sr-only" htmlFor={`${prefix}-${choice.id}`}>
                Nội dung lựa chọn {index + 1}
              </label>
              <input
                id={`${prefix}-${choice.id}`}
                value={choice.text}
                required
                maxLength={variant === "course" ? 2000 : undefined}
                placeholder={`Lựa chọn ${index + 1}`}
                onChange={(event) =>
                  setChoices(
                    choices.map((row) =>
                      row.id === choice.id
                        ? { ...row, text: event.target.value }
                        : row,
                    ),
                  )
                }
              />
              <button
                type="button"
                disabled={choices.length <= 2}
                aria-label={`Xóa lựa chọn ${index + 1}`}
                onClick={() => {
                  setChoices(choices.filter((row) => row.id !== choice.id));
                  setCorrect(correct.filter((id) => id !== choice.id));
                  onDirty();
                }}
              >
                Xóa
              </button>
            </div>
          ))}
          <button
            type="button"
            disabled={variant === "course" && choices.length >= 10}
            onClick={() => {
              setChoices([...choices, { id: crypto.randomUUID(), text: "" }]);
              onDirty();
            }}
          >
            + Thêm lựa chọn
          </button>
        </fieldset>
        <label htmlFor={`${prefix}-points`}>Điểm câu hỏi</label>
        <input
          id={`${prefix}-points`}
          type="number"
          required
          min={variant === "course" ? 0.01 : undefined}
          step={variant === "course" ? 0.01 : "any"}
          max={variant === "course" ? 1000 : undefined}
          value={Number.isNaN(points) ? "" : points}
          onChange={(event) => setPoints(event.target.valueAsNumber)}
        />
        <fieldset className="chapter-quiz-skill-list">
          <legend>
            {variant === "workspace"
              ? "Kỹ năng / chủ đề (không bắt buộc)"
              : "Kỹ năng được đánh giá"}
          </legend>
          {skillsState ? (
            <p role="status">
              {skillsState === "loading"
                ? "Đang tải kỹ năng…"
                : "Không tải được danh sách kỹ năng. Các kỹ năng đã lưu được giữ nguyên."}
            </p>
          ) : skills.length ? (
            skills.map((skill) => (
              <label key={skill.id} className="editor-checkbox">
                <input
                  type="checkbox"
                  checked={skillIds.includes(skill.id)}
                  disabled={
                    variant === "workspace" &&
                    skill.status !== "ACTIVE" &&
                    !skillIds.includes(skill.id)
                  }
                  onChange={(event) =>
                    setSkillIds(
                      event.target.checked
                        ? [...skillIds, skill.id]
                        : skillIds.filter((id) => id !== skill.id),
                    )
                  }
                />
                {skill.name}
                {variant === "workspace" && skill.status !== "ACTIVE"
                  ? " (Ngừng sử dụng)"
                  : ""}
              </label>
            ))
          ) : (
            <p>
              {variant === "workspace"
                ? "Khóa học chưa có kỹ năng để chọn."
                : "Tạo kỹ năng ở mục phía trên trước khi lưu câu hỏi."}
            </p>
          )}
        </fieldset>
        <label htmlFor={`${prefix}-explanation`}>Giải thích đáp án</label>
        <textarea
          id={`${prefix}-explanation`}
          rows={3}
          maxLength={variant === "course" ? 10000 : undefined}
          value={explanation}
          onChange={(event) => setExplanation(event.target.value)}
        />
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <div className="editor-form-footer">
          <button type="button" onClick={onCancel}>
            Hủy
          </button>
          <button className="course-action" type="submit">
            Lưu câu hỏi
          </button>
        </div>
      </fieldset>
    </form>
  );
}
