"use client";

import { Controller, useWatch, type UseFormReturn } from "react-hook-form";
import type { ReactNode } from "react";
import "./quiz-management.css";
import { QuizStepper } from "./quiz-stepper";
import { minutesToSeconds, secondsToMinutes } from "./quiz-duration.utils";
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
      {!embedded && (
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
          <div className="quiz-fields">
            <label className="quiz-field">
              Loại Quiz
              <select
                {...register("quizType", {
                  onChange: (event) => {
                    if (event.target.value === "PRACTICE")
                      setValue("requiredForCompletion", false, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                  },
                })}
              >
                <option value="GRADED">Có chấm điểm</option>
                <option value="PRACTICE">Luyện tập</option>
              </select>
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
            <select {...register("reviewPolicy")}>
              <option value="AFTER_SUBMISSION">Sau khi nộp bài</option>
              <option value="NEVER">Không cho xem lại</option>
            </select>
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
          <p role="status">Đã tạo Quiz nháp. Cấu hình và vị trí đã được lưu.</p>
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
                (createdQuizId ? "Đã tạo Quiz nháp" : "Tạo Quiz nháp"))}
          </button>
        </div>
      </form>
    </section>
  );
}
