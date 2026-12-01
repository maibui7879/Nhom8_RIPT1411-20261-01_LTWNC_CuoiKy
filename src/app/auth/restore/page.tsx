import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { Suspense } from "react";
import { RestoreSession } from "@/components/auth/restore-session";

export default function RestorePage() {
  return (
    <Suspense fallback={<LoadingSpinner label="Đang kiểm tra phiên…" />}>
      <RestoreSession />
    </Suspense>
  );
}
