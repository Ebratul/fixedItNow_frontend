"use client";

import { MapPin, Plus, X } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { areaInfo, areaLabel, districtNode, divisionNode, divisionSlug } from "@/lib/bd-locations";
import { cn } from "@/lib/cn";
import { DIVISIONS, isDivision, type Division } from "@/lib/locations";

const MAX_AREAS = 30;
const selectClass =
  "min-h-11 w-full rounded-control border border-line-strong bg-canvas px-3 text-sm font-medium text-ink focus-visible:border-brand-500 disabled:opacity-60";

/**
 * Chooses the places a professional serves, as precisely as they like: a whole division, a district, or one
 * upazila / city thana. Each choice is added as a chip; choosing a place inside one already chosen is unnecessary
 * (the server keeps the broader one). The value is a list of area codes (lib/bd-locations.ts).
 */
export function AreaPicker({
  value,
  onChange,
  error,
  disabled,
}: {
  value: string[];
  onChange: (codes: string[]) => void;
  error?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const [division, setDivision] = useState<Division | "">("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const dv = division ? divisionNode(division) : undefined;
  const ds = division ? districtNode(division, district) : undefined;

  const code = division ? [divisionSlug(division), ds?.slug, ds && upazila ? upazila : undefined].filter(Boolean).join("/") : "";
  const covered = (c: string) => value.some((v) => c === v || c.startsWith(`${v}/`));
  const canAdd = Boolean(code) && !covered(code) && value.length < MAX_AREAS;

  function add() {
    if (!canAdd) return;
    // A broader choice replaces the narrower ones inside it.
    onChange([...value.filter((v) => !v.startsWith(`${code}/`)), code]);
    setDistrict("");
    setUpazila("");
  }

  return (
    <fieldset className="space-y-4" aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="text-base font-bold text-ink">Where do you work?</legend>
      <p className="-mt-2 text-sm text-ink-muted">
        Add each place you serve: a whole division, a district, or a single upazila or city thana (for example Mirpur
        or Dhanmondi in Dhaka). Customers searching that place will find you.
      </p>

      {value.length > 0 ? (
        <ul aria-label="Areas you serve" className="flex flex-wrap gap-2">
          {value.map((c) => (
            <li key={c}>
              <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 pl-3 text-sm font-semibold text-brand-800">
                <MapPin className="size-3.5" aria-hidden />
                {areaLabel(c) ?? c}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange(value.filter((v) => v !== c))}
                  aria-label={`Remove ${areaLabel(c) ?? c}`}
                  className="flex size-9 items-center justify-center rounded-full text-brand-700 hover:text-danger disabled:opacity-50"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-subtle">No areas added yet.</p>
      )}

      <div className="grid gap-3 rounded-card border border-line bg-surface p-4 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Division</span>
          <select
            className={selectClass}
            value={division}
            disabled={disabled}
            onChange={(e) => {
              setDivision(isDivision(e.target.value) ? e.target.value : "");
              setDistrict("");
              setUpazila("");
            }}
          >
            <option value="">Choose…</option>
            {DIVISIONS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-ink">District</span>
          <select
            className={selectClass}
            value={district}
            disabled={disabled || !dv}
            onChange={(e) => {
              setDistrict(e.target.value);
              setUpazila("");
            }}
          >
            <option value="">{dv ? `All of ${dv.name} division` : "Choose a division first"}</option>
            {dv?.districts.map((d) => (
              <option key={d.slug} value={d.slug}>{d.name} ({d.bn})</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Upazila / thana</span>
          <select className={selectClass} value={upazila} disabled={disabled || !ds} onChange={(e) => setUpazila(e.target.value)}>
            <option value="">{ds ? `All of ${ds.name}` : "Choose a district first"}</option>
            {ds?.upazilas.map((u) => (
              <option key={u.slug} value={u.slug}>
                {u.name} ({u.bn}){u.kind === "thana" ? " · city" : ""}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
          <Button type="button" variant="secondary" disabled={disabled || !canAdd} onClick={add}>
            <Plus className="size-4" aria-hidden />
            {code ? `Add ${areaLabel(code) ?? areaInfo(code)?.name ?? ""}` : "Add area"}
          </Button>
          {code && covered(code) && <span className="text-sm text-ink-subtle">Already covered by an area you added.</span>}
          {value.length >= MAX_AREAS && <span className="text-sm text-ink-subtle">You can add up to {MAX_AREAS} areas.</span>}
        </div>
      </div>

      <div id={`${id}-error`} aria-live="polite" className={cn(!error && "sr-only")}>
        {error && <FieldError>{error}</FieldError>}
      </div>
    </fieldset>
  );
}
