"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
 * Client enhancements of the professional directory. Everything here sits on top of a plain GET form rendered by
 * the server, so the filters still work without JavaScript (the "Apply" button submits the form). With JavaScript:
 *   - a filter change submits at once, as a client-side navigation inside a transition;
 *   - the URL keeps only the values that are set (no "?q=&category=&location=");
 *   - the results dim while the next page of results loads.
 */

const PendingContext = createContext<{ pending: boolean; start: (fn: () => void) => void }>({
  pending: false,
  start: (fn) => fn(),
});

/** Wraps the filters and the results so both share one navigation transition. */
export function DirectoryTransition({ children }: { children: ReactNode }) {
  const [pending, start] = useTransition();
  return <PendingContext value={{ pending, start }}>{children}</PendingContext>;
}

/** The results area: busy and dimmed while new results are on their way. */
export function ResultsRegion({ children, className }: { children: ReactNode; className?: string }) {
  const { pending } = use(PendingContext);
  return (
    <div aria-busy={pending || undefined} className={cn("transition-opacity duration-200", pending && "pointer-events-none opacity-60", className)}>
      {children}
    </div>
  );
}

/** Defaults the server leaves out of URLs (see search-params.ts toQueryString). */
const DEFAULTS: Record<string, string> = { sort: "newest", pageSize: "12" };

function cleanQuery(form: HTMLFormElement): string {
  const out = new URLSearchParams();
  for (const [key, value] of new FormData(form)) {
    const text = typeof value === "string" ? value.trim() : "";
    if (!text || DEFAULTS[key] === text) continue;
    out.set(key, text);
  }
  return out.toString();
}

/**
 * The filter form. Radio buttons and selects inside it submit on change; text and number fields submit on Enter or
 * when they lose focus (their native `change` event). Controls outside the form join it with `form={id}` and call
 * `submitDirectory(id)` themselves (see AutoSubmitSelect).
 */
export function FilterForm({ id, action, className, children }: { id: string; action: string; className?: string; children: ReactNode }) {
  const router = useRouter();
  const { start } = use(PendingContext);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const qs = cleanQuery(event.currentTarget);
    start(() => router.push(qs ? `${action}?${qs}` : action, { scroll: false }));
  }

  return (
    <form
      id={id}
      action={action}
      method="get"
      role="search"
      aria-label="Filter professionals"
      className={className}
      onSubmit={onSubmit}
      onChange={(event) => {
        const target = event.target as unknown as HTMLInputElement | HTMLSelectElement;
        const form = event.currentTarget;
        // A new division clears the district and upazila; a new district clears the upazila (they belong to it).
        const clear = (name: string) => {
          const field = form.elements.namedItem(name);
          if (field instanceof HTMLSelectElement) field.value = "";
        };
        if (target.name === "location") {
          clear("district");
          clear("upazila");
        }
        if (target.name === "district") clear("upazila");
        // Choices submit at once. Text, numbers and sliders submit on Enter, on blur or when a handle is released.
        if (target.type === "radio" || target.type === "checkbox" || target.tagName === "SELECT") form.requestSubmit();
      }}
    >
      {children}
    </form>
  );
}

export function submitDirectory(formId: string) {
  const form = document.getElementById(formId);
  if (form instanceof HTMLFormElement) form.requestSubmit();
}

/** A select that belongs to the filter form (`form` attribute) but is rendered elsewhere, e.g. in the toolbar. */
export function AutoSubmitSelect({
  formId,
  id,
  name,
  label,
  value,
  options,
}: {
  formId: string;
  id: string;
  name: string;
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-sm font-semibold text-ink-muted">
      <span className="whitespace-nowrap">{label}</span>
      <select
        id={id}
        name={name}
        form={formId}
        defaultValue={value}
        onChange={() => submitDirectory(formId)}
        className="min-h-10 rounded-control border border-line-strong bg-canvas py-1.5 pr-8 pl-3 text-sm font-semibold text-ink shadow-card focus-visible:border-brand-500"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

const money = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 });

