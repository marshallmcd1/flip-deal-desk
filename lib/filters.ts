import type { Lender } from "@/lib/types";

export function lenderMatchesState(lender: Lender, state: string) {
  if (!state) return true;
  const haystack = lender.statesServed.toLowerCase();
  if (haystack.includes("nationwide")) return true;
  if (haystack.includes("not published")) return true;
  const code = state.toUpperCase();
  const pattern = new RegExp(`\\b${code}\\b`, "i");
  return pattern.test(lender.statesServed);
}

export function lenderMatchesExperience(lender: Lender, experience: string) {
  if (!experience) return true;
  const text = `${lender.minExperience || ""} ${lender.notes || ""}`.toLowerCase();
  const beginner =
    text.includes("not required") ||
    text.includes("no prior") ||
    text.includes("beginner") ||
    text.includes("first-timer") ||
    text.includes("not strictly") ||
    text.includes("no minimum");
  if (experience === "beginner") return beginner;
  if (experience === "experienced") {
    return (
      text.includes("experienced") ||
      text.includes("transaction") ||
      text.includes("exit") ||
      !beginner
    );
  }
  return true;
}

export function matchesQuery(haystack: string, queryText: string) {
  if (!queryText.trim()) return true;
  return haystack.toLowerCase().includes(queryText.trim().toLowerCase());
}
