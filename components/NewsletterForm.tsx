"use client";

import { FormEvent, useState } from "react";

export function NewsletterForm({
  source,
  compact = false,
}: {
  source: string;
  compact?: boolean;
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setStatus("loading");
    setMessage("");
    try {
      const response = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source }),
      });
      const data = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok) {
        setStatus("error");
        setMessage(data.error || "Could not save that email.");
        return;
      }
      setStatus("ok");
      setMessage("You're on the Tuesday list.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Could not save that email.");
    }
  }

  return (
    <form onSubmit={onSubmit} className="w-full">
      <label className="sr-only" htmlFor={`email-${source}`}>
        Email
      </label>
      <div className={`flex ${compact ? "flex-col gap-2 sm:flex-row" : "flex-col gap-2 sm:flex-row"}`}>
        <input
          id={`email-${source}`}
          className="field"
          type="email"
          required
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <button className="btn btn-primary shrink-0" type="submit" disabled={status === "loading"}>
          {status === "loading" ? "Saving…" : "Get Tuesday picks"}
        </button>
      </div>
      {message ? (
        <p
          className={`mt-2 text-sm ${status === "error" ? "text-[#9b2c2c]" : "text-forest"}`}
          role="status"
        >
          {message}
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted">
          Start up houses weekly picks: sourced lenders, rehab ranges, and flip lessons. No junk lists.
        </p>
      )}
    </form>
  );
}
