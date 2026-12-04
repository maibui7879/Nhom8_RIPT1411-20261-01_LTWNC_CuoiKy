import type { LearningStatus } from "@/lib/contracts/learning";
import { paths } from "@/route/paths";

export type ProgressSearchParams = {
  q?: string | string[];
  status?: string | string[];
  courseId?: string | string[];
};

export const progressStatuses = [
  "NOT_STARTED",
  "IN_PROGRESS",
  "COMPLETED",
  "OUTDATED",
  "RESET",
] as const satisfies readonly LearningStatus[];

export function readProgressQuery(params: ProgressSearchParams) {
  return {
    q: typeof params.q === "string" ? params.q.trim().slice(0, 120) : "",
    status:
      progressStatuses.find((status) => status === params.status) ?? "ALL",
    courseId:
      typeof params.courseId === "string" ? params.courseId.toLowerCase() : "",
  };
}

export function progressHref(query: {
  q?: string;
  status?: string;
  courseId?: string;
}) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status && query.status !== "ALL")
    params.set("status", query.status);
  if (query.courseId) params.set("courseId", query.courseId);
  return `${paths.progress}${params.size ? `?${params}` : ""}${query.courseId ? "#course-progress" : ""}`;
}
