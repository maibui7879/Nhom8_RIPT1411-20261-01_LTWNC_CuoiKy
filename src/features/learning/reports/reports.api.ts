import { authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse, Course, PageData } from "@/lib/types";
import type { PublicUserProfile } from "@/lib/contracts/identity";

export function reportSignal(signal: AbortSignal) {
  return AbortSignal.any([signal, AbortSignal.timeout(25_000)]);
}

export const reportsApi = {
  async courses(page: number, search: string, signal: AbortSignal) {
    return (
      await authenticatedApiRequest<ApiResponse<PageData<Course>>>(
        "/api/v1/instructor/courses",
        {
          query: {
            page,
            limit: 20,
            search: search || undefined,
            sort: "title",
            direction: "asc",
          },
          signal: reportSignal(signal),
        },
      )
    ).data;
  },
  async course(id: string, signal: AbortSignal) {
    return (
      await authenticatedApiRequest<ApiResponse<Course>>(
        `/api/v1/instructor/courses/${encodeURIComponent(id)}`,
        { signal: reportSignal(signal) },
      )
    ).data;
  },
  async profiles(ids: string[], signal: AbortSignal) {
    const profiles: Record<string, PublicUserProfile> = {};
    let next = 0;
    await Promise.all(
      Array.from({ length: Math.min(ids.length, 4) }, async () => {
        while (next < ids.length) {
          const id = ids[next++];
          signal.throwIfAborted();
          try {
            const result = await authenticatedApiRequest<
              ApiResponse<PublicUserProfile>
            >(`/api/v1/users/${encodeURIComponent(id)}`, {
              signal: reportSignal(signal),
            });
            profiles[id] = result.data;
          } catch (error) {
            signal.throwIfAborted();
            // Public profile may be unavailable; progress remains useful by user ID.
            if (
              error instanceof Error &&
              "status" in error &&
              error.status === 401
            )
              throw error;
          }
        }
      }),
    );
    return profiles;
  },
};
