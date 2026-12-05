import type { CourseOutlineData } from "@/lib/contracts/course";
import { coursesApi } from "@/features/courses/api";
import type { Course, CourseQuery, CreateCourseInput } from "@/lib/types";
import { unwrapApiResponse } from "./api-result";

export const courseService = {
  async listCourses(query?: CourseQuery, signal?: AbortSignal) {
    return unwrapApiResponse(coursesApi.list(query, signal));
  },

  async getCourse(courseId: string): Promise<Course> {
    return unwrapApiResponse(coursesApi.get(courseId));
  },

  async getCourseOutline(courseId: string): Promise<CourseOutlineData> {
    return unwrapApiResponse(coursesApi.getOutline(courseId));
  },

  async createCourse(input: CreateCourseInput): Promise<Course> {
    return unwrapApiResponse(coursesApi.create(input));
  },

  async updateCourse(
    courseId: string,
    input: Partial<CreateCourseInput> & { expectedVersion: number },
  ): Promise<Course> {
    return unwrapApiResponse(coursesApi.update(courseId, input));
  },

  deleteCourse(courseId: string, expectedVersion: number) {
    return coursesApi.remove(courseId, expectedVersion);
  },

  async listInstructorCourses(
    query?: CourseQuery & { status?: Course["status"] },
  ) {
    return unwrapApiResponse(coursesApi.listInstructorCourses(query));
  },

  async enrollInCourse(courseId: string) {
    return unwrapApiResponse(coursesApi.enroll(courseId));
  },

  async listMyEnrollments(
    query?: { page?: number; limit?: number },
    signal?: AbortSignal,
  ) {
    return unwrapApiResponse(coursesApi.getMyEnrollments(query, signal));
  },

  cancelEnrollment(enrollmentId: string) {
    return coursesApi.cancelEnrollment(enrollmentId);
  },
};
