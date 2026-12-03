import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  PublicVerificationStart,
  PublicVerificationLoading,
} from "@/features/learning/certificates/public-verification/public-verification";
import { verificationLink } from "@/features/learning/certificates/certificates.utils";

export const metadata: Metadata = {
  title: "Xác minh chứng chỉ",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

async function VerifyCode({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const query = await searchParams;
  const code = typeof query.code === "string" ? query.code.trim() : "";
  if (code) redirect(verificationLink(code));
  return <PublicVerificationStart />;
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<PublicVerificationLoading />}>
      <VerifyCode searchParams={searchParams} />
    </Suspense>
  );
}
