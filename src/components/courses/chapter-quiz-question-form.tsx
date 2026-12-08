"use client";
import { useId, type FormEvent } from "react";
import type {
  CreateQuestionRequest,
  QuestionAuthoringDTO,
} from "@/lib/contracts/quiz";
import type { CourseSkillData } from "@/lib/contracts/learning";
import {
  useQuestionForm,
  type QuestionFormState,
} from "@/features/quiz/use-question-form";

type Props = {
  initial?: QuestionAuthoringDTO;
  skills: CourseSkillData[];
  disabled: boolean;
  graded: boolean;
  onSave: (body: CreateQuestionRequest) => Promise<boolean>;
  onCancel: () => void;
  onDirty: () => void;
  variant?: "course" | "workspace";
  skillsState?: "loading" | "error";
};

// Keep the existing Course caller compatible; both modes use one form hook.
export function ChapterQuizQuestionForm({ onDirty, ...props }: Props) {
  const form = useQuestionForm(props.initial, onDirty);
  return <QuestionFormFields {...props} form={form} />;
}

export function QuestionFormFields({
  initial,
  skills,
  disabled,
  graded,
  onSave,
  onCancel,
  form,
  variant = "course",
  skillsState,
}: Omit<Props, "onDirty"> & { form: QuestionFormState }) {
  const prefix = useId();
  const {
    type,
    prompt,
    points,
    choices,
    correctChoiceIds: correct,
    skillIds,
    explanation,
  } = form.formData;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    const payload = form.validate(variant === "course" && graded);
    if (payload) await onSave(payload);
  }
  return (
    <form
      className={`editor-form chapter-quiz-question-form${variant === "workspace" ? " quiz-question-compose" : ""}`}
      onSubmit={submit}
      noValidate={variant === "workspace"}
    >
      <fieldset disabled={disabled}>
        <legend>{initial ? "Sửa câu hỏi" : "Thêm câu hỏi"}</legend>
        <div className="quiz-question-heading">
          <label htmlFor={`${prefix}-prompt`}>Nội dung câu hỏi</label>
          <label className="sr-only" htmlFor={`${prefix}-type`}>
            Loại câu hỏi
          </label>
          <select
            id={`${prefix}-type`}
            value={type}
            onChange={(event) => {
              form.changeType(event.target.value as typeof type);
            }}
          >
            <option value="SINGLE_CHOICE">Một đáp án đúng</option>
            <option value="MULTIPLE_CHOICE">Nhiều đáp án đúng</option>
          </select>
        </div>
        <textarea
          id={`${prefix}-prompt`}
          required
          maxLength={variant === "course" ? 10000 : undefined}
          rows={3}
          value={prompt}
          onChange={(event) => form.update({ prompt: event.target.value })}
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
                  value={choice.id}
                  checked={correct.includes(choice.id)}
                  onChange={(event) =>
                    form.setCorrect(choice.id, event.target.checked)
                  }
                />
                <span className="sr-only">
                  Lựa chọn {index + 1} là đáp án đúng
                </span>
              </label>
              <label className="sr-only" htmlFor={`${prefix}-${choice.id}`}>
                Nội dung lựa chọn {index + 1}
              </label>
              <textarea
                id={`${prefix}-${choice.id}`}
                rows={3}
                value={choice.text}
                required
                maxLength={variant === "course" ? 2000 : undefined}
                placeholder={`Lựa chọn ${index + 1}`}
                onChange={(event) =>
                  form.changeChoice(choice.id, event.target.value)
                }
              />
              <button
                type="button"
                disabled={choices.length <= 2}
                aria-label={`Xóa lựa chọn ${index + 1}`}
                onClick={() => {
                  form.removeChoice(choice.id);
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
              form.addChoice();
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
          onChange={(event) =>
            form.update({ points: event.target.valueAsNumber })
          }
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
                    form.setSkill(skill.id, event.target.checked)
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
          onChange={(event) => form.update({ explanation: event.target.value })}
        />
        {form.error && (
          <p className="auth-error" role="alert">
            {form.error}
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
