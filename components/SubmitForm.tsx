"use client";

import { FormEvent, useState } from "react";

const TYPES = [
  { id: "flip", label: "Flip breakdown" },
  { id: "rehab_cost", label: "Rehab cost benchmark" },
  { id: "lender", label: "Lender rate update" },
] as const;

export function SubmitForm() {
  const [type, setType] = useState<(typeof TYPES)[number]["id"]>("flip");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload: Record<string, string> = {};
    form.forEach((value, key) => {
      if (typeof value === "string") payload[key] = value;
    });
    setStatus("loading");
    setMessage("");
    const response = await fetch("/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type,
        submitterName: payload.submitterName,
        submitterEmail: payload.submitterEmail,
        payload,
      }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setStatus("error");
      setMessage(data.error || "Could not save that submission.");
      return;
    }
    setStatus("ok");
    setMessage("Thanks — it's in the review queue.");
    event.currentTarget.reset();
  }

  return (
    <form onSubmit={onSubmit} className="card grid gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap gap-2">
        {TYPES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`btn ${type === item.id ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setType(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className="mb-1 block text-sm text-muted">Your name</span>
          <input className="field" name="submitterName" required />
        </label>
        <label>
          <span className="mb-1 block text-sm text-muted">Your email</span>
          <input className="field" type="email" name="submitterEmail" required />
        </label>
      </div>

      {type === "flip" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field name="title" label="Deal title" required />
          <Field name="city" label="City" required />
          <Field name="state" label="State" required />
          <Field name="purchasePrice" label="Purchase price" />
          <Field name="rehabCost" label="Rehab cost" />
          <Field name="salePrice" label="Sale price" />
          <Field name="profitAsReported" label="Reported net profit" />
          <Field name="sourceUrl" label="Source URL" required />
          <label className="sm:col-span-2">
            <span className="mb-1 block text-sm text-muted">Lesson / notes</span>
            <textarea className="field min-h-28 py-3" name="lesson" required />
          </label>
        </div>
      ) : null}

      {type === "rehab_cost" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field name="title" label="Line item" required />
          <Field name="category" label="Category" required />
          <Field name="metro" label="Metro" required />
          <Field name="lowCost" label="Low cost" />
          <Field name="highCost" label="High cost" />
          <Field name="unit" label="Unit" />
          <Field name="sourceUrl" label="Source URL" required />
          <label className="sm:col-span-2">
            <span className="mb-1 block text-sm text-muted">Scope notes</span>
            <textarea className="field min-h-28 py-3" name="scopeNotes" required />
          </label>
        </div>
      ) : null}

      {type === "lender" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field name="name" label="Lender name" required />
          <Field name="websiteUrl" label="Website" required />
          <Field name="statesServed" label="States served" />
          <Field name="rateRange" label="Rate range" />
          <Field name="points" label="Points" />
          <Field name="maxLtc" label="Max LTC" />
          <Field name="maxLtv" label="Max LTV" />
          <Field name="sourceUrl" label="Source URL" required />
          <label className="sm:col-span-2">
            <span className="mb-1 block text-sm text-muted">Notes</span>
            <textarea className="field min-h-28 py-3" name="notes" />
          </label>
        </div>
      ) : null}

      <button className="btn btn-primary" type="submit" disabled={status === "loading"}>
        {status === "loading" ? "Sending…" : "Submit for review"}
      </button>
      {message ? (
        <p className={`text-sm ${status === "error" ? "text-[#9b2c2c]" : "text-forest"}`}>{message}</p>
      ) : null}
    </form>
  );
}

function Field({
  name,
  label,
  required,
}: {
  name: string;
  label: string;
  required?: boolean;
}) {
  return (
    <label>
      <span className="mb-1 block text-sm text-muted">{label}</span>
      <input className="field" name={name} required={required} />
    </label>
  );
}
