import seed from "@/data/seed.json";
import { slugify } from "@/lib/format";
import type { FlipBreakdown, Lender, RehabCost, SeedFile } from "@/lib/types";

const data = seed as SeedFile;

export function getSeed(): SeedFile {
  return data;
}

export function seedLenders(): Lender[] {
  return data.lenders.map((lender) => ({
    ...lender,
    featured: Boolean(lender.featured),
    slug: slugify(lender.name),
  }));
}

export function seedRehabCosts(): RehabCost[] {
  return data.rehabCosts.map((item) => ({
    ...item,
    slug: slugify(`${item.metro}-${item.title}`),
  }));
}

export function seedFlips(): FlipBreakdown[] {
  return data.flipBreakdowns.map((item) => ({
    ...item,
    slug: slugify(`${item.state}-${item.city}-${item.title}`),
  }));
}

export function seedCounts() {
  return {
    lenders: data.lenders.length,
    rehabCosts: data.rehabCosts.length,
    flips: data.flipBreakdowns.length,
    entries:
      data.lenders.length + data.rehabCosts.length + data.flipBreakdowns.length,
  };
}
