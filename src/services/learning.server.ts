import "server-only";
import type { CoursePlayerData } from "@/features/courses/learning-types";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse, PageData } from "@/lib/types";
import type {
  CourseOutlineData,
  ChapterOutline,
  LessonOutline,
} from "@/lib/contracts/course";
import type {
  CertificateData,
  CourseProgressData,
  CourseChapterAccessData,
  LearningResumeData,
  LessonProgressData,
} from "@/lib/contracts/learning";

/** Authenticated server-side mappings. The access token stays in server cookies. */
export const learningServer = {
  async getMyCertificates(page: number, limit: number, signal: AbortSignal) {
    const response = await serverApiRequest<
      ApiResponse<PageData<CertificateData>>
    >("/api/v1/learning/me/certificates", { query: { page, limit }, signal });
    return response.data;
  },
  async getPlayerProgress(courseId: string, itemId?: string) {
    const response = await serverApiRequest<
      ApiResponse<CourseProgressData & { player: CoursePlayerData }>
    >(`/api/v1/learning/courses/${encodeURIComponent(courseId)}/progress`, {
      query: { includePlayer: true, itemId },
    });
    return response.data;
  },
  async getCourseProgress(courseId: string): Promise<CourseProgressData> {
    const response = await serverApiRequest<ApiResponse<CourseProgressData>>(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/progress`,
    );
    return response.data;
  },
  async getChapterAccess(courseId: string): Promise<CourseChapterAccessData> {
    const response = await serverApiRequest<
      ApiResponse<CourseChapterAccessData>
    >(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/chapters/access`,
    );
    return response.data;
  },
  async getResume(courseId: string): Promise<LearningResumeData | null> {
    const response = await serverApiRequest<
      ApiResponse<LearningResumeData | null>
    >(`/api/v1/learning/courses/${encodeURIComponent(courseId)}/resume`);
    return response.data;
  },
  async getLessonProgress(
    lessonId: string,
    courseId?: string,
    contentVersion?: number,
  ): Promise<LessonProgressData> {
    const response = await serverApiRequest<ApiResponse<LessonProgressData>>(
      `/api/v1/learning/lessons/${encodeURIComponent(lessonId)}/progress`,
      { ...(courseId ? { query: { courseId, contentVersion } } : {}) },
    );
    return response.data;
  },
  async getCourseOutlineSummary(courseId: string) {
    type ChapterSummary = Pick<ChapterOutline, "id" | "title"> & {
      lessons: Pick<LessonOutline, "id" | "title">[];
    };
    const { data } = await serverApiRequest<
      ApiResponse<{ chapters: ChapterSummary[] }>
    >(`/api/v1/courses/${encodeURIComponent(courseId)}/outline`, {
      query: { summary: true },
    });
    return data;
  },
  async getCourseOutline(courseId: string): Promise<CourseOutlineData> {
    const response = await serverApiRequest<ApiResponse<CourseOutlineData>>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/outline`,
    );
    return response.data;
  },
};
