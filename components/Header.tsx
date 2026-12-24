import Image from "next/image";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

const LINKS = [
  { href: "/", label: "Calculator" },
  { href: "/markets", label: "Markets" },
  { href: "/contractors", label: "Contractors" },
  { href: "/rehab-costs", label: "Rehab Costs" },
  { href: "/lenders", label: "Lenders" },
  { href: "/flips", label: "Flips" },
  { href: "/submit", label: "Submit" },
  { href: "/sponsor", label: "Sponsor" },
];

export function Header() {
  return (
    <header className="border-b border-line bg-card/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <Image
            src="/logo-s.png"
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 rounded-md"
            priority
          />
          <span className="serif text-xl font-semibold tracking-tight">
            {SITE_NAME}
          </span>
          <span className="hidden text-xs uppercase tracking-[0.16em] text-muted sm:inline">
            Sourced flip math
          </span>
        </Link>
        <div className="nav-scroll-wrap relative min-w-0 flex-1 sm:flex-none">
          <nav className="nav-scroll flex flex-nowrap gap-1 overflow-x-auto whitespace-nowrap pb-0.5">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="tap inline-flex shrink-0 items-center rounded-full px-3 text-sm font-medium text-ink hover:bg-paper"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
}
