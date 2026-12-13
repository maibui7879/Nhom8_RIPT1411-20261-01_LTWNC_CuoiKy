import { ApiClientError } from "@/lib/api-client";
import type { LearningAnalyticsData } from "@/lib/contracts/learning";

export interface ReportDateRange {
  from: string;
  to: string;
}
const dayMs = 86_400_000;

export function dateRangeFor(days: number, now: string): ReportDateRange {
  const end = new Date(now);
  const start = new Date(end.getTime() - (days - 1) * dayMs);
  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
  };
}

export function validateReportRange(range: ReportDateRange) {
  const validDate = (value: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
  if (!validDate(range.from) || !validDate(range.to))
    return "Chọn đủ ngày bắt đầu và kết thúc hợp lệ.";
  const span = Date.parse(range.to) - Date.parse(range.from);
  if (span < 0) return "Ngày kết thúc phải từ ngày bắt đầu trở đi.";
  if (span >= 366 * dayMs)
    return "Chọn khoảng hoạt động tối đa 366 ngày mỗi lần.";
  return null;
}

export function analyticsDateQuery(range: ReportDateRange) {
  return {
    fromAt: `${range.from}T00:00:00.000Z`,
    toAt: new Date(Date.parse(range.to) + dayMs).toISOString(),
  };
}

export const shortId = (id: string) => id.slice(0, 8);
const numberFormat = new Intl.NumberFormat("vi-VN");
const percentFormat = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 1,
});
export const reportNumber = (value: number) => numberFormat.format(value);
export const reportPercent = (value: number | null) =>
  value === null ? "—" : `${percentFormat.format(value)}%`;
export const reportDay = (day: string) =>
  `${day.slice(8, 10)}/${day.slice(5, 7)}`;

export function reportError(error: unknown) {
  if (error instanceof ApiClientError) {
    if (error.status === 401)
      return "Phiên đăng nhập đã hết hạn. Đăng nhập lại để xem báo cáo.";
    if (error.status === 403)
      return "Bạn không có quyền xem báo cáo của khóa học này.";
    if (error.status === 404)
      return "Không tìm thấy khóa học hoặc học viên trong phạm vi báo cáo.";
    if (error.status === 504 || error.code === "GATEWAY_TIMEOUT")
      return "Máy chủ phản hồi quá chậm. Vui lòng thử lại.";
    if (error.status === 429)
      return "Có quá nhiều yêu cầu. Vui lòng chờ một lát rồi thử lại.";
  }
  return "Chưa tải được dữ liệu báo cáo. Kiểm tra kết nối và thử lại.";
}

export function lessonTrendBars(
  data: LearningAnalyticsData,
  range: ReportDateRange,
) {
  const from = Date.parse(range.from);
  const totalDays = Math.round((Date.parse(range.to) - from) / dayMs) + 1;
  const size = totalDays > 60 ? 7 : 1;
  const byDay = new Map(
    data.lessonProgressTrend.map((row) => [row.day, row.completedLessons]),
  );
  const rows: { label: string; count: number }[] = [];
  for (let i = 0; i < totalDays; i += size) {
    let count = 0;
    for (let j = i; j < Math.min(i + size, totalDays); j++) {
      count +=
        byDay.get(new Date(from + j * dayMs).toISOString().slice(0, 10)) ?? 0;
    }
    const first = new Date(from + i * dayMs).toISOString().slice(0, 10);
    const last = new Date(from + Math.min(i + size - 1, totalDays - 1) * dayMs)
      .toISOString()
      .slice(0, 10);
    rows.push({
      label:
        size === 1
          ? reportDay(first)
          : `${reportDay(first)}–${reportDay(last)}`,
      count,
    });
  }
  return rows;
}
