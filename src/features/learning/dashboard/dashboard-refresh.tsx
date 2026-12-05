"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import "./dashboard.css";

export function DashboardRefresh({
  label = "Làm mới",
  pendingLabel = "Đang làm mới Dashboard",
  refreshVersion,
}: {
  label?: string;
  pendingLabel?: string;
  refreshVersion?: string;
}) {
  const router = useRouter();
  const [transitionPending, startTransition] = useTransition();
  const [requestedVersion, setRequestedVersion] = useState<string | null>(null);
  // Keep feedback visible until the refreshed server data reaches this button.
  const pending =
    transitionPending ||
    (refreshVersion !== undefined && requestedVersion === refreshVersion);
  return (
    <span className="learning-dashboard-refreshControl">
      <button
        className="learning-dashboard-refresh"
        type="button"
        disabled={pending}
        onClick={() => {
          if (refreshVersion !== undefined) setRequestedVersion(refreshVersion);
          startTransition(() => router.refresh());
        }}
        aria-label={pending ? pendingLabel : label}
        aria-busy={pending}
      >
        <RefreshCw
          size={15}
          aria-hidden="true"
          className={pending ? "learning-dashboard-refreshSpinning" : undefined}
        />
        {pending ? "Đang làm mới…" : label}
      </button>
      <span
        role="status"
        aria-live="polite"
        className="learning-dashboard-refreshFeedback"
      >
        {pending ? "Đang cập nhật dữ liệu học tập…" : ""}
      </span>
    </span>
  );
}