/**
 * Two-handle price slider with two number fields, all bound to the hidden `minPrice` / `maxPrice` form values.
 * The top of the slider means "no maximum" (the hidden field is then empty). The form submits when a handle is
 * released or a number field changes, not on every pixel of a drag.
 */
export function PriceRange({
  min,
  max,
  step,
  initialMin,
  initialMax,
}: {
  min: number;
  max: number;
  step: number;
  initialMin?: number;
  initialMax?: number;
}) {
  const [low, setLow] = useState(initialMin ?? min);
  // null = no maximum (the slider's top, or an empty field). A typed value may exceed the slider's range.
  const [highValue, setHighValue] = useState<number | null>(initialMax ?? null);
  const lowRef = useRef<HTMLInputElement>(null);

  // New URL values arrive with a remount: FilterForm is keyed by the current query (worker-directory.tsx).

  const high = highValue === null ? max : Math.min(highValue, max);
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  const submit = () => lowRef.current?.form?.requestSubmit();

  return (
    <div className="space-y-4">
      <div className="relative h-6" onPointerUp={submit} onKeyUp={(e) => (e.key.startsWith("Arrow") || e.key === "Home" || e.key === "End") && submit()}>
        <div className="absolute top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-surface-strong" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-gradient-to-r from-accent-400 to-accent-500"
          style={{ left: `${pct(low)}%`, right: `${100 - pct(high)}%` }}
        />
        <input
          ref={lowRef}
          type="range"
          aria-label="Lowest starting price"
          min={min}
          max={max}
          step={step}
          value={low}
          onChange={(e) => setLow(Math.min(Number(e.target.value), high - step))}
          className="range-thumb pointer-events-none absolute inset-0 h-6 w-full appearance-none bg-transparent"
        />
        <input
          type="range"
          aria-label="Highest starting price"
          aria-valuetext={highValue === null ? "No maximum" : `৳${money.format(highValue)}`}
          min={min}
          max={max}
          step={step}
          value={high}
          onChange={(e) => {
            const v = Math.max(Number(e.target.value), low + step);
            setHighValue(v >= max ? null : v);
          }}
          className="range-thumb pointer-events-none absolute inset-0 h-6 w-full appearance-none bg-transparent"
        />
      </div>
      {/* The values the form submits. */}
      <input type="hidden" name="minPrice" value={low > min ? low : ""} />
      <input type="hidden" name="maxPrice" value={highValue ?? ""} />
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="sr-only">Minimum price in taka</span>
          <span className="flex items-center rounded-control border border-line-strong bg-canvas px-3 focus-within:border-brand-500">
            <span aria-hidden className="text-sm text-ink-subtle">৳</span>
            <input
              type="number"
              inputMode="numeric"
              min={min}
              max={max}
              step={step}
              value={low}
              onChange={(e) => setLow(Math.max(min, Number(e.target.value) || 0))}
              onBlur={submit}
              className="min-h-10 w-full bg-transparent px-1.5 text-sm font-semibold text-ink outline-none"
            />
          </span>
        </label>
        <label className="block">
          <span className="sr-only">Maximum price in taka</span>
          <span className="flex items-center rounded-control border border-line-strong bg-canvas px-3 focus-within:border-brand-500">
            <span aria-hidden className="text-sm text-ink-subtle">৳</span>
            <input
              type="number"
              inputMode="numeric"
              min={min}
              step={step}
              value={highValue ?? ""}
              placeholder="No max"
              onChange={(e) => setHighValue(e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0))}
              onBlur={submit}
              className="min-h-10 w-full bg-transparent px-1.5 text-sm font-semibold text-ink outline-none placeholder:font-normal placeholder:text-ink-subtle"
            />
          </span>
        </label>
      </div>
    </div>
  );
}
