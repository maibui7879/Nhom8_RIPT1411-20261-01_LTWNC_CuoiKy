export const paths = {
  login: "/login",
  restoreSession: "/auth/restore",
  dashboard: "/dashboard",
  publicCourses: "/courses",
  progress: "/dashboard/progress",
  courses: "/dashboard/courses",
  myLearning: "/dashboard/my-learning",
  myQuizzes: "/dashboard/my-quizzes",
  becomeTeacher: "/dashboard/become-teacher",
  adminUsers: "/dashboard/admin/users",
  teacherRequests: "/dashboard/admin/teacher-requests",
  teacherRequestDetail: (requestId: string) =>
    `/dashboard/admin/teacher-requests/${encodeURIComponent(requestId)}`,
  instructorCourses: "/dashboard/instructor/courses",
  instructorQuizzes: "/dashboard/instructor/quizzes",
  newQuiz: "/dashboard/instructor/quizzes/new",
  editQuiz: (quizId: string) =>
    `/dashboard/instructor/quizzes/${encodeURIComponent(quizId)}/edit`,
  manageCourse: (courseId: string, itemId?: string) =>
    `/dashboard/instructor/courses/${encodeURIComponent(courseId)}${itemId ? `?item=${encodeURIComponent(itemId)}` : ""}`,
  courseApprovals: "/dashboard/admin/course-approvals",
  reviewCourse: (courseId: string, revisionId?: string) =>
    `/dashboard/admin/course-approvals/${encodeURIComponent(courseId)}${revisionId ? `?revisionId=${encodeURIComponent(revisionId)}` : ""}`,
  newCourse: "/dashboard/instructor/courses/new",
  editCourse: (courseId: string, revisionId?: string) =>
    `/dashboard/instructor/courses/${encodeURIComponent(courseId)}/edit${revisionId ? `?revisionId=${encodeURIComponent(revisionId)}` : ""}`,
  courseUpdates: (courseId: string) =>
    `/dashboard/instructor/courses/${encodeURIComponent(courseId)}/updates`,
  // Legacy URL only; the Explore page has been removed.
  explore: "/dashboard/explore",
  profile: "/dashboard/profile",
  userProfile: (userId: string) =>
    `/dashboard/users/${encodeURIComponent(userId)}`,
  notifications: "/dashboard/notifications",
  course: (courseId: string) =>
    `/dashboard/courses/${encodeURIComponent(courseId)}`,
  certificates: (courseId?: string) =>
    `/dashboard/certificates${courseId ? `?courseId=${encodeURIComponent(courseId)}` : ""}`,
  publicCourse: (courseId: string) =>
    `/courses/${encodeURIComponent(courseId)}`,
  learn: (courseId: string, itemId?: string) =>
    `/dashboard/courses/${encodeURIComponent(courseId)}/learn${itemId ? `?item=${encodeURIComponent(itemId)}` : ""}`,
} as const;

// Retained for existing callers; no dashboard URL is public.
export function isPublicDashboardPath(_pathname: string) {
  void _pathname;
  return false;
}

export function loginForCourse(courseId: string) {
  return `${paths.login}?next=${encodeURIComponent(paths.course(courseId))}`;
}
