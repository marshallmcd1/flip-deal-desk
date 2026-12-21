"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { SponsorWeek } from "@/lib/types";

const STORAGE_KEY = "fdd-sponsor-bar-dismissed";
const EVENT_NAME = "fdd-sponsor-bar";

function subscribe(onStoreChange: () => void) {
  window.addEventListener(EVENT_NAME, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(EVENT_NAME, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function getDismissedSlug() {
  return sessionStorage.getItem(STORAGE_KEY);
}

export function SponsorBar({ sponsor }: { sponsor: SponsorWeek }) {
  const dismissedSlug = useSyncExternalStore(
    subscribe,
    getDismissedSlug,
    () => null,
  );

  const dismiss = useCallback(() => {
    sessionStorage.setItem(STORAGE_KEY, sponsor.slug);
    window.dispatchEvent(new Event(EVENT_NAME));
  }, [sponsor.slug]);

  if (dismissedSlug === sponsor.slug) return null;

  return (
    <div className="border-b border-line bg-[#efe6d4]">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
        <a
          href={`/go/${sponsor.slug}`}
          className="min-w-0 flex-1 text-sm leading-snug text-ink"
        >
          <span className="mr-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-forest">
            Sponsor
          </span>
          <span className="font-semibold">{sponsor.name}</span>
          {sponsor.tagline ? (
            <span className="text-muted"> — {sponsor.tagline}</span>
          ) : null}
        </a>
        <button
          type="button"
          className="tap shrink-0 rounded-full px-3 text-sm text-muted hover:text-ink"
          aria-label="Dismiss sponsor bar"
          onClick={dismiss}
        >
          Close
        </button>
      </div>
    </div>
  );
}
