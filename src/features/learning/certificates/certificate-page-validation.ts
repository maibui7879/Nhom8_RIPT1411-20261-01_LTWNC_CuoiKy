import type { CertificateData } from "@/lib/contracts/learning";
import type { PageData } from "@/lib/types";

export function validatePage<T>(
  data: PageData<T>,
  page: number,
  limit: number,
  total?: number,
) {
  if (
    !Number.isSafeInteger(data.total) ||
    data.total < 0 ||
    data.page !== page ||
    data.limit !== limit ||
    (total !== undefined && total !== data.total) ||
    data.items.length !==
      Math.max(0, Math.min(limit, data.total - (page - 1) * limit))
  ) {
    throw new Error("Certificate pagination changed");
  }
}

export function checkedCertificates(
  viewerId: string,
  data: PageData<CertificateData>,
  page: number,
  limit: number,
) {
  validatePage(data, page, limit);
  const seen = new Set<string>();
  for (const row of data.items) {
    if (row.userId !== viewerId || seen.has(row.id))
      throw new Error("Invalid certificate ownership or duplicate certificate");
    seen.add(row.id);
  }
  return data;
}
