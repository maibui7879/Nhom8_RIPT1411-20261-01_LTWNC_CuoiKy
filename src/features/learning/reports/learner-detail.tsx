"use client";
import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { learningService } from "@/services/learning.service";
import { learningStatusLabels } from "../shared/learning-display";
import { formatActivityDate } from "../dashboard/dashboard.utils";
import { reportSignal } from "./reports.api";
import { reportPercent } from "./reports.utils";
import { ReportError, ReportLoading } from "./report-states";

export function LearnerDetail({
  viewerId,
  courseId,
  userId,
  name,
  onClose,
}: {
  viewerId: string;
  courseId: string;
  userId: string;
  name: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const detail = useQuery({
    queryKey: ["learning-reports", viewerId, courseId, "learner", userId],
    queryFn: ({ signal }) =>
      learningService.getInstructorLearner(
        courseId,
        userId,
        reportSignal(signal),
      ),
  });
  useEffect(() => {
    const target = dialog.current;
    target?.showModal();
    return () => target?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="learning-reports-dialog"
      aria-labelledby="learning-learner-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header>
        <div>
          <h2 id="learning-learner-title">Tiến độ chi tiết học viên</h2>
          <p>{name}</p>
          <small>Mã học viên: {userId}</small>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng chi tiết học viên"
        >
          <X size={20} />
        </button>
      </header>
      {detail.isPending ? (
        <ReportLoading />
      ) : detail.isError ? (
        <ReportError error={detail.error} retry={() => void detail.refetch()} />
      ) : (
        <>
          <dl className="learning-reports-detail-stats">
            <div>
              <dt>Tiến độ bài học</dt>
              <dd>
                {detail.data.progress.completedRequiredLessons}/
                {detail.data.progress.totalRequiredLessons} bài ·{" "}
                {reportPercent(detail.data.progress.lessonProgressPercent)}
              </dd>
            </div>
            <div>
              <dt>Trạng thái khóa</dt>
              <dd>{learningStatusLabels[detail.data.progress.status]}</dd>
            </div>
            <div>
              <dt>Phiên bản nội dung</dt>
              <dd>v{detail.data.progress.contentVersion}</dd>
            </div>
            <div>
              <dt>Hoạt động gần nhất</dt>
              <dd>
                {detail.data.lastActivityAt
                  ? (formatActivityDate(detail.data.lastActivityAt) ?? "—")
                  : "Chưa có hoạt động"}
              </dd>
            </div>
          </dl>
          <h3>Các bài đã hoàn thành</h3>
          {detail.data.completedLessons.length ? (
            <ul className="learning-reports-completed-lessons">
              {detail.data.completedLessons.map((lesson) => (
                <li key={lesson.lessonId}>
                  <strong>{lesson.title}</strong>
                  <span>{formatActivityDate(lesson.completedAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="learning-reports-empty-inline">
              Chưa có bài học hoàn thành.
            </p>
          )}
        </>
      )}
    </dialog>
  );
}
