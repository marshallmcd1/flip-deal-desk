import type {
  DaysOnMarketStat,
  GeoHousingCensus,
  HousingStats,
} from "@/lib/housing-stats-types";
import { marketsData } from "@/lib/markets";
import { recommendBuilds } from "@/lib/recommended-builds";
import { STATE_FIPS, STATE_NAMES } from "@/lib/states";

export type { HousingStats };

type AcsRow = {
  home: number | null;
  yearBuilt: number | null;
  units: number | null;
  vacant: number | null;
  occupied: number | null;
  owner: number | null;
  renter: number | null;
  bedrooms: number | null;
  oneBed: number | null;
  twoBed: number | null;
  threeBed: number | null;
  fourBed: number | null;
  fiveBed: number | null;
  heatTotal: number | null;
  utilityGas: number | null;
  electricHeat: number | null;
  fuelOil: number | null;
};

const CENSUS_SOURCE =
  "US Census Bureau ACS 2024 5-Year table-based summary files B25077, B25035, B25002, B25003, B25041, B25040";
const AGE_NOTE =
  "Older housing stock typically means more value-add rehab inventory.";
const RDC_STATE_URL =
  "https://econdata.s3-us-west-2.amazonaws.com/Reports/Core/RDC_Inventory_Core_Metrics_State.csv";
const RDC_METRO_URL =
  "https://econdata.s3-us-west-2.amazonaws.com/Reports/Core/RDC_Inventory_Core_Metrics_Metro.csv";
const RDC_COUNTRY_URL =
  "https://econdata.s3-us-west-2.amazonaws.com/Reports/Core/RDC_Inventory_Core_Metrics_Country.csv";

let acsCache: Promise<Map<string, AcsRow>> | null = null;
let realtorCache: Promise<RealtorSnapshot> | null = null;

type RealtorSnapshot = {
  month: string;
  states: Map<string, { name: string; dom: number; active: number | null }>;
  metros: Array<{ title: string; dom: number; active: number | null }>;
  us: { dom: number; active: number | null } | null;
  stateDoms: number[];
};

export async function getHousingStats(input: {
  city?: string | null;
  stateAbbr: string;
  zip?: string | null;
  placeGeoid?: string | null;
}): Promise<HousingStats> {
  const stateFips = STATE_FIPS[input.stateAbbr];
  const stateName = STATE_NAMES[input.stateAbbr] || input.stateAbbr;
  const acs = await loadAcs();
  const realtor = await loadRealtor();

  const localGeoId = input.zip
    ? `860Z200US${input.zip}`
    : input.placeGeoid
      ? `1600000US${input.placeGeoid}`
      : null;
  const local = localGeoId
    ? toGeoCensus(
        acs.get(localGeoId),
        input.zip
          ? `${input.city || "ZIP"} ${input.zip}`
          : `${input.city || "City"}, ${input.stateAbbr}`,
        input.zip ? "zip" : "city",
      )
    : null;
  const state = toGeoCensus(
    stateFips ? acs.get(`0400000US${stateFips}`) : undefined,
    stateName,
    "state",
  );
  const us = toGeoCensus(acs.get("0100000US"), "United States", "us");

  const metroDom =
    input.city && realtor
      ? matchMetroDom(input.city, input.stateAbbr, realtor)
      : null;
  const stateDom = realtor?.states.get(input.stateAbbr)
    ? toDomStat(
        realtor.states.get(input.stateAbbr)!,
        "state",
        realtor.month,
        RDC_STATE_URL,
      )
    : null;
  const usDom = realtor?.us
    ? {
        medianDaysOnMarket: realtor.us.dom,
        activeListingCount: realtor.us.active,
        geographyName: "United States",
        geographyLevel: "us" as const,
        month: realtor.month,
        source: "Realtor.com Economic Research, monthly inventory core metrics",
        sourceUrl: RDC_COUNTRY_URL,
      }
    : null;

  const speedSource = metroDom ?? stateDom;
  const purchaseSpeedLabel = speedSource
    ? speedLabel(speedSource.medianDaysOnMarket, realtor?.stateDoms ?? [])
    : null;

  return {
    local,
    state,
    us,
    daysOnMarket: speedSource,
    stateDaysOnMarket: stateDom,
    usDaysOnMarket: usDom,
    purchaseSpeedLabel,
    purchaseSpeedBasis: speedSource
      ? `${speedSource.geographyLevel}-level Realtor.com median days on market for ${speedSource.geographyName}, ${formatMonth(speedSource.month)}`
      : null,
    attomFlipDays: marketsData.nationalBenchmark.avgDaysToFlip,
    attomFlipDaysSource: `ATTOM ${marketsData.nationalBenchmark.reportPeriod} US average days from purchase to resale`,
    attomFlipDaysUrl: marketsData.nationalBenchmark.sourceUrl,
    censusSource: CENSUS_SOURCE,
    ageNote: AGE_NOTE,
    recommendedBuilds: recommendBuilds({
      stateAbbr: input.stateAbbr,
      placeLabel: local?.geographyName ?? state.geographyName,
      profile: local ?? state,
    }),
  };
}

