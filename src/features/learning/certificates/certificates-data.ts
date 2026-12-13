import type { CertificateData } from "@/lib/contracts/learning";
import {
  checkedCertificates,
  validatePage,
} from "./certificate-page-validation";
import { learningService } from "@/services/learning.service";
import { courseService } from "@/services/course.service";
import { certificateSignal } from "./certificates.utils";

export async function readCertificates(
  viewerId: string,
  page: number,
  limit: number,
  signal: AbortSignal,
) {
  const data = await learningService.getMyCertificates(
    { page, limit },
    certificateSignal(signal),
  );
  return checkedCertificates(viewerId, data, page, limit);
}

export async function findCertificate(
  viewerId: string,
  id: string,
  signal: AbortSignal,
): Promise<CertificateData | null> {
  let total: number | undefined;
  const seen = new Set<string>();
  for (let page = 1; ; page++) {
    signal.throwIfAborted();
    const result = await readCertificates(viewerId, page, 100, signal);
    validatePage(result, page, 100, total);
    total = result.total;
    for (const row of result.items) {
      if (seen.has(row.id)) throw new Error("Certificate roster changed");
      seen.add(row.id);
      if (row.id === id) return row;
    }
    if (page * 100 >= total) return null;
  }
}

export async function readEnrollments(viewerId: string, signal: AbortSignal) {
  const items: Awaited<
    ReturnType<typeof courseService.listMyEnrollments>
  >["items"] = [];
  let total: number | undefined;
  const seen = new Set<string>();
  for (let page = 1; ; page++) {
    signal.throwIfAborted();
    const result = await courseService.listMyEnrollments(
      { page, limit: 100 },
      certificateSignal(signal),
    );
    validatePage(result, page, 100, total);
    total = result.total;
    for (const row of result.items) {
      if (
        row.enrollment.userId !== viewerId ||
        row.enrollment.courseId !== row.course.id ||
        seen.has(row.enrollment.enrollmentId)
      ) {
        throw new Error("Invalid enrollment roster");
      }
      seen.add(row.enrollment.enrollmentId);
      if (row.enrollment.status !== "CANCELLED") items.push(row);
    }
    if (page * 100 >= total) return items;
  }
}
