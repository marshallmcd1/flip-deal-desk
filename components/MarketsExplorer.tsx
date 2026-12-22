"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  HorizontalBars,
  SeasonalityChart,
  formatProfit,
  formatRoi,
} from "@/components/MarketCharts";
import { HousingStatsLoader } from "@/components/HousingStatsGrid";
import { MarketSearch } from "@/components/MarketSearch";
import type { MarketLookupResult } from "@/lib/market-lookup-types";
import { money, pct } from "@/lib/format";
import {
  citiesWithRoi,
  formatTypicalPrice,
  isBestBuyMonth,
  isBestSellMonth,
  neighborhoodSearchLinks,
  optimalHoldPair,
  rankByRoi,
  rankStatesBy,
  typicalPriceNumber,
  type MarketCity,
  type MarketsFile,
} from "@/lib/markets";

type ViewMode = "city" | "state";
type StateMetric = "grossRoiPct" | "grossProfit";

export function MarketsExplorer({ data }: { data: MarketsFile }) {
  const roiCities = useMemo(() => citiesWithRoi(data.cities), [data.cities]);
  const neighborhoodCities = Object.entries(data.neighborhoodsByCity);
  const [view, setView] = useState<ViewMode>("city");
  const [cityId, setCityId] = useState(roiCities[0]?.id ?? "");
  const [stateName, setStateName] = useState(data.states[0]?.state ?? "");
  const [stateMetric, setStateMetric] = useState<StateMetric>("grossRoiPct");
  const [neighborhoodCityId, setNeighborhoodCityId] = useState(
    neighborhoodCities[0]?.[0] ?? "",
  );
  const [holdMonths, setHoldMonths] = useState(6);
  const [searchResult, setSearchResult] = useState<MarketLookupResult | null>(null);

  const selectedCity = roiCities.find((city) => city.id === cityId) ?? roiCities[0];
  const selectedState =
    data.states.find((state) => state.state === stateName) ?? data.states[0];
  const neighborhoodCity = data.neighborhoodsByCity[neighborhoodCityId];
  const holdPair = optimalHoldPair(data.seasonality, holdMonths);
  const national = data.nationalBenchmark;

  function pickCity(id: string) {
    setCityId(id);
    setView("city");
    if (data.neighborhoodsByCity[id]) {
      setNeighborhoodCityId(id);
    }
  }

  return (
    <div className="space-y-10">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-forest">
          Markets & timing
        </p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl">
          Where flips pencil, and when to buy or sell
        </h1>
      </header>

      <p>
        <Link href="/#worth-your-time" className="btn btn-ghost">
          Worth Your Time? Compare this flip with your day job
        </Link>
      </p>

      <MarketSearch
        onResult={(result) => {
          setSearchResult(result);
          if (result?.publishedMetro?.grossRoiPct != null) {
            pickCity(result.publishedMetro.id);
          } else if (result) {
            setView("city");
          }
        }}
      />

      <p className="max-w-3xl text-sm leading-6 text-muted">
          All figures are copied from the cited public sources. Nothing is estimated
          except dollar gross profit for six Q1 2026 metros, which is median resale
          minus median purchase — ATTOM&apos;s own definition — and is labeled on those
          metros. Metro figures come from different ATTOM quarters where noted,
          because ATTOM&apos;s public Q3 2026 releases only break out some metros. Gross
          profit and gross ROI are before renovation, holding, financing and selling
          costs, which ATTOM says typically run 20% to 33% of after-repair value.
        </p>

      <section className="card p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="serif text-2xl">City & state flipping potential</h2>
            <p className="mt-1 text-sm text-muted">
              Gross ROI and published gross profit, labeled by ATTOM quarter.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={`btn ${view === "city" ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setView("city")}
            >
              By City / Metro
            </button>
            <button
              type="button"
              className={`btn ${view === "state" ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setView("state")}
            >
              By State
            </button>
          </div>
        </div>

        {view === "city" && selectedCity ? (
          <CityView
            cities={roiCities}
            selected={selectedCity}
            nationalRoi={national.grossRoiPct}
            nationalProfit={national.grossProfit}
            nationalPeriod={national.reportPeriod}
            onPick={pickCity}
            hasNeighborhoods={Boolean(data.neighborhoodsByCity[selectedCity.id])}
            searchResult={searchResult}
          />
        ) : null}

        {view === "state" && selectedState ? (
          <StateView
            states={data.states}
            selected={selectedState}
            metric={stateMetric}
            nationalRoi={national.grossRoiPct}
            nationalProfit={national.grossProfit}
            onMetric={setStateMetric}
            onPick={setStateName}
          />
        ) : null}
      </section>

      <section id="neighborhoods" className="space-y-4">
        <div>
          <h2 className="serif text-2xl">Neighborhood flip explorer</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-muted">
            Eight cities with sourced neighborhood notes. Typical prices, rank badges,
            and live Zillow/Redfin searches come from the published files only.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {neighborhoodCities.map(([id, city]) => (
            <button
              key={id}
              type="button"
              className={`btn ${neighborhoodCityId === id ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setNeighborhoodCityId(id)}
            >
              {city.city}
            </button>
          ))}
        </div>
        {neighborhoodCity ? (
          <div className="grid gap-4 md:grid-cols-2">
            {neighborhoodCity.neighborhoods.map((neighborhood) => {
              const links = neighborhoodSearchLinks(neighborhood);
              const purchase = typicalPriceNumber(neighborhood.typicalHomePrice);
              return (
                <article key={neighborhood.name} className="card flex flex-col p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.12em] text-muted">
                        {neighborhoodCity.city}, {neighborhoodCity.state}
                      </p>
                      <h3 className="serif mt-1 text-2xl">{neighborhood.name}</h3>
                    </div>
                    <RankBadge rank={neighborhood.relativeRank} />
                  </div>
                  <p className="mt-3 text-2xl font-semibold tabular-nums">
                    {formatTypicalPrice(neighborhood.typicalHomePrice)}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted">
                    Price basis: {neighborhood.typicalHomePriceBasis}
                  </p>
                  <p className="mt-3 text-sm leading-6">{neighborhood.flipAppeal}</p>
                  <NeighborhoodStats neighborhood={neighborhood} />
                  {neighborhood.zipNote ? (
                    <p className="mt-2 text-xs leading-5 text-muted">{neighborhood.zipNote}</p>
                  ) : null}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {links.zillow.map((href, index) => (
                      <a
                        key={href}
                        className="btn btn-ghost"
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Homes on Zillow{links.zillow.length > 1 ? ` ${index + 1}` : ""}
                      </a>
                    ))}
                    {links.redfin.map((href, index) => (
                      <a
                        key={href}
                        className="btn btn-ghost"
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Homes on Redfin{links.redfin.length > 1 ? ` ${index + 1}` : ""}
                      </a>
                    ))}
                    {purchase ? (
                      <>
                        <Link
                          className="btn btn-primary"
                          href={`/?purchase=${purchase}#calculator`}
                        >
                          Run in Calculator
                        </Link>
                        <Link
                          className="btn btn-ghost"
                          href={`/?purchase=${purchase}#worth-your-time`}
                        >
                          Worth Your Time?
                        </Link>
                      </>
                    ) : null}
                  </div>
                  <a
                    className="mt-3 text-sm font-semibold text-forest underline-offset-2 hover:underline"
                    href={neighborhood.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Neighborhood source
                  </a>
                </article>
              );
            })}
          </div>
        ) : null}
      </section>

      <section className="card p-4 sm:p-6">
        <h2 className="serif text-2xl">Best time to buy & sell</h2>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-muted">
          {data.seasonalitySource.metric}. {data.seasonalitySource.summary}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {[3, 4, 6].map((months) => (
            <button
              key={months}
              type="button"
              className={`btn ${holdMonths === months ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setHoldMonths(months)}
            >
              {months}-month rehab
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted">
          <Legend swatch="bg-[#d7b07a]" label="Best / good months to buy" />
          <Legend swatch="bg-[#8aa392]" label="Best / strong months to sell" />
          <Legend swatch="bg-gold" label="Optimal buy month" />
          <Legend swatch="bg-forest" label="Optimal sell month" />
        </div>
        <div className="mt-4">
          <SeasonalityChart
            key={`${holdPair.buy.month}-${holdPair.sell.month}`}
            months={data.seasonality}
            buyMonth={holdPair.buy.month}
            sellMonth={holdPair.sell.month}
          />
        </div>
        <div className="mt-4 rounded-2xl bg-[#f8f3ea] p-4">
          <p className="text-sm font-semibold">
            {holdMonths}-month hold: buy in {holdPair.buy.month}, sell in {holdPair.sell.month}
          </p>
          <p className="mt-2 text-sm leading-6 text-muted">
            That pair has the widest published premium gap in this 12-month series: sell
            premium {pct(holdPair.sell.sellerPremiumPct)} minus buy premium{" "}
            {pct(holdPair.buy.sellerPremiumPct)} = {pct(holdPair.spread)}. Buy in{" "}
            {holdPair.buy.month} ({holdPair.buy.buyRating.toLowerCase()},{" "}
            {pct(holdPair.buy.sellerPremiumPct)} above AVM) and list after {holdMonths}{" "}
            months in {holdPair.sell.month} ({holdPair.sell.sellRating.toLowerCase()},{" "}
            {pct(holdPair.sell.sellerPremiumPct)}).
          </p>
          <p className="mt-2 text-sm leading-6 text-muted">{data.seasonalitySource.flipperTip}</p>
          <a
            className="mt-3 inline-block text-sm font-semibold text-forest underline-offset-2 hover:underline"
            href={data.seasonalitySource.sourceUrl}
            target="_blank"
            rel="noreferrer"
          >
            {data.seasonalitySource.sourceName}
          </a>
        </div>
        <p className="mt-3 text-xs text-muted">
          Highlighted buy months:{" "}
          {data.seasonality.filter(isBestBuyMonth).map((month) => month.month).join(", ")}.
          Highlighted sell months:{" "}
          {data.seasonality.filter(isBestSellMonth).map((month) => month.month).join(", ")}.
        </p>
      </section>
    </div>
  );
}

function CityView({
  cities,
  selected,
  nationalRoi,
  nationalProfit,
  nationalPeriod,
  onPick,
  hasNeighborhoods,
  searchResult,
}: {
  cities: MarketCity[];
  selected: MarketCity;
  nationalRoi: number;
  nationalProfit: number;
  nationalPeriod: string;
  onPick: (id: string) => void;
  hasNeighborhoods: boolean;
  searchResult: MarketLookupResult | null;
}) {
  const rank = rankByRoi(cities, selected.grossRoiPct ?? 0);
  const delta = (selected.grossRoiPct ?? 0) - nationalRoi;
  const top = cities.slice(0, 3);
  const bottom = cities.slice(-3);

  return (
    <div className="mt-5 space-y-5">
      <label className="block max-w-md">
        <span className="mb-1 block text-sm font-medium text-muted">Pick Your City / State</span>
        <select
          className="field"
          value={selected.id}
          onChange={(event) => onPick(event.target.value)}
        >
          {cities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.city}, {city.state} · {city.reportPeriod}
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-3 md:grid-cols-3">
        <CompareCard
          title={`${selected.city}, ${selected.state}`}
          value={pct(selected.grossRoiPct ?? 0)}
          detail={`${delta >= 0 ? "+" : ""}${delta.toFixed(1)}% vs US average · rank ${rank.rank} of ${rank.total}`}
          note={`${selected.reportPeriod}${
            selected.grossProfit === null
              ? ""
              : ` · ${money(selected.grossProfit)} gross profit`
          }`}
        />
        <CompareCard
          title={`US benchmark · ${nationalPeriod}`}
          value={pct(nationalRoi)}
          detail={`${money(nationalProfit)} gross profit`}
          note="ATTOM Q3 2026 national flipping report"
        />
        <CompareCard
          title="Top / bottom of this list"
          value={`${top[0]?.city} ${pct(top[0]?.grossRoiPct ?? 0)}`}
          detail={`Lowest: ${bottom[bottom.length - 1]?.city} ${pct(bottom[bottom.length - 1]?.grossRoiPct ?? 0)}`}
          note="Ranked only among the 35 metros with published ROI"
        />
      </div>

      {hasNeighborhoods ? (
        <p>
          <a href="#neighborhoods" className="text-sm font-semibold text-forest">
            Compare {selected.city} neighborhoods
          </a>
        </p>
      ) : null}

      <HousingStatsLoader
        key={`${selected.city}-${selected.state}`}
        query={`${selected.city}, ${selected.state}`}
      />

      <div className="pt-1">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-muted">
          Top, selected, bottom, and US average
        </h3>
        <HorizontalBars
          items={withSearchBar(
            [
              ...top,
              selected,
              ...bottom.filter((city) => city.id !== selected.id && !top.some((item) => item.id === city.id)),
            ]
              .filter((city, index, list) => list.findIndex((item) => item.id === city.id) === index)
              .map((city) => cityBar(city)),
            searchResult,
          )}
          selectedId={searchResult ? searchBarId(searchResult) : selected.id}
          benchmark={{ label: `US average · ${nationalPeriod}`, value: nationalRoi }}
          valueLabel="gross ROI"
          formatValue={formatRoi}
          onSelect={onPick}
        />
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-muted">
          All 35 metros with published gross ROI
        </h3>
        <HorizontalBars
          items={withSearchBar(
            cities.map((city) => cityBar(city)),
            searchResult,
          )}
          selectedId={searchResult ? searchBarId(searchResult) : selected.id}
          benchmark={{ label: `US average · ${nationalPeriod}`, value: nationalRoi }}
          valueLabel="gross ROI"
          formatValue={formatRoi}
          onSelect={onPick}
        />
      </div>

      <p className="text-xs leading-5 text-muted">
        Source for {selected.city}:{" "}
        <a className="underline" href={selected.sourceUrl} target="_blank" rel="noreferrer">
          {selected.reportPeriod} ATTOM figures
        </a>
        {selected.notes ? ` · ${selected.notes}` : ""}
        {selected.grossProfitBasis ? ` · ${selected.grossProfitBasis}` : ""}
      </p>
    </div>
  );
}

function StateView({
  states,
  selected,
  metric,
  nationalRoi,
  nationalProfit,
  onMetric,
  onPick,
}: {
  states: MarketsFile["states"];
  selected: MarketsFile["states"][number];
  metric: StateMetric;
  nationalRoi: number;
  nationalProfit: number;
  onMetric: (metric: StateMetric) => void;
  onPick: (state: string) => void;
}) {
  const ranked = [...states].sort((a, b) => b[metric] - a[metric]);
  const rank = rankStatesBy(states, metric, selected[metric]);
  const delta =
    metric === "grossRoiPct"
      ? selected.grossRoiPct - nationalRoi
      : selected.grossProfit - nationalProfit;

  return (
    <div className="mt-5 space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-muted">Pick Your City / State</span>
          <select
            className="field"
            value={selected.state}
            onChange={(event) => onPick(event.target.value)}
          >
            {states.map((state) => (
              <option key={state.state} value={state.state}>
                {state.state}
              </option>
            ))}
          </select>
        </label>
        <div>
          <span className="mb-1 block text-sm font-medium text-muted">Chart metric</span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={`btn ${metric === "grossRoiPct" ? "btn-primary" : "btn-ghost"}`}
              onClick={() => onMetric("grossRoiPct")}
            >
              Gross ROI %
            </button>
            <button
              type="button"
              className={`btn ${metric === "grossProfit" ? "btn-primary" : "btn-ghost"}`}
              onClick={() => onMetric("grossProfit")}
            >
              Gross Profit $
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <CompareCard
          title={selected.state}
          value={metric === "grossRoiPct" ? pct(selected.grossRoiPct) : money(selected.grossProfit)}
          detail={
            metric === "grossRoiPct"
              ? `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}% vs US average · rank ${rank.rank} of ${rank.total}`
              : `${delta >= 0 ? "+" : ""}${money(delta)} vs US average · rank ${rank.rank} of ${rank.total}`
          }
          note={`${selected.reportPeriod} · ${money(selected.grossProfit)} profit · ${pct(selected.grossRoiPct)} ROI`}
        />
        <CompareCard
          title="US benchmark · Q3 2026"
          value={metric === "grossRoiPct" ? pct(nationalRoi) : money(nationalProfit)}
          detail={`${money(nationalProfit)} gross profit / ${pct(nationalRoi)} gross ROI`}
          note="Same national ATTOM benchmark used on the city chart"
        />
        <CompareCard
          title="Also published"
          value={`${selected.flips.toLocaleString()} flips`}
          detail={`${pct(selected.flipRatePct)} flip rate · flip-rate rank ${selected.rankByFlipRate}`}
          note="State figures are Q3 2026 ATTOM"
        />
      </div>

      <HousingStatsLoader key={selected.state} state={selected.state} />

      <HorizontalBars
        items={ranked.map((state) => ({
          id: state.state,
          label: state.state,
          value: state[metric],
          secondary: `${money(state.grossProfit)} profit · ${pct(state.grossRoiPct)} ROI`,
          period: state.reportPeriod,
        }))}
        selectedId={selected.state}
        benchmark={{
          label: "US average · Q3 2026",
          value: metric === "grossRoiPct" ? nationalRoi : nationalProfit,
        }}
        valueLabel={metric === "grossRoiPct" ? "gross ROI" : "gross profit"}
        formatValue={metric === "grossRoiPct" ? formatRoi : formatProfit}
        onSelect={onPick}
      />
      <p className="text-xs leading-5 text-muted">
        Source:{" "}
        <a className="underline" href={selected.sourceUrl} target="_blank" rel="noreferrer">
          ATTOM home flipping trends by state, {selected.reportPeriod}
        </a>
      </p>
    </div>
  );
}

function cityBar(city: MarketCity) {
  return {
    id: city.id,
    label: `${city.city}, ${city.state}`,
    value: city.grossRoiPct ?? 0,
    secondary:
      city.grossProfit === null ? undefined : `${money(city.grossProfit)} gross profit`,
    period: city.reportPeriod,
  };
}

function searchBarId(result: MarketLookupResult) {
  return result.publishedMetro?.id || `search-${result.city}-${result.stateAbbr}-${result.zip || "city"}`;
}

function withSearchBar(
  items: Array<ReturnType<typeof cityBar>>,
  searchResult: MarketLookupResult | null,
) {
  if (!searchResult) return items;
  const id = searchBarId(searchResult);
  const searchBar = {
    id,
    label: `${searchResult.city}, ${searchResult.stateAbbr}${
      searchResult.zip ? ` ${searchResult.zip}` : ""
    }`,
    value: searchResult.attom.roiPct,
    secondary: `${money(searchResult.estimatedGrossFlipSpread)} estimated spread · ${searchResult.estimateLabel}`,
    period: searchResult.attom.reportPeriod,
    accent: true,
  };
  const without = items.filter((item) => item.id !== id);
  return [searchBar, ...without];
}

function CompareCard({
  title,
  value,
  detail,
  note,
}: {
  title: string;
  value: string;
  detail: string;
  note: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-[#f8f3ea] p-4">
      <p className="text-xs uppercase tracking-[0.12em] text-muted">{title}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-sm font-medium text-forest">{detail}</p>
      <p className="mt-1 text-xs leading-5 text-muted">{note}</p>
    </div>
  );
}

function RankBadge({ rank }: { rank: string }) {
  const tone =
    rank === "Top Flip Pick"
      ? "bg-forest text-white"
      : rank === "Strong Margin"
        ? "bg-[#e7efe9] text-forest"
        : rank === "Tight Margin"
          ? "bg-[#f6ecda] text-gold"
          : "bg-[#efe8db] text-ink";
  return (
    <span className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>
      {rank}
    </span>
  );
}

function NeighborhoodStats({
  neighborhood,
}: {
  neighborhood: MarketsFile["neighborhoodsByCity"][string]["neighborhoods"][number];
}) {
  const stats: string[] = [];
  if (neighborhood.medianArv) stats.push(`Median ARV ${money(neighborhood.medianArv)}`);
  if (neighborhood.salesTrailing12Mo) {
    stats.push(`${neighborhood.salesTrailing12Mo} sales, trailing 12 months`);
  }
  if (neighborhood.flipStatsLast5Years) {
    const flip = neighborhood.flipStatsLast5Years;
    stats.push(
      `${flip.flips} flips in 5 years · buy ${money(flip.typicalBuyPrice)} · resale ${money(flip.typicalResalePrice)} · ${flip.valueAddedPct}% value added`,
    );
  }
  if (neighborhood.flipStats) {
    const flip = neighborhood.flipStats;
    stats.push(
      `Tomo rank #${flip.tomoRank} · avg buy ${money(flip.avgInitialPurchasePrice)} · avg resale ${money(flip.avgResalePrice)} · +${flip.avgPctChange}%`,
    );
  }
  if (neighborhood.renovatedArvRange) {
    stats.push(
      `Renovated ARV ${money(neighborhood.renovatedArvRange[0])}–${money(neighborhood.renovatedArvRange[1])}`,
    );
  }
  if (neighborhood.typicalRenovationCostRange) {
    stats.push(
      `Typical rehab ${money(neighborhood.typicalRenovationCostRange[0])}–${money(neighborhood.typicalRenovationCostRange[1])}`,
    );
  }
  if (neighborhood.redfinZipMedianSalePrice) {
    const redfin = neighborhood.redfinZipMedianSalePrice;
    stats.push(
      `Redfin ZIP median ${money(redfin.medianSalePrice)} · ${redfin.period} · ${redfin.yoyChangePct}% YoY`,
    );
  }
  if (neighborhood.fiveYearChangePct !== undefined) {
    stats.push(`5-year price change ${neighborhood.fiveYearChangePct}%`);
  }
  if (neighborhood.oneYearChangePct !== undefined) {
    stats.push(`1-year price change ${neighborhood.oneYearChangePct}%`);
  }
  if (stats.length === 0) return null;
  return (
    <ul className="mt-3 space-y-1 text-xs leading-5 text-muted">
      {stats.map((stat) => (
        <li key={stat}>{stat}</li>
      ))}
    </ul>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`h-2.5 w-2.5 rounded-sm ${swatch}`} />
      {label}
    </span>
  );
}
