import { unstable_rethrow } from "next/navigation";
import { learningServer } from "@/services/learning.server";
import { checkedCertificates } from "@/features/learning/certificates/certificate-page-validation";
import { Suspense } from "react";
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
  const user = await requireUser("/dashboard/certificates", [
    "STUDENT",
    "INSTRUCTOR",
    "ADMIN",
  ]);
  // Keep client-side loading as fallback if the server prefetch stalls.
  const initialPage = await learningServer
    .getMyCertificates(1, 20, AbortSignal.timeout(2000))
    .then((data) => checkedCertificates(user.id, data, 1, 20))
    .catch((error: unknown) => {
      unstable_rethrow(error);
      return undefined;
    });
  const params = await searchParams;
  const uuid = (value: string | string[] | undefined) =>
    typeof value === "string" &&
    /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value)
      ? value.toLowerCase()
      : undefined;
  return (
    <CertificatesPage
      key={user.id}
      viewerId={user.id}
      initialPage={initialPage}
      initialCertificateId={uuid(params.certificateId)}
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
