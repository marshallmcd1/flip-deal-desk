"use client";

import { useEffect } from "react";

export function ZeroResultLogger({
  page,
  query,
  filters,
  resultCount,
}: {
  page: string;
  query: string;
  filters: Record<string, string>;
  resultCount: number;
}) {
  useEffect(() => {
    const trimmed = query.trim();
    const hasFilter = Object.values(filters).some(Boolean);
    if (resultCount > 0) return;
    if (!trimmed && !hasFilter) return;

    const handle = window.setTimeout(() => {
      void fetch("/api/search-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page, query: trimmed, filters }),
      });
    }, 400);

    return () => window.clearTimeout(handle);
  }, [page, query, filters, resultCount]);

  return null;
}
