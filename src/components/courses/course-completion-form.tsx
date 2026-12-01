"use client";
import { LoadingSpinner } from "@/components/shared/loading-spinner";

import { useEffect, useState } from "react";
import { coursesApi } from "@/features/courses/api";
import { Dropdown } from "@/components/shared/dropdown";
import type {
  ChapterOutline,
  CourseCompletionPolicy,
  RequiredAssessment,
  UpdateCompletionPolicyRequest,
} from "@/lib/contracts/course";

type QuizOption = {
  quizId: string;
  assessmentVersion: number;
  title: string;
  passingScorePercent?: number;
};

function AssessmentFields({
  id,
  title,
  options,
  value,
  onChange,
}: {
  id?: string;
  title: string;
  options: QuizOption[];
  value: RequiredAssessment[];
  onChange: (value: RequiredAssessment[]) => void;
}) {
  // Keep stale references visible: never silently discard saved requirements.
  const all = [
    ...options,
    ...value
      .filter(
        (ref) =>
          !options.some(
            (option) =>
              option.quizId === ref.quizId &&
              option.assessmentVersion === ref.assessmentVersion,
          ),
      )
      .map((ref) => ({
        ...ref,
        title: `Quiz ${ref.quizId} · phiên bản ${ref.assessmentVersion} (không còn trong giáo trình)`,
      })),
  ];
  return (
    <fieldset
      id={id}
      className="completion-assessments"
      tabIndex={id ? -1 : undefined}
    >
      <legend>{title}</legend>
      {all.length === 0 ? (
        <p className="editor-field-help">
          Chưa có quiz được gắn trong giáo trình.
        </p>
      ) : (
        all.map((option) => {
          const selected = value.find(
            (ref) =>
              ref.quizId === option.quizId &&
              ref.assessmentVersion === option.assessmentVersion,
          );
          return (
            <div
              className="completion-assessment"
              key={`${option.quizId}:${option.assessmentVersion}`}
            >
              <label className="editor-checkbox">
                <input
                  type="checkbox"
                  checked={!!selected}
                  onChange={(event) =>
                    onChange(
                      event.target.checked
                        ? [
                            ...value.filter(
                              (ref) => ref.quizId !== option.quizId,
                            ),
                            {
                              quizId: option.quizId,
                              assessmentVersion: option.assessmentVersion,
                              passingScorePercent:
                                option.passingScorePercent ?? 80,
                            },
                          ]
                        : value.filter((ref) => ref !== selected),
                    )
                  }
                />
                {option.title}
              </label>
              {selected && (
                <label className="completion-score">
                  Điểm đạt (%)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    required
                    value={selected.passingScorePercent}
                    onChange={(event) =>
                      onChange(
                        value.map((ref) =>
                          ref === selected
                            ? {
                                ...ref,
                                passingScorePercent: event.target.valueAsNumber,
                              }
                            : ref,
                        ),
                      )
                    }
                  />
                </label>
              )}
            </div>
          );
        })
      )}
    </fieldset>
  );
}

