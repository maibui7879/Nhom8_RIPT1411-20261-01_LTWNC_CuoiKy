"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { paths } from "@/route/paths";
import { notificationReadEvent, notificationsApi } from "./api";

export function NotificationBell() {
  const [hasUnread, setHasUnread] = useState(false);

  useEffect(() => {
    let request: AbortController | undefined;
    function refresh() {
      if (document.hidden) return;
      request?.abort();
      const controller = new AbortController();
      request = controller;
      void notificationsApi.getUnreadCount(controller.signal).then(
        ({ data }) => {
          if (!controller.signal.aborted) setHasUnread(data.count > 0);
        },
        () => {
          // Keep the last confirmed state through transient request failures.
        },
      );
    }

    refresh();
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener(notificationReadEvent, refresh);
    return () => {
      request?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener(notificationReadEvent, refresh);
    };
  }, []);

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
