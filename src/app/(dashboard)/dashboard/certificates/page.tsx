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
