import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { learningService } from "@/services/learning.service";
import type { CertificateData } from "@/lib/contracts/learning";
import { useAlertModal } from "@/components/modals/alert-modal";
import { toast } from "@/components/shared/toast";
import { readEnrollments } from "./certificates-data";
import { CertificateError, CertificateLoading } from "./certificate-states";
import {
  certificateError,
  certificateSignal,
  createCertificateKey,
} from "./certificates.utils";

export function IssueCertificate({
  viewerId,
  initialCourseId,
  onIssued,
}: {
  viewerId: string;
  initialCourseId?: string;
  onIssued: (certificate: CertificateData) => void;
}) {
  const { confirm } = useAlertModal();
  const [confirming, setConfirming] = useState(false);
  const [open, setOpen] = useState(!!initialCourseId);
  const [selectedId, setSelectedId] = useState(initialCourseId ?? "");
  const keys = useRef(new Map<string, string>());
  const submitting = useRef(false);
  const enrollments = useQuery({
    queryKey: ["learning-certificates", viewerId, "enrollments"],
    queryFn: ({ signal }) => readEnrollments(viewerId, signal),
    enabled: open,
  });
  const current = selectedId
    ? enrollments.data?.find((row) => row.course.id === selectedId)
    : enrollments.data?.[0];
  const enrollment = current?.enrollment;
  const progress = useQuery({
    queryKey: [
      "learning-certificates",
      viewerId,
      "progress",
      enrollment?.enrollmentId,
      enrollment?.contentVersion,
      enrollment?.enrolledAt,
    ],
    queryFn: ({ signal }) =>
      learningService.getCourseProgress(
        current!.course.id,
        certificateSignal(signal),
      ),
    enabled: open && !!current,
  });
  const matching =
    !!current &&
    !!progress.data &&
    progress.data.userId === viewerId &&
    progress.data.courseId === current.course.id &&
    progress.data.enrollmentId === enrollment!.enrollmentId &&
    progress.data.contentVersion === enrollment!.contentVersion;
  const scope =
    matching && progress.data?.status === "COMPLETED"
      ? `${viewerId}:${current!.course.id}:${enrollment!.contentVersion}:${enrollment!.enrolledAt}`
      : "";
  const latestScope = useRef("");
  useEffect(() => {
    latestScope.current = scope;
    return () => {
      latestScope.current = "";
    };
  }, [scope]);
  const issue = useMutation({
    mutationFn: async (input: {
      courseId: string;
      contentVersion: number;
      key: string;
    }) => {
      const result = await learningService.issueCertificate(
        input.courseId,
        input.key,
        AbortSignal.timeout(25_000),
      );
      if (
        result.userId !== viewerId ||
        result.courseId !== input.courseId ||
        result.contentVersion !== input.contentVersion
      )
        throw new Error("Invalid issuance response");
      return result;
    },
    retry: false,
    onSuccess: (certificate) => {
      toast.success("Chứng chỉ đã sẵn sàng để xem và tải PDF.");
      onIssued(certificate);
    },
    onError: (error) => toast.error(certificateError(error)),
    onSettled: () => {
      submitting.current = false;
    },
  });
  async function submit() {
    if (
      issue.isPending ||
      submitting.current ||
      !current ||
      !matching ||
      progress.data?.status !== "COMPLETED"
    )
      return;
    submitting.current = true;
    setConfirming(true);
    let started = false;
    try {
      const approved = await confirm({
        title: "Yêu cầu cấp chứng chỉ?",
        message: `Gửi yêu cầu cho ${current.course.title}, phiên bản ${enrollment!.contentVersion}. Hệ thống sẽ kiểm tra điều kiện và trả chứng chỉ đã có nếu phiên bản này đã được cấp.`,
        confirmLabel: "Gửi yêu cầu",
      });
      if (!approved || latestScope.current !== scope) return;
      let key = keys.current.get(scope);
      if (!key) {
        key = createCertificateKey();
        keys.current.set(scope, key);
      }
      // Retrying an uncertain network result must replay the same intent/key.
      started = true;
      issue.mutate({
        courseId: current.course.id,
        contentVersion: enrollment!.contentVersion,
        key,
      });
    } finally {
      setConfirming(false);
      if (!started) submitting.current = false;
    }
  }
  return (
    <details
      className="certificates-issue certificates-panel"
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>Yêu cầu cấp chứng chỉ</summary>
      {open && (
        <div className="certificates-issue-body">
          {enrollments.isPending ? (
            <CertificateLoading>Đang tải khóa học của bạn…</CertificateLoading>
          ) : enrollments.isError ? (
            <CertificateError
              error={enrollments.error}
              retry={() => void enrollments.refetch()}
            />
          ) : !enrollments.data.length ? (
            <p>Bạn chưa có lượt nhập học hợp lệ để yêu cầu cấp chứng chỉ.</p>
          ) : (
            <>
              <label htmlFor="certificate-course">Khóa học đã nhập học</label>
              <select
                id="certificate-course"
                disabled={issue.isPending || confirming}
                value={current?.course.id ?? ""}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  issue.reset();
                }}
              >
                {!current && (
                  <option value="" disabled>
                    Chọn một khóa học của bạn
                  </option>
                )}
                {enrollments.data.map((row) => (
                  <option
                    key={row.enrollment.enrollmentId}
                    value={row.course.id}
                  >
                    {row.course.title} · v{row.enrollment.contentVersion}
                  </option>
                ))}
              </select>
              {!current && (
                <p>Khóa được chọn không có trong danh sách nhập học của bạn.</p>
              )}
              {current &&
                (progress.isPending ? (
                  <CertificateLoading>
                    Đang kiểm tra tiến độ khóa học…
                  </CertificateLoading>
                ) : progress.isError ? (
                  <CertificateError
                    error={progress.error}
                    retry={() => void progress.refetch()}
                  />
                ) : !matching ? (
                  <p role="alert">
                    Thông tin phiên bản chưa khớp. Vui lòng làm mới dữ liệu.
                  </p>
                ) : (
                  <p className="certificates-note">
                    {progress.data.status === "COMPLETED"
                      ? "Đã hoàn thành yêu cầu học tập. Khi gửi yêu cầu, hệ thống sẽ kiểm tra điều kiện cấp chứng chỉ của phiên bản này."
                      : "Bạn cần hoàn thành khóa học và đạt các yêu cầu bắt buộc trước khi nhận chứng chỉ."}
                  </p>
                ))}
              <button
                type="button"
                className="certificates-primary"
                disabled={
                  issue.isPending ||
                  confirming ||
                  !matching ||
                  progress.data?.status !== "COMPLETED"
                }
                onClick={() => void submit()}
              >
                {issue.isPending
                  ? "Đang gửi yêu cầu…"
                  : "Yêu cầu cấp chứng chỉ"}
              </button>
              {issue.isError && (
                <CertificateError error={issue.error} retry={submit} />
              )}
              {issue.isSuccess && (
                <p role="status">
                  Chứng chỉ đã sẵn sàng. Bạn có thể xem và tải bản PDF.
                </p>
              )}
            </>
          )}
        </div>
      )}
    </details>
  );
}
