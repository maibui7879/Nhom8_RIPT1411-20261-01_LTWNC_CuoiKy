"use client";
import { useState, type FormEvent } from "react";
import {
  dateRangeFor,
  validateReportRange,
  type ReportDateRange,
} from "./reports.utils";

export function ReportFilters({
  range,
  onChange,
  now,
}: {
  range: ReportDateRange;
  onChange: (range: ReportDateRange) => void;
  now: string;
}) {
  const [draft, setDraft] = useState(range);
  const [error, setError] = useState<string | null>(null);
  function preset(days: number) {
    const next = dateRangeFor(days, now);
    setDraft(next);
    setError(null);
    onChange(next);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = validateReportRange(draft);
    setError(invalid);
    if (!invalid) onChange(draft);
  }
  return (
    <section className="learning-reports-filters" aria-label="Khoảng hoạt động">
      <div className="learning-reports-presets">
        <span>Khoảng hoạt động</span>
        {[7, 30, 90].map((days) => {
          const next = dateRangeFor(days, now);
          return (
            <button
              key={days}
              type="button"
              aria-pressed={range.from === next.from && range.to === next.to}
              onClick={() => preset(days)}
            >
              {days} ngày
            </button>
          );
        })}
      </div>
      <form onSubmit={submit}>
        <label>
          Từ ngày (UTC)
          <input
            type="date"
            value={draft.from}
            onChange={(event) =>
              setDraft({ ...draft, from: event.target.value })
            }
            required
          />
        </label>
        <label>
          Đến ngày (UTC)
          <input
            type="date"
            value={draft.to}
            onChange={(event) => setDraft({ ...draft, to: event.target.value })}
            required
          />
        </label>
        <button type="submit">Áp dụng</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <p className="learning-reports-note">
        Đang xem: {range.from.split("-").reverse().join("/")}–
        {range.to.split("-").reverse().join("/")} (UTC). Ngày lọc biểu đồ hoạt
        động; tiến độ, kỹ năng và danh sách học viên tính toàn khóa.
      </p>
    </section>
  );
}
