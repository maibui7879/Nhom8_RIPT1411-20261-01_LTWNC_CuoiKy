"use client";

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { coursesApi } from "@/features/courses/api";
import { QuizQueryProvider } from "@/features/quiz/quiz-query-provider";
import { BookOpen, FileText, History } from "lucide-react";

export function AdminReviewTabs({
  information,
  curriculum,
  courseId,
}: {
  information: ReactNode;
  curriculum: ReactNode;
  courseId: string;
}) {
  const id = useId();
  const [active, setActive] = useState(1);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const tabs = [
    { label: "Thông tin khóa học", icon: FileText, content: information },
    { label: "Giáo trình", icon: BookOpen, content: curriculum },
    {
      label: "Lịch sử duyệt",
      icon: History,
      content: <ReviewHistory courseId={courseId} />,
    },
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
    <QuizQueryProvider>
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
    </QuizQueryProvider>
  );
}

function ReviewHistory({ courseId }: { courseId: string }) {
  const { data: history, isPending } = useQuery({
    queryKey: ["admin-review-history", courseId],
    queryFn: async () =>
      (await coursesApi.getReviewHistory(courseId, { page: 1, limit: 10 }))
        .data,
  });
  if (isPending) return <p role="status">Đang tải lịch sử duyệt…</p>;
  return (
    <section id="review-history" className="admin-review-history">
      <h2>Lịch sử duyệt khóa học</h2>
      {history ? (
        history.items.length ? (
          <>
            <ol>
              {history.items.map((entry) => (
                <li key={entry.id}>
                  <strong>
                    {entry.decision === "APPROVE" ? "Đã duyệt" : "Đã từ chối"}
                  </strong>
                  <time dateTime={entry.reviewedAt}>
                    {new Intl.DateTimeFormat("vi-VN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(entry.reviewedAt))}
                  </time>
                  {entry.rejectionReason && <p>{entry.rejectionReason}</p>}
                </li>
              ))}
            </ol>
            {history.total > history.limit && (
              <p>
                Hiển thị {history.items.length}/{history.total} lần xét duyệt
                gần nhất.
              </p>
            )}
          </>
        ) : (
          <p>Chưa có lần xét duyệt trước.</p>
        )
      ) : (
        <p role="status">Không tải được lịch sử xét duyệt.</p>
      )}
    </section>
  );
}
