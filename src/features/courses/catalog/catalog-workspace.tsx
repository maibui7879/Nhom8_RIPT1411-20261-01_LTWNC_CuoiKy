"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { paths } from "@/route/paths";
import {
  QueryClient,
  QueryClientProvider,
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { Course, CourseQuery, PageData } from "@/lib/types";
import { courseService } from "@/services/course.service";
import { getCatalogQuery } from "../catalog-query";
import { CatalogView } from "./catalog-view";
import "./catalog.css";

type Props = {
  initialData?: PageData<Course>;
  initialRecommendations?: Course[];
  initialQuery: CourseQuery;
  initialError?: boolean;
  basePath: string;
  headingLevel?: 1 | 2;
  courseHref?: (courseId: string) => string;
};

const key = (basePath: string, query: CourseQuery) =>
  ["course-catalog", basePath, query] as const;

const subscribeToHydration = () => () => {};

export function PublicCatalogWorkspace(props: Props) {
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  if (hydrated)
    return <CatalogWorkspace {...props} courseHref={paths.publicCourse} />;
  return (
    <CatalogView
      courses={props.initialData}
      recommendations={props.initialRecommendations}
      query={props.initialQuery}
      basePath={props.basePath}
      headingLevel={props.headingLevel}
      courseHref={paths.publicCourse}
    />
  );
}

export function CatalogWorkspace(props: Props) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 120_000,
            retry: false,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <Workspace {...props} />
    </QueryClientProvider>
  );
}

function subscribeToSearch(notify: () => void) {
  window.addEventListener("popstate", notify);
  window.addEventListener("catalog:navigate", notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener("catalog:navigate", notify);
  };
}

function Workspace({
  initialData,
  initialRecommendations,
  initialQuery,
  initialError,
  basePath,
  headingLevel,
  courseHref,
}: Props) {
  const search = useSyncExternalStore(
    subscribeToSearch,
    () => window.location.search,
    () => null,
  );
  const query =
    search === null
      ? initialQuery
      : getCatalogQuery(Object.fromEntries(new URLSearchParams(search)));
  const client = useQueryClient();
  const sameInitialQuery =
    JSON.stringify(query) === JSON.stringify(initialQuery);
  // A server refresh supplies a new snapshot; keep an existing browser workspace in sync.
  useEffect(() => {
    if (initialData)
      client.setQueryData(key(basePath, initialQuery), {
        courses: initialData,
        query: initialQuery,
      });
  }, [client, basePath, initialData, initialQuery]);
  const result = useQuery({
    queryKey: key(basePath, query),
    queryFn: async ({ signal }) => ({
      courses: await courseService.listCourses(
        query,
        AbortSignal.any([signal, AbortSignal.timeout(25_000)]),
      ),
      query,
    }),
    initialData:
      sameInitialQuery && initialData
        ? { courses: initialData, query: initialQuery }
        : undefined,
    placeholderData: keepPreviousData,
    enabled: !sameInitialQuery || !initialError || !!initialData,
    refetchOnMount: false,
  });

  function navigate(href: string) {
    window.history.pushState(null, "", href);
    window.dispatchEvent(new Event("catalog:navigate"));
    // Submitting the same search again is an explicit request to update that result.
    const url = new URL(href, window.location.origin);
    const next = getCatalogQuery(
      Object.fromEntries(url.searchParams.entries()),
    );
    if (JSON.stringify(next) === JSON.stringify(query)) void result.refetch();
  }

  return (
    <CatalogView
      courses={result.data?.courses}
      recommendations={initialRecommendations}
      query={query}
      resultsQuery={result.data?.query}
      basePath={basePath}
      headingLevel={headingLevel}
      pending={result.isFetching}
      error={
        result.isError || (!!initialError && !result.data && !result.isFetching)
      }
      onNavigate={navigate}
      onRetry={() => void result.refetch()}
      courseHref={courseHref}
    />
  );
}
