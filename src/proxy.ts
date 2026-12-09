import { NextResponse, type NextRequest } from "next/server";
import { paths } from "@/route/paths";

export function proxy(request: NextRequest) {
  if (!request.cookies.has("lms_access")) {
    const url = new URL(
      request.cookies.has("lms_refresh") ? paths.restoreSession : paths.login,
      request.url,
    );
    url.searchParams.set(
      "next",
      request.nextUrl.pathname + request.nextUrl.search,
    );
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}
// Only real pages need the early sign-in redirect. Unmatched paths must reach 404.
export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:section(become-teacher|certificates|courses|my-learning|my-quizzes|notifications|profile|progress)",
    "/dashboard/courses/:courseId",
    "/dashboard/courses/:courseId/learn",
    "/dashboard/users/:userId",
    "/dashboard/admin/:section(course-approvals|teacher-requests|users)",
    "/dashboard/admin/:section(course-approvals|teacher-requests)/:id",
    "/dashboard/instructor/:section(courses|discussions|quizzes|reports)",
    "/dashboard/instructor/courses/:courseId",
    "/dashboard/instructor/courses/:courseId/:section(edit|updates)",
    "/dashboard/instructor/quizzes/new",
    "/dashboard/instructor/quizzes/:quizId/edit",
  ],
};
