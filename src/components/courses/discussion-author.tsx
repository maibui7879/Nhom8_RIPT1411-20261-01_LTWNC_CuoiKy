"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { usersApi } from "@/features/users/api";
import type { PublicUserProfile } from "@/lib/contracts/identity";

const requests = new Map<string, Promise<PublicUserProfile>>();
export function DiscussionAuthor({
  userId,
  courseInstructorId,
}: {
  userId: string;
  courseInstructorId?: string;
}) {
  const [profile, setProfile] = useState<PublicUserProfile | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let request = requests.get(userId);
    if (!request) {
      request = usersApi
        .getPublicProfile(userId)
        .then(({ data }) => data)
        .finally(() => requests.delete(userId));
      requests.set(userId, request);
    }
    request
      .then((data) => {
        if (active) setProfile(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userId]);
  const name =
    profile?.displayName ||
    [profile?.lastName, profile?.firstName].filter(Boolean).join(" ") ||
    "Người dùng";
  const avatar = profile?.avatarUrl;
  const safe =
    avatar &&
    !failed &&
    (/^https?:\/\//i.test(avatar) ||
      (avatar.startsWith("/") && !avatar.startsWith("//")));
  return (
    <span className="discussion-author">
      <span className="discussion-avatar">
        {safe ? (
          <Image
            src={avatar}
            alt=""
            width={32}
            height={32}
            unoptimized
            onError={() => setFailed(true)}
          />
        ) : (
          <UserRound size={17} aria-hidden="true" />
        )}
      </span>
      <strong>{name}</strong>
      {profile?.role === "INSTRUCTOR" &&
        courseInstructorId?.toLowerCase() === userId.toLowerCase() && (
          <small>Giảng viên</small>
        )}
    </span>
  );
}
