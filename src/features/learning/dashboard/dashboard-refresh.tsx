"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import "./dashboard.css";

export function DashboardRefresh({ label = "Làm mới" }: { label?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      className="learning-dashboard-refresh"
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
      aria-label={pending ? "Đang cập nhật Dashboard" : label}
    >
      <RefreshCw size={15} aria-hidden="true" />
      {pending ? "Đang tải…" : label}
    </button>
  );
}
