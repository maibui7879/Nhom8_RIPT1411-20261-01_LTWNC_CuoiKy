"use client";
import { useId, useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import type {
  CreateQuestionRequest,
  QuestionAuthoringDTO,
} from "@/lib/contracts/quiz";
import type { CourseSkillData } from "@/lib/contracts/learning";
import {
  useQuestionForm,
  type QuestionFormState,
} from "@/features/quiz/use-question-form";
import { quizSkillsApi } from "@/features/quiz/authoring-api";
import { toast } from "@/components/shared/toast";
import { DetailModal } from "@/components/modals/detail-modal";
import { Dropdown } from "@/components/shared/dropdown";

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
  courseId,
  onSkillsChanged,
}: Omit<Props, "onDirty"> & {
  form: QuestionFormState;
  courseId?: string;
  onSkillsChanged?: () => Promise<unknown>;
}) {
  const prefix = useId();
  const [skillName, setSkillName] = useState("");
  const [skillBusy, setSkillBusy] = useState(false);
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
  async function createCourseSkill(close?: () => void) {
    const name = skillName.trim();
    if (!courseId || !name || skillBusy) return;
    setSkillBusy(true);
    try {
      await quizSkillsApi.create(courseId, { name, description: "" });
      setSkillName("");
      await onSkillsChanged?.();
      close?.();
      toast.success("Đã thêm kỹ năng vào khóa học.");
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "Không thêm được kỹ năng.",
      );
    } finally {
      setSkillBusy(false);
    }
  }
  return (
    <form
      className={`editor-form chapter-quiz-question-form${variant === "workspace" ? " quiz-question-compose" : ""}`}
      onSubmit={submit}
      noValidate={variant === "workspace"}
    >
      <fieldset disabled={disabled}>
        <legend>{initial ? "Sửa câu hỏi" : "Thêm câu hỏi"}</legend>
        <div className="quiz-question-prompt">
          <div className="quiz-question-prompt-heading">
            <label htmlFor={`${prefix}-prompt`}>Nội dung câu hỏi</label>
            <div className="quiz-question-type">
              <Dropdown
                id={`${prefix}-type`}
                value={type}
                ariaLabel="Loại câu hỏi"
                options={[
                  { value: "SINGLE_CHOICE", label: "Một đáp án đúng" },
                  { value: "MULTIPLE_CHOICE", label: "Nhiều đáp án đúng" },
                ]}
                onChange={(value) => form.changeType(value as typeof type)}
              />
            </div>
          </div>
          <textarea
            id={`${prefix}-prompt`}
            required
            maxLength={variant === "course" ? 10000 : undefined}
            rows={variant === "workspace" ? 1 : 3}
            value={prompt}
            placeholder="Nhập nội dung câu hỏi"
            onChange={(event) => form.update({ prompt: event.target.value })}
          />
        </div>
        <fieldset className="chapter-quiz-choices">
          <legend>Đáp án</legend>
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
                rows={variant === "workspace" ? 1 : 3}
                value={choice.text}
                required
                maxLength={variant === "course" ? 2000 : undefined}
                placeholder={`Lựa chọn ${String.fromCharCode(65 + index)}`}
                onChange={(event) =>
                  form.changeChoice(choice.id, event.target.value)
                }
              />
              <button
                type="button"
                disabled={choices.length <= 2}
                aria-label={`Xóa lựa chọn ${index + 1}`}
                title={`Xóa lựa chọn ${index + 1}`}
                onClick={() => {
                  form.removeChoice(choice.id);
                }}
              >
                <Trash2 size={16} aria-hidden="true" />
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
          placeholder="Ví dụ: 1"
          onChange={(event) =>
            form.update({ points: event.target.valueAsNumber })
          }
        />
        <fieldset className="chapter-quiz-skill-list">
          <legend>
            <span>
              {variant === "workspace"
                ? "Kỹ năng / chủ đề (không bắt buộc)"
                : "Kỹ năng được đánh giá"}
            </span>
            {variant === "workspace" && courseId && (
              <DetailModal
                title="Tạo kỹ năng cho khóa học"
                subtitle="Kỹ năng sẽ xuất hiện trong danh sách để gắn vào câu hỏi."
                trigger="+ Thêm kỹ năng"
                triggerClassName="quiz-skill-add"
              >
                {(close) => (
                  <div className="quiz-skill-modal-fields">
                    <label htmlFor={`${prefix}-new-skill`}>Tên kỹ năng</label>
                    <input
                      id={`${prefix}-new-skill`}
                      value={skillName}
                      maxLength={200}
                      placeholder="Ví dụ: Phân tích bố cục"
                      disabled={disabled || skillBusy}
                      onChange={(event) => setSkillName(event.target.value)}
                    />
                    <button
                      type="button"
                      className="course-action"
                      disabled={disabled || skillBusy || !skillName.trim()}
                      onClick={() => void createCourseSkill(close)}
                    >
                      {skillBusy ? "Đang thêm…" : "Tạo kỹ năng"}
                    </button>
                  </div>
                )}
              </DetailModal>
            )}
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