export function CourseCompletionForm({
  initialChapterId,
  courseId,
  version,
  chapters,
  disabled,
  onDirty,
  onSave,
}: {
  initialChapterId?: string;
  courseId: string;
  version: number;
  chapters: ChapterOutline[];
  disabled: boolean;
  onDirty: () => void;
  onSave: (body: UpdateCompletionPolicyRequest) => Promise<boolean>;
}) {
  const [policy, setPolicy] = useState<CourseCompletionPolicy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const loaded = policy !== null && !error;
  useEffect(() => {
    if (!initialChapterId || !loaded) return;
    const section = document.getElementById(
      `completion-chapter-${initialChapterId}`,
    );
    section?.scrollIntoView({ block: "center" });
    section?.focus({ preventScroll: true });
  }, [initialChapterId, loaded]);
  useEffect(() => {
    let cancelled = false;
    coursesApi
      .getCompletionPolicy(courseId)
      .then(({ data }) => {
        if (!cancelled) {
          setPolicy(data);
          setError(null);
        }
      })
      .catch((cause) => {
        if (!cancelled)
          setError(
            cause instanceof Error
              ? cause.message
              : "Không tải được điều kiện hoàn thành.",
          );
      });
    return () => {
      cancelled = true;
    };
  }, [courseId, version, retry]);
  if (error)
    return (
      <div className="editor-error" role="alert">
        <p>{error}</p>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setRetry(retry + 1);
          }}
        >
          Thử lại
        </button>
      </div>
    );
  if (!policy) return <LoadingSpinner label="Đang tải điều kiện hoàn thành…" />;
  function update(patch: Partial<CourseCompletionPolicy>) {
    setPolicy((current) => (current ? { ...current, ...patch } : current));
    onDirty();
  }
  function chapterQuizzes(chapter: ChapterOutline): QuizOption[] {
    const options: QuizOption[] = chapter.lessons.flatMap((lesson) =>
      lesson.items
        .filter((item) => item.type === "QUIZ")
        .map((item) => {
          if (item.type !== "QUIZ") throw new Error("Invalid quiz item");
          return {
            quizId: item.quizId,
            assessmentVersion: item.assessmentVersion,
            title: `${lesson.title} / ${item.title}`,
          };
        }),
    );
    if (chapter.endSectionQuiz)
      options.push({
        ...chapter.endSectionQuiz,
        title: `${chapter.title} / Quiz tổng kết chương`,
      });
    return options.filter(
      (option, index) =>
        options.findIndex(
          (entry) =>
            entry.quizId === option.quizId &&
            entry.assessmentVersion === option.assessmentVersion,
        ) === index,
    );
  }
  const allQuizzes = chapters
    .flatMap(chapterQuizzes)
    .filter(
      (option, index, list) =>
        list.findIndex(
          (entry) =>
            entry.quizId === option.quizId &&
            entry.assessmentVersion === option.assessmentVersion,
        ) === index,
    );
  const requiredCount = chapters
    .flatMap((chapter) => chapter.lessons.flatMap((lesson) => lesson.items))
    .filter((item) => item.required).length;
  return (
    <form
      className="editor-form completion-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (disabled) return;
        await onSave({
          expectedVersion: version,
          sequence: policy.sequence,
          certificateEnabled: policy.certificateEnabled,
          requiredAssessments: policy.requiredAssessments,
          chapterPolicies: policy.chapterPolicies,
        });
      }}
    >
      <h2>Điều kiện hoàn thành & chứng chỉ</h2>
      <fieldset disabled={disabled}>
        <div className="completion-sequence">
          <label htmlFor="completion-sequence">Thứ tự học</label>
          <Dropdown
            id="completion-sequence"
            ariaLabel="Thứ tự học"
            disabled={disabled}
            value={policy.sequence}
            options={
              [
                { value: "FREE", label: "Học tự do" },
                { value: "SEQUENTIAL", label: "Học tuần tự" },
              ] as const
            }
            onChange={(sequence) => update({ sequence })}
          />
        </div>
        <label className="editor-checkbox">
          <input
            type="checkbox"
            checked={policy.certificateEnabled}
            onChange={(event) =>
              update({ certificateEnabled: event.target.checked })
            }
          />
          Cho phép cấp chứng chỉ khi hoàn thành khóa học
        </label>
        <p className="editor-field-help">
          {requiredCount} nội dung bắt buộc. Thay đổi tại ô “Nội dung bắt buộc”
          của từng learning item. Chứng chỉ chỉ được cấp khi học viên đáp ứng đủ
          policy của phiên bản đã đăng ký.
        </p>
        <AssessmentFields
          title="Quiz bắt buộc để hoàn thành khóa học"
          options={allQuizzes}
          value={policy.requiredAssessments}
          onChange={(requiredAssessments) => update({ requiredAssessments })}
        />
        {chapters.map((chapter, index) => {
          const existing = policy.chapterPolicies.find(
            (entry) => entry.chapterId === chapter.id,
          );
          return (
            <AssessmentFields
              key={chapter.id}
              id={`completion-chapter-${chapter.id}`}
              title={`Chương ${index + 1}: ${chapter.title} — quiz bắt buộc`}
              options={chapterQuizzes(chapter)}
              value={existing?.requiredAssessments ?? []}
              onChange={(requiredAssessments) =>
                update({
                  chapterPolicies: [
                    ...policy.chapterPolicies.filter(
                      (entry) => entry.chapterId !== chapter.id,
                    ),
                    {
                      chapterId: chapter.id,
                      requiredItemIds: [],
                      requiredAssessments,
                    },
                  ],
                })
              }
            />
          );
        })}
      </fieldset>
      <button type="submit" className="course-action" disabled={disabled}>
        Lưu điều kiện hoàn thành
      </button>
    </form>
  );
}
