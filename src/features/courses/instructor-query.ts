import type { InstructorCourseQuery } from "@/lib/contracts/course";
import type { CatalogSearchParams } from "./catalog-query";
import { paths } from "@/route/paths";

export const instructorStatuses = {
  DRAFT: "Bản nháp",
  IN_REVIEW: "Chờ duyệt",
  PUBLISHED: "Đã xuất bản",
  REJECTED: "Cần chỉnh sửa",
} as const;
export type InstructorStatus = keyof typeof instructorStatuses;
export function instructorQuery(
  params: CatalogSearchParams,
): InstructorCourseQuery {
  const raw = typeof params.page === "string" ? Number(params.page) : 1;
  const status =
    typeof params.status === "string" &&
    Object.hasOwn(instructorStatuses, params.status)
      ? (params.status as InstructorStatus)
      : undefined;
  const order = typeof params.order === "string" ? params.order : "";
  const valid = [
    "createdAt:desc",
    "createdAt:asc",
    "title:asc",
    "title:desc",
  ].includes(order);
  return {
    page: Number.isSafeInteger(raw) && raw > 0 && raw <= 100000 ? raw : 1,
    limit: 9,
    search:
      typeof params.search === "string"
        ? params.search.trim().slice(0, 200)
        : undefined,
    status,
    sort: valid && order.startsWith("title:") ? "title" : "createdAt",
    direction: valid && order.endsWith(":asc") ? "asc" : "desc",
  };
}
export function instructorHref(
  query: InstructorCourseQuery,
  status = query.status,
  page = 1,
): string {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (status) params.set("status", status);
  params.set(
    "order",
    `${query.sort ?? "createdAt"}:${query.direction ?? "desc"}`,
  );
  if (page > 1) params.set("page", String(page));
  return `${paths.instructorCourses}?${params}`;
}
