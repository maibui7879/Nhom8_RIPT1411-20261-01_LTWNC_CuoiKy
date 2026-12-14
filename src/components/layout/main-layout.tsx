"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  ArrowLeftRight,
  CircleHelp,
  ChevronDown,
  GraduationCap,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  UserRound,
  X,
} from "lucide-react";
import type { AuthUser, Course } from "@/lib/types";
import { coursesApi } from "@/features/courses/api";
import { useDebounce } from "@/hooks/use-debounce";
import {
  getDashboardHeaderNavigation,
  getDashboardNavigation,
  getDashboardRoute,
  isNavigationActive,
  paths,
  roleLabels,
} from "@/route";
import { authService } from "@/services/auth.service";
import { usersApi } from "@/features/users/api";
import { useAuthStore } from "@/store/auth-store";
import { toast } from "@/components/shared/toast";
import { useAlertModal } from "@/components/modals/alert-modal";
import { NotificationBell } from "@/features/notifications/notification-bell";
import { UserAvatar } from "./user-avatar";

type RouteClickHandler = (
  event: MouseEvent<HTMLAnchorElement>,
  href: string,
) => void;

export function AccountMenu({
  user,
  onRouteClick,
}: {
  user: AuthUser;
  onRouteClick?: RouteClickHandler;
}) {
  const router = useRouter();
  const { confirm } = useAlertModal();
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const lock = useRef(false);
  const [pending, setPending] = useState(false);

  const activeViewRole = useAuthStore((state) => state.activeViewRole);
  const setActiveViewRole = useAuthStore((state) => state.setActiveViewRole);

  const effectiveRole =
    (user.role === "INSTRUCTOR" || user.role === "ADMIN") &&
    activeViewRole === "STUDENT"
      ? "STUDENT"
      : user.role;

  // Tự động đồng bộ ảnh đại diện & tên hiển thị từ hồ sơ cá nhân nếu session chưa có
  useEffect(() => {
    if (user.avatarUrl !== undefined) return;

    let active = true;

    usersApi
      .getProfile()
      .then((res) => {
        if (!active || !res.data) return;

        useAuthStore.setState((prev) =>
          prev.session
            ? {
                session: {
                  ...prev.session,
                  user: {
                    ...prev.session.user,
                    displayName:
                      res.data.displayName || prev.session.user.displayName,
                    avatarUrl: res.data.avatarUrl,
                  },
                },
              }
            : prev,
        );
      })
      .catch(() => {
        // Bỏ qua nếu chưa tải được hồ sơ
      });

    return () => {
      active = false;
    };
  }, [user.avatarUrl]);

  const name = user.displayName || user.email;

  function close() {
    if (menu.current) menu.current.open = false;
  }

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !menu.current?.contains(event.target))
        close();
    };

    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);

  function switchRole(targetRole: "STUDENT" | "INSTRUCTOR" | "ADMIN") {
    if (user.role === "ADMIN" && targetRole === "INSTRUCTOR") return;
    close();
    setActiveViewRole(targetRole);
    router.push(paths.dashboard);
    router.refresh();
  }

  async function logout() {
    if (lock.current) return;

    lock.current = true;
    close();

    const accepted = await confirm({
      title: "Đăng xuất?",
      message: "Bạn có muốn đăng xuất khỏi tài khoản hiện tại?",
      confirmLabel: "Đăng xuất",
      cancelLabel: "Hủy",
    });

    if (!accepted) {
      lock.current = false;
      trigger.current?.focus();
      return;
    }

    setPending(true);

    try {
      await authService.logout();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Không thể thu hồi phiên ở máy chủ.",
      );
    } finally {
      router.replace(paths.login);
      router.refresh();
    }
  }

  return (
    <details
      ref={menu}
      className="shell-account-menu"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && menu.current?.open) {
          event.preventDefault();
          close();
          trigger.current?.focus();
        }
      }}
    >
      <summary
        ref={trigger}
        className="shell-account"
        aria-label={`Menu tài khoản ${name}`}
      >
        <span className="shell-account-copy">
          <strong>{name}</strong>
          <span>{roleLabels[user.role]}</span>
        </span>

        <UserAvatar name={name} avatarUrl={user.avatarUrl} />

        <ChevronDown size={14} aria-hidden="true" />
      </summary>

      <nav className="shell-account-dropdown" aria-label="Tài khoản">
        <Link
          href={paths.profile}
          aria-current={
            isNavigationActive(pathname, paths.profile) ? "page" : undefined
          }
          onNavigate={close}
        >
          <UserRound size={17} aria-hidden="true" />
          Hồ sơ tài khoản
        </Link>

        {getDashboardHeaderNavigation(effectiveRole).map(
          ({ title, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={
                isNavigationActive(pathname, href) ? "page" : undefined
              }
              onClick={(event) => onRouteClick?.(event, href)}
              onNavigate={close}
            >
              <Icon size={17} aria-hidden="true" />
              {title}
            </Link>
          ),
        )}

        <div className="shell-account-menu-divider" />

        {/* Nút chuyển vai trò cho Giảng viên (Giảng viên <-> Học viên) */}
        {user.role === "INSTRUCTOR" && (
          <button
            type="button"
            onClick={() =>
              switchRole(effectiveRole === "STUDENT" ? "INSTRUCTOR" : "STUDENT")
            }
          >
            <ArrowLeftRight size={17} aria-hidden="true" />
            {effectiveRole === "STUDENT"
              ? "Chuyển sang Trang Giảng viên"
              : "Chuyển sang Trang Học viên"}
          </button>
        )}

        {/* Nút chuyển vai trò cho Admin (Quản trị <-> Học viên, không có quyền Giảng viên) */}
        {user.role === "ADMIN" && (
          <>
            <button
              type="button"
              onClick={() =>
                switchRole(effectiveRole === "STUDENT" ? "ADMIN" : "STUDENT")
              }
            >
              <ArrowLeftRight size={17} aria-hidden="true" />
              {effectiveRole === "STUDENT"
                ? "Quay lại Trang Quản trị"
                : "Chuyển sang Trang Học viên"}
            </button>
          </>
        )}

        <div className="shell-account-menu-divider" />

        <button
          type="button"
          className="shell-account-logout"
          disabled={pending}
          onClick={() => void logout()}
        >
          <LogOut size={17} aria-hidden="true" />
          {pending ? "Đang đăng xuất..." : "Đăng xuất"}
        </button>
      </nav>
    </details>
  );
}

