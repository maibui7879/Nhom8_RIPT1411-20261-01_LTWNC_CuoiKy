"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut } from "lucide-react";
import type { AuthUser } from "@/lib/types";
import {
  getDashboardNavigation,
  isNavigationActive,
  paths,
  roleLabels,
} from "@/route";
import { authService } from "@/services/auth.service";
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
  const name = user.displayName || user.email;
  const navigation = getDashboardNavigation(user.role);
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
      // Local credentials are cleared even if backend revocation failed.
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
        <span className="shell-avatar" aria-hidden="true">
          {name.charAt(0).toUpperCase()}
        </span>
        <ChevronDown size={14} aria-hidden="true" />
      </summary>
      <nav className="shell-account-dropdown" aria-label="Tài khoản">
        {navigation.map(({ href, title, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={
              isNavigationActive(pathname, href) ? "page" : undefined
            }
            onNavigate={close}
          >
            <Icon size={17} aria-hidden="true" />
            {title}
          </Link>
        ))}
        <div className="shell-account-menu-divider" />
        <button
          type="button"
          className="shell-account-logout"
          disabled={pending}
          onClick={() => void logout()}
        >
          <LogOut size={17} aria-hidden="true" />
          {pending ? "Đang đăng xuất…" : "Đăng xuất"}
        </button>
      </nav>
    </details>
  );
}
