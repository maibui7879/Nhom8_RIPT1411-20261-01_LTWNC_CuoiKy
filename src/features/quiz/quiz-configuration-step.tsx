"use client";

import { Controller, useWatch, type UseFormReturn } from "react-hook-form";
import type { ReactNode } from "react";
import "./quiz-management.css";
import { QuizStepper } from "./quiz-stepper";
import { minutesToSeconds, secondsToMinutes } from "./quiz-duration.utils";
import { Dropdown } from "@/components/shared/dropdown";
import type {
  QuizConfigurationValues,
  SelectedQuizLocation,
} from "./quiz-configuration";

type Props = {
  location: SelectedQuizLocation;
  form: UseFormReturn<QuizConfigurationValues>;
  pending: boolean;
  createdQuizId: string | null;
  creationUncertain: boolean;
  error: string | null;
  onBack: () => void;
  onCreate: (values: QuizConfigurationValues) => Promise<unknown>;
  variant?: "standalone" | "course" | "edit";
  submitLabel?: string;
  disabled?: boolean;
  onDirty?: () => void;
  status?: ReactNode;
  actions?: ReactNode;
  contentTypeSwitcher?: ReactNode;
  embedded?: boolean;
};

export function QuizConfigurationStep({
  location,
  form,
  pending,
  createdQuizId,
  creationUncertain,
  error,
  onBack,
  onCreate,
  variant = "standalone",
  disabled = false,
  onDirty,
  status,
  actions,
  contentTypeSwitcher,
  submitLabel,
  embedded = false,
}: Props) {
  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = form;
  const quizType = useWatch({ control, name: "quizType" });
  const locked = disabled || pending || !!createdQuizId || creationUncertain;
  const fieldError = (name: keyof QuizConfigurationValues) =>
    errors[name] ? (
      <span
        id={`quiz-config-${name}-error`}
        className="quiz-form-error"
        role="alert"
      >
        {errors[name]?.message}
      </span>
    ) : null;
  const fieldAccessibility = (name: keyof QuizConfigurationValues) => ({
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `quiz-config-${name}-error` : undefined,
  });

  return (
    <section
      className={
        embedded
          ? "quiz-config-embedded"
          : variant === "course"
            ? "course-quiz-panel"
            : "quiz-create-panel"
      }
      aria-labelledby="quiz-config-title"
    >
      {!embedded && (
        <h2 id="quiz-config-title">
          {variant !== "standalone" ? "Cấu hình Quiz" : "Tạo quiz"}
        </h2>
      )}
      {variant === "standalone" && <QuizStepper step={2} />}
      <form
        className={
          variant === "course"
            ? "editor-form course-quiz-configuration"
            : "quiz-location-form"
        }
        onSubmit={handleSubmit(onCreate)}
        onChange={onDirty}
        noValidate
        aria-busy={pending}
      >
        {variant === "standalone" && <h3>Bước 2: Cấu hình Quiz</h3>}
        {embedded && <h2 id="quiz-config-title">Thông tin bài kiểm tra</h2>}
        <fieldset className="quiz-configuration-fields" disabled={locked}>
          <label className="quiz-field">
            Tiêu đề Quiz
            <input
              type="text"
              maxLength={200}
              {...register("title")}
              {...fieldAccessibility("title")}
            />
            {fieldError("title")}
          </label>
          {!embedded && contentTypeSwitcher}
      {!embedded && variant === "standalone" && (
            <div
              className="quiz-configuration-location"
              aria-label="Vị trí Quiz đã chọn"
            >
              <p>
                {location.courseTitle} · {location.chapterTitle} ·{" "}
                {location.lessonTitle ?? "Cuối chương"}
              </p>
              {location.revisionId && (
                <p>
                  {variant !== "standalone"
                    ? "Đang sử dụng bản sửa giáo trình hiện tại."
                    : "Đang sử dụng bản sửa giáo trình đã chọn ở bước 1."}
                </p>
              )}
            </div>
          )}
          <div className="quiz-fields">
            <label className="quiz-field">
              Loại Quiz
              <Controller
                name="quizType"
                control={control}
                render={({ field }) => (
                  <Dropdown
                    name={field.name}
                    value={field.value}
                    ariaLabel="Loại Quiz"
                    options={[
                      { value: "GRADED", label: "Có chấm điểm" },
                      { value: "PRACTICE", label: "Luyện tập" },
                    ]}
                    onChange={(value) => {
                      field.onChange(value);
                      if (value === "PRACTICE")
                        setValue("requiredForCompletion", false, {
                          shouldDirty: true,
                          shouldValidate: true,
                        });
                    }}
                  />
                )}
              />
            </label>
            <label className="quiz-field">
              Thời lượng (phút)
              <Controller
                name="durationSeconds"
                control={control}
                render={({ field }) => (
                  <input
                    {...field}
                    type="number"
                    min={secondsToMinutes(1)}
                    step="any"
                    value={
                      Number.isFinite(field.value)
                        ? secondsToMinutes(field.value)
                        : ""
                    }
                    onChange={(event) =>
                      field.onChange(
                        minutesToSeconds(event.target.valueAsNumber),
                      )
                    }
                    {...fieldAccessibility("durationSeconds")}
                  />
                )}
              />
              {fieldError("durationSeconds")}
            </label>
            <label className="quiz-field">
              Điểm đạt (%)
              <input
                type="number"
                min={0}
                max={100}
                step="any"
                {...register("passingScorePercent", { valueAsNumber: true })}
                {...fieldAccessibility("passingScorePercent")}
              />
              {fieldError("passingScorePercent")}
            </label>
            <label className="quiz-field">
              Số lần làm tối đa
              <input
                type="number"
                min={1}
                step={1}
                {...register("maxAttempts", { valueAsNumber: true })}
                {...fieldAccessibility("maxAttempts")}
              />
              {fieldError("maxAttempts")}
            </label>
          </div>
          <label className="quiz-field">
            Xem lại đáp án và lời giải
            <Controller
              name="reviewPolicy"
              control={control}
              render={({ field }) => (
                <Dropdown
                  name={field.name}
                  value={field.value}
                  ariaLabel="Xem lại đáp án và lời giải"
                  options={[
                    {
                      value: "AFTER_SUBMISSION",
                      label: "Sau khi nộp bài",
                    },
                    { value: "NEVER", label: "Không cho xem lại" },
                  ]}
                  onChange={field.onChange}
                />
              )}
            />
          </label>
          <div className="quiz-configuration-checks">
            {embedded && <h3>Tùy chọn làm bài</h3>}
            <label>
              <input
                type="checkbox"
                {...register("requiredForCompletion")}
                disabled={locked || quizType === "PRACTICE"}
                {...fieldAccessibility("requiredForCompletion")}
              />
              Bắt buộc để hoàn thành khóa học
            </label>
            {quizType === "PRACTICE" && (
              <p>Quiz luyện tập không bắt buộc để hoàn thành khóa học.</p>
            )}
            {fieldError("requiredForCompletion")}
            <label>
              <input type="checkbox" {...register("shuffleQuestions")} />
              Trộn thứ tự câu hỏi
            </label>
            <label>
              <input type="checkbox" {...register("shuffleChoices")} />
              Trộn thứ tự lựa chọn
            </label>
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="quiz-form-error">
            {error}
          </p>
        )}
        {status}
        {variant === "standalone" && createdQuizId && (
          <p role="status">Đã tạo Quiz. Cấu hình và vị trí đã được lưu.</p>
        )}
        <div className="quiz-form-actions">
          {actions}
          <button
            type="button"
            className="instructor-secondary-action"
            disabled={pending}
            onClick={onBack}
          >
            Quay lại
          </button>
          <button type="submit" className="course-action" disabled={locked}>
            {pending
              ? "Đang xử lý…"
              : (submitLabel ??
                (createdQuizId ? "Đã tạo Quiz" : "Tạo Quiz"))}
          </button>
        </div>
      </form>
    </section>
  );
}
