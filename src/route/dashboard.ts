import {
  BookOpen,
  LibraryBig,
  ChartNoAxesCombined,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  ShieldCheck,
  Users,
  UserRoundCheck,
  UserRound,
  Bell,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/lib/types";
import { paths } from "./paths";

export interface NavigationItem {
  title: string;
  href: string;
  description: string;
  icon: LucideIcon;
}

export interface DashboardRoute extends NavigationItem {
  public?: boolean;
  roles?: readonly UserRole[];
  sidebarRoles?: readonly UserRole[];
  guestSidebar?: boolean;
}

export const roleLabels: Record<UserRole, string> = {
  STUDENT: "Học viên",
  INSTRUCTOR: "Giảng viên",
  ADMIN: "Quản trị viên",
};

const overview: NavigationItem = {
  title: "Tổng quan",
  href: paths.dashboard,
  description: "Không gian làm việc của bạn.",
  icon: LayoutDashboard,
};

const navigationByRole: Record<UserRole, NavigationItem[]> = {
  STUDENT: [
    overview,
    {
      title: "Khám phá khóa học",
      href: paths.courses,
      description: "Danh sách khóa học đã xuất bản.",
      icon: LibraryBig,
    },
    {
      title: "Khóa học của tôi",
      href: "/dashboard/my-learning",
      description: "Các khóa học bạn đã ghi danh.",
      icon: BookOpen,
    },
    {
      title: "Bài kiểm tra",
      href: "/dashboard/my-quizzes",
      description: "Lượt làm bài và kết quả của bạn.",
      icon: ClipboardCheck,
    },
    {
      title: "Tiến độ học tập",
      href: paths.progress,
      description: "Theo dõi quá trình học và hoàn thành bài.",
      icon: ChartNoAxesCombined,
    },
    {
      title: "Chứng chỉ",
      href: "/dashboard/certificates",
      description: "Chứng chỉ các khóa học đã hoàn thành.",
      icon: GraduationCap,
    },
    {
      title: "Đăng ký giảng viên",
      href: paths.becomeTeacher,
      description: "Đăng ký trở thành Giảng viên và theo dõi hồ sơ.",
      icon: UserRoundCheck,
    },
  ],
  INSTRUCTOR: [
    overview,
    {
      title: "Quản lý khóa học",
      href: "/dashboard/instructor/courses",
      description: "Soạn giáo trình và theo dõi trạng thái duyệt khóa học.",
      icon: BookOpen,
    },
    {
      title: "Học viên",
      href: "/dashboard/instructor/learners",
      description: "Học viên trong các khóa học bạn giảng dạy.",
      icon: Users,
    },
    {
      title: "Quản lý quiz",
      href: "/dashboard/instructor/quizzes",
      description: "Soạn câu hỏi và quản lý bài kiểm tra.",
      icon: ClipboardCheck,
    },
    {
      title: "Báo cáo học tập",
      href: "/dashboard/instructor/reports",
      description: "Kết quả và tiến độ học viên trong khóa học của bạn.",
      icon: ChartNoAxesCombined,
    },
    {
      title: "Đăng ký giảng viên",
      href: paths.becomeTeacher,
      description: "Kết quả phê duyệt hồ sơ giảng viên của bạn.",
      icon: UserRoundCheck,
    },
  ],
  ADMIN: [
    overview,
    {
      title: "Quản lý người dùng",
      href: "/dashboard/admin/users",
      description: "Quản lý tài khoản và vai trò người dùng.",
      icon: Users,
    },
    {
      title: "Yêu cầu giảng viên",
      href: "/dashboard/admin/teacher-requests",
      description: "Xem xét yêu cầu trở thành giảng viên.",
      icon: UserRoundCheck,
    },
    {
      title: "Duyệt khóa học",
      href: "/dashboard/admin/course-approvals",
      description: "Xem và duyệt khóa học trước khi công khai.",
      icon: ShieldCheck,
    },
    {
      title: "Thống kê ghi danh",
      href: "/dashboard/admin/enrollments",
      description: "Theo dõi lượt ghi danh khóa học.",
      icon: ChartNoAxesCombined,
    },
  ],
};

// Each menu item is declared above once. Derive access rules from the same
// role groups so sidebar and server guards cannot drift apart.
const sidebarRoutes = new Map<string, DashboardRoute>();
const learnerPaths: readonly string[] = [
  paths.myLearning,
  paths.progress,
  "/dashboard/certificates",
];
for (const role of Object.keys(navigationByRole) as UserRole[]) {
  for (const item of navigationByRole[role]) {
    const existing = sidebarRoutes.get(item.href);
    const roles = [...(existing?.sidebarRoles ?? []), role];
    sidebarRoutes.set(item.href, {
      ...item,
      roles: learnerPaths.includes(item.href)
        ? ["STUDENT", "INSTRUCTOR", "ADMIN"]
        : roles,
      sidebarRoles: roles,
    });
  }
}

export const dashboardRoutes: readonly DashboardRoute[] = [
  ...sidebarRoutes.values(),
  {
    title: "Hồ sơ tài khoản",
    href: paths.profile,
    description: "Quản lý thông tin tài khoản của bạn.",
    icon: UserRound,
    sidebarRoles: ["STUDENT", "INSTRUCTOR", "ADMIN"],
  },
  {
    title: "Thông báo",
    href: paths.notifications,
    description: "Thông báo dành cho tài khoản của bạn.",
    icon: Bell,
  },
];

export const overviewTitles: Record<UserRole, string> = {
  STUDENT: "Tổng quan học tập",
  INSTRUCTOR: "Tổng quan giảng viên",
  ADMIN: "Tổng quan quản trị",
};

export const courseDetailRoute: DashboardRoute = {
  title: "Khóa học",
  href: "/dashboard/courses/[courseId]",
  description: "Nội dung khóa học.",
  icon: BookOpen,
};
export const teacherRequestDetailRoute: DashboardRoute = {
  title: "Chi tiết hồ sơ Giảng viên",
  href: "/dashboard/admin/teacher-requests/[requestId]",
  description: "Thẩm định và phê duyệt hồ sơ đăng ký Giảng viên.",
  icon: UserRoundCheck,
  roles: ["ADMIN"],
};

export const publicUserProfileRoute: DashboardRoute = {
  title: "Hồ sơ thành viên",
  href: "/dashboard/users/[userId]",
  description: "Thông tin công khai và các khóa học giảng dạy.",
  icon: UserRound,
};

export function getDashboardRoute(href: string) {
  return (
    dashboardRoutes.find((route) => route.href === href) ??
    (/^\/dashboard\/courses\/[^/]+$/.test(href)
      ? courseDetailRoute
      : /^\/dashboard\/admin\/teacher-requests\/[^/]+$/.test(href)
        ? teacherRequestDetailRoute
        : /^\/dashboard\/users\/[^/]+$/.test(href)
          ? publicUserProfileRoute
          : undefined)
  );
}

export function canAccessDashboardRoute(
  route: DashboardRoute,
  role: UserRole | null,
) {
  return !!role && (!route.roles || route.roles.includes(role));
}

export function getDashboardNavigation(
  role: UserRole | null,
): readonly DashboardRoute[] {
  return dashboardRoutes.filter((route) =>
    role ? route.sidebarRoles?.includes(role) : route.guestSidebar,
  );
}

export function isNavigationActive(pathname: string, href: string): boolean {
  return (
    pathname === href ||
    (href !== paths.dashboard && pathname.startsWith(`${href}/`))
  );
}
