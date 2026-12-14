import { Suspense } from "react";
import { unstable_rethrow } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { UserProfile } from "@/features/users/types";
import { requireUser } from "@/lib/require-user";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse } from "@/lib/types";
import { paths } from "@/route/paths";
import ProfileClient from "./profile-client";

async function AccountProfile() {
  const [user, response] = await Promise.all([
    requireUser(paths.profile),
    serverApiRequest<ApiResponse<UserProfile>>("/api/v1/users/me/profile", {
      signal: AbortSignal.timeout(2000),
    }).catch((error) => {
      unstable_rethrow(error);
      // Keep the browser request as a fallback for session refresh or timeout.
      return null;
    }),
  ]);
  const profile = response?.data;
  return (
    <ProfileClient
      key={user.id}
      initialProfile={profile?.id === user.id ? profile : null}
    />
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <Loader2
          className="mx-auto my-16 animate-spin"
          aria-label="Đang tải hồ sơ"
        />
      }
    >
      <AccountProfile />
    </Suspense>
  );
}
