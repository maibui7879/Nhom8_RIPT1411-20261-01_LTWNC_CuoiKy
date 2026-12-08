import type {
  LearnerAssessmentSummary,
  LearnerProgressSummary,
} from "@/lib/contracts/reporting";
import { learningService } from "@/services/learning.service";
import { reportSignal } from "./reports.api";
import { learningStatusLabels } from "../shared/learning-display";

function csvCell(value: string | number | null) {
  let text = value === null ? "" : String(value);
  if (
    typeof value === "string" &&
    (/^[\s\u0000-\u001f\ufeff]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text))
  )
    text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export async function exportLearnerProgress(
  courseId: string,
  courseTitle: string,
  signal: AbortSignal,
  onProgress: (loaded: number, total: number) => void,
  includeGrades = false,
) {
  const rows: LearnerProgressSummary[] = [];
  const seen = new Set<string>();
  let expectedTotal: number | undefined;
  for (let page = 1; ; page++) {
    signal.throwIfAborted();
    const result = await learningService.getInstructorLearners(
      courseId,
      { page, limit: 100 },
      reportSignal(signal),
    );
    if (
      !Number.isSafeInteger(result.total) ||
      result.total < 0 ||
      result.page !== page ||
      result.limit !== 100 ||
      (expectedTotal !== undefined && expectedTotal !== result.total)
    )
      throw new Error(
        "Danh sách học viên đã thay đổi trong lúc xuất. Vui lòng thử lại để lấy đủ dữ liệu.",
      );
    expectedTotal = result.total;
    for (const row of result.items) {
      if (seen.has(row.userId) || row.progress.courseId !== courseId)
        throw new Error(
          "Dữ liệu học viên bị trùng hoặc lệch khóa học. Chưa tạo file CSV.",
        );
      seen.add(row.userId);
      rows.push(row);
    }
    onProgress(rows.length, expectedTotal);
    if (rows.length === expectedTotal) break;
    if (
      !result.items.length ||
      rows.length > expectedTotal ||
      page * result.limit >= expectedTotal
    )
      throw new Error(
        "Chưa đọc đủ toàn bộ học viên. Vui lòng tải lại và thử xuất lần nữa.",
      );
  }
  const grades = new Map<string, LearnerAssessmentSummary[]>();
  if (includeGrades) {
    const keys = new Set<string>();
    let total: number | undefined;
    for (let page = 1; ; page++) {
      const result = await learningService.getQuizScores(
        courseId,
        false,
        { page, limit: 100 },
        reportSignal(signal),
      );
      if (
        result.page !== page ||
        result.limit !== 100 ||
        !Number.isSafeInteger(result.total) ||
        result.total < 0 ||
        (total !== undefined && total !== result.total)
      )
        throw new Error("Dữ liệu điểm đã thay đổi. Vui lòng xuất lại.");
      total = result.total;
      for (const grade of result.items) {
        const key = [grade.userId, grade.quizId, grade.assessmentVersion].join(
          ":",
        );
        if (grade.courseId !== courseId || keys.has(key))
          throw new Error("Dữ liệu điểm bị trùng hoặc sai khóa học.");
        keys.add(key);
        const list = grades.get(grade.userId) ?? [];
        list.push(grade);
        grades.set(grade.userId, list);
      }
      if (keys.size === total) break;
      if (
        !result.items.length ||
        keys.size > total ||
        page * result.limit >= total
      )
        throw new Error("Không đọc đủ dữ liệu điểm. Chưa tạo file CSV.");
    }
  }
  const headers = [
    "Khóa học",
    "Mã khóa",
    "Mã học viên",
    "Phiên bản nội dung",
    "Trạng thái",
    "Bài bắt buộc đã hoàn thành",
    "Tổng bài bắt buộc",
    "Tiến độ bài (%)",
    "Quiz bắt buộc đã đạt",
    "Tổng quiz bắt buộc",
    "Hoàn thành khóa lúc (UTC)",
    "Cập nhật lúc (UTC)",
    ...(includeGrades
      ? [
          "Mã quiz",
          "Phiên bản quiz",
          "Lượt đã chấm",
          "Điểm cao nhất (%)",
          "Kết quả quiz",
        ]
      : []),
  ];
  const content = [
    headers,
    ...rows.flatMap(({ userId, progress: p }) => {
      const progress = [
        courseTitle,
        courseId,
        userId,
        p.contentVersion,
        learningStatusLabels[p.status],
        p.completedRequiredLessons,
        p.totalRequiredLessons,
        p.lessonProgressPercent,
        p.passedRequiredAssessments,
        p.totalRequiredAssessments,
        p.completedAt,
        p.updatedAt,
      ];
      if (!includeGrades) return [progress];
      const scores = grades.get(userId);
      return scores?.length
        ? scores.map((score) => [
            ...progress,
            score.quizId,
            score.assessmentVersion,
            score.gradedAttempts,
            score.bestScorePercent,
            score.passed ? "Đạt" : "Chưa đạt",
          ])
        : [[...progress, "", "", 0, null, "Chưa có điểm"]];
    }),
  ]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
  signal.throwIfAborted();
  const url = URL.createObjectURL(
    new Blob(["\ufeff", content], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `${includeGrades ? "bang-diem" : "tien-do"}-${courseId}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return rows.length;
}
