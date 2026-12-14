"use client";

import Image from "next/image";
import { cloudinaryImageUrl } from "@/lib/cloudinary/delivery";
import Link from "next/link";
import { createContext, useContext, useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { usersApi } from "@/features/users/api";
import type { PublicUserProfile } from "@/lib/contracts/identity";
import { paths } from "@/route/paths";

// Per-render promises let cards paint before all instructor profiles arrive.
const Profiles = createContext<
  Record<string, Promise<PublicUserProfile | null>> | undefined
>(undefined);
export const InstructorProfiles = Profiles.Provider;

// Share only in-flight requests: cards by the same author make one request.
const requests = new Map<string, Promise<PublicUserProfile>>();
function loadProfile(id: string) {
  const existing = requests.get(id);
  if (existing) return existing;
  const request = usersApi
    .getPublicProfile(id)
    .then(({ data }) => data)
    .finally(() => requests.delete(id));
  requests.set(id, request);
  return request;
}

export function CourseInstructor({
  instructorId,
  initialProfile,
  publicName,
}: {
  instructorId: string;
  initialProfile?: PublicUserProfile;
  publicName?: string | null;
}) {
  const pending = useContext(Profiles)?.[instructorId];
  const initial =
    initialProfile?.id === instructorId ? initialProfile : undefined;
  const [result, setResult] = useState<{
    id: string;
    profile: PublicUserProfile | null;
  } | null>(null);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  useEffect(() => {
    if (initial || publicName !== undefined) return;
    let cancelled = false;
    // A streamed React thenable may not support chaining directly.
    Promise.resolve(pending)
      .then((profile) => profile ?? loadProfile(instructorId))
      .then((profile) => {
        if (!cancelled) setResult({ id: instructorId, profile });
      })
      .catch(() => {
        if (!cancelled) setResult({ id: instructorId, profile: null });
      });
    return () => {
      cancelled = true;
    };
  }, [instructorId, initial, pending, publicName]);
  const profile =
    initial ?? (result?.id === instructorId ? result.profile : null);
  const name =
    publicName?.trim() ||
    profile?.displayName?.trim() ||
    [profile?.lastName, profile?.firstName].filter(Boolean).join(" ");
  const avatar = profile?.avatarUrl;
  const validAvatar =
    avatar &&
    avatar !== failedImage &&
    (/^https?:\/\//i.test(avatar) ||
      (avatar.startsWith("/") && !avatar.startsWith("//")));
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((word) => word[0])
    .join("")
    .toLocaleUpperCase("vi");
  return (
    <div
      className="course-instructor"
      aria-label={
        name ? `Giảng viên: ${name}` : "Thông tin giảng viên chưa khả dụng"
      }
    >
      <Link
        className="course-instructor-link"
        href={paths.userProfile(instructorId)}
        prefetch={publicName !== undefined ? false : undefined}
        aria-label={
          name ? `Xem hồ sơ giảng viên ${name}` : "Xem hồ sơ giảng viên"
        }
      >
        <span className="course-instructor-avatar" aria-hidden="true">
          {validAvatar ? (
            <Image
              src={cloudinaryImageUrl(avatar, 96)}
              alt=""
              width={32}
              height={32}
              unoptimized
              onError={() => setFailedImage(avatar)}
            />
          ) : (
            initials || <UserRound size={17} />
          )}
        </span>
        <span className="course-instructor-copy">
          <small>Giảng viên</small>
          <span>
            {name ||
              (publicName !== undefined
                ? "Đăng nhập để xem hồ sơ"
                : result?.id === instructorId
                  ? "Chưa tải được thông tin"
                  : "Đang tải…")}
          </span>
        </span>
      </Link>
    </div>
  );
}
