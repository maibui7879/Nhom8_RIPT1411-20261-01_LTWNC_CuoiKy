"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  AtSign,
  Briefcase,
  Calendar,
  CheckCircle2,
  Code2,
  ExternalLink,
  GraduationCap,
  KeyRound,
  Link2,
  Loader2,
  Mail,
  Phone,
  RotateCcw,
  Save,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { usersApi } from "@/features/users/api";
import type { UserProfile } from "@/features/users/types";
import type { UserGender } from "@/lib/contracts/identity";
import { ApiClientError } from "@/lib/api-client";
import { roleLabels } from "@/route/dashboard";
import { paths } from "@/route/paths";

interface ProfileFormState {
  firstName: string;
  lastName: string;
  displayName: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: UserGender | "";
  bio: string;
  githubUrl: string;
  linkedinUrl: string;
}

function toFormState(profile: UserProfile): ProfileFormState {
  return {
    firstName: profile.firstName ?? "",
    lastName: profile.lastName ?? "",
    displayName: profile.displayName ?? "",
    phoneNumber: profile.phoneNumber ?? "",
    dateOfBirth: profile.dateOfBirth ? profile.dateOfBirth.slice(0, 10) : "",
    gender: profile.gender ?? "",
    bio: profile.bio ?? "",
    githubUrl: profile.githubUrl ?? "",
    linkedinUrl: profile.linkedinUrl ?? "",
  };
}

function formatDateVi(iso: string | null | undefined): string {
  if (!iso) return "Chưa cập nhật";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Chưa cập nhật";
  return d.toLocaleDateString("vi-VN");
}

function formatRelativeDays(iso: string | null | undefined): string {
  if (!iso) return "Chưa đổi lần nào";
  const diffMs = Date.now() - new Date(iso).getTime();
  const days = Math.max(0, Math.floor(diffMs / 86_400_000));
  return days === 0 ? "Hôm nay" : `${days} ngày trước`;
}

