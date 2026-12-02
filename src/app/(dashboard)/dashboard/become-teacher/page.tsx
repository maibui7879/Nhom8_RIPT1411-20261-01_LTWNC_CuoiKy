"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  Hourglass,
  Layers,
  Link2,
  Loader2,
  Mail,
  Phone,
  Send,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { usersApi } from "@/features/users/api";
import { parseTeacherApplication } from "@/features/users/parse-teacher-application";
import type { RoleRequestData, UserProfile } from "@/features/users/types";
import { ApiClientError } from "@/lib/api-client";
import { paths } from "@/route/paths";

const SPECIALTIES = [
  "Thiết kế giao diện và trải nghiệm người dùng",
  "Lập trình Web toàn diện",
  "Phát triển ứng dụng di động",
  "Khoa học dữ liệu và Trí tuệ nhân tạo",
  "Kỹ thuật phần mềm và Kiểm thử chất lượng",
  "Quản trị hệ thống và Điện toán đám mây",
] as const;

const MAX_REASON_LENGTH = 1000;

const teacherApplicationSchema = z.object({
  specialty: z.string().min(1, "Vui lòng chọn lĩnh vực chuyên môn."),
  experience: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập kinh nghiệm giảng dạy hoặc làm việc."),
  portfolioLink: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^https?:\/\/.+/.test(val),
      "Liên kết phải bắt đầu bằng http:// hoặc https://",
    ),
  bioAndReason: z
    .string()
    .trim()
    .min(
      20,
      "Vui lòng nhập giới thiệu bản thân và lý do giảng dạy tối thiểu 20 ký tự.",
    )
    .max(MAX_REASON_LENGTH, `Tối đa ${MAX_REASON_LENGTH} ký tự.`),
  agreed: z.boolean().refine((val) => val, {
    message: "Vui lòng xác nhận cam kết tuân thủ quy chuẩn đào tạo Lumina LMS.",
  }),
});