export async function getStateHousingStats(stateNameOrAbbr: string) {
  const abbr =
    stateNameOrAbbr.length === 2
      ? stateNameOrAbbr.toUpperCase()
      : Object.entries(STATE_NAMES).find(
          ([, name]) => name.toLowerCase() === stateNameOrAbbr.toLowerCase(),
        )?.[0];
  if (!abbr) {
    throw new Error("Unknown state");
  }
  return getHousingStats({ stateAbbr: abbr });
}

function toGeoCensus(
  row: AcsRow | undefined,
  geographyName: string,
  geographyLevel: GeoHousingCensus["geographyLevel"],
): GeoHousingCensus {
  const yearBuilt = row?.yearBuilt ?? null;
  return {
    geographyName,
    geographyLevel,
    medianHomeValue: row?.home ?? null,
    medianYearBuilt: yearBuilt,
    medianAgeYears: yearBuilt ? 2026 - yearBuilt : null,
    vacancyRatePct:
      row?.units && row.vacant != null
        ? Number(((row.vacant / row.units) * 100).toFixed(1))
        : null,
    housingUnits: row?.units ?? null,
    vacantUnits: row?.vacant ?? null,
    ownerOccupiedPct: pct(row?.owner, row?.occupied),
    renterOccupiedPct: pct(row?.renter, row?.occupied),
    threePlusBedroomPct: pct(
      sum(row?.threeBed, row?.fourBed, row?.fiveBed),
      row?.bedrooms,
    ),
    oneTwoBedroomPct: pct(sum(row?.oneBed, row?.twoBed), row?.bedrooms),
    utilityGasHeatPct: pct(row?.utilityGas, row?.heatTotal),
    electricHeatPct: pct(row?.electricHeat, row?.heatTotal),
    fuelOilHeatPct: pct(row?.fuelOil, row?.heatTotal),
    otherHeatPct: pct(
      row?.heatTotal != null &&
        row.utilityGas != null &&
        row.electricHeat != null &&
        row.fuelOil != null
        ? row.heatTotal - row.utilityGas - row.electricHeat - row.fuelOil
        : null,
      row?.heatTotal,
    ),
  };
}

function pct(part: number | null | undefined, whole: number | null | undefined) {
  if (part == null || !whole) return null;
  return Number(((part / whole) * 100).toFixed(1));
}

function sum(...values: Array<number | null | undefined>) {
  if (values.some((value) => value == null)) return null;
  return values.reduce<number>((total, value) => total + (value ?? 0), 0);
}

function toDomStat(
  row: { name: string; dom: number; active: number | null },
  level: "state",
  month: string,
  sourceUrl: string,
): DaysOnMarketStat {
  return {
    medianDaysOnMarket: row.dom,
    activeListingCount: row.active,
    geographyName: row.name,
    geographyLevel: level,
    month,
    source: "Realtor.com Economic Research, monthly inventory core metrics",
    sourceUrl,
  };
}

function matchMetroDom(
  city: string,
  stateAbbr: string,
  realtor: RealtorSnapshot,
): DaysOnMarketStat | null {
  const cityNeedle = city.toLowerCase();
  const match = realtor.metros.find((metro) => {
    const title = metro.title.toLowerCase();
    return (
      title.startsWith(`${cityNeedle},`) &&
      (title.includes(`, ${stateAbbr.toLowerCase()}`) ||
        title.includes(`-${stateAbbr.toLowerCase()}`) ||
        title.endsWith(stateAbbr.toLowerCase()))
    );
  });
  if (!match) return null;
  return {
    medianDaysOnMarket: match.dom,
    activeListingCount: match.active,
    geographyName: match.title,
    geographyLevel: "metro",
    month: realtor.month,
    source: "Realtor.com Economic Research, monthly inventory core metrics",
    sourceUrl: RDC_METRO_URL,
  };
}

