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
import { toast } from "@/components/shared/toast";
import { usePagination } from "@/hooks/use-pagination";

function formatDateTimeVi(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function TeacherRequestsClient({
  initial,
}: {
  initial: AdminRoleRequestData[] | null;
}) {
  const [allRequests, setAllRequests] = useState(initial ?? []);
  const [statusFilter, setStatusFilter] = useState<RoleRequestStatus | "ALL">(
    "ALL",
  );
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(initial === null);
  const [error, setError] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminUsersApi.listRoleRequests();
      setAllRequests(res.data ?? []);
      toast.info("Đã làm mới danh sách hồ sơ.");
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Không thể tải danh sách yêu cầu Giảng viên.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initial !== null) return;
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
  }, [initial]);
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
  const pagination = usePagination(filteredRequests, 10);

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold  text-[#00738c]">
            QUẢN TRỊ HỆ THỐNG / PHÊ DUYỆT HỒ SƠ
          </p>
          <h1 className="mt-1 text-3xl font-semibold  text-[#192b3c]">
            Quản lý yêu cầu Giảng viên
          </h1>
          <p className="mt-1 text-sm text-[#637381]">
            Xét duyệt, kiểm định hồ sơ năng lực và phân quyền tự động cho học
            viên đăng ký trở thành Giảng viên trên Lumina LMS.
          </p>
        </div>

        <Link
          href={paths.adminUsers}
          prefetch={false}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0f4c5c] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#16697a]"
        >
          <UserPlus className="h-4 w-4" />
          <span>+ Cấp quyền Teacher trực tiếp</span>
        </Link>
      </div>

      {/* 4 KPI Cards (Ảnh 4) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#e7edf1] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#637381]">
              Yêu cầu đang chờ duyệt
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f4f7f9] text-amber-600">
              <Hourglass className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-semibold text-[#192b3c]">
              {String(counts.pending).padStart(2, "0")}
            </span>
            <span className="rounded-full bg-[#f4f7f9] px-2 py-0.5 text-[11px] font-semibold text-[#425563]">
              Cần xử lý
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#e7edf1] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#637381]">
              Đã phê duyệt
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e2f5f1] text-[#1b5a4d]">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-semibold text-[#192b3c]">
              {String(counts.approved).padStart(2, "0")}
            </span>
            <span className="text-xs text-[#637381]">giảng viên</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#e7edf1] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#637381]">
              Yêu cầu từ chối
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-[#a02236]">
              <XCircle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-semibold text-[#192b3c]">
              {String(counts.rejected).padStart(2, "0")}
            </span>
            <span className="text-xs text-[#637381]">hồ sơ</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#e7edf1] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#637381]">
              Tổng hồ sơ tiếp nhận
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-[#00738c]">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-semibold text-[#192b3c]">
              {String(counts.all).padStart(2, "0")}
            </span>
            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-[#00738c]">
              SLA &lt; 24h
            </span>
          </div>
        </div>
      </div>

      {/* Filter & Search Box */}
      <div className="space-y-4 rounded-2xl border border-[#e7edf1] bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-0 flex-1 basis-full sm:basis-60">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                pagination.reset();
              }}
              placeholder="Tìm kiếm theo tên ứng viên, email hoặc chuyên môn..."
              className="w-full rounded-xl border border-[#e7edf1] bg-[#f8fbfc] py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#00738c] focus:bg-white"
            />
          </div>

          <button
            type="button"
            onClick={() => void loadRequests()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e7edf1] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#425563] hover:bg-slate-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            <span>Tải lại</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs">
          {(
            [
              { key: "ALL", label: "Tất cả", count: counts.all },
              {
                key: "PENDING",
                label: "Chờ duyệt",
                count: counts.pending,
              },
              {
                key: "APPROVED",
                label: "Đã duyệt",
                count: counts.approved,
              },
              {
                key: "REJECTED",
                label: "Đã từ chối",
                count: counts.rejected,
              },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.key);
                  pagination.reset();
                }}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-semibold transition ${
                  active
                    ? "bg-[#00738c] text-white"
                    : "bg-[#f8fbfc] text-[#637381] hover:bg-slate-100"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[11px] ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-200 text-[#425563]"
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
        <div className="rounded-xl border border-[#f2c6cc] bg-[#fdf2f4] px-4 py-3 text-sm text-[#a02236]">
          {error}
        </div>
      )}

      {/* Candidates Table */}
      <div className="responsive-data-container overflow-hidden rounded-2xl border border-[#e7edf1] bg-white shadow-xs">
        <div className="responsive-data-scroll">
          <table
            role="table"
            aria-label="Danh sách yêu cầu giảng viên"
            className="responsive-data-table w-full text-left text-sm"
          >
            <thead
              role="rowgroup"
              className="border-b border-[#e7edf1] bg-[#f8fbfc] text-[11px] font-semibold  text-[#637381]"
            >
              <tr role="row">
                <th className="px-5 py-3.5">Ứng viên </th>
                <th className="px-5 py-3.5">Nội dung năng lực / Lý do</th>
                <th className="px-5 py-3.5">Ngày gửi</th>
                <th className="px-5 py-3.5">Trạng thái</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="divide-y divide-slate-100">
              {loading ? (
                <tr role="row">
                  <td role="cell" colSpan={5} className="py-12 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#00738c]" />
                  </td>
                </tr>
              ) : filteredRequests.length === 0 ? (
                <tr role="row">
                  <td
                    role="cell"
                    colSpan={5}
                    className="py-12 text-center text-sm text-[#637381]"
                  >
                    Không có hồ sơ đăng ký Giảng viên nào trong mục này.
                  </td>
                </tr>
              ) : (
                pagination.pageItems.map((req) => (
                  <tr role="row" key={req.id} className="hover:bg-slate-50/70">
                    <td role="cell" className="responsive-data-full px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e1f4f7] text-xs font-semibold text-[#00657d]">
                          {(req.user?.displayName || req.user?.email || "UV")
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0 [overflow-wrap:anywhere]">
                          <p className="font-semibold text-[#192b3c]">
                            {req.user?.displayName ?? "Ứng viên"}
                          </p>
                          <p className="text-xs text-[#637381]">
                            {req.user?.email ?? req.userId}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td
                      role="cell"
                      className="responsive-data-full max-w-md px-5 py-4"
                    >
                      <span
                        aria-hidden="true"
                        className="responsive-data-label"
                      >
                        Lý do đăng ký
                      </span>
                      <p className="line-clamp-2 text-xs leading-relaxed text-[#425563]">
                        {req.reason}
                      </p>
                    </td>

                    <td
                      role="cell"
                      className="whitespace-nowrap px-5 py-4 text-xs text-[#637381]"
                    >
                      <span
                        aria-hidden="true"
                        className="responsive-data-label"
                      >
                        Ngày gửi
                      </span>
                      {formatDateTimeVi(req.createdAt)}
                    </td>

                    <td role="cell" className="whitespace-nowrap px-5 py-4">
                      <span
                        aria-hidden="true"
                        className="responsive-data-label"
                      >
                        Trạng thái
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          req.status === "PENDING"
                            ? "bg-[#f4f7f9] text-[#425563]"
                            : req.status === "APPROVED"
                              ? "bg-[#e2f5f1] text-[#1b5a4d]"
                              : "bg-rose-50 text-[#a02236]"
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

                    <td
                      role="cell"
                      className="responsive-data-actions whitespace-nowrap px-5 py-4 text-right"
                    >
                      <Link
                        href={paths.teacherRequestDetail(req.id)}
                        prefetch={false}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#e1f4f7] px-3.5 py-2 text-xs font-semibold text-[#00657d] transition hover:bg-[#bae6fd]"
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
      {!loading && !error && filteredRequests.length > 0 && (
        <nav
          className="flex flex-wrap items-center justify-between gap-3"
          aria-label="Phân trang yêu cầu giảng viên"
        >
          <span className="text-sm text-[#637381]">
            Trang {pagination.page} / {pagination.pageCount} ·{" "}
            {filteredRequests.length} hồ sơ
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={pagination.previousPage}
              disabled={pagination.page <= 1}
              className="rounded-lg border border-[#e7edf1] px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              Trang trước
            </button>
            <button
              type="button"
              onClick={pagination.nextPage}
              disabled={pagination.page >= pagination.pageCount}
              className="rounded-lg border border-[#e7edf1] px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              Trang sau
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
