import { Suspense } from "react";
import { unstable_rethrow } from "next/navigation";
import Loading from "@/app/loading";
import type { RoleRequestData, UserProfile } from "@/features/users/types";
import { requireUser } from "@/lib/require-user";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse } from "@/lib/types";
import { paths } from "@/route/paths";
import TeacherApplication from "./teacher-application";

async function loadApplication() {
  const signal = AbortSignal.timeout(2000);
  try {
    const [profile, requests] = await Promise.all([
      serverApiRequest<ApiResponse<UserProfile>>("/api/v1/users/me/profile", {
        signal,
      }),
      serverApiRequest<ApiResponse<RoleRequestData[]>>(
        "/api/v1/users/me/role-requests",
        { signal },
      ),
    ]);
    return { profile: profile.data, requests: requests.data ?? [] };
  } catch (error) {
    unstable_rethrow(error);
    // The client retries through the existing session refresh flow.
    return null;
  }
}

async function Application() {
  const [user, result] = await Promise.all([
    requireUser(paths.becomeTeacher),
    loadApplication(),
  ]);
  if (
    !result ||
    result.profile.id !== user.id ||
    result.profile.role !== user.role
  ) {
    return <TeacherApplication key={user.id} initial={null} />;
  }
  const { displayName, email, phoneNumber, role, linkedinUrl, githubUrl } =
    result.profile;
  return (
    <TeacherApplication
      key={user.id}
      initial={{
        profile: {
          displayName,
          email,
          phoneNumber,
          role,
          linkedinUrl,
          githubUrl,
        },
        requests: result.requests.filter(
          (request) => request.userId === user.id,
        ),
      }}
    />
  );
}

export default function BecomeTeacherPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Application />
    </Suspense>
  );
}
