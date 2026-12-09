import "server-only";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse } from "@/lib/types";
import type {
  InstructorCourseQuery,
  InstructorCourseWorkData,
} from "@/lib/contracts/course";

export async function loadInstructorCourses(query: InstructorCourseQuery) {
  return (
    await serverApiRequest<ApiResponse<InstructorCourseWorkData>>(
      "/api/v1/instructor/course-work",
      { query },
    )
  ).data;
}
