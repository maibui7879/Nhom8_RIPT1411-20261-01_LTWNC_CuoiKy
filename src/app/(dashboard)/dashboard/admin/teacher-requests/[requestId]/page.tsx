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
      setError("Vui lòng nhập lý do từ chối hồ sơ để phản hồi cho học viên.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await adminUsersApi.reviewRoleRequest(request.id, {
        decision,
        reviewNote: reviewNote.trim() || undefined,
      });
      router.push(paths.teacherRequests);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Xử lý phê duyệt hồ sơ thất bại.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#0284c7]" />
      </div>
    );
  }

  if (!request) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Link
          href={paths.teacherRequests}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284c7] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại danh sách yêu cầu</span>
        </Link>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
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
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284c7] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại danh sách yêu cầu Giảng viên</span>
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Thẩm định hồ sơ Giảng viên
          </h1>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            request.status === "PENDING"
              ? "bg-amber-50 text-amber-700"
              : request.status === "APPROVED"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-rose-50 text-rose-700"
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
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Thông tin ứng viên
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl bg-[#f8fafc] p-3.5">
            <User className="h-4 w-4 shrink-0 text-[#0284c7]" />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Họ và tên</p>
              <p className="truncate text-sm font-bold text-slate-900">
                {request.user?.displayName ?? "Học viên"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-[#f8fafc] p-3.5">
            <Mail className="h-4 w-4 shrink-0 text-[#0284c7]" />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Email liên hệ</p>
              <p className="truncate text-sm font-medium text-slate-800">
                {request.user?.email ?? "—"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-[#f8fafc] p-3.5">
            <Clock className="h-4 w-4 shrink-0 text-[#0284c7]" />
            <div>
              <p className="text-[11px] text-slate-400">Thời gian nộp</p>
              <p className="text-sm font-medium text-slate-800">
                {formatDateTimeVi(request.createdAt)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Khối 2: Chi tiết chuyên môn & Lý do ứng tuyển thiết kế theo từng khối */}
      <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Giới thiệu bản thân, chuyên môn và lý do ứng tuyển
          </h2>
          <span className="rounded-full bg-[#eef2ff] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0284c7]">
            Phiên bản #{request.version}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-4">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#0284c7]">
              <Layers className="h-4 w-4" />
              <span>Lĩnh vực chuyên môn</span>
            </div>
            <p className="mt-2 text-sm font-bold text-slate-900">
              {parsed.specialty || "Chưa phân loại cụ thể"}
            </p>
          </div>

          <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
              <Briefcase className="h-4 w-4" />
              <span>Kinh nghiệm thực tế</span>
            </div>
            <p className="mt-2 text-sm font-bold text-slate-900">
              {parsed.experience || "Chưa khai báo"}
            </p>
          </div>

          <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              <Link2 className="h-4 w-4" />
              <span>Hồ sơ năng lực</span>
            </div>
            {parsed.portfolioUrl ? (
              <a
                href={parsed.portfolioUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-[#0284c7] hover:underline"
              >
                <span className="truncate">{parsed.portfolioUrl}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
            ) : (
              <p className="mt-2 text-sm text-slate-500">Không đính kèm</p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-[#f8fafc] p-5">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <FileText className="h-4 w-4 text-[#0284c7]" />
            <span>Nội dung giới thiệu bản thân và lý do giảng dạy</span>
          </div>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-800">
            {parsed.bioAndReason}
          </p>
        </div>
      </div>

      {/* Khối 3: Quyết định thẩm định */}
      <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#0284c7]" />
          <h2 className="text-base font-bold text-slate-900">
            Quyết định thẩm định của quản trị viên
          </h2>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reviewNote"
            className="block text-xs font-semibold text-slate-700"
          >
            Nhận xét / Ghi chú phản hồi cho ứng viên (bắt buộc nếu từ chối)
          </label>
          <textarea
            id="reviewNote"
            rows={3}
            value={reviewNote}
            disabled={request.status !== "PENDING" || submitting}
            onChange={(e) => setReviewNote(e.target.value)}
            placeholder="Nhập nhận xét về năng lực chuyên môn hoặc lý do từ chối hồ sơ..."
            className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 p-3.5 text-sm text-slate-900 outline-none focus:border-[#38bdf8] focus:bg-white disabled:cursor-not-allowed disabled:bg-slate-100"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
            >
              <XCircle className="h-4 w-4" />
              <span>Từ chối hồ sơ</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDecision("APPROVED")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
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
          <p className="text-xs text-slate-500">
            Hồ sơ đã được xử lý lúc {formatDateTimeVi(request.reviewedAt)}.
          </p>
        )}
      </div>
    </div>
  );
}
