import Link from "next/link";
import { ChevronDown, Search, SearchX, Sparkles, UserSearch, X } from "lucide-react";
import type { ReactNode } from "react";
import { ListingCard } from "@/components/professional/listing-card";
import { Alert } from "@/components/ui/alert";
import { Button, LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Pagination } from "@/components/ui/pagination";
import { areaCodeFor, areaLabel, districtNode, divisionNode, paramsForArea } from "@/lib/bd-locations";
import { getCategories, searchWorkers } from "@/lib/discovery";
import type { CategorySummary, WorkerSearchResult } from "@/lib/discovery-types";
import {
  activeFilters,
  DIVISIONS,
  EXPERIENCE_OPTIONS,
  hrefWith,
  PAGE_SIZES,
  PRICE_SLIDER,
  SORT_OPTIONS,
  type DirectoryParams,
} from "@/lib/search-params";
import { parseSmartQuery } from "@/lib/smart-query";
import { AutoSubmitSelect, DirectoryTransition, FilterForm, PriceRange, ResultsRegion } from "./directory-client";
import { FiltersToggle } from "./filters-toggle";

const FORM_ID = "directory-filters";
const money = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 });

/**
 * Server-rendered professional directory, laid out like a store listing: a filter sidebar (price range, service,
 * location, experience) on the left; a toolbar (title, count, search, "Show", "Sort by"), the active filters and
 * the listing grid on the right.
 *
 * - The filters are one plain GET form (shareable URLs, works without JavaScript). `directory-client.tsx` adds
 *   instant submission, clean URLs and a loading state.
 * - Free text in `q` is interpreted (smart-query.ts): recognised service, place, budget and experience words
 *   become filters, and a notice says so with a link to search the exact words instead (`exact=1`).
 * - Used by /workers and /services/[slug] (`fixedCategory`).
 */
