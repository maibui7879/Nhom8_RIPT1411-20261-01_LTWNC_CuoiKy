"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, ChevronDown, LogOut, UserRound } from "lucide-react";
import type { AuthUser } from "@/lib/types";
import { isNavigationActive, paths, roleLabels } from "@/route";
import { authService } from "@/services/auth.service";
import { usersApi } from "@/features/users/api";
import { useAuthStore } from "@/store/auth-store";
import { toast } from "@/components/shared/toast";
import { useAlertModal } from "@/components/modals/alert-modal";

export function AccountMenu({ user }: { user: AuthUser }) {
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

        <span className="shell-avatar overflow-hidden" aria-hidden="true">
          {user.avatarUrl ? (
            <Image
              src={user.avatarUrl}
              alt={name}
              width={40}
              height={40}
              unoptimized
              className="shell-avatar object-cover"
            />
          ) : (
            name.charAt(0).toUpperCase()
          )}
        </span>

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
