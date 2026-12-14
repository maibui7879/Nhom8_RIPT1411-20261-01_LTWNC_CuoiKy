import { Suspense } from "react";
import { unstable_rethrow } from "next/navigation";
import Loading from "@/app/loading";
import type { AdminRoleRequestData } from "@/features/users/types";
import { requireUser } from "@/lib/require-user";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse } from "@/lib/types";
import { paths } from "@/route/paths";
import TeacherRequestsClient from "./teacher-requests-client";

async function TeacherRequests() {
  const [viewer, response] = await Promise.all([
    requireUser(paths.teacherRequests, ["ADMIN"]),
    serverApiRequest<ApiResponse<AdminRoleRequestData[]>>(
      "/api/v1/admin/users/role-requests",
      { signal: AbortSignal.timeout(2000) },
    ).catch((error) => {
      unstable_rethrow(error);
      // Allow the client to retry after a session refresh or timeout.
      return null;
    }),
  ]);
  return (
    <TeacherRequestsClient key={viewer.id} initial={response?.data ?? null} />
  );
}

export default function TeacherRequestsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <TeacherRequests />
    </Suspense>
  );
}
