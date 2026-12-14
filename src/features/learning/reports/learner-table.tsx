"use client";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import { useAlertModal } from "@/components/modals/alert-modal";
import { toast } from "@/components/shared/toast";
import { learningService } from "@/services/learning.service";
import { learningStatusLabels } from "../shared/learning-display";
import {
  reportNumber,
  reportPercent,
  reportError,
  shortId,
} from "./reports.utils";
import { reportSignal, reportsApi } from "./reports.api";
import { ReportError, ReportLoading } from "./report-states";
import dynamic from "next/dynamic";

const LearnerDetail = dynamic(
  () => import("./learner-detail").then((module) => module.LearnerDetail),
  { loading: () => <ReportLoading label="Đang mở chi tiết học viên…" /> },
);

export function LearnerTable({
  viewerId,
  courseId,
  courseTitle,
  expectedCount,
}: {
  viewerId: string;
  courseId: string;
  courseTitle: string;
  expectedCount?: number;
}) {
  const { confirm } = useAlertModal();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<{ id: string; name: string } | null>(
    null,
  );
  const [exporting, setExporting] = useState<{
    loaded: number;
    total: number;
  } | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const exportAbort = useRef<AbortController | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      exportAbort.current?.abort();
    };
  }, []);
  const learners = useQuery({
    queryKey: ["learning-reports", viewerId, courseId, "learners", page],
    queryFn: ({ signal }) =>
      learningService.getInstructorLearners(
        courseId,
        { page, limit: 20 },
        reportSignal(signal),
      ),
  });
  // Only legacy responses omit displayName. Null means no public name is available.
  const ids =
    learners.data?.items
      .filter((row) => row.displayName === undefined)
      .map((row) => row.userId) ?? [];
  const client = useQueryClient();
  const profileKey = ["learning-reports", viewerId, courseId, "profiles", ids];
  const profiles = useQuery({
    queryKey: profileKey,
    queryFn: async ({ signal }) => {
      type Profiles = Awaited<ReturnType<typeof reportsApi.profiles>>;
      const keyFor = (id: string) => [
        "learning-reports",
        viewerId,
        courseId,
        "profile",
        id,
      ];
      const fresh: Profiles = {};
      const missing = ids.filter((id) => {
        const cached = client.getQueryState<Profiles[string]>(keyFor(id));
        if (!cached?.data || Date.now() - cached.dataUpdatedAt >= 30_000)
          return true;
        fresh[id] = cached.data;
        return false;
      });
      if (!missing.length) return fresh;
      const loaded = await reportsApi.profiles(missing, signal, (profile) => {
        if (signal.aborted) return;
        client.setQueryData<Profiles>(profileKey, (previous) => ({
          ...previous,
          ...fresh,
          [profile.id]: profile,
        }));
      });
      signal.throwIfAborted();
      for (const profile of Object.values(loaded))
        client.setQueryData(keyFor(profile.id), profile);
      return { ...fresh, ...loaded };
    },
    enabled: ids.length > 0,
  });

  async function download(includeGrades = false) {
    if (exportAbort.current) return;
    const controller = new AbortController();
    exportAbort.current = controller;
    setExportError(null);
    setExportMessage(null);
    setExporting({ loaded: 0, total: learners.data?.total ?? 0 });
    try {
      const { exportLearnerProgress } = await import("./reports-export");
      const count = await exportLearnerProgress(
        courseId,
        courseTitle,
        controller.signal,
        (loaded, total) => {
          if (mounted.current) setExporting({ loaded, total });
        },
        includeGrades,
      );
      if (mounted.current) {
        const message = `Đã xuất ${includeGrades ? "bảng điểm" : "tiến độ"} của ${reportNumber(count)} học viên.`;
        setExportMessage(message);
        toast.success(message);
      }
    } catch (error) {
      if (mounted.current && !controller.signal.aborted) {
        const message =
          error instanceof ApiClientError
            ? reportError(error)
            : error instanceof Error
              ? error.message
              : "Chưa xuất được file CSV.";
        setExportError(message);
        toast.error(message);
      }
    } finally {
      exportAbort.current = null;
      if (mounted.current) setExporting(null);
    }
  }
  async function confirmDownload() {
    if (exportAbort.current) return;
    const approved = await confirm({
      title: "Xuất báo cáo học viên?",
      message: `Tải CSV tiến độ toàn khóa của ${reportNumber(learners.data?.total ?? 0)} học viên trong ${courseTitle}. Khoảng ngày của biểu đồ không áp dụng cho file này.`,
      confirmLabel: "Xuất CSV",
    });
    if (approved && mounted.current) await download();
  }
  return (
    <section
      className="learning-reports-panel learning-reports-learner-panel"
      aria-labelledby="report-learners-title"
    >
      <div className="learning-reports-section-heading">
        <h3 id="report-learners-title">Tiến độ học viên</h3>
        <div className="learning-reports-export">
          <button
            type="button"
            onClick={() => void confirmDownload()}
            disabled={!!exporting || !learners.data?.total}
          >
            <Download size={15} aria-hidden="true" />
            {exporting
              ? `Đang xuất ${reportNumber(exporting.loaded)}/${reportNumber(exporting.total)}…`
              : "Xuất CSV toàn bộ"}
          </button>
          <button
            type="button"
            disabled={!!exporting || !learners.data?.total}
            onClick={() => void download(true)}
          >
            <Download size={15} aria-hidden="true" /> Xuất bảng điểm CSV
          </button>
          {exporting && (
            <button type="button" onClick={() => exportAbort.current?.abort()}>
              Hủy xuất
            </button>
          )}
        </div>
      </div>
      <p className="learning-reports-note">
        Tiến độ theo bài bắt buộc, tính toàn khóa. CSV gồm tất cả các trang và
        nhận diện học viên bằng mã; không áp dụng bộ lọc ngày của biểu đồ.
      </p>
      {exportMessage && <p role="status">{exportMessage}</p>}
      {exportError && (
        <p className="learning-reports-error" role="alert">
          {exportError}
        </p>
      )}
      {learners.isPending ? (
        <div
          className="learning-reports-learner-placeholder"
          style={{ minHeight: Math.min(expectedCount ?? 6, 6) * 72 + 100 }}
        >
          <ReportLoading label="Đang tải tiến độ học viên…" />
        </div>
      ) : learners.isError ? (
        <ReportError
          error={learners.error}
          retry={() => void learners.refetch()}
        />
      ) : !learners.data.items.length ? (
        <p className="learning-reports-empty-inline">
          {page === 1
            ? "Chưa có học viên trong báo cáo khóa này."
            : "Trang này không còn học viên."}
          {page > 1 && (
            <button type="button" onClick={() => setPage(1)}>
              Về trang đầu
            </button>
          )}
        </p>
      ) : (
        <>
          <p className="learning-reports-note">
            Hiển thị {(page - 1) * learners.data.limit + 1}–
            {Math.min(page * learners.data.limit, learners.data.total)} /{" "}
            {reportNumber(learners.data.total)} học viên
          </p>
          {profiles.isError && (
            <p className="learning-reports-note">
              Chưa tải được hồ sơ hiển thị; vẫn có thể xem tiến độ theo mã học
              viên.
            </p>
          )}
          <div className="responsive-data-container">
            <div className="responsive-data-scroll responsive-data-bounded">
              <table
                role="table"
                className="responsive-data-table learning-reports-learners"
              >
                <caption className="sr-only">
                  Danh sách tiến độ học viên toàn khóa
                </caption>
                <thead role="rowgroup">
                  <tr role="row">
                    <th>Học viên</th>
                    <th>Tiến độ theo bài</th>
                    <th>Trạng thái khóa</th>
                    <th>Phiên bản</th>
                    <th>
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {learners.data.items.map(
                    ({ userId, progress, displayName }) => {
                      const name =
                        (displayName === undefined
                          ? profiles.data?.[userId]?.displayName
                          : displayName) || `Học viên ${shortId(userId)}`;
                      return (
                        <tr role="row" key={userId}>
                          <th
                            role="rowheader"
                            scope="row"
                            className="responsive-data-full"
                          >
                            <span>{name}</span>
                          </th>
                          <td role="cell" className="responsive-data-full">
                            <span
                              aria-hidden="true"
                              className="responsive-data-label"
                            >
                              Tiến độ theo bài
                            </span>
                            <div className="learning-reports-progress-label">
                              <span>
                                {progress.completedRequiredLessons}/
                                {progress.totalRequiredLessons} bài
                              </span>
                              <strong>
                                {reportPercent(progress.lessonProgressPercent)}
                              </strong>
                            </div>
                            <progress
                              value={progress.lessonProgressPercent}
                              max={100}
                              aria-label={`Tiến độ ${name}`}
                            />
                          </td>
                          <td role="cell">
                            <span
                              aria-hidden="true"
                              className="responsive-data-label"
                            >
                              Trạng thái khóa
                            </span>
                            <span
                              className="learning-reports-status"
                              data-status={progress.status}
                            >
                              {learningStatusLabels[progress.status]}
                            </span>
                          </td>
                          <td role="cell">
                            <span
                              aria-hidden="true"
                              className="responsive-data-label"
                            >
                              Phiên bản
                            </span>
                            v{progress.contentVersion}
                          </td>
                          <td role="cell" className="responsive-data-actions">
                            <button
                              type="button"
                              className="learning-reports-text-button"
                              onClick={() => setSelected({ id: userId, name })}
                              aria-label={`Xem chi tiết ${name}`}
                            >
                              Xem chi tiết
                            </button>
                          </td>
                        </tr>
                      );
                    },
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <nav
            className="learning-reports-pager"
            aria-label="Phân trang tiến độ học viên"
          >
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Trước
            </button>
            <span>
              Trang {page}/
              {Math.max(
                1,
                Math.ceil(learners.data.total / learners.data.limit),
              )}
            </span>
            <button
              type="button"
              disabled={page * learners.data.limit >= learners.data.total}
              onClick={() => setPage(page + 1)}
            >
              Sau
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </nav>
        </>
      )}
      {selected && (
        <LearnerDetail
          key={`${courseId}:${selected.id}`}
          viewerId={viewerId}
          courseId={courseId}
          userId={selected.id}
          name={selected.name}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}
