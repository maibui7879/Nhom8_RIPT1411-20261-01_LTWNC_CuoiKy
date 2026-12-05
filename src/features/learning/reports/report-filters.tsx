"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { CalendarDays } from "lucide-react";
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
  const calendar = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const errorId = useId();
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (calendar.current && !calendar.current.contains(event.target as Node))
        calendar.current.open = false;
    }
    function escape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape" && calendar.current?.open) {
        calendar.current.open = false;
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  function preset(days: number) {
    const next = dateRangeFor(days, now);
    setDraft(next);
    setError(null);
    onChange(next);
    if (calendar.current) calendar.current.open = false;
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = validateReportRange(draft);
    setError(invalid);
    if (!invalid) {
      onChange(draft);
      if (calendar.current) calendar.current.open = false;
      trigger.current?.focus();
    }
  }
  const fromParts = range.from.split("-").reverse();
  const from = (
    range.from.slice(0, 4) === range.to.slice(0, 4)
      ? fromParts.slice(0, 2)
      : fromParts
  ).join("/");
  const to = range.to.split("-").reverse().join("/");
  return (
    <div
      className="learning-reports-filters"
      role="group"
      aria-label="Khoảng hoạt động"
    >
      <div className="learning-reports-presets">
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
      <details
        ref={calendar}
        className="learning-reports-calendar"
        onToggle={(event) => {
          if (event.currentTarget.open) {
            setDraft(range);
            setError(null);
          }
        }}
      >
        <summary
          ref={trigger}
          aria-label={`Chọn khoảng ngày UTC: ${range.from} đến ${range.to}`}
        >
          <CalendarDays size={15} aria-hidden="true" />
          <span>
            {from} – {to}
          </span>
        </summary>
        <form
          onSubmit={submit}
          className="learning-reports-calendar-panel"
          aria-label="Chọn khoảng ngày UTC"
        >
          <label>
            Từ ngày (UTC)
            <input
              type="date"
              value={draft.from}
              onChange={(event) =>
                setDraft({ ...draft, from: event.target.value })
              }
              required
              aria-invalid={!!error}
              aria-describedby={error ? errorId : undefined}
            />
          </label>
          <label>
            Đến ngày (UTC)
            <input
              type="date"
              value={draft.to}
              onChange={(event) =>
                setDraft({ ...draft, to: event.target.value })
              }
              required
              aria-invalid={!!error}
              aria-describedby={error ? errorId : undefined}
            />
          </label>
          {error && (
            <p id={errorId} role="alert">
              {error}
            </p>
          )}
          <button type="submit">Áp dụng</button>
        </form>
      </details>
    </div>
  );
}
