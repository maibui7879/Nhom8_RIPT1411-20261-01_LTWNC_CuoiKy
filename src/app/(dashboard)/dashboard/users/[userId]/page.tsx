"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  ExternalLink,
  Layers,
  Loader2,
  UserRound,
} from "lucide-react";
import { coursesApi } from "@/features/courses/api";
import { usersApi } from "@/features/users/api";
import type { PublicUserProfile } from "@/features/users/types";
import { ApiClientError } from "@/lib/api-client";
import type { Course } from "@/lib/types";
import { roleLabels } from "@/route/dashboard";
import { paths } from "@/route/paths";

const LEVEL_LABELS: Record<string, string> = {
  BEGINNER: "Cơ bản",
  INTERMEDIATE: "Trung cấp",
  ADVANCED: "Nâng cao",
  ALL_LEVELS: "Mọi trình độ",
};

function formatDateVi(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("vi-VN");
}

export default function PublicUserProfilePage() {
  const params = useParams<{ userId: string }>();
  const router = useRouter();
  const userId = params.userId;

  const [profile, setProfile] = useState<PublicUserProfile | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const profileRes = await usersApi.getPublicProfile(userId);
        if (!active) return;
        const userData = profileRes.data;
        setProfile(userData);

        if (userData.role === "INSTRUCTOR" || userData.role === "ADMIN") {
          const coursesRes = await coursesApi.list({ page: 1, limit: 50 });
          if (!active) return;
          const authored = (coursesRes.data.items ?? []).filter((c) => c.instructorId === userData.id);
          setCourses(authored);
        }
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Không thể tải hồ sơ người dùng này.",
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  if (loading) {
    return (
      <div className="flex min-h-[360px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#00738c]" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#006b84] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại</span>
        </button>
        <div className="rounded-lg border border-[#f2c6cc] bg-[#fdf2f4] p-5 text-sm text-[#a02236]">
          {error ?? "Không tìm thấy thông tin thành viên."}
        </div>
      </div>
    );
  }

  const isInstructor =
    profile.role === "INSTRUCTOR" || profile.role === "ADMIN";
  const uniqueCategories = new Set(
    courses.map((c) => c.category).filter(Boolean),
  ).size;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10 text-[#192b3c]">
      <div>
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#006b84] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại trang trước</span>
        </button>
      </div>

      {/* Thẻ thông tin tổng quan */}
      <div className="rounded-lg border border-[#e7edf1] bg-white p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {profile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatarUrl}
                alt={profile.displayName}
                className="h-20 w-20 shrink-0 rounded-full border border-[#d5e3ea] object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-[#c5e5ec] bg-[#def2f5] text-xl font-semibold text-[#00687e]">
                {(profile.displayName || "TV").slice(0, 2).toUpperCase()}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-semibold text-[#192b3c]">
                  {profile.displayName}
                </h1>
                <span className="rounded bg-[#e1f4f7] px-2.5 py-0.5 text-xs font-medium text-[#00657d]">
                  {roleLabels[profile.role]}
                </span>
              </div>

              {(profile.firstName || profile.lastName) && (
                <p className="mt-1 text-xs text-[#637381]">
                  Họ và tên:{" "}
                  {[profile.firstName, profile.lastName]
                    .filter(Boolean)
                    .join(" ")}
                </p>
              )}

              <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#637381]">
                <Calendar className="h-3.5 w-3.5" />
                <span>Tham gia từ {formatDateVi(profile.createdAt)}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {profile.githubUrl && (
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#d5e3ea] bg-[#f8fbfc] px-3 py-2 text-xs font-medium text-[#192b3c] hover:bg-[#eef6f9]"
              >
                <span>Hồ sơ GitHub</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#00738c]" />
              </a>
            )}
            {profile.linkedinUrl && (
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#d5e3ea] bg-[#f8fbfc] px-3 py-2 text-xs font-medium text-[#192b3c] hover:bg-[#eef6f9]"
              >
                <span>Hồ sơ LinkedIn</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#00738c]" />
              </a>
            )}
          </div>
        </div>

        {/* Giới thiệu bản thân */}
        <div className="mt-6 border-t border-[#eef2f5] pt-5">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#192b3c]">
            <UserRound className="h-4 w-4 text-[#00738c]" />
            <span>Giới thiệu</span>
          </h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#425563]">
            {profile.bio ||
              "Thành viên này chưa cập nhật phần giới thiệu cá nhân."}
          </p>
        </div>
      </div>

      {/* Thống kê & Danh sách khóa học của Giảng viên */}
      {isInstructor && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-[#e7edf1] bg-white p-5">
              <p className="text-xs text-[#637381]">Khóa học đang giảng dạy</p>
              <p className="mt-1.5 text-2xl font-semibold text-[#192b3c]">
                {courses.length}
              </p>
            </div>
            <div className="rounded-lg border border-[#e7edf1] bg-white p-5">
              <p className="text-xs text-[#637381]">Lĩnh vực chuyên môn</p>
              <p className="mt-1.5 text-2xl font-semibold text-[#192b3c]">
                {uniqueCategories}
              </p>
            </div>
            <div className="rounded-lg border border-[#e7edf1] bg-white p-5">
              <p className="text-xs text-[#637381]">Trạng thái giảng dạy</p>
              <p className="mt-1.5 text-base font-semibold text-[#216b5c]">
                Đã xác minh chuyên môn
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[#e7edf1] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#eef2f5] pb-4">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#192b3c]">
                <BookOpen className="h-4 w-4 text-[#00738c]" />
                <span>Khóa học của giảng viên ({courses.length})</span>
              </h2>
            </div>

            {courses.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#637381]">
                Giảng viên hiện chưa xuất bản khóa học công khai nào.
              </p>
            ) : (
              <ul className="divide-y divide-[#eef2f5]">
                {courses.map((course) => (
                  <li
                    key={course.id}
                    className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#637381]">
                        {course.category && (
                          <span className="inline-flex items-center gap-1 rounded bg-[#eef8fb] px-2 py-0.5 font-medium text-[#006b84]">
                            <Layers className="h-3 w-3" />
                            {course.category}
                          </span>
                        )}
                        {course.level && (
                          <span>
                            {LEVEL_LABELS[course.level] ?? course.level}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-semibold text-[#192b3c]">
                        <Link
                          href={paths.course(course.id)}
                          className="hover:text-[#006b84] hover:underline"
                        >
                          {course.title}
                        </Link>
                      </h3>

                      {course.description && (
                        <p className="line-clamp-2 text-xs leading-relaxed text-[#637381]">
                          {course.description}
                        </p>
                      )}
                    </div>

                    <Link
                      href={paths.course(course.id)}
                      className="shrink-0 rounded-md bg-[#e1f4f7] px-3.5 py-2 text-xs font-semibold text-[#00657d] hover:bg-[#cdecf2]"
                    >
                      Xem khóa học
                    </Link>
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