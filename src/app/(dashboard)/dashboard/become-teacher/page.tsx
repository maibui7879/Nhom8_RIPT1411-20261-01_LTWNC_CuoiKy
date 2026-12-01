"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  GraduationCap,
  Hourglass,
  Link2,
  Loader2,
  Mail,
  Phone,
  Send,
  UserCheck,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { usersApi } from "@/features/users/api";
import type { RoleRequestData, UserProfile } from "@/features/users/types";
import { ApiClientError } from "@/lib/api-client";
import { paths } from "@/route/paths";

const SPECIALTIES = [
  "Thiết kế UI/UX & Product Design",
  "Lập trình Web Fullstack (React / Next.js / Node.js)",
  "Phát triển Ứng dụng Di động (React Native / Flutter)",
  "Khoa học Dữ liệu & Trí tuệ Nhân tạo (AI/ML)",
  "Kỹ thuật Phần mềm & Kiểm thử (QA/QC)",
  "Quản trị Hệ thống & Cloud DevOps",
];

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

export default function BecomeTeacherPage() {
  const { refreshSession } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [requests, setRequests] = useState<RoleRequestData[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [specialty, setSpecialty] = useState(SPECIALTIES[0]);
  const [experience, setExperience] = useState("3 năm kinh nghiệm thực tế");
  const [bioAndReason, setBioAndReason] = useState("");
  const [portfolioLink, setPortfolioLink] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [forceNewForm, setForceNewForm] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, reqRes] = await Promise.all([
        usersApi.getProfile(),
        usersApi.getRoleRequests(),
      ]);
      setProfile(meRes.data);
      setRequests(reqRes.data ?? []);
      setPortfolioLink(meRes.data.linkedinUrl || meRes.data.githubUrl || "");
      if (meRes.data.role === "INSTRUCTOR" || meRes.data.role === "ADMIN") {
        await refreshSession();
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Không thể tải dữ liệu đăng ký Giảng viên.",
      );
    } finally {
      setLoading(false);
    }
  }, [refreshSession]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [meRes, reqRes] = await Promise.all([
          usersApi.getProfile(),
          usersApi.getRoleRequests(),
        ]);
        if (!active) return;
        setProfile(meRes.data);
        setRequests(reqRes.data ?? []);
        setPortfolioLink(meRes.data.linkedinUrl || meRes.data.githubUrl || "");
        if (meRes.data.role === "INSTRUCTOR" || meRes.data.role === "ADMIN") {
          await refreshSession();
        }
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Không thể tải dữ liệu đăng ký Giảng viên.",
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshSession]);

  const latestRequest = requests[0] ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!bioAndReason.trim() || bioAndReason.trim().length < 20) {
      setError(
        "Vui lòng nhập giới thiệu bản thân và lý do giảng dạy tối thiểu 20 ký tự.",
      );
      return;
    }
    if (!agreed) {
      setError(
        "Vui lòng xác nhận cam kết tuân thủ quy chuẩn đào tạo Lumina LMS.",
      );
      return;
    }

    const composedReason = [
      `Chuyên môn: ${specialty}`,
      `Kinh nghiệm: ${experience.trim()}`,
      portfolioLink.trim() ? `Portfolio: ${portfolioLink.trim()}` : null,
      `Giới thiệu & Lý do: ${bioAndReason.trim()}`,
    ]
      .filter(Boolean)
      .join(" | ");

    setSubmitting(true);
    try {
      await usersApi.createRoleRequest({ reason: composedReason });
      setForceNewForm(false);
      await loadData();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Gửi đơn đăng ký thất bại. Vui lòng thử lại.",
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

  if (profile && profile.role !== "STUDENT") {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          Tài khoản của bạn đã có quyền Giảng viên!
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Bạn có thể bắt đầu tạo khóa học, biên soạn giáo trình và quản lý học
          viên ngay bây giờ.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href={paths.instructorCourses}
            className="rounded-xl bg-[#7cc4e4] px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-[#5eb5dc]"
          >
            Đi tới Quản lý khóa học
          </Link>
        </div>
      </div>
    );
  }

  if (latestRequest && !forceNewForm) {
    const isPending = latestRequest.status === "PENDING";
    const isApproved = latestRequest.status === "APPROVED";
    const shortCode = `REQ-${latestRequest.id.slice(0, 8).toUpperCase()}`;

    return (
      <div className="mx-auto max-w-5xl space-y-6 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">
              Không gian học viên /{" "}
              <span className="font-semibold text-slate-800">
                Theo dõi hồ sơ
              </span>
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                Hồ Sơ Đăng Ký Giảng Viên
              </h1>
              <span className="rounded-lg bg-[#eef2ff] px-2.5 py-1 font-mono text-xs font-semibold text-[#0284c7]">
                #{shortCode}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  isPending
                    ? "bg-amber-50 text-amber-700"
                    : isApproved
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-red-50 text-red-700"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {isPending
                  ? "Đang chờ duyệt"
                  : isApproved
                    ? "Đã phê duyệt"
                    : "Bị từ chối"}
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            Nộp lúc {formatDateTimeVi(latestRequest.createdAt)}
          </span>
        </div>

        <div
          className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${
            isPending
              ? "border-amber-200 bg-amber-50/70"
              : isApproved
                ? "border-emerald-200 bg-emerald-50/70"
                : "border-red-200 bg-red-50/70"
          }`}
        >
          <div className="flex items-start gap-4">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                isPending
                  ? "bg-amber-100 text-amber-700"
                  : isApproved
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-red-100 text-red-700"
              }`}
            >
              {isPending ? (
                <Hourglass className="h-5 w-5" />
              ) : isApproved ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <XCircle className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isPending
                  ? "Hồ sơ đang được xét duyệt"
                  : isApproved
                    ? "Chúc mừng! Hồ sơ của bạn đã được phê duyệt"
                    : "Hồ sơ chưa đạt yêu cầu phê duyệt"}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {isPending
                  ? "Ban thẩm định chuyên môn đang xem xét hồ sơ và minh chứng năng lực của bạn. Kết quả sẽ phản hồi trong 24h - 48h làm việc."
                  : latestRequest.reviewNote ||
                    (isApproved
                      ? "Tài khoản của bạn đã được nâng cấp lên Giảng viên."
                      : "Bạn có thể bổ sung thông tin năng lực và gửi lại hồ sơ mới.")}
              </p>
            </div>
          </div>

          {isPending ? (
            <span className="shrink-0 rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-xs font-semibold text-amber-800">
              ⏱ Dự kiến: 24h - 48h
            </span>
          ) : (
            !isApproved && (
              <button
                type="button"
                onClick={() => setForceNewForm(true)}
                className="shrink-0 rounded-xl bg-[#7cc4e4] px-4 py-2.5 text-xs font-semibold text-slate-900 hover:bg-[#5eb5dc]"
              >
                Nộp lại hồ sơ mới
              </button>
            )
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              Tiến trình xử lý hồ sơ
            </h3>
            <span className="rounded-full bg-[#e0f2fe] px-3 py-1 text-xs font-semibold text-[#0369a1]">
              {isPending ? "Bước 2/3: Đang xét duyệt" : "Bước 3/3: Hoàn tất"}
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="flex items-center gap-3.5 rounded-xl bg-emerald-50/60 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">1. Gửi hồ sơ</p>
                <p className="text-xs text-slate-500">
                  Đã hoàn tất lúc {formatDateTimeVi(latestRequest.createdAt)}
                </p>
              </div>
            </div>

            <div
              className={`flex items-center gap-3.5 rounded-xl p-4 ${
                isPending ? "bg-amber-50" : "bg-emerald-50/60"
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white ${
                  isPending ? "bg-amber-600" : "bg-emerald-600"
                }`}
              >
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  2. Đang xét duyệt
                </p>
                <p className="text-xs text-slate-500">
                  Hội đồng sư phạm đối soát
                </p>
              </div>
            </div>

            <div
              className={`flex items-center gap-3.5 rounded-xl p-4 ${
                isApproved
                  ? "bg-emerald-50/60"
                  : !isPending
                    ? "bg-red-50/60"
                    : "bg-slate-50"
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  isApproved
                    ? "bg-emerald-600 text-white"
                    : !isPending
                      ? "bg-red-600 text-white"
                      : "bg-slate-200 text-slate-500"
                }`}
              >
                <Award className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  3. Cấp quyền Giảng viên
                </p>
                <p className="text-xs text-slate-500">
                  {isApproved
                    ? "Đã kích hoạt Instructor Hub"
                    : !isPending
                      ? "Yêu cầu bị từ chối"
                      : "Kích hoạt Teacher Hub"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:grid-cols-2">
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <UserCheck className="h-5 w-5 text-[#0284c7]" />
              <span>Tóm tắt thông tin đã nộp</span>
            </h3>
            <div className="rounded-xl bg-[#f8fafc] p-4">
              <p className="text-[11px] font-bold uppercase text-slate-400">
                HỌ VÀ TÊN
              </p>
              <p className="mt-1 text-sm font-bold text-slate-900">
                {profile?.displayName}
              </p>
              <p className="text-xs text-slate-500">{profile?.email}</p>
            </div>
            <div className="rounded-xl bg-[#f8fafc] p-4">
              <p className="text-[11px] font-bold uppercase text-slate-400">
                NỘI DUNG HỒ SƠ ĐĂNG KÝ
              </p>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {latestRequest.reason}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Award className="h-5 w-5 text-[#0284c7]" />
              <span>Quyền lợi khi trở thành Giảng viên</span>
            </h3>
            <ul className="space-y-3 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0284c7]" />
                <span>
                  Toàn quyền tạo &amp; quản lý bài giảng trên{" "}
                  <strong>Studio Authoring LMS</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0284c7]" />
                <span>
                  Công cụ tổ chức{" "}
                  <strong>Trắc nghiệm &amp; Đánh giá tự động</strong> theo tiêu
                  chuẩn.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0284c7]" />
                <span>
                  Báo cáo tiến độ học viên và tương tác trực quan theo thời gian
                  thực.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0284c7]" />
                <span>
                  Cấp huy hiệu xác thực <strong>Verified Educator</strong> hiển
                  thị trên toàn nền tảng.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // FORM ĐĂNG KÝ TRỞ THÀNH GIẢNG VIÊN (Ảnh 1)
  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0284c7]">
              LUMINA INSTRUCTOR
            </span>
            <span className="rounded-full bg-[#eef2ff] px-2.5 py-0.5 text-xs font-medium text-slate-600">
              • Chưa gửi yêu cầu
            </span>
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            Đăng ký trở thành Giảng viên
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Hoàn tất thông tin ngắn gọn bên dưới để bắt đầu giảng dạy và xây
            dựng cộng đồng học viên cùng Lumina LMS.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Clock className="h-3.5 w-3.5" />
          Xét duyệt trong 24 - 48h
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="space-y-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <UserCheck className="h-5 w-5 text-[#0284c7]" />
            <span>Thông tin người hướng dẫn</span>
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Họ và tên
              </label>
              <input
                type="text"
                value={profile?.displayName ?? ""}
                disabled
                className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Email liên hệ
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={profile?.email ?? ""}
                  disabled
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 py-2.5 pl-10 pr-3.5 text-sm text-slate-600"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Số điện thoại
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={profile?.phoneNumber || "Chưa cập nhật trong Hồ sơ"}
                  disabled
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 py-2.5 pl-10 pr-3.5 text-sm text-slate-600"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Liên kết Portfolio / GitHub / LinkedIn
              </label>
              <div className="relative">
                <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="url"
                  value={portfolioLink}
                  onChange={(e) => setPortfolioLink(e.target.value)}
                  placeholder="https://github.com/username"
                  className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none focus:border-[#38bdf8] focus:bg-white"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <GraduationCap className="h-5 w-5 text-[#0284c7]" />
            <span>Năng lực &amp; Chuyên môn</span>
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Lĩnh vực chuyên môn chính
              </label>
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#38bdf8] focus:bg-white"
              >
                {SPECIALTIES.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Số năm kinh nghiệm
              </label>
              <div className="relative">
                <Briefcase className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  placeholder="Ví dụ: 5 năm Senior Software Engineer"
                  className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none focus:border-[#38bdf8] focus:bg-white"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Giới thiệu bản thân &amp; Lý do giảng dạy{" "}
                <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400">
                Tối thiểu 20 ký tự
              </span>
            </div>
            <textarea
              rows={4}
              required
              value={bioAndReason}
              onChange={(e) => setBioAndReason(e.target.value)}
              placeholder="Chia sẻ kinh nghiệm làm việc, dự án tiêu biểu và định hướng khóa học bạn dự định xây dựng trên Lumina LMS..."
              className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 p-3.5 text-sm text-slate-900 outline-none transition focus:border-[#38bdf8] focus:bg-white focus:ring-2 focus:ring-[#38bdf8]/20"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-[#eef2ff]/60 px-4 py-3 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-[#0284c7]"
          />
          <span>
            Tôi cam kết thông tin khai báo là chính xác và tuân thủ{" "}
            <strong className="text-[#0284c7]">quy chuẩn đào tạo</strong> cùng{" "}
            <strong className="text-[#0284c7]">
              quy chế cộng đồng Lumina LMS
            </strong>
            .
          </span>
        </label>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
          >
            {error}
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <Link
            href={paths.profile}
            className="rounded-xl bg-[#eef2ff] px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200/70"
          >
            Cập nhật Hồ sơ trước
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#7cc4e4] px-6 py-3 text-sm font-semibold text-slate-900 shadow-xs transition hover:bg-[#5eb5dc] disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>Gửi đơn đăng ký</span>
          </button>
        </div>
      </form>
    </div>
  );
}
