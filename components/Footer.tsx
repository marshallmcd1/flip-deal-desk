import Link from "next/link";
import { NewsletterForm } from "@/components/NewsletterForm";
import { SITE_NAME } from "@/lib/site";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-[#efe8db]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="serif text-2xl">{SITE_NAME}</p>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted">
            Real, sourced fix-and-flip figures. Lender terms change often; treat
            advertised rates as starting points, not quotes.
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <Link href="/markets" className="underline-offset-2 hover:underline">
              Markets & timing
            </Link>
            <Link href="/contractors" className="underline-offset-2 hover:underline">
              Local contractors
            </Link>
            <Link href="/rehab-costs" className="underline-offset-2 hover:underline">
              Rehab costs
            </Link>
            <Link href="/lenders" className="underline-offset-2 hover:underline">
              Lenders
            </Link>
            <Link href="/flips" className="underline-offset-2 hover:underline">
              Flip breakdowns
            </Link>
            <Link href="/submit" className="underline-offset-2 hover:underline">
              Submit a figure
            </Link>
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold">Start up houses Tuesday newsletter</p>
          <div className="mt-3">
            <NewsletterForm source="footer" compact />
          </div>
        </div>
      </div>
    </footer>
  );
}
