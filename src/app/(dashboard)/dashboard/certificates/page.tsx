import { unstable_rethrow } from "next/navigation";
import { learningServer } from "@/services/learning.server";
import { checkedCertificates } from "@/features/learning/certificates/certificate-page-validation";
import { Suspense } from "react";
import { preload } from "react-dom";
import { requireUser } from "@/lib/require-user";
import { CertificatesPage } from "@/features/learning/certificates/certificates-page";

export const metadata = { title: "Chứng chỉ của tôi" };

async function CertificatesContent({
  searchParams,
}: {
  searchParams: Promise<{
    certificateId?: string | string[];
    courseId?: string | string[];
  }>;
}) {
  const [user, page, params] = await Promise.all([
    requireUser("/dashboard/certificates", ["STUDENT", "INSTRUCTOR", "ADMIN"]),
    learningServer
      .getMyCertificates(1, 20, AbortSignal.timeout(2000))
      .catch((error: unknown) => {
        unstable_rethrow(error);
        return undefined;
      }),
    searchParams,
  ]);
  // Reject mismatched data before passing it to the client.
  let initialPage;
  try {
    initialPage = page && checkedCertificates(user.id, page, 1, 20);
  } catch {
    initialPage = undefined;
  }
  const uuid = (value: string | string[] | undefined) =>
    typeof value === "string" &&
    /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value)
      ? value.toLowerCase()
      : undefined;
  const initialCertificateId = uuid(params.certificateId);
  const selected = initialCertificateId
    ? initialPage?.items.find((item) => item.id === initialCertificateId)
    : initialPage?.items[0];
  if (selected && selected.status !== "REVOKED") {
    preload(
      `/api/gateway/learning/me/certificates/${encodeURIComponent(selected.id)}/download`,
      { as: "fetch", crossOrigin: "anonymous" },
    );
  }
  return (
    <CertificatesPage
      key={user.id}
      viewerId={user.id}
      initialPage={initialPage}
      initialCertificateId={initialCertificateId}
      initialCourseId={uuid(params.courseId)}
    />
  );
}

export default function Page(props: {
  searchParams: Promise<{
    certificateId?: string | string[];
    courseId?: string | string[];
  }>;
}) {
  return (
    <Suspense fallback={<p>Đang mở chứng chỉ của bạn…</p>}>
      <CertificatesContent {...props} />
    </Suspense>
  );
}
