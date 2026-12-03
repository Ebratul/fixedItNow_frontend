import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, FlaskConical, Star } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { areaShortLabel } from "@/lib/bd-locations";
import { CategoryIcon } from "@/lib/category-icons";
import type { WorkerCardData } from "@/lib/discovery-types";
import { FavoriteButton } from "./favorite-button";

const money = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 });

/**
 * Directory listing card: a "media" panel with the professional's initials and main service, the name, four short
 * facts as bullet points, the starting price and the actions.
 *
 * Everything shown comes from the API's public card. The "Verified" ribbon is shown only for VERIFIED profiles
 * (all listed ones are), the rating only when real reviews exist, and there is no invented availability, discount
 * or photo: the media panel uses initials and the category icon.
 */
export function ListingCard({ pro, headingLevel = 3 }: { pro: WorkerCardData; headingLevel?: 2 | 3 }) {
  const Heading = `h${headingLevel}` as const;
  const main = pro.primaryCategory ?? pro.categories[0];
  const services = pro.categories.map((c) => c.name);
  const href = `/workers/${pro.slug}`;
  // Exact areas when the professional chose them; the divisions otherwise.
  const areas = pro.areas?.length ? pro.areas.map(areaShortLabel) : pro.serviceAreas;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-canvas shadow-card transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift">
      {/* Media panel */}
      <div className="relative flex h-40 items-center justify-center overflow-hidden bg-gradient-to-br from-brand-50 via-canvas to-accent-50">
        <div aria-hidden className="bg-dots absolute inset-0 opacity-50 [mask-image:radial-gradient(circle_at_center,black,transparent_75%)]" />
        {main && (
          <CategoryIcon
            slug={main.slug}
            className="absolute -right-4 -bottom-5 size-28 rotate-[-12deg] text-brand-100 transition-transform duration-300 group-hover:rotate-0"
          />
        )}
        <Avatar
          name={pro.displayName}
          className="relative size-20 bg-gradient-to-br from-brand-600 to-brand-800 text-xl text-white shadow-lift ring-4 ring-white transition-transform duration-300 group-hover:scale-105"
        />
        {pro.isSample ? (
          // A sample listing is never presented as a verified professional.
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-accent-100 px-2.5 py-1 text-[0.6875rem] font-bold tracking-wide text-accent-800 shadow-card ring-1 ring-accent-200">
            <FlaskConical className="size-3.5" aria-hidden />
            Sample profile
          </span>
        ) : (
          pro.verification === "VERIFIED" && (
            <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-brand-700 px-2.5 py-1 text-[0.6875rem] font-bold tracking-wide text-white shadow-card">
              <BadgeCheck className="size-3.5" aria-hidden />
              Verified
            </span>
          )
        )}
        {main && (
          <span className="absolute bottom-3 left-3 inline-flex max-w-[70%] items-center gap-1.5 truncate rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-brand-800 shadow-card ring-1 ring-brand-100">
            <CategoryIcon slug={main.slug} className="size-3.5 shrink-0 text-accent-600" />
            <span className="truncate">{main.name}</span>
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <Heading className="text-[0.9375rem] leading-snug font-bold text-ink">
          <Link href={href} className="line-clamp-2 hover:text-brand-700 focus-visible:text-brand-700">
            {pro.displayName}
          </Link>
        </Heading>
        {pro.headline && <p className="mt-1 line-clamp-2 text-sm text-ink-muted">{pro.headline}</p>}

        <ul className="mt-3 space-y-1.5 text-[0.8125rem] text-ink-muted">
          {services.length > 0 && (
            <Fact>
              {services.slice(0, 2).join(", ")}
              {services.length > 2 && ` +${services.length - 2} more`}
            </Fact>
          )}
          {pro.experienceYears !== null && (
            <Fact>
              {pro.experienceYears} {pro.experienceYears === 1 ? "year" : "years"} of experience
            </Fact>
          )}
          {areas.length > 0 && (
            <Fact>
              Serves {areas.slice(0, 3).join(", ")}
              {areas.length > 3 && ` +${areas.length - 3} more`}
            </Fact>
          )}
          <Fact>
            {pro.rating !== null && pro.reviewCount > 0 ? (
              <span className="inline-flex items-center gap-1">
                <Star className="size-3.5 fill-accent-500 text-accent-500" aria-hidden />
                <span className="font-semibold text-ink">{pro.rating.toFixed(1)}</span>
                <span>
                  ({pro.reviewCount} {pro.reviewCount === 1 ? "review" : "reviews"})
                </span>
              </span>
            ) : (
              "No reviews yet"
            )}
          </Fact>
        </ul>

        <div className="mt-auto pt-4">
          <div className="border-t border-line pt-4 text-center">
            {pro.startingPriceBdt !== null ? (
              <p className="text-ink-subtle">
                <span className="text-xs font-semibold tracking-wide uppercase">From </span>
                <span className="text-lg font-extrabold text-accent-600">
                  <span aria-hidden>৳{money.format(pro.startingPriceBdt)}</span>
                  <span className="sr-only">{money.format(pro.startingPriceBdt)} taka</span>
                </span>
              </p>
            ) : (
              <p className="text-sm font-semibold text-ink-subtle">Price on request</p>
            )}
          </div>
          <Link
            href={href}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-brand-50 text-sm font-bold text-brand-700 transition-colors hover:bg-brand-700 hover:text-white"
          >
            View profile &amp; book
            <ArrowRight className="size-4" aria-hidden />
            <span className="sr-only">: {pro.displayName}</span>
          </Link>
          <div className="mt-1 flex justify-center">
            <FavoriteButton workerId={pro.id} workerName={pro.displayName} appearance="inline" showLabel />
          </div>
        </div>
      </div>
    </article>
  );
}

function Fact({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2">
      <span aria-hidden className="mt-[0.45rem] size-1.5 shrink-0 rounded-full bg-accent-500" />
      <span className="min-w-0">{children}</span>
    </li>
  );
}
