import { Suspense } from "react";
import { unstable_rethrow } from "next/navigation";
import Loading from "@/app/loading";
import { requireUser } from "@/lib/require-user";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse, PageData } from "@/lib/types";
import type { UserSummary } from "@/lib/contracts/identity";
import { paths } from "@/route/paths";
import UsersClient from "./users-client";

async function Users() {
  const limit = 15;
  const [viewer, response] = await Promise.all([
    requireUser(paths.adminUsers, ["ADMIN"]),
    serverApiRequest<ApiResponse<PageData<UserSummary>>>(
      "/api/v1/admin/users",
      {
        query: { page: 1, limit },
        signal: AbortSignal.timeout(2000),
      },
    ).catch((error) => {
      unstable_rethrow(error);
      // Retry in the browser if the session needs refreshing or the preload times out.
      return null;
    }),
  ]);
  return (
    <UsersClient
      key={viewer.id}
      viewerId={viewer.id}
      limit={limit}
      initial={response?.data ?? null}
    />
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Users />
    </Suspense>
  );
}
