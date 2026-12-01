export function LoadingSpinner({
  label = "Đang tải…",
  inline = false,
}: {
  label?: string;
  inline?: boolean;
}) {
  return (
    <div
      role="status"
      className={inline ? "app-loading-inline" : "page-status"}
    >
      <span className="page-status-spinner" aria-hidden="true" />
      <span className="app-loading-label">{label}</span>
    </div>
  );
}
