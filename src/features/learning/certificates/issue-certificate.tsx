import { useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { learningService } from "@/services/learning.service";
import type { CertificateData } from "@/lib/contracts/learning";
import { readEnrollments } from "./certificates-data";
import { CertificateError, CertificateLoading } from "./certificate-states";
import { certificateSignal, createCertificateKey } from "./certificates.utils";

export function IssueCertificate({
  viewerId,
  initialCourseId,
  onIssued,
}: {
  viewerId: string;
  initialCourseId?: string;
  onIssued: (certificate: CertificateData) => void;
}) {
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
    onSuccess: (certificate) => onIssued(certificate),
    onSettled: () => {
      submitting.current = false;
    },
  });
  function submit() {
    if (
      issue.isPending ||
      submitting.current ||
      !current ||
      !matching ||
      progress.data?.status !== "COMPLETED"
    )
      return;
    const scope = `${viewerId}:${current.course.id}:${enrollment!.contentVersion}:${enrollment!.enrolledAt}`;
    let key = keys.current.get(scope);
    if (!key) {
      key = createCertificateKey();
      keys.current.set(scope, key);
    }
    // Retrying an uncertain network result must replay the same intent/key.
    submitting.current = true;
    issue.mutate({
      courseId: current.course.id,
      contentVersion: enrollment!.contentVersion,
      key,
    });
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
            <p>Bạn chưa có lượt ghi danh hợp lệ để yêu cầu cấp chứng chỉ.</p>
          ) : (
            <>
              <label htmlFor="certificate-course">Khóa học đã ghi danh</label>
              <select
                id="certificate-course"
                disabled={issue.isPending}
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
                <p>Khóa được chọn không có trong danh sách ghi danh của bạn.</p>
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
                  !matching ||
                  progress.data?.status !== "COMPLETED"
                }
                onClick={submit}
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
