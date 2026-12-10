import type { Metadata } from "next";
import "@/app/styles/catalog.css";
import "@/app/styles/course-management.css";
import "@/app/styles/course-detail-learning.css";
import "@/app/styles/course-editor.css";
import "@/app/styles/discussions-and-learning.css";
import "@/app/styles/admin-review.css";
import "@/app/styles/shared-components.css";
import "@/app/styles/catalog-enhancements.css";
import "@/app/styles/editor-forms.css";
import "@/app/styles/profile-and-notifications.css";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export { AuthenticatedMainLayout as default } from "@/components/layout/authenticated-main-layout";