function speedLabel(dom: number, stateDoms: number[]) {
  const rounded = Math.round(dom);
  if (stateDoms.length >= 3) {
    const sorted = [...stateDoms].sort((a, b) => a - b);
    const fastCut = sorted[Math.floor(sorted.length / 3)];
    const slowCut = sorted[Math.floor((sorted.length * 2) / 3)];
    if (dom <= fastCut) return `Fast (~${rounded} days on market)`;
    if (dom <= slowCut) return `Moderate (~${rounded} days)`;
    return `Slower (~${rounded} days)`;
  }
  if (dom <= 35) return `Fast (~${rounded} days on market)`;
  if (dom <= 60) return `Moderate (~${rounded} days)`;
  return `Slower (~${rounded} days)`;
}

async function loadAcs() {
  if (!acsCache) {
    acsCache = downloadAcs().catch((error) => {
      acsCache = null;
      throw error;
    });
  }
  return acsCache;
}

async function downloadAcs() {
  const [homes, years, occupancy, tenure, bedrooms, heat] = await Promise.all([
    fetchSummaryColumn("b25077", "B25077_E001"),
    fetchSummaryColumn("b25035", "B25035_E001"),
    fetchOccupancy(),
    fetchSummaryColumns("b25003", ["B25003_E001", "B25003_E002", "B25003_E003"]),
    fetchSummaryColumns("b25041", [
      "B25041_E001",
      "B25041_E003",
      "B25041_E004",
      "B25041_E005",
      "B25041_E006",
      "B25041_E007",
    ]),
    fetchSummaryColumns("b25040", [
      "B25040_E001",
      "B25040_E002",
      "B25040_E004",
      "B25040_E005",
    ]),
  ]);
  const merged = new Map<string, AcsRow>();
  const ids = new Set([
    ...homes.keys(),
    ...years.keys(),
    ...occupancy.keys(),
    ...tenure.keys(),
    ...bedrooms.keys(),
    ...heat.keys(),
  ]);
  for (const id of ids) {
    const occ = occupancy.get(id);
    const ten = tenure.get(id);
    const bed = bedrooms.get(id);
    const fuel = heat.get(id);
    merged.set(id, {
      home: homes.get(id) ?? null,
      yearBuilt: years.get(id) ?? null,
      units: occ?.units ?? null,
      vacant: occ?.vacant ?? null,
      occupied: ten?.B25003_E001 ?? null,
      owner: ten?.B25003_E002 ?? null,
      renter: ten?.B25003_E003 ?? null,
      bedrooms: bed?.B25041_E001 ?? null,
      oneBed: bed?.B25041_E003 ?? null,
      twoBed: bed?.B25041_E004 ?? null,
      threeBed: bed?.B25041_E005 ?? null,
      fourBed: bed?.B25041_E006 ?? null,
      fiveBed: bed?.B25041_E007 ?? null,
      heatTotal: fuel?.B25040_E001 ?? null,
      utilityGas: fuel?.B25040_E002 ?? null,
      electricHeat: fuel?.B25040_E004 ?? null,
      fuelOil: fuel?.B25040_E005 ?? null,
    });
  }
  return merged;
}

async function fetchSummaryColumns(table: string, columns: string[]) {
  const text = await fetchSummary(table);
  const lines = text.split(/\r?\n/);
  const header = lines[0].split("|");
  const geoIdx = header.indexOf("GEO_ID");
  const indexes = columns.map((column) => header.indexOf(column));
  const map = new Map<string, Record<string, number>>();
  for (const line of lines.slice(1)) {
    if (!line) continue;
    const cols = line.split("|");
    const geo = cols[geoIdx];
    if (!geo) continue;
    const row: Record<string, number> = {};
    let ok = true;
    for (let i = 0; i < columns.length; i += 1) {
      const value = Number(cols[indexes[i]]);
      if (!Number.isFinite(value) || value < 0) {
        ok = false;
        break;
      }
      row[columns[i]] = value;
    }
    if (ok && (row[columns[0]] ?? 0) > 0) map.set(geo, row);
  }
  return map;
}

async function fetchSummaryColumn(table: string, column: string) {
  const text = await fetchSummary(table);
  const lines = text.split(/\r?\n/);
  const header = lines[0].split("|");
  const geoIdx = header.indexOf("GEO_ID");
  const valueIdx = header.indexOf(column);
  const map = new Map<string, number>();
  for (const line of lines.slice(1)) {
    if (!line) continue;
    const cols = line.split("|");
    const value = Number(cols[valueIdx]);
    if (cols[geoIdx] && Number.isFinite(value) && value > 0) {
      map.set(cols[geoIdx], value);
    }
  }
  return map;
}

