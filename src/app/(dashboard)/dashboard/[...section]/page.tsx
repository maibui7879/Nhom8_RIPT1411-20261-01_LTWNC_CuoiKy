import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { DashboardSection } from "@/components/layout/dashboard-section";
import { getDashboardRoute } from "@/route";
import { requireUser } from "@/lib/require-user";

async function Section({ params }: { params: Promise<{ section: string[] }> }) {
  const { section } = await params;
  const href = `/dashboard/${section.join("/")}`;
  if (href === "/dashboard/instructor/learners")
    redirect("/dashboard/instructor/reports");
  const route = getDashboardRoute(href);
  if (!route) notFound();
  if (!route.public) await requireUser(href, route.roles);
  return <DashboardSection href={href} />;
}

export default function DashboardSectionPage({
  params,
}: {
  params: Promise<{ section: string[] }>;
}) {
  return (
    <Suspense fallback={<LoadingSpinner label="Đang tải trang…" />}>
      <Section params={params} />
    </Suspense>
  );
}
