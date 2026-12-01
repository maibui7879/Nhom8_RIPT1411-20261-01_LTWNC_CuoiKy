import { authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse } from "@/lib/types";
import type {
  CourseReviewData,
  CourseRevisionData,
  ReviewCourseRequest,
  ReviewCourseRevisionRequest,
} from "@/lib/contracts/course";

export const courseReviewApi = {
  reviewCourse(courseId: string, body: ReviewCourseRequest) {
    return authenticatedApiRequest<ApiResponse<CourseReviewData>>(
      `/api/v1/admin/courses/${encodeURIComponent(courseId)}/review`,
      { method: "POST", body },
    );
  },
  reviewRevision(revisionId: string, body: ReviewCourseRevisionRequest) {
    return authenticatedApiRequest<ApiResponse<CourseRevisionData>>(
      `/api/v1/admin/course-revisions/${encodeURIComponent(revisionId)}/review`,
      { method: "POST", body },
    );
  },
};
