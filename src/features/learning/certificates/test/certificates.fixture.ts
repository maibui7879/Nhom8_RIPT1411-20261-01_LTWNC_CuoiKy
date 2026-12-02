import type {
  CertificateData,
  CourseProgressData,
} from "@/lib/contracts/learning";
import type { EnrolledCourseData } from "@/lib/contracts/course";

export const viewerId = "student";
export const courseId = "course";
export function certificate(
  overrides: Partial<CertificateData> = {},
): CertificateData {
  return {
    id: "certificate-1",
    userId: viewerId,
    courseId,
    enrollmentId: "enrollment-1",
    contentVersion: 1,
    status: "ACTIVE",
    supersededByCertificateId: null,
    issuedAt: "2026-12-01T19:00:00Z",
    verificationCode: "a".repeat(32),
    downloadUrl: "http://example.test/pdf",
    ...overrides,
  };
}
export function enrollment(
  overrides: Partial<EnrolledCourseData["enrollment"]> = {},
): EnrolledCourseData {
  return {
    enrollment: {
      enrollmentId: "enrollment-1",
      userId: viewerId,
      courseId,
      status: "ACTIVE",
      contentVersion: 1,
      enrolledAt: "2026-11-01T00:00:00Z",
      ...overrides,
    },
    course: {
      id: courseId,
      instructorId: "teacher",
      title: "Khóa học tiếng Việt",
      description: "",
      thumbnailUrl: null,
      status: "PUBLISHED",
      moderationStatus: "ACTIVE",
      version: 1,
      contentVersion: 1,
      createdAt: "2026-11-01T00:00:00Z",
      updatedAt: "2026-11-01T00:00:00Z",
    },
  };
}
export function progress(
  overrides: Partial<CourseProgressData> = {},
): CourseProgressData {
  return {
    userId: viewerId,
    courseId,
    enrollmentId: "enrollment-1",
    contentVersion: 1,
    status: "COMPLETED",
    completedRequiredItems: 1,
    totalRequiredItems: 1,
    progressPercent: 100,
    completedRequiredLessons: 1,
    totalRequiredLessons: 1,
    lessonProgressPercent: 100,
    passedRequiredAssessments: 1,
    totalRequiredAssessments: 1,
    completedAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}
export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
