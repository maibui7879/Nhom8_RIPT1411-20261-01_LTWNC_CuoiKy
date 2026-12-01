"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Hourglass,
  Loader2,
  RefreshCw,
  Search,
  UserPlus,
  XCircle,
} from "lucide-react";
import { adminUsersApi } from "@/features/users/api";
import type {
  AdminRoleRequestData,
  RoleRequestStatus,
} from "@/features/users/types";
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

export default function TeacherRequestsPage() {
  const [allRequests, setAllRequests] = useState<AdminRoleRequestData[]>([]);
  const [statusFilter, setStatusFilter] = useState<RoleRequestStatus | "ALL">(
    "ALL",
  );
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminUsersApi.listRoleRequests();
      setAllRequests(res.data ?? []);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Không thể tải danh sách yêu cầu Giảng viên.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminUsersApi.listRoleRequests();
        if (!active) return;
        setAllRequests(res.data ?? []);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Không thể tải danh sách yêu cầu Giảng viên.",
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);
  const counts = useMemo(() => {
    return {
      all: allRequests.length,
      pending: allRequests.filter((r) => r.status === "PENDING").length,
      approved: allRequests.filter((r) => r.status === "APPROVED").length,
      rejected: allRequests.filter((r) => r.status === "REJECTED").length,
    };
  }, [allRequests]);

  const filteredRequests = useMemo(() => {
    return allRequests.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        item.user?.displayName.toLowerCase().includes(q) ||
        item.user?.email.toLowerCase().includes(q) ||
        item.reason.toLowerCase().includes(q)
      );
    });
  }, [allRequests, statusFilter, search]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0284c7]">
            QUẢN TRỊ HỆ THỐNG / PHÊ DUYỆT HỒ SƠ
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            Quản lý yêu cầu Giảng viên (Teacher Requests)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Xét duyệt, kiểm định hồ sơ năng lực và phân quyền tự động cho học
            viên đăng ký trở thành Giảng viên trên Lumina LMS.
          </p>
        </div>

        <Link
          href={paths.adminUsers}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0f4c5c] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#16697a]"
        >
          <UserPlus className="h-4 w-4" />
          <span>+ Cấp quyền Teacher trực tiếp</span>
        </Link>
      </div>

      {/* 4 KPI Cards (Ảnh 4) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Yêu cầu đang chờ duyệt
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Hourglass className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">
              {String(counts.pending).padStart(2, "0")}
            </span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
              Cần xử lý
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Đã phê duyệt
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">
              {String(counts.approved).padStart(2, "0")}
            </span>
            <span className="text-xs text-slate-500">giảng viên</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Yêu cầu từ chối
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <XCircle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">
              {String(counts.rejected).padStart(2, "0")}
            </span>
            <span className="text-xs text-slate-500">hồ sơ</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Tổng hồ sơ tiếp nhận
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-[#0284c7]">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">
              {String(counts.all).padStart(2, "0")}
            </span>
            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-[#0284c7]">
              SLA &lt; 24h
            </span>
          </div>
        </div>
      </div>

      {/* Filter & Search Box */}
      <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[260px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kiếm theo tên ứng viên, email hoặc chuyên môn..."
              className="w-full rounded-xl border border-slate-200 bg-[#f8fafc] py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#38bdf8] focus:bg-white"
            />
          </div>

          <button
            type="button"
            onClick={() => void loadRequests()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Tải lại</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs">
          {(
            [
              { key: "ALL", label: "Tất cả", count: counts.all },
              {
                key: "PENDING",
                label: "Chờ duyệt (Pending)",
                count: counts.pending,
              },
              {
                key: "APPROVED",
                label: "Đã duyệt (Approved)",
                count: counts.approved,
              },
              {
                key: "REJECTED",
                label: "Đã từ chối (Rejected)",
                count: counts.rejected,
              },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-semibold transition ${
                  active
                    ? "bg-[#0284c7] text-white"
                    : "bg-[#f8fafc] text-slate-600 hover:bg-slate-100"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[11px] ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Candidates Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-[#f8fafc] text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Ứng viên (Candidate)</th>
                <th className="px-5 py-3.5">Nội dung năng lực / Lý do</th>
                <th className="px-5 py-3.5">Ngày gửi</th>
                <th className="px-5 py-3.5">Trạng thái</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#0284c7]" />
                  </td>
                </tr>
              ) : filteredRequests.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-sm text-slate-500"
                  >
                    Không có hồ sơ đăng ký Giảng viên nào trong mục này.
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-xs font-bold text-[#0369a1]">
                          {(req.user?.displayName || req.user?.email || "UV")
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">
                            {req.user?.displayName ?? "Ứng viên"}
                          </p>
                          <p className="text-xs text-slate-500">
                            {req.user?.email ?? req.userId}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="max-w-md px-5 py-4">
                      <p className="line-clamp-2 text-xs leading-relaxed text-slate-700">
                        {req.reason}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                      {formatDateTimeVi(req.createdAt)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          req.status === "PENDING"
                            ? "bg-amber-50 text-amber-700"
                            : req.status === "APPROVED"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {req.status === "PENDING"
                          ? "Pending"
                          : req.status === "APPROVED"
                            ? "Approved"
                            : "Rejected"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <Link
                        href={paths.teacherRequestDetail(req.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#e0f2fe] px-3.5 py-2 text-xs font-semibold text-[#0369a1] transition hover:bg-[#bae6fd]"
                      >
                        <span>
                          {req.status === "PENDING" ? "Xét duyệt" : "Chi tiết"}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
