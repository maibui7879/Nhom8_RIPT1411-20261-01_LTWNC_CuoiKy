"use client";
import { LoadingSpinner } from "@/components/shared/loading-spinner";

import { useEffect, useState } from "react";
import { coursesApi } from "@/features/courses/api";
import { Dropdown } from "@/components/shared/dropdown";
import type {
  ChapterOutline,
  CourseCompletionPolicy,
  UpdateCompletionPolicyRequest,
} from "@/lib/contracts/course";

export function CourseCompletionForm({
  courseId,
  revisionId,
  version,
  chapters,
  disabled,
  onDirty,
  onSave,
}: {
  initialChapterId?: string;
  courseId: string;
  revisionId?: string;
  version: number;
  chapters: ChapterOutline[];
  disabled: boolean;
  onDirty: () => void;
  onSave: (body: UpdateCompletionPolicyRequest) => Promise<boolean>;
}) {
  const [policy, setPolicy] = useState<CourseCompletionPolicy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let cancelled = false;
    coursesApi
      .getCompletionPolicy(courseId, revisionId)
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
  }, [courseId, revisionId, version, retry]);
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
      </fieldset>
      <button type="submit" className="course-action" disabled={disabled}>
        Lưu điều kiện hoàn thành
      </button>
    </form>
  );
}
