import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

const LINKS = [
  { href: "/", label: "Calculator" },
  { href: "/markets", label: "Markets" },
  { href: "/rehab-costs", label: "Rehab Costs" },
  { href: "/lenders", label: "Lenders" },
  { href: "/flips", label: "Flips" },
  { href: "/submit", label: "Submit" },
  { href: "/sponsor", label: "Sponsor" },
];

export function Header() {
  return (
    <header className="border-b border-line bg-card/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="serif text-xl font-semibold tracking-tight">
            {SITE_NAME}
          </span>
          <span className="hidden text-xs uppercase tracking-[0.16em] text-muted sm:inline">
            Sourced flip math
          </span>
        </Link>
        <nav className="flex flex-wrap gap-1">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="tap inline-flex items-center rounded-full px-3 text-sm font-medium text-ink hover:bg-paper"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
