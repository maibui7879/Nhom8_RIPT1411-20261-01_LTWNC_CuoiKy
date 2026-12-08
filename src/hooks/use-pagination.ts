"use client";

import { useCallback, useMemo, useState } from "react";

export function usePagination<T>(items: readonly T[], pageSize: number) {
  const [requestedPage, setRequestedPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(requestedPage, pageCount);

  const pageItems = useMemo(
    () => items.slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize],
  );
  const goToPage = useCallback(
    (target: number) => {
      if (!Number.isFinite(target)) return;
      setRequestedPage(Math.min(Math.max(Math.trunc(target), 1), pageCount));
    },
    [pageCount],
  );
  const reset = useCallback(() => setRequestedPage(1), []);

  return {
    page,
    pageCount,
    pageItems,
    goToPage,
    nextPage: () => goToPage(page + 1),
    previousPage: () => goToPage(page - 1),
    reset,
  };
}
