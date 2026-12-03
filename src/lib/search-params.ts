import { areaCodeFor, areaLabel } from "./bd-locations";
import { DIVISIONS, isDivision, type Division } from "./locations";

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "experience", label: "Most experienced" },
  { value: "price_asc", label: "Lowest starting price" },
  { value: "price_desc", label: "Highest starting price" },
] as const;
export type Sort = (typeof SORT_OPTIONS)[number]["value"];

export const EXPERIENCE_OPTIONS = [1, 3, 5, 10] as const;

/** "Show" choices on the results page; the API allows up to 48 per page. */
export const PAGE_SIZES = [12, 24, 48] as const;
export const DEFAULT_PAGE_SIZE = 12;

/** Bounds of the price-range slider (৳). Starting prices above the top are reached with "no maximum". */
export const PRICE_SLIDER = { min: 0, max: 10_000, step: 100 } as const;

export type DirectoryParams = {
  q?: string;
  category?: string;
  location?: Division;
  /** District slug inside `location` ("gazipur"); see bd-locations.ts areaCodeFor. */
  district?: string;
  /** Upazila / city thana slug inside `district` ("kaliakair", "mirpur-model"). */
  upazila?: string;
  minPrice?: number;
  maxPrice?: number;
  minExperience?: number;
  sort: Sort;
  page: number;
  /** Results per page (one of PAGE_SIZES); undefined means the default. */
  pageSize?: number;
  /** Search the words of `q` as typed, without turning recognised words into filters (see smart-query.ts). */
  exact?: boolean;
};

type Raw = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const SLUG = /^[a-z0-9-]{1,40}$/;
const slugOrUndefined = (v: string | undefined) => (v && SLUG.test(v) ? v : undefined);

function intInRange(value: string | undefined, min: number, max: number): number | undefined {
  if (value === undefined || value.trim() === "") return undefined;
  if (!/^-?\d+$/.test(value.trim())) return undefined;
  const n = Number(value);
  return n >= min && n <= max ? n : undefined;
}

/**
 * Turn raw URL query params into trusted ones. Invalid values are DROPPED (the
 * page then shows defaults and a notice) so a bad/shared link never errors out.
 * The backend validates strictly again; this mirrors its bounds.
 */
export function parseDirectoryParams(raw: Raw): { params: DirectoryParams; hadInvalid: boolean } {
  let hadInvalid = false;
  const take = <T,>(value: T | undefined, present: string | undefined) => {
    if (value === undefined && present !== undefined && present.trim() !== "") hadInvalid = true;
    return value;
  };

  const qRaw = first(raw.q)?.trim();
  const catRaw = first(raw.category);
  const locRaw = first(raw.location);
  const sortRaw = first(raw.sort);

  const params: DirectoryParams = {
    q: take(qRaw && qRaw.length <= 80 ? qRaw : undefined, qRaw),
    category: take(catRaw && /^[a-z0-9-]{1,50}$/.test(catRaw) ? catRaw : undefined, catRaw),
    location: take(isDivision(locRaw) ? locRaw : undefined, locRaw),
    district: take(slugOrUndefined(first(raw.district)), first(raw.district)),
    upazila: take(slugOrUndefined(first(raw.upazila)), first(raw.upazila)),
    minPrice: take(intInRange(first(raw.minPrice), 0, 1_000_000), first(raw.minPrice)),
    maxPrice: take(intInRange(first(raw.maxPrice), 50, 1_000_000), first(raw.maxPrice)),
    minExperience: take(intInRange(first(raw.minExperience), 0, 60), first(raw.minExperience)),
    sort: take(SORT_OPTIONS.find((o) => o.value === sortRaw)?.value, sortRaw) ?? "newest",
    page: take(intInRange(first(raw.page), 1, 500), first(raw.page)) ?? 1,
    pageSize: take(
      (PAGE_SIZES as readonly number[]).includes(Number(first(raw.pageSize))) ? Number(first(raw.pageSize)) : undefined,
      first(raw.pageSize),
    ),
  };
  if (first(raw.exact) === "1") params.exact = true;
  // A minimum of 0 is "no minimum"; a reversed range is put in order rather than rejected.
  if (params.minPrice === 0) params.minPrice = undefined;
  if (params.minPrice !== undefined && params.maxPrice !== undefined && params.minPrice > params.maxPrice) {
    [params.minPrice, params.maxPrice] = [params.maxPrice, params.minPrice];
  }
  return { params, hadInvalid };
}

/**
 * Build a query string from params (+ overrides, where `null` removes a key).
 * Defaults (sort=newest, page=1) are omitted for clean, shareable URLs.
 */
export function toQueryString(
  params: DirectoryParams,
  overrides: Partial<Record<keyof DirectoryParams, string | number | boolean | null>> = {},
  options: { keepDefaults?: boolean } = {},
): string {
  const merged: Record<string, string | number | boolean | undefined | null> = { ...params, ...overrides };
  const out = new URLSearchParams();
  for (const key of ["q", "exact", "category", "location", "district", "upazila", "minPrice", "maxPrice", "minExperience", "sort", "pageSize", "page"] as const) {
    const value = merged[key];
    if (value === undefined || value === null || value === "" || value === false) continue;
    // An area only makes sense inside its parent: no district without a division, no upazila without a district.
    if (key === "district" && !merged.location) continue;
    if (key === "upazila" && (!merged.location || !merged.district)) continue;
    if (key === "exact") {
      if (merged.q) out.set("exact", "1");
      continue;
    }
    if (!options.keepDefaults) {
      if (key === "sort" && value === "newest") continue;
      if (key === "page" && value === 1) continue;
      if (key === "pageSize" && value === DEFAULT_PAGE_SIZE) continue;
    }
    out.set(key, String(value));
  }
  return out.toString();
}

export function hrefWith(
  basePath: string,
  params: DirectoryParams,
  overrides: Partial<Record<keyof DirectoryParams, string | number | boolean | null>> = {},
): string {
  const qs = toQueryString(params, overrides);
  return qs ? `${basePath}?${qs}` : basePath;
}

export type ActiveFilter = { key: keyof DirectoryParams; label: string };

/** Human-readable chips for the filters currently applied (excludes sort/page). */
export function activeFilters(
  params: DirectoryParams,
  categoryName: (slug: string) => string | undefined,
  opts: { includeCategory: boolean },
): ActiveFilter[] {
  const chips: ActiveFilter[] = [];
  if (params.q) chips.push({ key: "q", label: `“${params.q}”` });
  if (opts.includeCategory && params.category) {
    chips.push({ key: "category", label: categoryName(params.category) ?? params.category });
  }
  if (params.location) {
    // One chip for the place; removing it removes the district and upazila too (toQueryString).
    const code = areaCodeFor(params.location, params.district, params.upazila);
    chips.push({ key: "location", label: (code && code.includes("/") && areaLabel(code)) || params.location });
  }
  if (params.minPrice !== undefined) chips.push({ key: "minPrice", label: `From ৳${params.minPrice.toLocaleString("en-BD")}` });
  if (params.maxPrice !== undefined) chips.push({ key: "maxPrice", label: `Up to ৳${params.maxPrice.toLocaleString("en-BD")}` });
  if (params.minExperience !== undefined) chips.push({ key: "minExperience", label: `${params.minExperience}+ years` });
  return chips;
}

export { DIVISIONS };
