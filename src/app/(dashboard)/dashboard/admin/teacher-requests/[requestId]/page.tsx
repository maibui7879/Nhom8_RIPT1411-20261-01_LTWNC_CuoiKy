"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Layers,
  Link2,
  Loader2,
  Mail,
  ShieldCheck,
  User,
  XCircle,
} from "lucide-react";
import { adminUsersApi } from "@/features/users/api";
import { parseTeacherApplication } from "@/features/users/parse-teacher-application";
import type { AdminRoleRequestData } from "@/features/users/types";
import { ApiClientError } from "@/lib/api-client";
import { paths } from "@/route/paths";
import { useAlertModal } from "@/components/modals/alert-modal";
import { toast } from "@/components/shared/toast";

function formatDateTimeVi(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function TeacherRequestDetailPage() {
  const params = useParams<{ requestId: string }>();
  const router = useRouter();
  const requestId = params.requestId;

  const [request, setRequest] = useState<AdminRoleRequestData | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewNote, setReviewNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { confirm } = useAlertModal();

  const fetchDetail = useCallback(async () => {
    const res = await adminUsersApi.listRoleRequests();
    const found = (res.data ?? []).find((item) => item.id === requestId);
    if (!found) {
      setError("Không tìm thấy hồ sơ đăng ký Giảng viên này.");
    } else {
      setRequest(found);
      setReviewNote(found.reviewNote ?? "");
    }
  }, [requestId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await fetchDetail();
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Không thể tải chi tiết hồ sơ.",
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchDetail]);

  const handleDecision = async (decision: "APPROVED" | "REJECTED") => {
    if (!request) return;
    if (decision === "REJECTED" && !reviewNote.trim()) {
      const msg = "Vui lòng nhập lý do từ chối hồ sơ để phản hồi cho học viên.";
      setError(msg);
      toast.error(msg);
      return;
    }

    const applicantName = request.user?.displayName ?? "ứng viên này";
    const accepted = await confirm(
      decision === "APPROVED"
        ? {
            title: "Phê duyệt lên Giảng viên?",
            message: `Tài khoản của ${applicantName} sẽ được cấp quyền Giảng viên ngay sau khi xác nhận.`,
            confirmLabel: "Phê duyệt",
            cancelLabel: "Hủy",
            variant: "success",
          }
        : {
            title: "Từ chối hồ sơ đăng ký?",
            message: `Hồ sơ của ${applicantName} sẽ bị từ chối kèm ghi chú phản hồi của bạn.`,
            confirmLabel: "Từ chối",
            cancelLabel: "Hủy",
            variant: "danger",
          },
    );
    if (!accepted) return;

    setSubmitting(true);
    setError(null);
    try {
      await adminUsersApi.reviewRoleRequest(request.id, {
        decision,
        reviewNote: reviewNote.trim() || undefined,
      });
      toast.success(
        decision === "APPROVED"
          ? `Đã phê duyệt ${applicantName} trở thành Giảng viên.`
          : `Đã từ chối hồ sơ của ${applicantName}.`,
      );
      router.push(paths.teacherRequests);
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Xử lý phê duyệt hồ sơ thất bại.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#00738c]" />
      </div>
    );
  }

  if (!request) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Link
          href={paths.teacherRequests}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00738c] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại danh sách yêu cầu</span>
        </Link>
        <div className="rounded-2xl border border-[#f2c6cc] bg-[#fdf2f4] p-6 text-sm text-[#a02236]">
          {error ?? "Không tìm thấy hồ sơ."}
        </div>
      </div>
    );
  }

  const parsed = parseTeacherApplication(request.reason);

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href={paths.teacherRequests}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00738c] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại danh sách phê duyệt</span>
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-[#192b3c]">
            Chi tiết hồ sơ đăng ký Giảng viên
          </h1>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            request.status === "PENDING"
              ? "bg-[#f4f7f9] text-[#425563]"
              : request.status === "APPROVED"
                ? "bg-[#e2f5f1] text-[#1b5a4d]"
                : "bg-rose-50 text-[#a02236]"
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {request.status === "PENDING"
            ? "Đang chờ duyệt"
            : request.status === "APPROVED"
              ? "Đã phê duyệt"
              : "Đã từ chối"}
        </span>
      </div>

      {/* Khối 1: Thông tin ứng viên */}
      <div className="rounded-2xl border border-[#e7edf1] bg-white p-6 shadow-xs">
        <h2 className="text-xs font-semibold text-slate-400">
          Thông tin ứng viên
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl bg-[#f8fbfc] p-3.5">
            <User className="h-4 w-4 shrink-0 text-[#00738c]" />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Họ và tên</p>
              <p className="truncate text-sm font-semibold text-[#192b3c]">
                {request.user?.displayName ?? "Học viên"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-[#f8fbfc] p-3.5">
            <Mail className="h-4 w-4 shrink-0 text-[#00738c]" />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Email liên hệ</p>
              <p className="truncate text-sm font-medium text-[#192b3c]">
                {request.user?.email ?? "—"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-[#f8fbfc] p-3.5">
            <Clock className="h-4 w-4 shrink-0 text-[#00738c]" />
            <div>
              <p className="text-[11px] text-slate-400">Thời gian nộp</p>
              <p className="text-sm font-medium text-[#192b3c]">
                {formatDateTimeVi(request.createdAt)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Khối 2: Chi tiết chuyên môn & Lý do ứng tuyển thiết kế theo từng khối */}
      <div className="space-y-5 rounded-2xl border border-[#e7edf1] bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <h2 className="text-xs font-semibold text-[#637381]">
            Giới thiệu bản thân, chuyên môn và lý do ứng tuyển
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-[#e7edf1] bg-[#f8fbfc] p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#637381]">
              <Layers className="h-4 w-4 text-[#00738c]" />
              <span>Lĩnh vực chuyên môn</span>
            </div>
            <p className="mt-2 text-sm font-semibold text-[#192b3c]">
              {parsed.specialty || "Chưa phân loại cụ thể"}
            </p>
          </div>

          <div className="rounded-lg border border-[#e7edf1] bg-[#f8fbfc] p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#637381]">
              <Briefcase className="h-4 w-4 text-[#00738c]" />
              <span>Kinh nghiệm thực tế</span>
            </div>
            <p className="mt-2 text-sm font-semibold text-[#192b3c]">
              {parsed.experience || "Chưa khai báo"}
            </p>
          </div>

          <div className="rounded-lg border border-[#e7edf1] bg-[#f8fbfc] p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#637381]">
              <Link2 className="h-4 w-4 text-[#00738c]" />
              <span>Hồ sơ năng lực</span>
            </div>
            {parsed.portfolioUrl ? (
              <a
                href={parsed.portfolioUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#006b84] hover:underline"
              >
                <span className="truncate">{parsed.portfolioUrl}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
            ) : (
              <p className="mt-2 text-sm text-[#637381]">Không đính kèm</p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#e7edf1] bg-[#f8fbfc] p-5">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#637381]">
            <FileText className="h-4 w-4 text-[#00738c]" />
            <span>Nội dung giới thiệu bản thân và lý do giảng dạy</span>
          </div>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#192b3c]">
            {parsed.bioAndReason}
          </p>
        </div>
      </div>

      {/* Khối 3: Quyết định thẩm định */}
      <div className="space-y-4 rounded-2xl border border-[#e7edf1] bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#00738c]" />
          <h2 className="text-base font-semibold text-[#192b3c]">
            Quyết định thẩm định của quản trị viên
          </h2>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reviewNote"
            className="block text-xs font-semibold text-[#425563]"
          >
            Ghi chú phản hồi (bắt buộc nếu từ chối)
          </label>
          <textarea
            id="reviewNote"
            rows={3}
            value={reviewNote}
            disabled={request.status !== "PENDING" || submitting}
            onChange={(e) => setReviewNote(e.target.value)}
            placeholder="Nhập ghi chú hoặc lý do từ chối"
            className="w-full rounded-xl border border-[#e7edf1] bg-[#f4f7f9]/60 p-3.5 text-sm text-[#192b3c] outline-none focus:border-[#00738c] focus:bg-white disabled:cursor-not-allowed disabled:bg-slate-100"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[#f2c6cc] bg-[#fdf2f4] px-4 py-3 text-xs font-medium text-[#a02236]"
          >
            {error}
          </div>
        )}

        {request.status === "PENDING" ? (
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDecision("REJECTED")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5c2c7] bg-white px-4 py-2 text-sm font-medium text-[#a02236] transition hover:bg-[#fdf2f4] disabled:opacity-60"
            >
              <XCircle className="h-4 w-4" />
              <span>Từ chối hồ sơ</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDecision("APPROVED")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00738c] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#005f74] disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>Phê duyệt lên Giảng viên</span>
            </button>
          </div>
        ) : (
          <p className="text-xs text-[#637381]">
            Hồ sơ đã được xử lý lúc {formatDateTimeVi(request.reviewedAt)}.
          </p>
        )}
      </div>
    </div>
  );
}
