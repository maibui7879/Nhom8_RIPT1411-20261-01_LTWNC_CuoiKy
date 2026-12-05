"use client";

import { useState } from "react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { toast } from "@/components/shared/toast";
import { reportError } from "./reports.utils";

export function ReportRefresh({
  viewerId,
  disabled,
}: {
  viewerId: string;
  disabled: boolean;
}) {
  const client = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const queryKey = ["learning-reports", viewerId];
  const fetching = useIsFetching({ queryKey }) > 0;
  async function refresh() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await client.refetchQueries(
        { queryKey, type: "active" },
        { throwOnError: true },
      );
      toast.success("Đã làm mới báo cáo học tập.");
    } catch (error) {
      toast.error(reportError(error));
    } finally {
      setRefreshing(false);
    }
  }
  return (
    <button
      type="button"
      onClick={() => void refresh()}
      disabled={disabled || fetching || refreshing}
      aria-busy={refreshing}
      className="learning-reports-refresh"
    >
      <RefreshCw
        size={15}
        aria-hidden="true"
        className={refreshing ? "learning-reports-spinning" : undefined}
      />
      {refreshing ? "Đang làm mới…" : "Làm mới"}
    </button>
  );
}
