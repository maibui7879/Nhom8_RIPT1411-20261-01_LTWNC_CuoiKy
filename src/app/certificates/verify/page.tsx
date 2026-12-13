import type { Metadata } from "next";
import { Suspense } from "react";
import {
  PublicCertificateVerification,
  PublicVerificationLoading,
} from "@/features/learning/certificates/public-verification/public-verification";

export const metadata: Metadata = {
  title: "Xác minh chứng chỉ",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<PublicVerificationLoading />}>
      <PublicCertificateVerification params={searchParams} />
    </Suspense>
  );
}
