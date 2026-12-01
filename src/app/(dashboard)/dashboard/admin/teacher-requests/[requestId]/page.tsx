"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { adminUsersApi } from "@/features/users/api";
import type { AdminRoleRequestData } from "@/features/users/types";
import { ApiClientError } from "@/lib/api-client";
import { paths } from "@/route/paths";

function formatDateTimeVi(iso: string): string {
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
  const [reviewNote, setReviewNote] = useState("");
  const [loading, setLoading] = useState(true);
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
          : "Không thể cập nhật kết quả xét duyệt.",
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
      <div className="mx-auto max-w-3xl space-y-4">
        <Link
          href={paths.teacherRequests}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284c7]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quay lại danh sách yêu cầu</span>
        </Link>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error ?? "Không tìm thấy hồ sơ."}
        </div>
      </div>
    );
  }

  const isPending = request.status === "PENDING";
  const shortCode = `REQ-${request.id.slice(0, 8).toUpperCase()}`;

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link
              href={paths.teacherRequests}
              className="inline-flex items-center gap-1 font-semibold text-[#0284c7] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Teacher Requests</span>
            </Link>
            <span>/</span>
            <span className="font-mono">{shortCode}</span>
            <span>/</span>
            <span className="font-semibold text-slate-800">
              Chi tiết hồ sơ ({request.user?.displayName ?? "Ứng viên"})
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Đơn xét duyệt Giảng viên mới
            </h1>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                isPending
                  ? "bg-amber-50 text-amber-700"
                  : request.status === "APPROVED"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
              }`}
            >
              • {request.status}
            </span>
          </div>
        </div>

        {isPending && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleDecision("REJECTED")}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
              <span>Từ chối hồ sơ</span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleDecision("APPROVED")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#7cc4e4] px-5 py-2.5 text-xs font-semibold text-slate-900 shadow-xs hover:bg-[#5eb5dc] disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Phê duyệt tài khoản</span>
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Candidate Card (2 cols) */}
        <div className="space-y-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#38bdf8] to-[#0284c7] text-xl font-bold text-white">
                {(request.user?.displayName || request.user?.email || "UV")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-slate-900">
                    {request.user?.displayName ?? "Ứng viên"}
                  </h2>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                    {request.user?.role ?? "STUDENT"}
                  </span>
                </div>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Mail className="h-3.5 w-3.5" />
                  <span>{request.user?.email ?? request.userId}</span>
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#f8fafc] px-4 py-3 text-right">
              <p className="text-[10px] font-bold uppercase text-slate-400">
                THỜI ĐIỂM NỘP ĐƠN
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">
                {formatDateTimeVi(request.createdAt)}
              </p>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              GIỚI THIỆU BẢN THÂN, CHUYÊN MÔN &amp; LÝ DO ỨNG TUYỂN
            </h3>
            <div className="rounded-xl border border-sky-100 bg-[#f0f9ff]/60 p-5 text-sm leading-relaxed text-slate-800 whitespace-pre-line">
              {request.reason}
            </div>
          </div>
        </div>

        {/* Right Audit & Action Column (1 col) */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Hồ sơ thẩm định (Audit)
              </h3>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                Hợp lệ
              </span>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-start gap-2.5 rounded-xl bg-[#f8fafc] p-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0284c7]" />
                <div>
                  <p className="font-semibold text-slate-900">
                    Xác thực danh tính tài khoản
                  </p>
                  <p className="text-slate-500">
                    Trạng thái: {request.user?.status ?? "ACTIVE"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl bg-[#f8fafc] p-3">
                <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0284c7]" />
                <div>
                  <p className="font-semibold text-slate-900">
                    Vai trò mục tiêu
                  </p>
                  <p className="text-slate-500">
                    Nâng cấp lên Giảng viên (INSTRUCTOR)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Thao tác người quản trị */}
          <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900">
              Thao tác người quản trị
            </h3>
            <p className="text-xs leading-relaxed text-slate-500">
              Mọi quyết định phê duyệt hoặc từ chối đều được ghi lại trong
              System Audit Trail và cập nhật vai trò người dùng tự động.
            </p>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Ghi chú phản hồi ứng viên
              </label>
              <textarea
                rows={3}
                disabled={!isPending || submitting}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Nhập nhận xét hoặc lý do từ chối (tùy chọn)..."
                className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] p-3 text-xs outline-none focus:border-[#38bdf8] focus:bg-white disabled:opacity-60"
              />
            </div>

            {isPending ? (
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleDecision("APPROVED")}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7cc4e4] px-4 py-3 text-xs font-bold text-slate-900 shadow-xs transition hover:bg-[#5eb5dc] disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  <span>Phê duyệt trở thành Giảng viên</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleDecision("REJECTED")}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                >
                  <XCircle className="h-4 w-4" />
                  <span>Từ chối yêu cầu này</span>
                </button>
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                Hồ sơ đã được xử lý lúc{" "}
                <strong>
                  {request.reviewedAt
                    ? formatDateTimeVi(request.reviewedAt)
                    : "N/A"}
                </strong>
                .
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
