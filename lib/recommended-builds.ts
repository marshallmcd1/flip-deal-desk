import regional from "@/data/regional-builds.json";
import type {
  GeoHousingCensus,
  RecommendedBuild,
  RecommendedBuilds,
} from "@/lib/housing-stats-types";

type Division =
  | "New England"
  | "Middle Atlantic"
  | "South Atlantic"
  | "East North Central"
  | "East South Central"
  | "West North Central"
  | "West South Central"
  | "Mountain"
  | "Pacific";
type ProjectKey = keyof typeof regional.projects;

const CLIMATE_LABEL = {
  cold: "Cold-winter",
  warm: "Sunbelt / warm",
  mild: "Mild",
} as const;

export function recommendBuilds(input: {
  stateAbbr: string;
  placeLabel: string;
  profile: GeoHousingCensus;
}): RecommendedBuilds | null {
  const state = regional.states[input.stateAbbr as keyof typeof regional.states];
  if (!state) return null;
  const division = state.division as Division;
  const climate = state.climate as keyof typeof CLIMATE_LABEL;
  const profile = input.profile;
  const profileLine = describeProfile(profile);
  const prefs = regional.buyerPreferences;

  const builds: RecommendedBuild[] = [];
  builds.push(
    card("garageDoor", division, "High ROI", [
      `${division} garage door replacement recouped ${pct("garageDoor", division)} of cost in the 2025 Cost vs. Value Report.`,
      `NAHB's 2024 buyer study rated garage storage essential or desirable for ${prefs.garageStoragePct}% of buyers.`,
      profile.ownerOccupiedPct != null
        ? `${profile.geographyName} is ${profile.ownerOccupiedPct}% owner-occupied (ACS B25003), so curb-appeal replacements are aimed at owner-buyers.`
        : null,
    ]),
  );

  if (climate === "warm" || climate === "mild") {
    builds.push(
      card("hvac", division, "Local Stock Fit", [
        heatWhy(profile, climate),
        `${division} HVAC electrification recouped ${pct("hvac", division)} of cost in the 2025 Cost vs. Value Report.`,
      ]),
    );
    const outdoor = card("deck", division, "Buyer Must-Have", [
      `NAHB's 2024 study rated a patio essential or desirable for ${prefs.patioPct}% of buyers.`,
      `${division} wood deck additions recouped ${pct("deck", division)} of cost in the 2025 Cost vs. Value Report. An in-ground pool is not one of the 28 projects in that report, so no pool cost or ROI is shown.`,
      climate === "warm"
        ? `${CLIMATE_LABEL[climate]} markets use outdoor living through a long season. Price a covered patio or deck from the published Cost vs. Value project, and treat a pool as a separate local bid.`
        : null,
    ]);
    outdoor.name =
      climate === "warm"
        ? "Outdoor living and covered patio"
        : outdoor.name;
    builds.push(outdoor);
  } else {
    builds.push(
      card("windows", division, "Local Stock Fit", [
        ageWhy(profile),
        `NAHB's 2024 study rated ENERGY STAR windows essential or desirable for ${prefs.energyStarWindowsPct}% of buyers.`,
        `${division} vinyl window replacement recouped ${pct("windows", division)} of cost in the 2025 Cost vs. Value Report.`,
      ]),
    );
    builds.push(
      card("hvac", division, "Local Stock Fit", [
        heatWhy(profile, climate),
        `${division} HVAC electrification recouped ${pct("hvac", division)} of cost in the 2025 Cost vs. Value Report.`,
      ]),
    );
    builds.push(
      card("basement", division, "Local Stock Fit", [
        `Cold-winter ${division} housing commonly uses basement space for living area.`,
        bedroomWhy(profile),
        `${division} basement remodels recouped ${pct("basement", division)} of cost in the 2025 Cost vs. Value Report.`,
      ]),
    );
  }

  builds.push(
    card("kitchen", division, "Buyer Must-Have", [
      bedroomWhy(profile),
      `A minor kitchen remodel was the only interior project in the 2025 national Cost vs. Value top five. ${division} recouped ${pct("kitchen", division)}.`,
    ]),
  );

  if (climate === "cold") {
    builds.push(
      card("steelDoor", division, "High ROI", [
        `${division} steel entry door replacement recouped ${pct("steelDoor", division)} of cost in the 2025 Cost vs. Value Report.`,
        "Entry curb appeal is a short-scope exterior project for cold-winter resale.",
      ]),
    );
  } else {
    builds.push(
      card("steelDoor", division, "High ROI", [
        `${division} steel entry door replacement recouped ${pct("steelDoor", division)} of cost in the 2025 Cost vs. Value Report.`,
        `NAHB's 2024 study rated landscaping essential or desirable for ${prefs.landscapingPct}% of buyers, which supports a tidy entry and drought-tolerant curb appeal in warm markets.`,
      ]),
    );
  }

  const ranked = builds.slice(0, 5);
  const skip =
    climate === "cold"
      ? [
          {
            title: `Usually skip in ${division}`,
            reason: `In-ground pools are a poor short-hold spend in a cold-winter market. The 2025 Cost vs. Value Report does not publish a pool project, and the short outdoor season limits buyer payback. ${division} backyard patios recouped only ${pct("patio", division)} of cost.`,
          },
        ]
      : climate === "warm"
        ? [
            {
              title: `Usually skip in ${division}`,
              reason: `Heavy winterization and a basement remodel are weaker fits where heating demand is lower. ${division} basement remodels recouped ${pct("basement", division)} of cost in the 2025 Cost vs. Value Report.`,
            },
          ]
        : [
            {
              title: `Usually skip in ${division}`,
              reason: `Treat an in-ground pool as optional. Cost vs. Value 2025 does not publish pool ROI, and ${division} backyard patios recouped ${pct("patio", division)} of cost.`,
            },
          ];

  return {
    title: `Recommended Builds for ${input.placeLabel}`,
    placeLabel: input.placeLabel,
    division,
    climate: CLIMATE_LABEL[climate],
    profileLine,
    builds: ranked,
    skip,
    sources: [
      `${regional.sources.cvv.name}: ${regional.sources.cvv.url}`,
      `${regional.sources.nahb.name}: ${regional.sources.nahb.url}`,
      "Local shares are US Census ACS 2024 5-year B25035, B25003, B25041, and B25040.",
    ],
  };
}

