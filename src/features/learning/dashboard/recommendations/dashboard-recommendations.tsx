"use client";

import { useState } from "react";
import Link from "next/link";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { ArrowRight, RefreshCw } from "lucide-react";
import { toast } from "@/components/shared/toast";
import { readDashboardRecommendations } from "./recommendations-data";
import type { RecommendationCourse } from "./recommendations.types";
import "./recommendations.css";

interface Props {
  viewerId: string;
  courses: readonly RecommendationCourse[];
  refreshVersion: string;
}

export function DashboardRecommendations(props: Props) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            staleTime: 60_000,
            gcTime: 60_000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <RecommendationsContent {...props} />
    </QueryClientProvider>
  );
}

function RecommendationsContent({ viewerId, courses, refreshVersion }: Props) {
  const recommendations = useQuery({
    queryKey: [
      "dashboard-recommendations",
      viewerId,
      refreshVersion,
      courses.map(({ courseId, contentVersion }) => [courseId, contentVersion]),
    ],
    queryFn: ({ signal }) => readDashboardRecommendations(courses, signal),
    enabled: courses.length > 0,
  });
  async function refresh() {
    const result = await recommendations.refetch();
    if (result.isError)
      toast.error("Chưa tải được gợi ý học tập. Vui lòng thử lại.");
    else toast.success("Đã làm mới gợi ý học tập.");
  }
  const items = recommendations.data ?? [];
  if (!items.length) return null;

  return (
    <section
      className="learning-dashboard-recommendations"
      aria-labelledby="learning-recommendations-title"
      aria-busy={recommendations.isFetching}
    >
      <header className="learning-dashboard-sectionHeading">
        <h2 id="learning-recommendations-title">Gợi ý học tập</h2>
        <button
          type="button"
          className="learning-dashboard-refresh"
          onClick={() => void refresh()}
          disabled={!courses.length || recommendations.isFetching}
          aria-label={
            recommendations.isFetching
              ? "Đang tải gợi ý học tập"
              : "Làm mới gợi ý học tập"
          }
        >
          <RefreshCw
            size={15}
            aria-hidden="true"
            className={
              recommendations.isFetching
                ? "learning-dashboard-refreshSpinning"
                : undefined
            }
          />
          {recommendations.isFetching ? "Đang tải…" : "Làm mới"}
        </button>
      </header>
      <ul className="learning-recommendations-list">
        {items.map(
          ({ recommendation: row, title, courseTitle, href, actionLabel }) => (
            <li
              key={`${row.courseId}:${row.lessonId}:${row.learningItemId ?? "lesson"}`}
            >
              <div className="learning-recommendations-copy">
                {title !== courseTitle && (
                  <p className="learning-recommendations-course">
                    {courseTitle}
                  </p>
                )}
                <h3>{title}</h3>
                <p className="learning-recommendations-reason">
                  {row.explanation}
                </p>
              </div>
              <Link
                className="learning-dashboard-textAction learning-recommendations-action"
                href={href}
                prefetch={false}
                aria-label={`${actionLabel}: ${title}`}
              >
                {actionLabel}
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </li>
          ),
        )}
      </ul>
    </section>
  );
}
