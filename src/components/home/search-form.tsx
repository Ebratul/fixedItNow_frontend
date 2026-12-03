"use client";

import { useRouter } from "next/navigation";
import { MapPin, Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import { DIVISIONS, isDivision } from "@/lib/locations";

/**
 * Hero search: "what do you need" + division + Search. It navigates to /workers with `q` (and `location`); the
 * results page turns recognised words in `q` (service, area, budget, experience; English, Banglish or Bangla) into
 * filters, so "mirpur e ac servicing" lands on AC Repair in Dhaka. Without JavaScript it is a plain GET form.
 */
export function SearchForm() {
  const router = useRouter();
  const [error, setError] = useState<string>();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const q = String(data.get("q") ?? "").trim();
    const location = String(data.get("location") ?? "");

    if (!q && !location) {
      setError("Tell us what you need, or choose a location.");
      return;
    }
    setError(undefined);

    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (isDivision(location)) params.set("location", location);
    router.push(`/workers?${params.toString()}`);
  }

  return (
    <form
      action="/workers"
      method="get"
      onSubmit={onSubmit}
      noValidate
      role="search"
      aria-label="Find a service professional"
      className="rounded-[1.75rem] bg-white p-2 text-ink shadow-pop ring-1 ring-white/20"
    >
      <div className="grid gap-2 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-center">
        <label className="flex min-h-14 items-center gap-3 rounded-[1.25rem] px-4 focus-within:bg-surface md:border-r md:border-line md:rounded-r-none">
          <Search className="size-5 shrink-0 text-brand-600" aria-hidden />
          <span className="sr-only">What service do you need?</span>
          <input
            id="hero-service"
            name="q"
            type="search"
            placeholder="What do you need?"
            autoComplete="off"
            maxLength={80}
            aria-describedby={error ? "hero-search-error" : undefined}
            onChange={() => error && setError(undefined)}
            className="w-full bg-transparent text-base font-medium text-ink outline-none placeholder:font-normal placeholder:text-ink-subtle"
          />
        </label>
        <label className="flex min-h-14 items-center gap-3 rounded-[1.25rem] px-4 focus-within:bg-surface">
          <MapPin className="size-5 shrink-0 text-brand-600" aria-hidden />
          <span className="sr-only">Location</span>
          <select
            id="hero-location"
            name="location"
            defaultValue=""
            onChange={() => error && setError(undefined)}
            className="w-full cursor-pointer appearance-none bg-transparent text-base font-medium text-ink outline-none"
          >
            <option value="">All Bangladesh</option>
            {DIVISIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="inline-flex min-h-14 items-center justify-center gap-2 rounded-[1.25rem] bg-accent-500 px-7 text-base font-extrabold text-brand-950 shadow-glow transition-colors hover:bg-accent-400"
        >
          <Search className="size-5" aria-hidden />
          Search
        </button>
      </div>
      <p id="hero-search-error" role="alert" className="px-4 pt-1 pb-1 text-sm font-semibold text-danger empty:hidden">
        {error}
      </p>
    </form>
  );
}
