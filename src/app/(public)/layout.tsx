import "@/app/styles/catalog.css";
import "@/app/styles/course-detail-learning.css";
import "@/app/styles/shared-components.css";
import "@/app/styles/catalog-enhancements.css";
import "@/app/styles/public-courses.css";
import Link from "next/link";
import { paths } from "@/route/paths";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="public-courses-shell">
      <header className="public-courses-header">
        <div className="public-courses-header-inner">
          <Link href={paths.publicCourses} className="public-courses-brand">
            LuminaLMS
          </Link>
          <Link href={paths.login} className="public-courses-login">
            Đăng nhập
          </Link>
        </div>
      </header>
      {children}
    </div>
  );
}
import type { ReactNode } from "react";
