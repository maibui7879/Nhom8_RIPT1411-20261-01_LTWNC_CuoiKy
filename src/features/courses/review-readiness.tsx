import { ApiClientError } from "@/lib/api-client";

export function reviewReadinessAlert(error: unknown) {
  if (
    !(error instanceof ApiClientError) ||
    error.code !== "INVALID_COURSE_REQUIREMENTS" ||
    !error.details ||
    typeof error.details !== "object" ||
    !("missing" in error.details) ||
    !Array.isArray(error.details.missing)
  )
    return null;
  const missing = error.details.missing.filter(
    (message): message is string => typeof message === "string",
  );
  if (!missing.length) return null;
  return {
    title: "Chưa thể gửi duyệt",
    message: "Hãy bổ sung các mục sau rồi gửi duyệt lại.",
    details: (
      <ul>
        {missing.map((message, index) => (
          <li key={index}>{message}</li>
        ))}
      </ul>
    ),
    confirmLabel: "Đóng",
  };
}