export function MainLayout({
  children,
  initialUser,
  learning = false,
}: {
  children: ReactNode;
  initialUser?: AuthUser;
  learning?: boolean;
}) {
  const router = useRouter();
  useEffect(() => {
    // Seed only a pending initial session, never a logout or a newer login.
    const state = useAuthStore.getState();
    if (initialUser && state.loading && !state.session)
      state.setSession({ user: initialUser });
  }, [initialUser]);
  const storedSession = useAuthStore((state) => state.session);
  const loading = useAuthStore((state) => state.loading);
  const session =
    storedSession ?? (loading && initialUser ? { user: initialUser } : null);
  const pathname = usePathname();
  const prefetch =
    pathname === paths.dashboard ||
    pathname === "/dashboard/instructor/reports" ||
    pathname === paths.newCourse ||
    pathname === paths.newQuiz ||
    pathname === paths.becomeTeacher ||
    pathname === paths.instructorCourses
      ? false
      : null;
  const [collapsed, setCollapsed] = useState(false);
  const [headerSearch, setHeaderSearch] = useState("");
  const [headerSearchFocused, setHeaderSearchFocused] = useState(false);
  const [headerSuggestions, setHeaderSuggestions] = useState<Course[]>([]);
  const debouncedHeaderSearch = useDebounce(headerSearch, 300);
  const mobileMenu = useRef<HTMLDialogElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const activeViewRole = useAuthStore((state) => state.activeViewRole);
  const setActiveViewRole = useAuthStore((state) => state.setActiveViewRole);
  const { confirm } = useAlertModal();
  const role = session ? (activeViewRole ?? session.user.role) : null;
  const showHeaderSearch = role === "STUDENT" && !learning;
  const navigation = getDashboardNavigation(role);

  useEffect(() => {
    if (!showHeaderSearch) return;

    const search = debouncedHeaderSearch.trim();
    if (search.length < 2) return;

    const controller = new AbortController();
    coursesApi
      .list({ search, page: 1, limit: 6 }, controller.signal)
      .then((response) => setHeaderSuggestions(response.data.items))
      .catch(() => {
        if (!controller.signal.aborted) setHeaderSuggestions([]);
      });

    return () => controller.abort();
  }, [debouncedHeaderSearch, showHeaderSearch]);

  function submitHeaderSearch(value = headerSearch) {
    const search = value.trim();
    router.push(
      search
        ? `${paths.courses}?search=${encodeURIComponent(search)}#course-catalog-search`
        : paths.dashboard,
    );
    setHeaderSearchFocused(false);
  }

  async function handleRouteClick(
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
  ) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;

    const requiredRoles = getDashboardRoute(href)?.roles;
    const targetRole =
      requiredRoles?.length === 1 ? requiredRoles[0] : undefined;
    if (!session || !targetRole || targetRole === role) return;

    event.preventDefault();
    const accepted = await confirm({
      title: "Bạn không có quyền truy cập",
      message: `Bạn có muốn đổi sang vai trò ${roleLabels[targetRole]} không?`,
      confirmLabel: "Đổi vai trò",
      cancelLabel: "Ở lại",
      variant: "warning",
    });
    if (!accepted) return;

    const actualRole = session.user.role;
    const canSwitch =
      actualRole === "ADMIN" ||
      (actualRole === "INSTRUCTOR" && targetRole === "STUDENT");
    if (!canSwitch) {
      await confirm({
        title: "Không thể đổi vai trò",
        message: `Tài khoản của bạn chưa phải ${roleLabels[targetRole]}.`,
        confirmLabel: "Đã hiểu",
        hideCancel: true,
        variant: "danger",
      });
      return;
    }

    setActiveViewRole(targetRole);
    router.push(href);
    router.refresh();
  }

  useEffect(() => {
    if (!showHeaderSearch) return;

    const focusSearch = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        const input =
          searchInput.current ?? document.getElementById("course-search");
        input?.focus();
      }
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, [showHeaderSearch]);

  function sidebar(compact: boolean, mobile = false) {
    return (
      <>
        <div className="shell-brand-row">
          <Link
            prefetch={prefetch}
            href={paths.dashboard}
            className="shell-brand"
            aria-label={
              session
                ? "Lumina LMS — Tổng quan"
                : "Lumina LMS — Khám phá khóa học"
            }
            onClick={() => mobileMenu.current?.close()}
          >
            <span className="shell-brand-icon">
              <GraduationCap aria-hidden="true" size={23} />
            </span>
            <span className={compact ? "sr-only" : "shell-brand-name"}>
              Lumina<span>LMS</span>
            </span>
          </Link>
          {mobile ? (
            <button
              type="button"
              className="shell-icon-button"
              aria-label="Đóng menu"
              onClick={() => mobileMenu.current?.close()}
            >
              <X size={19} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              className="shell-icon-button shell-collapse"
              aria-label={compact ? "Mở rộng sidebar" : "Thu gọn sidebar"}
              aria-expanded={!compact}
              aria-controls="desktop-navigation"
              onClick={() => setCollapsed(!collapsed)}
            >
              {compact ? (
                <PanelLeftOpen size={17} aria-hidden="true" />
              ) : (
                <PanelLeftClose size={17} aria-hidden="true" />
              )}
            </button>
          )}
        </div>
        <nav
          id={mobile ? "mobile-navigation" : "desktop-navigation"}
          aria-label={
            mobile ? "Điều hướng trên điện thoại" : "Điều hướng chính"
          }
          className="shell-navigation"
        >
          <ul>
            {navigation.map(({ title, href, icon: Icon }) => (
              <li key={href}>
                <Link
                  prefetch={prefetch}
                  href={href}
                  className={`shell-nav-link ${isNavigationActive(pathname, href) ? "is-active" : ""}`}
                  aria-current={
                    isNavigationActive(pathname, href) ? "page" : undefined
                  }
                  title={compact ? title : undefined}
                  onClick={(event) => {
                    void handleRouteClick(event, href);
                    if (!event.defaultPrevented) mobileMenu.current?.close();
                  }}
                >
                  <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
                  <span className={compact ? "sr-only" : ""}>{title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </>
    );
  }

  if (!session) return null;

  const Content = learning ? "div" : "main";

  return (
    <div
      className={`dashboard-shell ${learning ? "learning-layout" : collapsed ? "sidebar-collapsed" : ""}`}
    >
      <a href="#dashboard-content" className="shell-skip-link">
        Đến nội dung chính
      </a>
      {!learning && (
        <>
          <aside className="shell-sidebar">{sidebar(collapsed)}</aside>
          <dialog
            ref={mobileMenu}
            className="shell-mobile-dialog"
            aria-label="Menu điều hướng"
            onCancel={(event) => {
              event.preventDefault();
              mobileMenu.current?.close();
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") mobileMenu.current?.close();
            }}
            onClick={(event) => {
              if (event.target === event.currentTarget)
                mobileMenu.current?.close();
            }}
          >
            <div className="shell-mobile-sidebar">{sidebar(false, true)}</div>
          </dialog>
        </>
      )}
      <div className="shell-workspace">
        <header className="shell-header">
          <div className="shell-header-location">
            {learning && (
              <Link
                href={paths.dashboard}
                className="shell-brand"
                aria-label="Lumina LMS — Tổng quan"
              >
                <span className="shell-brand-name">
                  Lumina<span>LMS</span>
                </span>
              </Link>
            )}
            {!learning && (
              <button
                type="button"
                className="shell-icon-button shell-mobile-trigger"
                aria-label="Mở menu"
                aria-haspopup="dialog"
                onClick={() => mobileMenu.current?.showModal()}
              >
                <Menu size={21} aria-hidden="true" />
              </button>
            )}
            {showHeaderSearch && (
              <form
                role="search"
                aria-label="Tìm kiếm khóa học"
                className="shell-header-search"
                action={paths.dashboard}
                method="get"
                onSubmit={(event) => {
                  event.preventDefault();
                  submitHeaderSearch();
                }}
                onFocus={() => setHeaderSearchFocused(true)}
                onBlur={() =>
                  window.setTimeout(() => setHeaderSearchFocused(false), 150)
                }
              >
                <Search size={16} aria-hidden="true" />
                <label htmlFor="header-course-search" className="sr-only">
                  Tìm khóa học
                </label>
                <input
                  ref={searchInput}
                  id="header-course-search"
                  name="search"
                  type="search"
                  value={headerSearch}
                  onChange={(event) => setHeaderSearch(event.target.value)}
                  placeholder="Tìm kiếm khóa học…"
                  maxLength={200}
                />
                <button type="submit" aria-label="Tìm khóa học">
                  <kbd>⌘ K</kbd>
                  <Search
                    className="shell-search-submit-icon"
                    size={15}
                    aria-hidden="true"
                  />
                </button>
                {headerSearchFocused && headerSearch.trim().length >= 2 && (
                  <div className="shell-header-search-results" role="listbox">
                    {headerSuggestions.length > 0 ? (
                      headerSuggestions.map((course) => (
                        <button
                          key={course.id}
                          type="button"
                          role="option"
                          aria-selected="false"
                          className="shell-header-search-result"
                          onMouseDown={(event) => {
                            event.preventDefault();
                            router.push(paths.course(course.id));
                            setHeaderSearchFocused(false);
                          }}
                        >
                          <span>{course.title}</span>
                          <small>{course.subtitle || "Khóa học"}</small>
                        </button>
                      ))
                    ) : (
                      <button
                        type="button"
                        className="shell-header-search-empty shell-header-search-submit"
                        onMouseDown={(event) => {
                          event.preventDefault();
                          submitHeaderSearch();
                        }}
                      >
                        Xem kết quả cho “{headerSearch.trim()}”
                      </button>
                    )}
                  </div>
                )}
              </form>
            )}
          </div>
          <div className="shell-header-actions">
            <details className="shell-help">
              <summary aria-label="Trợ giúp">
                <CircleHelp size={19} aria-hidden="true" />
              </summary>
              <div>
                <strong>Trợ giúp</strong>
                <p>
                  Tìm kiếm khóa học từ thanh tìm kiếm. Đăng nhập bằng tài khoản
                  học viên để nhập học và theo dõi việc học.
                </p>
              </div>
            </details>
            <>
              <NotificationBell key={session.user.id} />
              <span className="shell-header-divider" />
              <AccountMenu
                user={session.user}
                onRouteClick={handleRouteClick}
              />
            </>
          </div>
        </header>
        <Content
          id="dashboard-content"
          tabIndex={-1}
          className={learning ? "learning-content" : "shell-content"}
        >
          {children}
        </Content>
      </div>
    </div>
  );
}