export default function ProfilePage() {
  const { refreshSession } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<ProfileFormState>({
    firstName: "",
    lastName: "",
    displayName: "",
    phoneNumber: "",
    dateOfBirth: "",
    gender: "",
    bio: "",
    githubUrl: "",
    linkedinUrl: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Modal đổi mật khẩu
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const reloadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await usersApi.getProfile();
      setProfile(res.data);
      setForm(toFormState(res.data));
      await refreshSession();
    } catch (err) {
      setBanner({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Không thể tải thông tin hồ sơ.",
      });
    } finally {
      setLoading(false);
    }
  }, [refreshSession]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await usersApi.getProfile();
        if (!active) return;
        setProfile(res.data);
        setForm(toFormState(res.data));
        await refreshSession();
      } catch (err) {
        if (!active) return;
        setBanner({
          type: "error",
          text:
            err instanceof ApiClientError
              ? err.message
              : "Không thể tải thông tin hồ sơ.",
        });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshSession]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!form.displayName.trim()) {
      setBanner({ type: "error", text: "Tên hiển thị không được để trống." });
      return;
    }

    setSaving(true);
    setBanner(null);

    const sendUpdate = (expectedVersion: number) =>
      usersApi.updateProfile({
        expectedVersion,
        firstName: form.firstName.trim() || undefined,
        lastName: form.lastName.trim() || undefined,
        displayName: form.displayName.trim(),
        phoneNumber: form.phoneNumber.trim() || null,
        dateOfBirth: form.dateOfBirth || null,
        gender: form.gender || null,
        bio: form.bio.trim() || null,
        githubUrl: form.githubUrl.trim() || null,
        linkedinUrl: form.linkedinUrl.trim() || null,
      });

    try {
      let res;
      try {
        res = await sendUpdate(profile.version);
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 409) {
          const latest = await usersApi.getProfile();
          res = await sendUpdate(latest.data.version);
        } else {
          throw err;
        }
      }

      setProfile(res.data);
      setForm(toFormState(res.data));
      await refreshSession();
      setBanner({
        type: "success",
        text: "Đã lưu thay đổi hồ sơ cá nhân thành công.",
      });
    } catch (err) {
      setBanner({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Cập nhật hồ sơ thất bại.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError("Mật khẩu mới phải có ít nhất 8 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Xác nhận mật khẩu mới không khớp.");
      return;
    }

    setPasswordSaving(true);
    try {
      await usersApi.updatePassword({ currentPassword, newPassword });
      setPasswordModalOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      await reloadProfile();
      setBanner({
        type: "success",
        text: "Đổi mật khẩu thành công.",
      });
    } catch (err) {
      setPasswordError(
        err instanceof ApiClientError
          ? err.message
          : "Không thể đổi mật khẩu. Vui lòng kiểm tra mật khẩu hiện tại.",
      );
    } finally {
      setPasswordSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#0284c7]" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {banner?.text ?? "Không tìm thấy thông tin tài khoản."}
      </div>
    );
  }

  const initials = (profile.displayName || profile.email)
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      {/* Breadcrumb & Title */}
      <div>
        <p className="text-xs font-medium text-slate-500">
          Tài khoản /{" "}
          <span className="font-semibold text-[#0284c7]">
            Hồ sơ cá nhân &amp; Cài đặt
          </span>
        </p>
        <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-[#0284c7]">
          TRUNG TÂM TÀI KHOẢN
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
          Hồ sơ của tôi
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Quản lý thông tin định danh, tùy biến hiển thị học thuật và thiết lập
          bảo mật chuyên sâu trên hệ thống Lumina LMS.
        </p>
      </div>

      {banner && (
        <div
          role="status"
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium ${
            banner.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-current opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Hero Profile Card */}
      <div className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs md:flex-row md:items-center">
        <div className="flex items-center gap-5">
          {profile.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatarUrl}
              alt={profile.displayName}
              className="h-20 w-20 rounded-2xl object-cover ring-4 ring-[#eef2ff]"
            />
          ) : (
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#38bdf8] to-[#0284c7] text-2xl font-bold text-white shadow-xs">
              {initials}
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900">
                {profile.displayName}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#e0f2fe] px-2.5 py-0.5 text-xs font-semibold text-[#0369a1]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {roleLabels[profile.role]}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {profile.bio || "Thành viên cộng đồng học tập Lumina LMS"}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                {profile.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Gia nhập {formatDateVi(profile.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 rounded-xl bg-[#f8fafc] p-3.5 text-center sm:min-w-[270px]">
          <div>
            <p className="text-lg font-bold text-[#0284c7]">
              v{profile.version}
            </p>
            <p className="text-[11px] text-slate-500">Phiên bản hồ sơ</p>
          </div>
          <div className="border-x border-slate-200 px-2">
            <p className="text-lg font-bold text-[#0284c7]">
              {profile.security.activeSessionsCount}
            </p>
            <p className="text-[11px] text-slate-500">Phiên đăng nhập</p>
          </div>
          <div>
            <p className="text-lg font-bold text-amber-600">
              {profile.emailVerified ? "Đã xác thực" : "Chờ xác thực"}
            </p>
            <p className="text-[11px] text-slate-500">Trạng thái Email</p>
          </div>
        </div>
      </div>

      {/* Main 2-column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Form (2 cols) */}
        <form onSubmit={handleSave} className="space-y-6 lg:col-span-2">
          {/* Thông tin định danh */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#0284c7]">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Thông tin định danh
                  </h3>
                  <p className="text-xs text-slate-500">
                    Thông tin được sử dụng cho văn bằng và chứng nhận kết thúc
                    môn học.
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-slate-400">
                Bắt buộc (*)
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Họ và tên đệm
                </label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, firstName: e.target.value }))
                  }
                  placeholder="Nguyễn"
                  className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#38bdf8] focus:bg-white focus:ring-2 focus:ring-[#38bdf8]/20"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Tên chính
                </label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, lastName: e.target.value }))
                  }
                  placeholder="Linh Chi"
                  className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#38bdf8] focus:bg-white focus:ring-2 focus:ring-[#38bdf8]/20"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Tên hiển thị <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Hiện trên diễn đàn
                  </span>
                </div>
                <input
                  type="text"
                  required
                  value={form.displayName}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, displayName: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#38bdf8] focus:bg-white focus:ring-2 focus:ring-[#38bdf8]/20"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Email học tập
                  </label>
                  {profile.emailVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      ✓ Đã xác thực
                    </span>
                  )}
                </div>
                <div className="relative">
                  <AtSign className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={profile.email}
                    readOnly
                    tabIndex={-1}
                    title="Email đăng nhập cố định, không thể thay đổi"
                    className="w-full cursor-not-allowed select-none rounded-xl border border-slate-200 bg-slate-100 py-2.5 pl-10 pr-3.5 text-sm text-slate-500 outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Số điện thoại liên hệ
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    value={form.phoneNumber}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, phoneNumber: e.target.value }))
                    }
                    placeholder="+84 987 654 321"
                    className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition focus:border-[#38bdf8] focus:bg-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Ngày sinh
                </label>
                <input
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, dateOfBirth: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#38bdf8] focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Giới tính
                </label>
                <select
                  value={form.gender}
                  onChange={(e) =>
                    setForm((s) => ({
                      ...s,
                      gender: e.target.value as UserGender | "",
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#38bdf8] focus:bg-white"
                >
                  <option value="">Chưa chọn</option>
                  <option value="FEMALE">Nữ</option>
                  <option value="MALE">Nam</option>
                  <option value="OTHER">Khác</option>
                </select>
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Tiểu sử &amp; Định hướng cá nhân (Bio)
                </label>
                <span className="text-[11px] text-slate-400">
                  {form.bio.length} / 300 ký tự
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={300}
                value={form.bio}
                onChange={(e) =>
                  setForm((s) => ({ ...s, bio: e.target.value }))
                }
                placeholder="Giới thiệu ngắn gọn về lĩnh vực bạn quan tâm hoặc kinh nghiệm chuyên môn..."
                className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 p-3.5 text-sm text-slate-900 outline-none transition focus:border-[#38bdf8] focus:bg-white focus:ring-2 focus:ring-[#38bdf8]/20"
              />
            </div>
          </div>

          {/* Liên kết Portfolio */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#0284c7]">
                <Link2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Liên kết Hồ sơ &amp; Portfolio nghề nghiệp
                </h3>
                <p className="text-xs text-slate-500">
                  Giúp giảng viên và nhà tuyển dụng dễ dàng đánh giá các dự án
                  thực tế của bạn.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Code2 className="h-3.5 w-3.5" />
                  <span>GitHub</span>
                </label>
                <div className="relative flex items-center">
                  <input
                    type="url"
                    value={form.githubUrl}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, githubUrl: e.target.value }))
                    }
                    placeholder="https://github.com/username"
                    className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 py-2.5 pl-3.5 pr-20 text-sm text-slate-900 outline-none transition focus:border-[#38bdf8] focus:bg-white"
                  />
                  {form.githubUrl && (
                    <a
                      href={form.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="absolute right-2.5 inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-xs font-semibold text-[#0284c7] shadow-2xs hover:bg-slate-50"
                    >
                      <span>Kiểm tra</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Briefcase className="h-3.5 w-3.5 text-[#0a66c2]" />
                  <span>LinkedIn</span>
                </label>
                <input
                  type="url"
                  value={form.linkedinUrl}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, linkedinUrl: e.target.value }))
                  }
                  placeholder="https://linkedin.com/in/username"
                  className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#38bdf8] focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-4 shadow-xs">
            <span className="text-xs text-slate-500">
              Cập nhật lần cuối: {formatDateVi(profile.updatedAt)}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => setForm(toFormState(profile))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#eef2ff] px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-200/70 disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Hủy bỏ</span>
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#7cc4e4] px-5 py-2.5 text-sm font-semibold text-slate-900 shadow-xs transition hover:bg-[#5eb5dc] disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>Lưu thay đổi</span>
              </button>
            </div>
          </div>
        </form>

        {/* Right Sidebar Cards (1 col) */}
        <div className="space-y-6">
          {/* Bảo mật tài khoản */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Bảo mật tài khoản
                </h3>
                <p className="text-xs text-slate-500">
                  Trạng thái an toàn cấp độ 2
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3 border-y border-slate-100 py-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Đổi mật khẩu lần cuối</span>
                <span className="font-semibold text-slate-800">
                  {formatRelativeDays(profile.security.passwordChangedAt)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Thiết bị đang ghi nhớ</span>
                <span className="font-semibold text-slate-800">
                  {profile.security.activeSessionsCount} phiên làm việc
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setPasswordError(null);
                setPasswordModalOpen(true);
              }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#eef2ff] px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-200/70"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#0284c7]" />
              <span>Đổi mật khẩu đăng nhập</span>
            </button>
          </div>

          {/* Card Nâng cấp Giảng viên (chỉ hiện với STUDENT) */}
          {profile.role === "STUDENT" && (
            <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-[#fef3c7]/70 to-[#fde68a]/40 p-6 shadow-xs">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                <GraduationCap className="h-4 w-4" />
                <span>CHƯƠNG TRÌNH GIẢNG DẠY</span>
              </div>
              <h3 className="mt-2 text-lg font-bold text-slate-900">
                Trở thành Giảng viên trên Lumina LMS
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-700">
                Bạn có chuyên môn về Lập trình hoặc Thiết kế? Hãy đăng ký mở
                khóa học và chia sẻ tri thức cùng cộng đồng học viên.
              </p>
              <Link
                href={paths.becomeTeacher}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#78350f] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#92400e]"
              >
                <span>Nộp hồ sơ ứng tuyển</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Modal Đổi mật khẩu */}
      {passwordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Đổi mật khẩu tài khoản
              </h3>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Mật khẩu hiện tại
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#38bdf8] focus:bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Mật khẩu mới (tối thiểu 8 ký tự)
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#38bdf8] focus:bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Xác nhận mật khẩu mới
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#38bdf8] focus:bg-white"
                />
              </div>

              {passwordError && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
                  {passwordError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#7cc4e4] px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-[#5eb5dc] disabled:opacity-60"
                >
                  {passwordSaving && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>Cập nhật mật khẩu</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