type TeacherApplicationValues = z.infer<typeof teacherApplicationSchema>;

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
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TeacherApplicationValues>({
    resolver: zodResolver(teacherApplicationSchema),
    defaultValues: {
      specialty: SPECIALTIES[0],
      experience: "3 năm kinh nghiệm thực tế",
      portfolioLink: "",
      bioAndReason: "",
      agreed: false,
    },
    mode: "onTouched",
  });

  const bioValue = useWatch({ control, name: "bioAndReason" }) ?? "";

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, reqRes] = await Promise.all([
        usersApi.getProfile(),
        usersApi.getRoleRequests(),
      ]);
      setProfile(meRes.data);
      setRequests(reqRes.data ?? []);
      setValue(
        "portfolioLink",
        meRes.data.linkedinUrl || meRes.data.githubUrl || "",
      );
      if (meRes.data.role === "INSTRUCTOR" || meRes.data.role === "ADMIN") {
        await refreshSession();
      }
    } catch (err) {
      setServerError(
        err instanceof ApiClientError
          ? err.message
          : "Không thể tải dữ liệu đăng ký Giảng viên.",
      );
    } finally {
      setLoading(false);
    }
  }, [refreshSession, setValue]);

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
        setValue(
          "portfolioLink",
          meRes.data.linkedinUrl || meRes.data.githubUrl || "",
        );
        if (meRes.data.role === "INSTRUCTOR" || meRes.data.role === "ADMIN") {
          await refreshSession();
        }
      } catch (err) {
        if (!active) return;
        setServerError(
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
  }, [refreshSession, setValue]);

  const latestRequest = requests[0] ?? null;
  const pendingRequest = requests.find((r) => r.status === "PENDING") ?? null;
  const approvedRequest =
    requests.find((r) => r.status === "APPROVED") ?? latestRequest;

  const onSubmit = async (values: TeacherApplicationValues) => {
    setServerError(null);
    const composedReason = [
      `Chuyên môn: ${values.specialty}`,
      `Kinh nghiệm: ${values.experience.trim()}`,
      values.portfolioLink.trim()
        ? `Portfolio: ${values.portfolioLink.trim()}`
        : null,
      `Giới thiệu & Lý do: ${values.bioAndReason.trim()}`,
    ]
      .filter(Boolean)
      .join(" | ");

    try {
      await usersApi.createRoleRequest({ reason: composedReason });
      await loadData();
    } catch (err) {
      setServerError(
        err instanceof ApiClientError
          ? err.message
          : "Gửi đơn đăng ký thất bại. Vui lòng thử lại.",
      );
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#0284c7]" />
      </div>
    );
  }

  // MÀN KẾT QUẢ ĐĂNG KÝ KHI ĐÃ Ở VAI TRÒ GIẢNG VIÊN
  if (profile && (profile.role === "INSTRUCTOR" || profile.role === "ADMIN")) {
    const parsedApproved = approvedRequest
      ? parseTeacherApplication(approvedRequest.reason)
      : null;

    return (
      <div className="mx-auto max-w-5xl space-y-6 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">
              Không gian giảng viên /{" "}
              <span className="font-semibold text-slate-800">
                Kết quả đăng ký
              </span>
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                Kết Quả Đăng Ký Giảng Viên
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Đã phê duyệt
              </span>
            </div>
          </div>

          <Link
            href={paths.instructorCourses}
            className="rounded-xl bg-[#7cc4e4] px-5 py-2.5 text-sm font-semibold text-slate-900 shadow-xs transition hover:bg-[#5eb5dc]"
          >
            Đi tới Quản lý khóa học
          </Link>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Chúc mừng! Tài khoản của bạn đã được cấp quyền Giảng viên
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Bạn đã hoàn tất quy trình thẩm định năng lực và có thể bắt đầu
                xây dựng giáo trình, tạo bài kiểm tra và giảng dạy trên Lumina
                LMS.
              </p>
            </div>
          </div>
          {approvedRequest?.reviewedAt && (
            <span className="shrink-0 rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-800">
              Duyệt lúc {formatDateTimeVi(approvedRequest.reviewedAt)}
            </span>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Tiến trình xử lý hồ sơ
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="flex items-center gap-3.5 rounded-xl bg-emerald-50/60 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">1. Gửi hồ sơ</p>
                <p className="text-xs text-slate-500">Đã tiếp nhận thông tin</p>
              </div>
            </div>
            <div className="flex items-center gap-3.5 rounded-xl bg-emerald-50/60 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  2. Thẩm định chuyên môn
                </p>
                <p className="text-xs text-slate-500">Hội đồng đã thông qua</p>
              </div>
            </div>
            <div className="flex items-center gap-3.5 rounded-xl bg-emerald-50 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  3. Cấp quyền Giảng viên
                </p>
                <p className="text-xs text-slate-500">
                  Đã kích hoạt không gian giảng dạy
                </p>
              </div>
            </div>
          </div>
        </div>

        {parsedApproved && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <UserCheck className="h-5 w-5 text-[#0284c7]" />
              <span>Thông tin hồ sơ đã được phê duyệt</span>
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-[#f8fafc] p-4">
                <p className="text-[11px] font-bold uppercase text-slate-400">
                  Lĩnh vực chuyên môn
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {parsedApproved.specialty || "Chuyên môn giảng dạy"}
                </p>
              </div>
              <div className="rounded-xl bg-[#f8fafc] p-4">
                <p className="text-[11px] font-bold uppercase text-slate-400">
                  Kinh nghiệm thực tế
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {parsedApproved.experience || "Đã xác minh"}
                </p>
              </div>
              <div className="rounded-xl bg-[#f8fafc] p-4">
                <p className="text-[11px] font-bold uppercase text-slate-400">
                  Liên kết hồ sơ năng lực
                </p>
                {parsedApproved.portfolioUrl ? (
                  <a
                    href={parsedApproved.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[#0284c7] hover:underline"
                  >
                    <span className="truncate">
                      {parsedApproved.portfolioUrl}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ) : (
                  <p className="mt-1 text-sm text-slate-500">Không đính kèm</p>
                )}
              </div>
            </div>
            <div className="mt-4 rounded-xl bg-[#f8fafc] p-4">
              <p className="text-[11px] font-bold uppercase text-slate-400">
                Giới thiệu bản thân và lý do giảng dạy
              </p>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {parsedApproved.bioAndReason}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  // MÀN THEO DÕI HỒ SƠ ĐANG CHỜ DUYỆT (TÓM TẮT ĐẦY ĐỦ THÔNG TIN ĐÃ ĐIỀN Ở BƯỚC 1)
  if (pendingRequest) {
    const shortCode = `REQ-${pendingRequest.id.slice(0, 8).toUpperCase()}`;
    const parsedPending = parseTeacherApplication(pendingRequest.reason);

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
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                Đang chờ duyệt
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            Nộp lúc {formatDateTimeVi(pendingRequest.createdAt)}
          </span>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Hourglass className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Hồ sơ đang được xét duyệt
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Ban thẩm định chuyên môn đang xem xét hồ sơ và minh chứng năng
                lực của bạn. Kết quả sẽ phản hồi trong 24 đến 48 giờ làm việc.
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-xs font-semibold text-amber-800">
            Dự kiến: 24h - 48h
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              Tiến trình xử lý hồ sơ
            </h3>
            <span className="rounded-full bg-[#e0f2fe] px-3 py-1 text-xs font-semibold text-[#0369a1]">
              Bước 2/3: Đang xét duyệt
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
                  Hoàn tất lúc {formatDateTimeVi(pendingRequest.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-xl bg-amber-50 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-600 text-white">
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

            <div className="flex items-center gap-3.5 rounded-xl bg-slate-50 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-500">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  3. Cấp quyền Giảng viên
                </p>
                <p className="text-xs text-slate-500">
                  Kích hoạt không gian giảng dạy
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tóm tắt đầy đủ toàn bộ thông tin đã điền ở màn đăng ký */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-5">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <UserCheck className="h-5 w-5 text-[#0284c7]" />
            <span>Tóm tắt thông tin hồ sơ đã nộp</span>
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-100 bg-[#f8fafc] p-4">
              <p className="text-[11px] font-bold uppercase text-slate-400">
                Họ và tên ứng viên
              </p>
              <p className="mt-1 text-sm font-bold text-slate-900">
                {profile?.displayName}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-[#f8fafc] p-4">
              <p className="text-[11px] font-bold uppercase text-slate-400">
                Email liên hệ
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {profile?.email}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-[#f8fafc] p-4">
              <p className="text-[11px] font-bold uppercase text-slate-400">
                Số điện thoại
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {profile?.phoneNumber || "Chưa cập nhật"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-sky-100 bg-sky-50/40 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-[#0284c7]">
                <Layers className="h-3.5 w-3.5" />
                <span>Lĩnh vực chuyên môn</span>
              </p>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">
                {parsedPending.specialty || "Chưa phân loại"}
              </p>
            </div>

            <div className="rounded-xl border border-sky-100 bg-sky-50/40 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-[#0284c7]">
                <Briefcase className="h-3.5 w-3.5" />
                <span>Kinh nghiệm thực tế</span>
              </p>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">
                {parsedPending.experience || "Chưa cung cấp"}
              </p>
            </div>

            <div className="rounded-xl border border-sky-100 bg-sky-50/40 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-[#0284c7]">
                <Link2 className="h-3.5 w-3.5" />
                <span>Liên kết hồ sơ năng lực</span>
              </p>
              {parsedPending.portfolioUrl ? (
                <a
                  href={parsedPending.portfolioUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-sm font-semibold text-[#0284c7] hover:underline"
                >
                  <span className="truncate">{parsedPending.portfolioUrl}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              ) : (
                <p className="mt-1.5 text-sm text-slate-500">Không đính kèm</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-[#f8fafc] p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-500">
              <FileText className="h-3.5 w-3.5 text-[#0284c7]" />
              <span>Giới thiệu bản thân và lý do giảng dạy</span>
            </p>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {parsedPending.bioAndReason}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // MÀN HÌNH ĐĂNG KÝ GIẢNG VIÊN (BƯỚC 1)
  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0284c7]">
              CHƯƠNG TRÌNH GIẢNG VIÊN LUMINA
            </span>
            <span className="rounded-full bg-[#eef2ff] px-2.5 py-0.5 text-xs font-medium text-slate-600">
              Chưa gửi yêu cầu
            </span>
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            Đăng ký trở thành Giảng viên
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Hoàn tất thông tin bên dưới để bắt đầu giảng dạy và xây dựng cộng
            đồng học viên cùng Lumina LMS.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Clock className="h-3.5 w-3.5" />
          Xét duyệt trong 24 - 48 giờ
        </span>
      </div>

      {latestRequest && latestRequest.status !== "PENDING" && (
        <div
          className={`rounded-2xl border p-4 text-xs ${
            latestRequest.status === "REJECTED"
              ? "border-rose-200 bg-rose-50/80 text-rose-800"
              : "border-sky-200 bg-sky-50/80 text-sky-900"
          }`}
        >
          <p className="font-bold">
            {latestRequest.status === "REJECTED"
              ? `Hồ sơ gần nhất (${formatDateTimeVi(latestRequest.createdAt)}) chưa được phê duyệt.`
              : "Tài khoản của bạn hiện đang ở vai trò Học viên."}
          </p>
          {latestRequest.reviewNote && (
            <p className="mt-1">
              Ghi chú từ quản trị viên: {latestRequest.reviewNote}
            </p>
          )}
          <p className="mt-1 opacity-80">
            Bạn có thể cập nhật thông tin bên dưới để gửi đơn đăng ký mới.
          </p>
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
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
                readOnly
                tabIndex={-1}
                title="Thông tin cố định theo hồ sơ tài khoản"
                className="w-full cursor-not-allowed select-none rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 outline-none"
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
                  readOnly
                  tabIndex={-1}
                  title="Thông tin cố định theo hồ sơ tài khoản"
                  className="w-full cursor-not-allowed select-none rounded-xl border border-slate-200 bg-slate-100 py-2.5 pl-10 pr-3.5 text-sm text-slate-500 outline-none"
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
                  readOnly
                  tabIndex={-1}
                  title="Cập nhật số điện thoại tại trang Hồ sơ cá nhân"
                  className="w-full cursor-not-allowed select-none rounded-xl border border-slate-200 bg-slate-100 py-2.5 pl-10 pr-3.5 text-sm text-slate-500 outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="portfolioLink"
                className="block text-xs font-semibold text-slate-700"
              >
                Liên kết hồ sơ năng lực
              </label>
              <div className="relative">
                <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="portfolioLink"
                  type="url"
                  {...register("portfolioLink")}
                  placeholder="https://github.com/ten-nguoi-dung"
                  className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none focus:border-[#38bdf8] focus:bg-white"
                />
              </div>
              {errors.portfolioLink && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {errors.portfolioLink.message}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <GraduationCap className="h-5 w-5 text-[#0284c7]" />
            <span>Năng lực và chuyên môn</span>
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="specialty"
                className="block text-xs font-semibold text-slate-700"
              >
                Lĩnh vực chuyên môn chính
              </label>
              <select
                id="specialty"
                {...register("specialty")}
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
              <label
                htmlFor="experience"
                className="block text-xs font-semibold text-slate-700"
              >
                Số năm kinh nghiệm
              </label>
              <div className="relative">
                <Briefcase className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="experience"
                  type="text"
                  {...register("experience")}
                  placeholder="Ví dụ: 5 năm kỹ sư phát triển phần mềm"
                  className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none focus:border-[#38bdf8] focus:bg-white"
                />
              </div>
              {errors.experience && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {errors.experience.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="bioAndReason"
              className="block text-xs font-semibold text-slate-700"
            >
              Giới thiệu bản thân và lý do giảng dạy{" "}
              <span className="text-red-500">*</span>
            </label>
            <textarea
              id="bioAndReason"
              rows={4}
              maxLength={MAX_REASON_LENGTH}
              {...register("bioAndReason")}
              placeholder="Chia sẻ kinh nghiệm làm việc, dự án tiêu biểu và định hướng khóa học bạn dự định xây dựng trên Lumina LMS..."
              className="w-full rounded-xl border border-slate-200 bg-[#eef2ff]/60 p-3.5 text-sm text-slate-900 outline-none transition focus:border-[#38bdf8] focus:bg-white focus:ring-2 focus:ring-[#38bdf8]/20"
            />
            <div className="flex items-center justify-between text-[11px]">
              <div>
                {errors.bioAndReason ? (
                  <span role="alert" className="font-medium text-red-600">
                    {errors.bioAndReason.message}
                  </span>
                ) : (
                  <span className="text-slate-400">Tối thiểu 20 ký tự</span>
                )}
              </div>
              <span
                className={`font-medium ${
                  bioValue.trim().length >= 20
                    ? "text-emerald-600"
                    : "text-slate-400"
                }`}
              >
                {bioValue.length} / {MAX_REASON_LENGTH} ký tự
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-[#eef2ff]/60 px-4 py-3 text-xs text-slate-700">
            <input
              type="checkbox"
              {...register("agreed")}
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
          {errors.agreed && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {errors.agreed.message}
            </p>
          )}
        </div>

        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
          >
            {serverError}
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
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#7cc4e4] px-6 py-3 text-sm font-semibold text-slate-900 shadow-xs transition hover:bg-[#5eb5dc] disabled:opacity-60"
          >
            {isSubmitting ? (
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
