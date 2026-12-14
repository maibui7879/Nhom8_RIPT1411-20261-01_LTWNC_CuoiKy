"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export function ProfileBack() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.back()}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#006b84] hover:underline"
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      <span>Quay lại</span>
    </button>
  );
}
