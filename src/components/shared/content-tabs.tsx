"use client";

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

export function ContentTabs({
  tabs,
  label,
  keepMounted = false,
  disabled = false,
  initialTabId,
}: {
  tabs: { id?: string; label: string; content: ReactNode }[];
  label: string;
  keepMounted?: boolean;
  disabled?: boolean;
  initialTabId?: string;
}) {
  const id = useId();
  const initialIndex = tabs.findIndex((tab) => tab.id === initialTabId);
  const [active, setActive] = useState(initialIndex >= 0 ? initialIndex : 0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (disabled) return;
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % tabs.length
        : event.key === "ArrowLeft"
          ? (index - 1 + tabs.length) % tabs.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? tabs.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    buttons.current[next]?.focus();
  }
  return (
    <div className="content-tabs">
      <div className="content-tablist" role="tablist" aria-label={label}>
        {tabs.map((tab, index) => (
          <button
            key={tab.id ?? tab.label}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            id={`${id}-tab-${index}`}
            type="button"
            disabled={disabled}
            role="tab"
            aria-selected={active === index}
            aria-controls={`${id}-panel-${index}`}
            tabIndex={active === index ? 0 : -1}
            onClick={() => setActive(index)}
            onKeyDown={(event) => navigate(event, index)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, index) => (
        <div
          key={tab.id ?? tab.label}
          className="content-tabpanel"
          role="tabpanel"
          id={`${id}-panel-${index}`}
          aria-labelledby={`${id}-tab-${index}`}
          tabIndex={0}
          hidden={active !== index}
        >
          {keepMounted || active === index ? tab.content : null}
        </div>
      ))}
    </div>
  );
}
