import "server-only";

import { cacheLife } from "next/cache";
import { apiRequest } from "@/lib/api-client";
import type { ApiResponse, Course, CourseQuery, PageData } from "@/lib/types";

export async function loadPublicCourses(query: CourseQuery) {
  "use cache";
  cacheLife({ revalidate: 300, expire: 3600 });
  const response = await apiRequest<ApiResponse<PageData<Course>>>(
    "/api/v1/courses",
    { query },
  );
  return response.data;
}

type PublicCourseDetail = Course & { instructorDisplayName?: string | null };

export async function loadPublicCourse(courseId: string) {
  "use cache";
  cacheLife({ revalidate: 300, expire: 3600 });
  const response = await apiRequest<ApiResponse<PublicCourseDetail>>(
    `/api/v1/courses/${encodeURIComponent(courseId)}`,
    { query: { includeInstructor: true } },
  );
  return response.data;
}
