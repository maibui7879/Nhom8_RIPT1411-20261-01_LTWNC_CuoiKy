"use client";

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { BookOpen, FileText, History } from "lucide-react";

export function AdminReviewTabs({
  information,
  curriculum,
  history,
}: {
  information: ReactNode;
  curriculum: ReactNode;
  history: ReactNode;
}) {
  const id = useId();
  const [active, setActive] = useState(1);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const tabs = [
    { label: "Thông tin khóa học", icon: FileText, content: information },
    { label: "Giáo trình", icon: BookOpen, content: curriculum },
    { label: "Lịch sử duyệt", icon: History, content: history },
  ];
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft")
      next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    setActive(next);
    buttons.current[next]?.focus();
  }
  return (
    <div className="admin-review-tabs">
      <div
        role="tablist"
        aria-label="Nội dung xét duyệt"
        className="admin-review-tablist"
      >
        {tabs.map(({ label, icon: Icon }, index) => (
          <button
            key={label}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-selected={active === index}
            aria-controls={`${id}-panel-${index}`}
            tabIndex={active === index ? 0 : -1}
            onKeyDown={(event) => navigate(event, index)}
            onClick={() => setActive(index)}
          >
            <Icon size={16} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      {tabs.map(({ label, content }, index) => (
        <div
          key={label}
          id={`${id}-panel-${index}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${index}`}
          tabIndex={0}
          hidden={active !== index}
          className="admin-review-tabpanel"
        >
          {active === index ? content : null}
        </div>
      ))}
    </div>
  );
}