async function fetchOccupancy() {
  const text = await fetchSummary("b25002");
  const lines = text.split(/\r?\n/);
  const header = lines[0].split("|");
  const geoIdx = header.indexOf("GEO_ID");
  const unitsIdx = header.indexOf("B25002_E001");
  const vacantIdx = header.indexOf("B25002_E003");
  const map = new Map<string, { units: number; vacant: number }>();
  for (const line of lines.slice(1)) {
    if (!line) continue;
    const cols = line.split("|");
    const units = Number(cols[unitsIdx]);
    const vacant = Number(cols[vacantIdx]);
    if (cols[geoIdx] && Number.isFinite(units) && units > 0 && Number.isFinite(vacant)) {
      map.set(cols[geoIdx], { units, vacant });
    }
  }
  return map;
}

async function fetchSummary(table: string) {
  const url = `https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/acsdt5y2024-${table}.dat`;
  const response = await fetch(url, { cache: "force-cache" });
  if (!response.ok) {
    throw new Error(`Could not download ACS summary table ${table}`);
  }
  return response.text();
}

async function loadRealtor() {
  if (!realtorCache) {
    realtorCache = downloadRealtor().catch((error) => {
      realtorCache = null;
      throw error;
    });
  }
  try {
    return await realtorCache;
  } catch {
    return null;
  }
}

async function downloadRealtor(): Promise<RealtorSnapshot> {
  const [stateText, metroText, countryText] = await Promise.all([
    fetchCsv(RDC_STATE_URL),
    fetchCsv(RDC_METRO_URL),
    fetchCsv(RDC_COUNTRY_URL),
  ]);
  const stateRows = parseCsv(stateText);
  const metroRows = parseCsv(metroText);
  const countryRows = parseCsv(countryText);
  const month = latestMonth([...stateRows, ...metroRows, ...countryRows]);

  const states = new Map<string, { name: string; dom: number; active: number | null }>();
  const stateDoms: number[] = [];
  for (const row of stateRows) {
    if (row.month_date_yyyymm !== month) continue;
    const dom = Number(row.median_days_on_market);
    if (!row.state_id || !Number.isFinite(dom)) continue;
    const active = Number(row.active_listing_count);
    states.set(row.state_id, {
      name: row.state,
      dom,
      active: Number.isFinite(active) ? active : null,
    });
    stateDoms.push(dom);
  }

  const metros = metroRows
    .filter((row) => row.month_date_yyyymm === month)
    .map((row) => ({
      title: row.cbsa_title,
      dom: Number(row.median_days_on_market),
      active: Number.isFinite(Number(row.active_listing_count))
        ? Number(row.active_listing_count)
        : null,
    }))
    .filter((row) => row.title && Number.isFinite(row.dom));

  const usRow = countryRows.find((row) => row.month_date_yyyymm === month);
  const usDom = usRow ? Number(usRow.median_days_on_market) : NaN;
  const usActive = usRow ? Number(usRow.active_listing_count) : NaN;

  return {
    month,
    states,
    metros,
    us: Number.isFinite(usDom)
      ? { dom: usDom, active: Number.isFinite(usActive) ? usActive : null }
      : null,
    stateDoms,
  };
}

async function fetchCsv(url: string) {
  const response = await fetch(url, { cache: "force-cache" });
  if (!response.ok) {
    throw new Error(`Could not download ${url}`);
  }
  return response.text();
}

function parseCsv(text: string) {
  const lines = text.split(/\r?\n/).filter(Boolean);
  const header = splitCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const cols = splitCsvLine(line);
    const row: Record<string, string> = {};
    header.forEach((key, index) => {
      row[key] = cols[index] ?? "";
    });
    return row;
  });
}

function splitCsvLine(line: string) {
  const cols: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      quoted = !quoted;
      continue;
    }
    if (char === "," && !quoted) {
      cols.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  cols.push(current);
  return cols;
}

function latestMonth(rows: Array<Record<string, string>>) {
  return rows.reduce(
    (latest, row) =>
      row.month_date_yyyymm > latest ? row.month_date_yyyymm : latest,
    "",
  );
}

function formatMonth(yyyymm: string) {
  if (yyyymm.length !== 6) return yyyymm;
  return `${yyyymm.slice(0, 4)}-${yyyymm.slice(4)}`;
}
