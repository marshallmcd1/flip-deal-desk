import { money } from "@/lib/format";
import type { RecommendedBuilds as RecommendedBuildsData } from "@/lib/housing-stats-types";

export function RecommendedBuilds({ data }: { data: RecommendedBuildsData }) {
  return (
    <div className="mt-5 border-t border-line pt-4">
      <h3 className="serif text-xl">{data.title}</h3>
      <p className="mt-1 text-xs leading-5 text-muted">
        {data.division} · {data.climate}. {data.profileLine}
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {data.builds.map((build) => (
          <article key={build.name} className="rounded-xl bg-[#f8f3ea] p-3">
            <div className="flex items-start justify-between gap-2">
              <h4 className="font-semibold">{build.name}</h4>
              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-forest">
                {build.badge}
              </span>
            </div>
            <p className="mt-2 text-sm leading-6">{build.whyHere}</p>
            <p className="mt-2 text-sm tabular-nums">
              {build.jobCost != null ? money(build.jobCost) : "—"} typical regional cost
              {build.costRecoupedPct != null
                ? ` · ${build.costRecoupedPct}% recouped`
                : ""}
            </p>
            <p className="mt-1 text-xs text-muted">{build.costSource}</p>
          </article>
        ))}
      </div>
      <div className="mt-3 grid gap-2">
        {data.skip.map((item) => (
          <p key={item.title} className="rounded-xl border border-line px-3 py-2 text-sm leading-6">
            <span className="font-semibold">{item.title}. </span>
            {item.reason}
          </p>
        ))}
      </div>
      <ul className="mt-3 space-y-1 text-xs leading-5 text-muted">
        {data.sources.map((source) => (
          <li key={source}>{source}</li>
        ))}
      </ul>
    </div>
  );
}
