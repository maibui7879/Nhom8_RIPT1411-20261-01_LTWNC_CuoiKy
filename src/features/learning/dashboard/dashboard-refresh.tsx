"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { toast } from "@/components/shared/toast";
import "./dashboard.css";

// Survives the success/error branch replacing this component after a refresh.
let requestedServerVersion: string | null = null;

export function DashboardRefresh({
  label = "Làm mới",
  pendingLabel = "Đang làm mới Dashboard",
  refreshVersion,
  refreshFailed = false,
}: {
  label?: string;
  pendingLabel?: string;
  refreshVersion?: string;
  refreshFailed?: boolean;
}) {
  const router = useRouter();
  const [transitionPending, startTransition] = useTransition();
  const [requestedVersion, setRequestedVersion] = useState<string | null>(null);
  useEffect(() => {
    if (
      !refreshVersion ||
      requestedServerVersion === null ||
      refreshVersion === requestedServerVersion
    )
      return;
    requestedServerVersion = null;
    if (refreshFailed)
      toast.error("Chưa làm mới được Dashboard. Vui lòng thử lại.");
    else toast.success("Đã làm mới dữ liệu học tập.");
  }, [refreshVersion, refreshFailed]);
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
          if (refreshVersion !== undefined) {
            setRequestedVersion(refreshVersion);
            requestedServerVersion = refreshVersion;
          }
          startTransition(() => {
            try {
              router.refresh();
            } catch {
              requestedServerVersion = null;
              setRequestedVersion(null);
              toast.error("Chưa làm mới được Dashboard. Vui lòng thử lại.");
            }
          });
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
