"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useEffect } from "react";
import { paths } from "@/route/paths";
import { useUnreadCount } from "./unread-count";
import { notificationsApi } from "./api";

export function NotificationBell() {
  const [count, setCount] = useUnreadCount();
  const hasUnread = (count ?? 0) > 0;

  useEffect(() => {
    let request: AbortController | undefined;
    function refresh() {
      if (document.hidden) return;
      request?.abort();
      const controller = new AbortController();
      request = controller;
      void notificationsApi.getUnreadCount(controller.signal).then(
        ({ data }) => {
          if (!controller.signal.aborted) setCount(data.count);
        },
        () => {
          // Keep the last confirmed state through transient request failures.
        },
      );
    }

    // The inbox supplies the initial count from SSR or its client retry.
    if (window.location.pathname !== paths.notifications) refresh();
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      request?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [setCount]);

  return (
    <Link
      href={paths.notifications}
      className="shell-icon-button shell-notification-bell"
      aria-label={hasUnread ? "Thông báo, có thông báo chưa đọc" : "Thông báo"}
    >
      <Bell size={19} aria-hidden="true" />
      {hasUnread && (
        <span className="shell-notification-dot" aria-hidden="true" />
      )}
    </Link>
  );
}
