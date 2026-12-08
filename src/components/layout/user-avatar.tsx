"use client";

import Image from "next/image";
import { useState } from "react";

function isAvatarUrl(value: string | null | undefined): value is string {
  const trimmed = value?.trim();
  if (!trimmed || trimmed.startsWith("//")) return false;
  if (!trimmed.startsWith("/") && !/^https?:\/\//i.test(trimmed)) {
    return false;
  }

  try {
    const url = new URL(trimmed, "http://avatar.local");
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function getAvatarInitial(name: string | null | undefined): string {
  const firstCharacter = Array.from(name?.trim() ?? "")[0];
  return firstCharacter?.toUpperCase() ?? "?";
}

export function UserAvatar({
  name,
  avatarUrl,
}: {
  name: string;
  avatarUrl?: string | null;
}) {
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const canRenderImage =
    isAvatarUrl(avatarUrl) && failedAvatarUrl !== avatarUrl;

  return (
    <span className="shell-avatar overflow-hidden" aria-hidden="true">
      {canRenderImage ? (
        <Image
          src={avatarUrl}
          alt=""
          width={40}
          height={40}
          unoptimized
          className="shell-avatar object-cover"
          onError={() => setFailedAvatarUrl(avatarUrl)}
        />
      ) : (
        getAvatarInitial(name)
      )}
    </span>
  );
}