export async function WorkerDirectory({
  basePath,
  params,
  hadInvalid,
  fixedCategory,
  headingLevel = 2,
}: {
  basePath: string;
  params: DirectoryParams;
  hadInvalid: boolean;
  /** When set (category pages), the category filter is fixed and hidden. */
  fixedCategory?: string;
  /** 1 when the directory's toolbar title is the page's h1 (/workers). */
  headingLevel?: 1 | 2;
}) {
  let categories: CategorySummary[] = [];
  try {
    categories = await getCategories();
  } catch {
    // The search still runs; the service list and the text interpretation are skipped.
  }

  let effective: DirectoryParams = fixedCategory ? { ...params, category: fixedCategory } : params;
  let understoodFrom: string | undefined;
  if (effective.q && !effective.exact && categories.length > 0) {
    const smart = parseSmartQuery(effective.q, categories.map((c) => c.slug));
    if (smart.understood) {
      understoodFrom = effective.q;
      // A place from the text is used only when the link does not already choose one.
      const place = !effective.location && smart.area ? paramsForArea(smart.area) : undefined;
      effective = {
        ...effective,
        q: smart.q,
        category: effective.category ?? smart.category,
        location: effective.location ?? smart.location,
        district: effective.location ? effective.district : place?.district,
        upazila: effective.location ? effective.upazila : place?.upazila,
        maxPrice: effective.maxPrice ?? smart.maxPrice,
        minExperience: effective.minExperience ?? smart.minExperience,
      };
    }
  }
  // Keep only a consistent place (a district inside the division, an upazila inside the district).
  {
    const code = areaCodeFor(effective.location, effective.district, effective.upazila);
    const [, district, upazila] = code?.split("/") ?? [];
    effective = { ...effective, district, upazila };
  }

  let result: WorkerSearchResult | undefined;
  try {
    result = await searchWorkers(effective);
  } catch {
    result = undefined;
  }

  const nameOf = (slug: string) => categories.find((c) => c.slug === slug)?.name;
  const chips = activeFilters(effective, nameOf, { includeCategory: !fixedCategory });
  const hasFilters = chips.length > 0;
  // Category pages carry the category in the path; keep it out of the query string.
  const linkParams: DirectoryParams = fixedCategory ? { ...effective, category: undefined } : effective;
  const Heading = `h${headingLevel}` as const;
  const title = titleFor(effective, nameOf, Boolean(fixedCategory));
  const filterCount = chips.filter((c) => c.key !== "q").length;

  return (
    <DirectoryTransition>
      {hadInvalid && (
        <Alert tone="warning" className="mb-6">
          Some filters in the link were not valid and were ignored.
        </Alert>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[17.5rem_minmax(0,1fr)] xl:gap-8">
        {/* Filters */}
        <aside aria-label="Filters" className="lg:sticky lg:top-24">
          <FiltersToggle activeCount={filterCount}>
            <FilterForm
              key={hrefWith(basePath, linkParams)}
              id={FORM_ID}
              action={basePath}
              className="space-y-4"
            >
              <FilterSection title="Price range">
                <PriceRange
                  min={PRICE_SLIDER.min}
                  max={PRICE_SLIDER.max}
                  step={PRICE_SLIDER.step}
                  initialMin={effective.minPrice}
                  initialMax={effective.maxPrice}
                />
                <p className="mt-3 text-xs text-ink-subtle">
                  Starting prices. Quote-only professionals have no price and are hidden while a price is set.
                </p>
              </FilterSection>

              {!fixedCategory && categories.length > 0 && (
                <FilterSection title="Service">
                  <RadioList
                    name="category"
                    value={effective.category ?? ""}
                    options={[
                      { value: "", label: "All services" },
                      ...categories.map((c) => ({ value: c.slug, label: c.name, count: c.workerCount })),
                    ]}
                  />
                </FilterSection>
              )}

              <FilterSection title="Location">
                <RadioList
                  name="location"
                  value={effective.location ?? ""}
                  options={[{ value: "", label: "All of Bangladesh" }, ...DIVISIONS.map((d) => ({ value: d, label: d }))]}
                />
                {effective.location && <AreaSelects params={effective} />}
              </FilterSection>

              <FilterSection title="Experience">
                <RadioList
                  name="minExperience"
                  value={effective.minExperience !== undefined ? String(effective.minExperience) : ""}
                  options={[
                    { value: "", label: "Any experience" },
                    ...EXPERIENCE_OPTIONS.map((n) => ({ value: String(n), label: `${n}+ years` })),
                  ]}
                />
              </FilterSection>

              <div className="flex items-center gap-3">
                <Button type="submit" variant="primary" className="flex-1">
                  Apply filters
                </Button>
                {hasFilters && (
                  <Link href={basePath} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-brand-700 hover:underline">
                    Clear all
                  </Link>
                )}
              </div>
            </FilterForm>
          </FiltersToggle>
        </aside>

        {/* Results */}
        <div className="min-w-0 space-y-5">
          <div className="rounded-card border border-line bg-canvas p-4 shadow-card sm:p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0">
                <Heading className="text-xl font-extrabold text-balance text-ink">{title}</Heading>
                <p className="mt-0.5 text-sm text-ink-muted" aria-live="polite">
                  {result
                    ? `${result.total.toLocaleString("en-BD")} ${result.total === 1 ? "professional" : "professionals"}` +
                      (result.totalPages > 1 ? ` · page ${result.page} of ${result.totalPages}` : "")
                    : "Results unavailable"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="dir-q" className="sr-only">
                  Search by name or skill
                </label>
                <span className="relative flex min-w-0 flex-1 items-center xl:w-72 xl:flex-none">
                  <Search className="pointer-events-none absolute left-3 size-4 text-ink-subtle" aria-hidden />
                  <input
                    id="dir-q"
                    name="q"
                    form={FORM_ID}
                    type="search"
                    defaultValue={effective.q ?? ""}
                    key={effective.q ?? ""}
                    maxLength={80}
                    placeholder="Search name, skill or service"
                    autoComplete="off"
                    className="min-h-10 w-full rounded-control border border-line-strong bg-canvas pr-3 pl-9 text-sm text-ink shadow-card placeholder:text-ink-subtle focus-visible:border-brand-500"
                  />
                </span>
                <AutoSubmitSelect
                  formId={FORM_ID}
                  id="dir-size"
                  name="pageSize"
                  label="Show:"
                  value={String(effective.pageSize ?? PAGE_SIZES[0])}
                  options={PAGE_SIZES.map((n) => ({ value: String(n), label: String(n) }))}
                />
                <AutoSubmitSelect
                  formId={FORM_ID}
                  id="dir-sort"
                  name="sort"
                  label="Sort by:"
                  value={effective.sort}
                  options={SORT_OPTIONS}
                />
              </div>
            </div>
          </div>

          {understoodFrom && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-card border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-900">
              <Sparkles className="size-4 shrink-0 text-accent-600" aria-hidden />
              <span>
                Showing filters understood from <span className="font-semibold">“{understoodFrom}”</span>.
              </span>
              <Link
                href={hrefWith(basePath, fixedCategory ? { ...params, category: undefined } : params, { exact: true, page: null })}
                className="font-semibold text-brand-700 underline underline-offset-2"
              >
                Search the exact words instead
              </Link>
            </p>
          )}

          {hasFilters && (
            <ul aria-label="Active filters" className="flex flex-wrap gap-2">
              {chips.map((chip) => (
                <li key={chip.key}>
                  <Link
                    href={hrefWith(basePath, linkParams, { [chip.key]: null, page: null })}
                    aria-label={`Remove filter ${chip.label}`}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-brand-200 bg-canvas px-3 text-sm font-semibold text-brand-800 shadow-card transition-colors hover:border-brand-300 hover:bg-brand-50"
                  >
                    {chip.label}
                    <X className="size-3.5" aria-hidden />
                  </Link>
                </li>
              ))}
              <li>
                <Link href={basePath} className="inline-flex min-h-9 items-center px-2 text-sm font-semibold text-ink-muted hover:text-brand-700 hover:underline">
                  Clear all
                </Link>
              </li>
            </ul>
          )}

          <ResultsRegion>
            {!result ? (
              <ErrorState
                title="We couldn't load professionals"
                action={<LinkButton href={hrefWith(basePath, linkParams)}>Try again</LinkButton>}
              >
                The service is temporarily unavailable. Please try again in a moment.
              </ErrorState>
            ) : result.total === 0 ? (
              hasFilters ? (
                <EmptyState
                  icon={SearchX}
                  headingLevel={2}
                  title="No professionals match these filters"
                  action={<LinkButton href={basePath} variant="secondary">Clear all filters</LinkButton>}
                >
                  Try removing a filter, widening the price range or searching for something broader.
                </EmptyState>
              ) : (
                <EmptyState
                  icon={UserSearch}
                  headingLevel={2}
                  title="No professionals are listed yet"
                  action={<LinkButton href="/become-a-worker" variant="secondary">Learn about joining as a professional</LinkButton>}
                >
                  Professionals appear here after they complete their profile, a reviewer approves it, and they
                  choose to publish it. We never show sample profiles or ratings.
                </EmptyState>
              )
            ) : (
              <>
                <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                  {result.workers.map((pro) => (
                    <li key={pro.id}>
                      <ListingCard pro={pro} headingLevel={headingLevel === 1 ? 2 : 3} />
                    </li>
                  ))}
                </ul>
                <Pagination
                  page={result.page}
                  totalPages={result.totalPages}
                  hrefFor={(page) => hrefWith(basePath, linkParams, { page })}
                />
              </>
            )}
          </ResultsRegion>
        </div>
      </div>
    </DirectoryTransition>
  );
}

function titleFor(params: DirectoryParams, nameOf: (slug: string) => string | undefined, fixed: boolean): string {
  const service = !fixed && params.category ? nameOf(params.category) : undefined;
  const area = areaCodeFor(params.location, params.district, params.upazila);
  const place = area?.includes("/") ? areaLabel(area) : params.location;
  const where = place ? ` in ${place}` : "";
  if (service) return `${service}${where}`;
  if (fixed) return `Professionals${where}`;
  if (params.q) return `Results for “${params.q}”${where}`;
  return place ? `Professionals in ${place}` : "All professionals";
}

const selectClass =
  "min-h-10 w-full rounded-control border border-line-strong bg-canvas px-3 text-sm font-medium text-ink shadow-card focus-visible:border-brand-500";

/**
 * District, then upazila / city thana, inside the chosen division. Changing one submits the form; choosing another
 * division clears both (directory-client.tsx), so the place is always consistent.
 */
function AreaSelects({ params }: { params: DirectoryParams }) {
  const division = divisionNode(params.location!);
  const district = districtNode(params.location!, params.district);
  if (!division) return null;
  const thanas = district?.upazilas.filter((u) => u.kind === "thana") ?? [];
  const upazilas = district?.upazilas.filter((u) => u.kind === "upazila") ?? [];
  return (
    <div className="mt-4 space-y-3 border-t border-line pt-4">
      <label className="block">
        <span className="mb-1.5 block text-xs font-bold tracking-wide text-ink-subtle uppercase">District</span>
        <select name="district" defaultValue={district?.slug ?? ""} className={selectClass}>
          <option value="">All of {division.name} division</option>
          {division.districts.map((d) => (
            <option key={d.slug} value={d.slug}>
              {d.name} ({d.bn})
            </option>
          ))}
        </select>
      </label>
      {district && (
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold tracking-wide text-ink-subtle uppercase">Upazila / thana</span>
          <select name="upazila" defaultValue={params.upazila ?? ""} className={selectClass}>
            <option value="">All of {district.name}</option>
            {thanas.length > 0 && (
              <optgroup label="City thanas">
                {thanas.map((u) => (
                  <option key={u.slug} value={u.slug}>
                    {u.name} ({u.bn})
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="Upazilas">
              {upazilas.map((u) => (
                <option key={u.slug} value={u.slug}>
                  {u.name} ({u.bn})
                </option>
              ))}
            </optgroup>
          </select>
        </label>
      )}
    </div>
  );
}

/** One collapsible sidebar card (open by default). */
function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details open className="group rounded-card border border-line bg-canvas shadow-card">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 text-[0.9375rem] font-bold text-ink">
        {title}
        <ChevronDown className="size-4 text-ink-subtle transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="border-t border-line px-4 py-4">{children}</div>
    </details>
  );
}

/** A radio group styled as a list; the checked row is highlighted. Counts are real listing counts per service. */
function RadioList({
  name,
  value,
  options,
}: {
  name: string;
  value: string;
  options: { value: string; label: string; count?: number }[];
}) {
  return (
    <ul className="-mx-1 max-h-72 space-y-0.5 overflow-y-auto pr-1">
      {options.map((o) => (
        <li key={o.value || "all"}>
          <label className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-control px-2 text-sm text-ink-muted transition-colors hover:bg-surface has-[:checked]:bg-brand-50 has-[:checked]:font-semibold has-[:checked]:text-brand-800">
            <input
              type="radio"
              name={name}
              value={o.value}
              defaultChecked={o.value === value}
              className="size-4 shrink-0 accent-brand-700"
            />
            <span className="min-w-0 flex-1 truncate">{o.label}</span>
            {o.count !== undefined && (
              <span className="rounded-full bg-surface-strong px-2 py-0.5 text-xs font-semibold text-ink-subtle tabular-nums">
                {money.format(o.count)}
              </span>
            )}
          </label>
        </li>
      ))}
    </ul>
  );
}
