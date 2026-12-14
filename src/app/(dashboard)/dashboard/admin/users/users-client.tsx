"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  History,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCog,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useAlertModal } from "@/components/modals/alert-modal";
import { toast } from "@/components/shared/toast";
import { adminUsersApi, usersApi } from "@/features/users/api";
import type { UserAuditData, UserProfile } from "@/features/users/types";
import { ApiClientError } from "@/lib/api-client";
import type { AccountStatus } from "@/lib/contracts/auth";
import type { UserSummary } from "@/lib/contracts/identity";
import type { PageData, UserRole } from "@/lib/types";
import { roleLabels } from "@/route/dashboard";

const ROLES: UserRole[] = ["STUDENT", "INSTRUCTOR", "ADMIN"];
const MIN_REASON_LENGTH = 5;
const MAX_REASON_LENGTH = 300;

const STATUS_LABELS: Record<AccountStatus, string> = {
  ACTIVE: "Đang hoạt động",
  INACTIVE: "Tạm khóa",
};

function formatDateTimeVi(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("vi-VN");
}

export default function UsersClient({
  initial,
  viewerId,
  limit,
}: {
  initial: PageData<UserSummary> | null;
  viewerId: string;
  limit: number;
}) {
  const { user: currentUser, refreshSession } = useAuth();
  const { confirm } = useAlertModal();

  const [users, setUsers] = useState(initial?.items ?? []);
  const [total, setTotal] = useState(initial?.total ?? 0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [statusFilter, setStatusFilter] = useState<AccountStatus | "">("");
  const [loading, setLoading] = useState(!initial);
  const [request, setRequest] = useState<"search" | "load" | "refresh" | null>(
    initial ? null : "load",
  );
  // Modal đổi vai trò / trạng thái
  const [targetUser, setTargetUser] = useState<UserSummary | null>(null);
  const [targetProfile, setTargetProfile] = useState<UserProfile | null>(null);
  const [modalMode, setModalMode] = useState<"ROLE" | "STATUS">("ROLE");
  const [selectedRole, setSelectedRole] = useState<UserRole>("STUDENT");
  const [selectedStatus, setSelectedStatus] = useState<AccountStatus>("ACTIVE");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Hộp thoại lịch sử tác động
  const [auditUser, setAuditUser] = useState<UserSummary | null>(null);
  const [audits, setAudits] = useState<UserAuditData[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(
      async () => {
        setLoading(true);
        try {
          const { data } = await adminUsersApi.list(
            {
              page,
              limit,
              search: search.trim() || undefined,
              role: roleFilter || undefined,
              status: statusFilter || undefined,
            },
            signal,
          );
          if (signal.aborted) return;
          setUsers(data.items);
          setTotal(data.total);
          if (request === "refresh")
            toast.info("Đã làm mới danh sách người dùng.");
        } catch (err) {
          if (!signal.aborted)
            toast.error(
              err instanceof ApiClientError
                ? err.message
                : "Không thể tải danh sách người dùng.",
            );
        } finally {
          if (!signal.aborted) {
            setLoading(false);
            setRequest(null);
          }
        }
      },
      request === "search" ? 300 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [request, page, limit, search, roleFilter, statusFilter]);

  const openActionModal = async (
    user: UserSummary,
    mode: "ROLE" | "STATUS",
  ) => {
    setTargetUser(user);
    setModalMode(mode);
    setSelectedRole(user.role);
    setSelectedStatus(user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE");
    setReason("");
    setModalError(null);
    setTargetProfile(null);

    try {
      const profileRes =
        (currentUser?.id ?? viewerId) === user.id
          ? await usersApi.getProfile()
          : await usersApi.getPublicProfile(user.id);
      const data = profileRes.data as Partial<UserProfile>;
      setTargetProfile({
        ...user,
        emailVerified: data.emailVerified ?? true,
        firstName: data.firstName ?? null,
        lastName: data.lastName ?? null,
        phoneNumber: data.phoneNumber ?? null,
        dateOfBirth: data.dateOfBirth ?? null,
        gender: data.gender ?? null,
        githubUrl: data.githubUrl ?? null,
        linkedinUrl: data.linkedinUrl ?? null,
        security: data.security ?? {
          activeSessionsCount: 0,
          passwordChangedAt: null,
        },
        updatedAt: data.updatedAt ?? new Date().toISOString(),
        avatarUrl: data.avatarUrl ?? null,
        bio: data.bio ?? null,
        createdAt: data.createdAt ?? new Date().toISOString(),
        version: typeof data.version === "number" ? data.version : 1,
      });
    } catch {
      setTargetProfile({
        ...user,
        emailVerified: true,
        firstName: null,
        lastName: null,
        phoneNumber: null,
        dateOfBirth: null,
        gender: null,
        githubUrl: null,
        linkedinUrl: null,
        security: { activeSessionsCount: 0, passwordChangedAt: null },
        updatedAt: new Date().toISOString(),
        avatarUrl: null,
        bio: null,
        createdAt: new Date().toISOString(),
        version: 1,
      });
    }
  };

  const handleConfirmAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUser) return;

    if (modalMode === "ROLE" && selectedRole === targetUser.role) {
      setModalError("Vui lòng chọn vai trò mới khác với vai trò hiện tại.");
      return;
    }

    if (reason.trim().length < MIN_REASON_LENGTH) {
      setModalError(
        `Vui lòng nhập lý do thao tác tối thiểu ${MIN_REASON_LENGTH} ký tự.`,
      );
      return;
    }

    const isLocking = modalMode === "STATUS" && selectedStatus === "INACTIVE";
    const accepted = await confirm({
      title:
        modalMode === "ROLE"
          ? "Xác nhận đổi vai trò?"
          : isLocking
            ? "Tạm khóa tài khoản này?"
            : "Mở khóa tài khoản này?",
      message:
        modalMode === "ROLE"
          ? `Bạn có chắc chắn muốn đổi vai trò của ${targetUser.displayName} thành ${roleLabels[selectedRole]}?`
          : isLocking
            ? `Tài khoản ${targetUser.displayName} sẽ bị tạm khóa và không thể đăng nhập.`
            : `Tài khoản ${targetUser.displayName} sẽ được kích hoạt hoạt động trở lại.`,
      confirmLabel: "Xác nhận",
      cancelLabel: "Hủy",
      variant: isLocking ? "danger" : "warning",
    });
    if (!accepted) return;

    setSubmitting(true);
    setModalError(null);

    const submitWithVersion = async (ver: number) => {
      if (modalMode === "ROLE") {
        await adminUsersApi.updateRole(targetUser.id, {
          role: selectedRole,
          reason: reason.trim(),
          expectedVersion: ver,
        });
      } else {
        await adminUsersApi.updateStatus(targetUser.id, {
          status: selectedStatus,
          reason: reason.trim(),
          expectedVersion: ver,
        });
      }
    };

    try {
      let currentVer =
        targetProfile?.version ??
        (targetUser as UserSummary & { version?: number }).version ??
        1;

      for (let attempt = 0; attempt < 15; attempt++) {
        try {
          await submitWithVersion(currentVer);
          break;
        } catch (err) {
          if (err instanceof ApiClientError && err.status === 409) {
            const details = err.details as
              { currentVersion?: number; version?: number } | undefined;
            if (typeof details?.currentVersion === "number") {
              currentVer = details.currentVersion;
            } else if (typeof details?.version === "number") {
              currentVer = details.version;
            } else {
              currentVer += 1;
            }
            if (attempt === 14) throw err;
            continue;
          }
          throw err;
        }
      }

      if (modalMode === "ROLE") {
        if ((currentUser?.id ?? viewerId) === targetUser.id) {
          await refreshSession();
        }
        toast.success(
          `Đã cập nhật vai trò của ${targetUser.displayName} thành ${roleLabels[selectedRole]}.`,
        );
      } else {
        toast.success(
          `Đã cập nhật trạng thái tài khoản ${targetUser.displayName} thành "${STATUS_LABELS[selectedStatus]}".`,
        );
      }

      setTargetUser(null);
      setRequest("load");
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Thao tác thất bại. Vui lòng thử lại.";
      setModalError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const openAudits = async (user: UserSummary) => {
    setAuditUser(user);
    setAuditLoading(true);
    setAudits([]);
    try {
      const res = await adminUsersApi.listAudits(user.id, {
        page: 1,
        limit: 20,
      });
      const raw = res.data as unknown as
        | UserAuditData[]
        | { items?: UserAuditData[]; content?: UserAuditData[] };
      const list = Array.isArray(raw)
        ? raw
        : (raw?.items ?? raw?.content ?? []);
      setAudits(list);
    } catch (err) {
      setAudits([]);
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Không thể tải nhật ký tác động của tài khoản này.",
      );
    } finally {
      setAuditLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#00738c]">
            QUẢN TRỊ HỆ THỐNG / NGƯỜI DÙNG
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#192b3c]">
            Quản lý người dùng
          </h1>
          <p className="mt-1 text-sm text-[#637381]">
            Quản lý tài khoản, nâng cấp vai trò trực tiếp cho Học viên, Giảng
            viên, Quản trị viên và kiểm tra nhật ký tác động.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => setRequest("refresh")}
          className="inline-flex items-center gap-2 rounded-xl border border-[#e7edf1] bg-white px-4 py-2.5 text-xs font-semibold text-[#425563] shadow-2xs hover:bg-slate-50"
        >
          <RefreshCw
            className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"}
          />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Thanh tìm kiếm và lọc */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#e7edf1] bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
              setRequest("search");
            }}
            placeholder="Tìm kiếm theo tên hiển thị hoặc email..."
            className="w-full rounded-xl border border-[#e7edf1] bg-[#f8fbfc] py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#00738c] focus:bg-white"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => {
            setPage(1);
            setRequest("load");
            setRoleFilter(e.target.value as UserRole | "");
          }}
          className="rounded-xl border border-[#e7edf1] bg-[#f8fbfc] px-3.5 py-2.5 text-sm text-[#425563] outline-none"
        >
          <option value="">Tất cả vai trò</option>
          <option value="STUDENT">Học viên</option>
          <option value="INSTRUCTOR">Giảng viên</option>
          <option value="ADMIN">Quản trị viên</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setRequest("load");
            setStatusFilter(e.target.value as AccountStatus | "");
          }}
          className="rounded-xl border border-[#e7edf1] bg-[#f8fbfc] px-3.5 py-2.5 text-sm text-[#425563] outline-none"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang hoạt động</option>
          <option value="INACTIVE">Tạm khóa</option>
        </select>
      </div>

      {/* Bảng danh sách */}
      <div className="responsive-data-container overflow-hidden rounded-2xl border border-[#e7edf1] bg-white shadow-xs">
        <div className="responsive-data-scroll">
          <table
            role="table"
            aria-label="Danh sách người dùng"
            className="responsive-data-table w-full text-left text-sm"
          >
            <thead
              role="rowgroup"
              className="border-b border-[#e7edf1] bg-[#f8fbfc] text-[11px] font-semibold text-[#637381]"
            >
              <tr role="row">
                <th className="px-5 py-3.5">Người dùng</th>
                <th className="px-5 py-3.5">Vai trò hiện tại</th>
                <th className="px-5 py-3.5">Trạng thái</th>
                <th className="px-5 py-3.5 text-right">Thao tác quản trị</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="divide-y divide-slate-100">
              {loading ? (
                <tr role="row">
                  <td role="cell" colSpan={4} className="py-12 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#00738c]" />
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr role="row">
                  <td
                    role="cell"
                    colSpan={4}
                    className="py-12 text-center text-sm text-[#637381]"
                  >
                    Không tìm thấy người dùng nào phù hợp.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = (currentUser?.id ?? viewerId) === u.id;
                  return (
                    <tr role="row" key={u.id} className="hover:bg-slate-50/70">
                      <td
                        role="cell"
                        className="responsive-data-full px-5 py-4"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e1f4f7] text-xs font-semibold text-[#00657d]">
                            {(u.displayName || u.email)
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0 [overflow-wrap:anywhere]">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-[#192b3c]">
                                {u.displayName}
                              </span>
                              {isSelf && (
                                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#637381]">
                                  Bạn
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#637381]">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      <td role="cell" className="px-5 py-4">
                        <span
                          aria-hidden="true"
                          className="responsive-data-label"
                        >
                          Vai trò
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                            u.role === "ADMIN"
                              ? "bg-purple-50 text-purple-700"
                              : u.role === "INSTRUCTOR"
                                ? "bg-sky-50 text-sky-700"
                                : "bg-slate-100 text-[#425563]"
                          }`}
                        >
                          {roleLabels[u.role]}
                        </span>
                      </td>

                      <td role="cell" className="px-5 py-4">
                        <span
                          aria-hidden="true"
                          className="responsive-data-label"
                        >
                          Trạng thái
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            u.status === "ACTIVE"
                              ? "bg-[#e2f5f1] text-[#1b5a4d]"
                              : "bg-rose-50 text-[#a02236]"
                          }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {STATUS_LABELS[u.status]}
                        </span>
                      </td>

                      <td
                        role="cell"
                        className="responsive-data-actions px-5 py-4 text-right"
                      >
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => void openActionModal(u, "ROLE")}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#e1f4f7] px-3 py-1.5 text-xs font-semibold text-[#00657d] hover:bg-[#bae6fd]"
                          >
                            <UserCog className="h-3.5 w-3.5" />
                            <span>Đổi vai trò</span>
                          </button>

                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => void openActionModal(u, "STATUS")}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                u.status === "ACTIVE"
                                  ? "bg-rose-50 text-[#a02236] hover:bg-rose-100"
                                  : "bg-[#e2f5f1] text-[#1b5a4d] hover:bg-[#cdece5]"
                              }`}
                            >
                              {u.status === "ACTIVE" ? (
                                <>
                                  <ShieldAlert className="h-3.5 w-3.5" />
                                  <span>Khóa</span>
                                </>
                              ) : (
                                <>
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  <span>Mở khóa</span>
                                </>
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => void openAudits(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#e7edf1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#637381] hover:bg-slate-50"
                          >
                            <History className="h-3.5 w-3.5" />
                            <span>Lịch sử</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Phân trang */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3.5 text-xs text-[#637381]">
          <span>
            Tổng cộng <strong>{total}</strong> tài khoản
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                setRequest("load");
              }}
              className="rounded-lg border border-[#e7edf1] px-3 py-1.5 font-medium text-[#425563] disabled:opacity-40"
            >
              Trước
            </button>
            <span>
              Trang {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => {
                setPage((p) => Math.min(totalPages, p + 1));
                setRequest("load");
              }}
              className="rounded-lg border border-[#e7edf1] px-3 py-1.5 font-medium text-[#425563] disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        </div>
      </div>

      {/* Hộp thoại Đổi vai trò / Trạng thái */}
      {targetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#e7edf1] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-semibold text-[#192b3c]">
                {modalMode === "ROLE"
                  ? "Nâng cấp / Thay đổi vai trò"
                  : "Thay đổi trạng thái tài khoản"}
              </h3>
              <button
                type="button"
                onClick={() => setTargetUser(null)}
                className="text-slate-400 hover:text-[#637381]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmAction} className="mt-4 space-y-4">
              <div
                title="Thông tin tài khoản cố định, không thể chỉnh sửa"
                className="cursor-not-allowed select-none rounded-xl border border-[#e7edf1] bg-slate-100 p-3.5 text-xs text-[#637381]"
              >
                <p className="font-semibold text-[#425563]">
                  {targetUser.displayName}
                </p>
                <p className="text-[#637381]">{targetUser.email}</p>
              </div>

              {modalMode === "ROLE" ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#425563]">
                      Chọn vai trò mới
                    </label>
                    <span className="text-[11px] text-[#637381]">
                      Hiện tại:{" "}
                      <strong className="text-[#425563]">
                        {roleLabels[targetUser.role]}
                      </strong>
                    </span>
                  </div>
                  <select
                    value={selectedRole}
                    onChange={(e) =>
                      setSelectedRole(e.target.value as UserRole)
                    }
                    className="w-full rounded-xl border border-[#e7edf1] bg-[#f4f7f9]/60 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#00738c] focus:bg-white"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {roleLabels[r]}
                        {r === targetUser.role ? " — Hiện tại" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#425563]">
                    Trạng thái mới
                  </label>
                  <select
                    value={selectedStatus}
                    onChange={(e) =>
                      setSelectedStatus(e.target.value as AccountStatus)
                    }
                    className="w-full rounded-xl border border-[#e7edf1] bg-[#f4f7f9]/60 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#00738c] focus:bg-white"
                  >
                    <option value="ACTIVE">Đang hoạt động</option>
                    <option value="INACTIVE">Tạm khóa tài khoản</option>
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#425563]">
                  Lý do thao tác <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={MAX_REASON_LENGTH}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Ví dụ: Cấp quyền Giảng viên chính thức cho giảng viên bộ môn..."
                  className="w-full rounded-xl border border-[#e7edf1] bg-[#f4f7f9]/60 p-3 text-sm outline-none focus:border-[#00738c] focus:bg-white"
                />
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">
                    Tối thiểu {MIN_REASON_LENGTH} ký tự
                  </span>
                  <span
                    className={`font-medium ${
                      reason.trim().length >= MIN_REASON_LENGTH
                        ? "text-[#1b5a4d]"
                        : "text-slate-400"
                    }`}
                  >
                    {reason.length} / {MAX_REASON_LENGTH} ký tự
                  </span>
                </div>
              </div>

              {modalError && (
                <p className="rounded-lg bg-[#fdf2f4] px-3 py-2 text-xs font-medium text-[#a02236]">
                  {modalError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTargetUser(null)}
                  className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-[#425563]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={
                    submitting ||
                    (modalMode === "ROLE" && selectedRole === targetUser.role)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#00738c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#005f74] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  <span>Xác nhận lưu</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Hộp thoại Nhật ký tác động */}
      {auditUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-[#e7edf1] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-semibold text-[#192b3c]">
                  Nhật ký tác động
                </h3>
                <p className="text-xs text-[#637381]">
                  {auditUser.displayName} — {auditUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuditUser(null)}
                className="text-slate-400 hover:text-[#637381]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 max-h-80 space-y-3 overflow-y-auto">
              {auditLoading ? (
                <div className="py-8 text-center">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#00738c]" />
                </div>
              ) : audits.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#637381]">
                  Chưa có lịch sử thay đổi nào cho tài khoản này.
                </p>
              ) : (
                audits.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-100 bg-[#f8fbfc] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#00738c]">
                        {item.action === "ROLE_CHANGED"
                          ? "Thay đổi vai trò"
                          : "Thay đổi trạng thái"}
                      </span>
                      <span className="text-slate-400">
                        {formatDateTimeVi(item.occurredAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-[#425563]">{item.reason}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
