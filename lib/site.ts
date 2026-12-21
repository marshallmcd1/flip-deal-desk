export const SITE_NAME = "Flip Deal Desk";
export const SITE_TAGLINE =
  "Fix-and-flip math, sourced rehab costs, and hard money lenders in one desk.";

export function siteUrl() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "http://localhost:3000"
  );
}

export const HOUSE_SPONSOR = {
  slug: "advertise",
  name: "Flip Deal Desk",
  tagline: "Reach active flippers — sponsor this week's desk",
  targetUrl: "/sponsor",
  active: true,
  weekStart: null,
};

export const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL","GA","HI","ID","IL","IN",
  "IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH",
  "NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT",
  "VT","VA","WA","WV","WI","WY",
] as const;
