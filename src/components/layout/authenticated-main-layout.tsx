import { Suspense, type ReactNode } from "react";
import { MainLayout } from "./main-layout";
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import Loading from "@/app/loading";

type LayoutProps = { children: ReactNode; learning?: boolean };

async function AuthenticatedContent({ children, learning }: LayoutProps) {
  const user = await requireUser(paths.dashboard);
  return (
    <MainLayout initialUser={user} learning={learning}>
      {children}
    </MainLayout>
  );
}

export function AuthenticatedMainLayout({ children, learning }: LayoutProps) {
  return (
    <Suspense fallback={<Loading />}>
      <AuthenticatedContent learning={learning}>
        {children}
      </AuthenticatedContent>
    </Suspense>
  );
}
