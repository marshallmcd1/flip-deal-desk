import type { Metadata } from "next";
import { SubmitForm } from "@/components/SubmitForm";

export const metadata: Metadata = {
  title: "Submit a figure",
  description:
    "Submit a flip breakdown, rehab cost benchmark, or lender rate update for review.",
};

export default function SubmitPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-forest">
        Submit
      </p>
      <h1 className="serif mt-1 text-3xl sm:text-4xl">Add a sourced figure</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        Flippers and lenders can send a breakdown, rehab benchmark, or rate update.
        To recommend a local contractor you have used, choose a flip breakdown and
        put the business name, city, and trade in the notes. Every submission goes
        to a review queue before it is published.
      </p>
      <div className="mt-6">
        <SubmitForm />
      </div>
    </div>
  );
}
