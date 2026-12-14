import type { Metadata } from "next";
import { cookies } from "next/headers";
import { DashboardOverview } from "@/components/layout/dashboard-overview";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import {
  CourseCatalog,
  preloadCatalog,
} from "@/components/courses/course-catalog";
import type { CatalogSearchParams } from "@/features/courses/catalog-query";
import { Suspense } from "react";
import { ACCESS_COOKIE } from "@/lib/auth-server";
import { preloadDashboard } from "@/features/learning/dashboard/dashboard.server";
import { requireUser } from "@/lib/require-user";
import { getDashboardRoute, overviewTitles, paths } from "@/route";
import { DashboardLoading } from "@/features/learning/dashboard/dashboard-states";
import { DashboardHeader } from "@/features/learning/dashboard/dashboard-header";

export const metadata: Metadata = {
  title: getDashboardRoute(paths.dashboard)?.title,
};

async function ProtectedOverview({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const cookieStore = await cookies();
  const viewCookie = cookieStore.get("lumina_view_role")?.value;
  const roleHint = preloadDashboard(
    cookieStore.get(ACCESS_COOKIE)?.value,
    viewCookie,
  );
  const query = await searchParams;
  // Start the public catalog alongside session verification. Only the verified
  // role below determines what is rendered.
  if (roleHint === "STUDENT") preloadCatalog(query);
  const user = await requireUser(paths.dashboard);
  const effectiveRole =
    (user.role === "INSTRUCTOR" || user.role === "ADMIN") &&
    viewCookie === "STUDENT"
      ? "STUDENT"
      : user.role;

  if (roleHint !== "STUDENT" && effectiveRole === "STUDENT")
    preloadCatalog(query);
  const catalog =
    effectiveRole === "STUDENT" || typeof query.search === "string" ? (
      <Suspense fallback={<p role="status">Đang tải khóa học…</p>}>
        <CourseCatalog
          searchParams={Promise.resolve(query)}
          basePath={paths.dashboard}
        />
      </Suspense>
    ) : undefined;

  return (
    <div className="dashboard-page">
      {effectiveRole !== "STUDENT" && (
        <header
          className={`dashboard-welcome ${effectiveRole === "INSTRUCTOR" ? "instructor-welcome" : ""}`}
        >
          <div>
            <h1>{overviewTitles[effectiveRole]}</h1>
          </div>
          <Link
            className="reference-button"
            href={
              effectiveRole === "INSTRUCTOR"
                ? "/dashboard/instructor/courses"
                : "/dashboard/admin/users"
            }
          >
            <BookOpen size={17} aria-hidden="true" />
            {effectiveRole === "INSTRUCTOR"
              ? "Quản lý khóa học"
              : "Quản lý người dùng"}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </header>
      )}
      <Suspense
        fallback={
          effectiveRole === "STUDENT" ? (
            <>
              <DashboardHeader displayName={user.displayName} />
              <DashboardLoading />
            </>
          ) : (
            <p role="status">Đang tải dữ liệu tổng quan…</p>
          )
        }
      >
        <DashboardOverview
          role={effectiveRole}
          catalog={catalog}
          displayName={user.displayName}
        />
      </Suspense>
    </div>
  );
}

export default function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  return (
    <Suspense fallback={<p>Đang kiểm tra phiên…</p>}>
      <ProtectedOverview searchParams={searchParams} />
    </Suspense>
  );
}
