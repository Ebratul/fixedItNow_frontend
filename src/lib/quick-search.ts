import { api } from "./api";
import type { WorkerCardData, WorkerSearchResult } from "./discovery-types";
import { formatBdt } from "./format";
import { areaLabel, paramsForArea } from "./bd-locations";
import { parseSmartQuery, type SmartQuery } from "./smart-query";

export type QuickSearchResult = {
  /** The reply, written by code from the real result (never by a model). */
  reply: string;
  workers: WorkerCardData[];
  total: number;
  /** The same search on the full results page. */
  href: string;
  /** What was understood, as short labels for chips. */
  understood: string[];
  /** Nothing recognised and nothing found: the reply asks for a service instead. */
  needsService: boolean;
  /** The service and division that were searched, if recognised. */
  category?: string;
  location?: string;
};

/**
 * The chat widget's search when the AI assistant cannot be used (signed out, or the site has no AI service): the
 * message goes through the deterministic smart-query parser and the public directory API. Same results as the
 * /workers page for the same words.
 */
export async function quickSearch(
  message: string,
  categories: readonly { slug: string; name: string }[],
  shown = 3,
): Promise<QuickSearchResult> {
  const smart = parseSmartQuery(message, categories.map((c) => c.slug));
  const nameOf = (slug?: string) => categories.find((c) => c.slug === slug)?.name;

  const params = toParams(smart);
  const qs = params.toString();
  const href = `/workers${qs ? `?${qs}` : ""}`;
  // Page-only params; the API takes the place as one exact area code.
  params.delete("exact");
  params.delete("district");
  params.delete("upazila");
  if (smart.area) params.set("area", smart.area);
  params.set("sort", smart.maxPrice !== undefined ? "price_asc" : "experience");
  params.set("pageSize", String(shown));
  const result = await api<WorkerSearchResult>(`/workers?${params.toString()}`);

  const place = smart.area ? areaLabel(smart.area) : smart.location;
  const understood = [
    nameOf(smart.category),
    place,
    smart.maxPrice !== undefined ? `Up to ${formatBdt(smart.maxPrice)}` : undefined,
    smart.minExperience !== undefined ? `${smart.minExperience}+ years` : undefined,
  ].filter((x): x is string => Boolean(x));

  const service = nameOf(smart.category);
  const where = place ? ` in ${place}` : "";
  let reply: string;
  if (result.total === 0) {
    const what = service ? `${service} professionals` : smart.q ? `professionals matching “${smart.q}”` : "professionals";
    reply = smart.understood
      ? `I couldn't find ${what}${where} with these filters yet. Try another area, a higher budget, or fewer filters.`
      : "I couldn't match that to a service. Tell me what needs fixing, for example “AC servicing in Dhaka” or “plumber, Sylhet”.";
  } else {
    const n = result.total.toLocaleString("en-BD");
    const noun = result.total === 1 ? "professional" : "professionals";
    const found = service ? `${n} ${service} ${noun}` : smart.q ? `${n} ${noun} matching “${smart.q}”` : `${n} ${noun}`;
    reply = `I found ${found}${where}.` + (result.total > result.workers.length ? ` Here are the top ${result.workers.length}:` : "");
  }

  return {
    reply,
    category: smart.category,
    location: smart.location,
    workers: result.workers,
    total: result.total,
    href,
    understood,
    needsService: result.total === 0 && !smart.understood,
  };
}

function toParams(smart: SmartQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (smart.q) params.set("q", smart.q);
  if (smart.category) params.set("category", smart.category);
  if (smart.location) params.set("location", smart.location);
  const place = smart.area ? paramsForArea(smart.area) : undefined;
  if (place?.district) params.set("district", place.district);
  if (place?.upazila) params.set("upazila", place.upazila);
  if (smart.maxPrice !== undefined) params.set("maxPrice", String(smart.maxPrice));
  if (smart.minExperience !== undefined) params.set("minExperience", String(smart.minExperience));
  // The results page must not re-interpret the leftover words: they were already searched as typed.
  if (smart.q && smart.understood) params.set("exact", "1");
  return params;
}
