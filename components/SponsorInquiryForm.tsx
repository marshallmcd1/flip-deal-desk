"use client";

import { FormEvent, useState } from "react";

export function SponsorInquiryForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setStatus("loading");
    const response = await fetch("/api/sponsor-inquiry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        company: form.get("company"),
        package: form.get("package"),
        message: form.get("message"),
      }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setStatus("error");
      setMessage(data.error || "Could not send that inquiry.");
      return;
    }
    setStatus("ok");
    setMessage("Thanks — we'll follow up by email.");
    event.currentTarget.reset();
  }

  return (
    <form onSubmit={onSubmit} className="card grid gap-3 p-4 sm:p-6">
      <h2 className="serif text-2xl">Get in touch</h2>
      <label>
        <span className="mb-1 block text-sm text-muted">Name</span>
        <input className="field" name="name" required />
      </label>
      <label>
        <span className="mb-1 block text-sm text-muted">Email</span>
        <input className="field" type="email" name="email" required />
      </label>
      <label>
        <span className="mb-1 block text-sm text-muted">Company</span>
        <input className="field" name="company" />
      </label>
      <label>
        <span className="mb-1 block text-sm text-muted">Package</span>
        <select className="field" name="package" defaultValue="banner">
          <option value="banner">$150/week site banner + newsletter</option>
          <option value="featured">$99/month featured lender listing</option>
          <option value="both">Both</option>
        </select>
      </label>
      <label>
        <span className="mb-1 block text-sm text-muted">Message</span>
        <textarea className="field min-h-28 py-3" name="message" required />
      </label>
      <button className="btn btn-primary" type="submit" disabled={status === "loading"}>
        {status === "loading" ? "Sending…" : "Send inquiry"}
      </button>
      {message ? (
        <p className={`text-sm ${status === "error" ? "text-[#9b2c2c]" : "text-forest"}`}>{message}</p>
      ) : null}
    </form>
  );
}
