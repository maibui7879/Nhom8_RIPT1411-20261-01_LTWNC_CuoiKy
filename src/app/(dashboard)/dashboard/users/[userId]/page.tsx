import { Suspense } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import Loading from "@/app/loading";
import {
  BookOpen,
  Cake,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Mail,
  Pencil,
  Phone,
  UserRound,
} from "lucide-react";
import { coursesApi } from "@/features/courses/api";
import type {
  PublicUserProfile,
  UserGender,
  UserProfile,
} from "@/features/users/types";
import type { ApiResponse } from "@/lib/types";
import { requireUser } from "@/lib/require-user";
import { serverApiRequest } from "@/lib/server-api";
import { ProfileBack } from "./profile-back";
import { roleLabels } from "@/route/dashboard";
import { paths } from "@/route/paths";
import { CourseHorizontalCard } from "@/components/courses/course-horizontal-card";

const GENDER_LABELS: Record<UserGender, string> = {
  MALE: "Nam",
  FEMALE: "Nữ",
  OTHER: "Khác",
};

function formatDateVi(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
}

type Props = { params: Promise<{ userId: string }> };

function unavailable(error: unknown) {
  unstable_rethrow(error);
  return null;
}

async function Profile({ params }: Props) {
  const { userId } = await params;
  const validId = /^[a-f0-9-]{36}$/i.test(userId);
  const session = requireUser(paths.userProfile(userId));
  const publicProfile = validId
    ? serverApiRequest<ApiResponse<PublicUserProfile>>(
        `/api/v1/users/${encodeURIComponent(userId)}/profile`,
      ).catch(unavailable)
    : null;
  const viewer = await session;
  const isOwnProfile = viewer.id === userId;
  // Links to other profiles come from course cards. Only show courses after verifying the role.
  const [result, details, catalog] = await Promise.all([
    publicProfile,
    isOwnProfile
      ? serverApiRequest<ApiResponse<UserProfile>>(
          "/api/v1/users/me/profile",
        ).catch(unavailable)
      : null,
    validId && (!isOwnProfile || viewer.role !== "STUDENT")
      ? coursesApi.list({ page: 1, limit: 50 }).catch(unavailable)
      : null,
  ]);
  const profile = result?.data;
  if (!profile || profile.id !== userId) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <ProfileBack />
        <div
          role="alert"
          className="rounded-lg border border-[#f2c6cc] bg-[#fdf2f4] p-5 text-sm text-[#a02236]"
        >
          Không thể tải hồ sơ người dùng này.
        </div>
      </div>
    );
  }

  const isInstructor =
    profile.role === "INSTRUCTOR" || profile.role === "ADMIN";
  const ownDetails = details?.data;
  const courses = catalog?.data.items.filter(
    (course) => course.instructorId === profile.id,
  );
  const fullName = [
    ownDetails?.firstName ?? profile.firstName,
    ownDetails?.lastName ?? profile.lastName,
  ]
    .filter(Boolean)
    .join(" ");

  const { email, phoneNumber, dateOfBirth, gender } = ownDetails ?? {};
  const githubUrl = ownDetails?.githubUrl || profile.githubUrl;
  const linkedinUrl = ownDetails?.linkedinUrl || profile.linkedinUrl;
  const bio = ownDetails?.bio ?? profile.bio;

  const hasDetailItems = Boolean(
    email || phoneNumber || dateOfBirth || gender || githubUrl || linkedinUrl,
  );

  return (
    <div className="public-profile-page mx-auto max-w-5xl space-y-6 pb-10 text-[#192b3c]">
      <div className="public-profile-toolbar flex items-center justify-between">
        <ProfileBack />

        {isOwnProfile && (
          <Link
            href={paths.profile}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#00738c] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#005f74]"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Chỉnh sửa hồ sơ</span>
          </Link>
        )}
      </div>

      {/* Thẻ thông tin tổng quan */}
      <div className="public-profile-card rounded-lg border border-[#e7edf1] bg-white p-6">
        <div className="public-profile-hero flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {profile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatarUrl}
                alt={profile.displayName}
                className="h-20 w-20 shrink-0 rounded-full border border-[#d5e3ea] object-cover"
              />
            ) : (
              <div className="public-profile-avatar-fallback flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-[#c5e5ec] bg-[#def2f5] text-xl font-semibold text-[#00687e]">
                {(profile.displayName || "TV").slice(0, 2).toUpperCase()}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-semibold text-[#192b3c]">
                  {profile.displayName || fullName || "Thành viên Lumina"}
                </h1>
                {isInstructor && (
                  <span
                    className="public-profile-verified"
                    title="Đã xác minh giảng viên"
                    aria-label="Đã xác minh giảng viên"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                )}
                <span className="rounded bg-[#e1f4f7] px-2.5 py-0.5 text-xs font-medium text-[#00657d]">
                  {roleLabels[profile.role]}
                </span>
              </div>

              {fullName && (
                <p className="public-profile-full-name mt-1 text-xs text-[#637381]">
                  Họ và tên:{" "}
                  <span className="font-medium text-[#192b3c]">{fullName}</span>
                </p>
              )}

              {profile.createdAt && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#637381]">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Tham gia từ {formatDateVi(profile.createdAt)}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Giới thiệu bản thân — Chỉ hiển thị nếu đã cập nhật */}
        {bio && (
          <div className="public-profile-bio mt-6 border-t border-[#eef2f5] pt-5">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#192b3c]">
              <UserRound className="h-4 w-4 text-[#00738c]" />
              <span>Giới thiệu</span>
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#425563]">
              {bio}
            </p>
          </div>
        )}

        {/* Thông tin chi tiết (chỉ hiện các trường đã có dữ liệu) */}
        {hasDetailItems && (
          <div className="public-profile-links mt-6 border-t border-[#eef2f5] pt-5">
            <h2 className="text-sm font-semibold text-[#192b3c]">
              Thông tin công khai
            </h2>
            <dl className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 text-sm">
              {email && (
                <div className="flex items-center gap-2.5 text-[#425563]">
                  <Mail className="h-4 w-4 shrink-0 text-[#00738c]" />
                  <div>
                    <dt className="text-xs text-[#637381]">Email</dt>
                    <dd className="font-medium text-[#192b3c]">{email}</dd>
                  </div>
                </div>
              )}

              {phoneNumber && (
                <div className="flex items-center gap-2.5 text-[#425563]">
                  <Phone className="h-4 w-4 shrink-0 text-[#00738c]" />
                  <div>
                    <dt className="text-xs text-[#637381]">Số điện thoại</dt>
                    <dd className="font-medium text-[#192b3c]">
                      {phoneNumber}
                    </dd>
                  </div>
                </div>
              )}

              {gender && (
                <div className="flex items-center gap-2.5 text-[#425563]">
                  <UserRound className="h-4 w-4 shrink-0 text-[#00738c]" />
                  <div>
                    <dt className="text-xs text-[#637381]">Giới tính</dt>
                    <dd className="font-medium text-[#192b3c]">
                      {GENDER_LABELS[gender]}
                    </dd>
                  </div>
                </div>
              )}

              {dateOfBirth && (
                <div className="flex items-center gap-2.5 text-[#425563]">
                  <Cake className="h-4 w-4 shrink-0 text-[#00738c]" />
                  <div>
                    <dt className="text-xs text-[#637381]">Ngày sinh</dt>
                    <dd className="font-medium text-[#192b3c]">
                      {formatDateVi(dateOfBirth)}
                    </dd>
                  </div>
                </div>
              )}

              {githubUrl && (
                <div className="flex items-center gap-2.5 text-[#425563]">
                  <ExternalLink className="h-4 w-4 shrink-0 text-[#00738c]" />
                  <div className="min-w-0">
                    <dt className="text-xs text-[#637381]">Hồ sơ GitHub</dt>
                    <dd className="truncate">
                      <a
                        href={githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-[#006b84] hover:underline"
                      >
                        {githubUrl}
                      </a>
                    </dd>
                  </div>
                </div>
              )}

              {linkedinUrl && (
                <div className="flex items-center gap-2.5 text-[#425563]">
                  <ExternalLink className="h-4 w-4 shrink-0 text-[#00738c]" />
                  <div className="min-w-0">
                    <dt className="text-xs text-[#637381]">Hồ sơ LinkedIn</dt>
                    <dd className="truncate">
                      <a
                        href={linkedinUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-[#006b84] hover:underline"
                      >
                        {linkedinUrl}
                      </a>
                    </dd>
                  </div>
                </div>
              )}
            </dl>
          </div>
        )}
      </div>

      {/* Thống kê & Danh sách khóa học của Giảng viên */}
      {isInstructor && (
        <>
          <div className="public-profile-courses rounded-lg border border-[#e7edf1] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#eef2f5] pb-4">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#192b3c]">
                <BookOpen className="h-4 w-4 text-[#00738c]" />
                <span>
                  Khóa học của giảng viên {courses && `(${courses.length})`}
                </span>
              </h2>
            </div>

            {!courses ? (
              <p role="alert" className="py-8 text-center">
                Không tải được danh sách khóa học.
              </p>
            ) : courses.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#637381]">
                Giảng viên hiện chưa xuất bản khóa học công khai nào.
              </p>
            ) : (
              <ul className="course-horizontal-card-list">
                {courses.map((course) => (
                  <li key={course.id}>
                    <CourseHorizontalCard
                      course={course}
                      instructor={profile}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function PublicUserProfilePage(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Profile {...props} />
    </Suspense>
  );
}