function card(
  key: ProjectKey,
  division: Division,
  badge: RecommendedBuild["badge"],
  reasons: Array<string | null>,
): RecommendedBuild {
  const project = regional.projects[key];
  const region = project[division];
  return {
    name: project.name,
    badge,
    whyHere: reasons.filter(Boolean).join(" "),
    jobCost: region.jobCost,
    costRecoupedPct: region.costRecoupedPct,
    costSource: "Zonda / JLC 2025 Cost vs. Value, Census division average",
  };
}

function pct(key: ProjectKey, division: Division) {
  return `${regional.projects[key][division].costRecoupedPct}%`;
}

function describeProfile(profile: GeoHousingCensus) {
  const bits = [
    profile.medianAgeYears != null && profile.medianYearBuilt != null
      ? `${profile.medianAgeYears}-year-old housing stock (median built ${profile.medianYearBuilt}, B25035)`
      : null,
    profile.ownerOccupiedPct != null
      ? `${profile.ownerOccupiedPct}% owner-occupied (B25003)`
      : null,
    profile.threePlusBedroomPct != null
      ? `${profile.threePlusBedroomPct}% of units have 3+ bedrooms (B25041)`
      : null,
    profile.utilityGasHeatPct != null
      ? `${profile.utilityGasHeatPct}% utility gas heat, ${profile.electricHeatPct ?? "—"}% electric heat (B25040)`
      : null,
  ].filter(Boolean);
  return bits.length
    ? `${profile.geographyName}: ${bits.join("; ")}.`
    : `${profile.geographyName}: local Census housing profile was incomplete.`;
}

function ageWhy(profile: GeoHousingCensus) {
  if (profile.medianAgeYears == null || profile.medianYearBuilt == null) {
    return "Median year built was not available for this geography.";
  }
  return `${profile.geographyName} median housing is ${profile.medianAgeYears} years old (built ${profile.medianYearBuilt}, ACS B25035), so window replacement is a stock-fit project.`;
}

function heatWhy(profile: GeoHousingCensus, climate: string) {
  if (profile.utilityGasHeatPct == null || profile.electricHeatPct == null) {
    return "Heating-fuel shares were not available for this geography.";
  }
  if (climate === "warm") {
    return `${profile.geographyName} heats ${profile.electricHeatPct}% of occupied units with electricity and ${profile.utilityGasHeatPct}% with utility gas (ACS B25040). Cooling and an efficient heat pump matter more here than a furnace-only upgrade.`;
  }
  return `${profile.geographyName} heats ${profile.utilityGasHeatPct}% of occupied units with utility gas and ${profile.electricHeatPct}% with electricity (ACS B25040). A working, efficient heating and cooling system is part of a cold-winter resale.`;
}

function bedroomWhy(profile: GeoHousingCensus) {
  if (profile.threePlusBedroomPct == null) {
    return "Bedroom mix was not available for this geography.";
  }
  return `${profile.geographyName} housing is ${profile.threePlusBedroomPct}% 3+ bedroom and ${profile.oneTwoBedroomPct ?? "—"}% 1–2 bedroom (ACS B25041).`;
}
