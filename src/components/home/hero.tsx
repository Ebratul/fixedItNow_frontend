import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ArrowRight, BadgeCheck, CalendarCheck, MapPinned, ShieldCheck, Star, UserRoundPlus, Zap } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { getCategories, searchWorkers } from "@/lib/discovery";
import type { WorkerCardData } from "@/lib/discovery-types";
import { CategoryIcon } from "@/lib/category-icons";
import { SearchForm } from "./search-form";

const FEATURES = [
  { icon: ShieldCheck, title: "Verified experts", text: "Reviewed profiles" },
  { icon: MapPinned, title: "All Bangladesh", text: "All 8 divisions" },
  { icon: Zap, title: "Quick & easy", text: "Book in minutes" },
];

/** Shortcuts into the search page; they only prefill the query. */
const POPULAR_SEARCHES = ["Electrician", "Plumber", "AC servicing", "Home cleaning", "Painter"];

/**
 * Landing hero: deep-blue panel, headline with a hand-drawn highlight, the main search, trust points and two calls
 * to action. On large screens a showcase sits on the right, built from REAL directory data (a listed professional,
 * the number of verified professionals and services); nothing in it is invented, and it falls back to a plain
 * services collage when the directory is empty or unavailable.
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="bg-hero relative isolate overflow-hidden text-white">
      {/* Decorative texture */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.07] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
      />

      <div className="container-page grid items-center gap-12 py-14 md:py-16 lg:grid-cols-[1.08fr_0.92fr] lg:py-20">
        <div className="animate-fade-up">
          <p className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.07] py-1.5 pr-4 pl-1.5 text-[0.6875rem] font-bold tracking-[0.14em] uppercase backdrop-blur sm:text-xs">
            <span className="flex size-6 items-center justify-center rounded-full bg-accent-500 text-brand-950">
              <BadgeCheck className="size-3.5" aria-hidden />
            </span>
            Bangladesh&apos;s trusted home-service platform
          </p>

          <h1 id="hero-heading" className="mt-6 text-[clamp(2.4rem,1.6rem+3vw,4rem)] leading-[1.05] font-extrabold tracking-tight text-balance">
            Find the right{" "}
            <span className="relative inline-block whitespace-nowrap text-accent-400">
              expert
              <svg
                aria-hidden
                viewBox="0 0 220 24"
                preserveAspectRatio="none"
                className="absolute -bottom-2 left-0 h-3.5 w-full text-accent-500 sm:-bottom-3 sm:h-4"
              >
                <path d="M4 18 C 60 4, 140 2, 216 12" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
              </svg>
            </span>{" "}
            for every job at home.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-brand-100/90 text-pretty">
            Electricians, plumbers, AC technicians, cleaners and more. Compare verified professionals, see their prices
            up front and request a booking with confidence.
          </p>

          <div className="mt-8 max-w-2xl">
            <SearchForm />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold text-brand-200">Popular:</span>
            {POPULAR_SEARCHES.map((term) => (
              <Link
                key={term}
                href={`/workers?q=${encodeURIComponent(term)}`}
                className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-semibold text-brand-50 transition-colors hover:border-accent-400 hover:bg-accent-500 hover:text-brand-950"
              >
                {term}
              </Link>
            ))}
          </div>

          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-white/10 text-accent-400 ring-1 ring-white/10">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="leading-tight">
                  <span className="block font-bold whitespace-nowrap">{title}</span>
                  <span className="block text-sm text-brand-200">{text}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/services"
              className="group inline-flex min-h-14 items-center gap-3 rounded-full bg-accent-500 pr-2 pl-6 font-extrabold tracking-wide text-brand-950 uppercase shadow-glow transition-colors hover:bg-accent-400"
            >
              Browse services
              <span className="flex size-10 items-center justify-center rounded-full bg-brand-950/10 transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="size-5" aria-hidden />
              </span>
            </Link>
            <Link
              href="/become-a-worker"
              className="group inline-flex min-h-14 items-center gap-3 rounded-full border border-white/30 bg-white/[0.04] pr-2 pl-5 font-extrabold tracking-wide uppercase backdrop-blur transition-colors hover:border-white/60 hover:bg-white/10"
            >
              <UserRoundPlus className="size-5" aria-hidden />
              Become a professional
              <span className="flex size-10 items-center justify-center rounded-full bg-white/10 transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="size-5" aria-hidden />
              </span>
            </Link>
          </div>
          <p aria-hidden className="font-script mt-5 flex items-center gap-3 pl-6 text-2xl text-brand-100/90">
            <svg viewBox="0 0 48 24" className="h-5 w-10 text-brand-100/80">
              <path d="M46 12 H6 M14 4 L4 12 L14 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Start your search today!
          </p>
        </div>

        <div aria-hidden className="relative hidden h-[34rem] lg:block">
          <Suspense fallback={<ShowcaseFrame />}>
            <Showcase />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

/** The orange shape and handwritten notes, shared by the showcase and its fallback. */
function ShowcaseFrame({ children }: { children?: ReactNode }) {
  return (
    <>
      <div className="absolute top-12 right-6 bottom-6 left-16 rotate-6 rounded-[42%_58%_46%_54%/52%_40%_60%_48%] bg-gradient-to-br from-accent-300 via-accent-500 to-accent-600 shadow-[0_40px_80px_-30px_rgb(247_132_26/0.7)]" />
      <div className="absolute top-20 right-14 bottom-14 left-24 -rotate-3 rounded-[48%_52%_40%_60%/56%_44%_56%_44%] border-2 border-white/25" />
      <p className="font-script absolute -top-1 right-0 rotate-[8deg] text-right text-2xl leading-tight text-brand-100">
        Better service,
        <br />
        happier home
      </p>
      <p className="font-script absolute -bottom-6 left-6 -rotate-3 text-2xl leading-tight text-teal-100">
        Your trusted
        <br />
        home partner
      </p>
      {children}
    </>
  );
}

async function Showcase() {
  let pros: WorkerCardData[] = [];
  let total = 0;
  let services = 0;
  try {
    const [result, categories] = await Promise.all([
      searchWorkers({ sort: "experience", page: 1 }, 12),
      getCategories(),
    ]);
    total = result.total;
    services = categories.filter((c) => c.workerCount > 0).length;
    // Prefer professionals with real reviews and a price for the showcase card.
    pros = [...result.workers].sort((a, b) => b.reviewCount - a.reviewCount || Number(b.startingPriceBdt !== null) - Number(a.startingPriceBdt !== null));
  } catch {
    return <ShowcaseFrame />;
  }
  const [lead, second] = pros;
  if (!lead) return <ShowcaseFrame />;

  return (
    <ShowcaseFrame>
      {/* Second card, peeking behind */}
      {second && (
        <div className="absolute top-[6.5rem] right-4 w-64 rotate-6 rounded-panel bg-white/90 p-5 text-ink shadow-pop">
          <div className="flex items-center gap-3">
            <Avatar name={second.displayName} className="size-11 bg-brand-100 text-brand-800" />
            <div className="min-w-0">
              <p className="truncate font-bold">{second.displayName}</p>
              <p className="truncate text-xs text-ink-muted">{second.primaryCategory?.name}</p>
            </div>
          </div>
        </div>
      )}

      {/* Lead card: a real listed professional */}
      <div className="absolute top-[9.5rem] left-20 w-[19rem] -rotate-2 rounded-panel bg-white p-6 text-ink shadow-pop">
        <div className="flex items-start gap-4">
          <Avatar name={lead.displayName} className="size-16 bg-gradient-to-br from-brand-600 to-brand-800 text-lg text-white ring-4 ring-brand-50" />
          <div className="min-w-0">
            <p className="truncate text-lg font-extrabold">{lead.displayName}</p>
            {lead.primaryCategory && (
              <p className="flex items-center gap-1.5 text-sm text-ink-muted">
                <CategoryIcon slug={lead.primaryCategory.slug} className="size-4 text-accent-600" />
                <span className="truncate">{lead.primaryCategory.name}</span>
              </p>
            )}
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-700">
              <BadgeCheck className="size-3.5" /> Verified profile
            </span>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
          <div>
            <p className="text-xs font-semibold text-ink-subtle uppercase">Experience</p>
            <p className="font-bold">{lead.experienceYears !== null ? `${lead.experienceYears} years` : "—"}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-ink-subtle uppercase">Starting at</p>
            <p className="font-bold text-accent-600">
              {lead.startingPriceBdt !== null ? `৳${lead.startingPriceBdt.toLocaleString("en-BD")}` : "On request"}
            </p>
          </div>
        </div>
        {lead.rating !== null && lead.reviewCount > 0 && (
          <p className="mt-3 flex items-center gap-1 text-sm">
            <Star className="size-4 fill-accent-500 text-accent-500" />
            <span className="font-bold">{lead.rating.toFixed(1)}</span>
            <span className="text-ink-muted">({lead.reviewCount} reviews)</span>
          </p>
        )}
        <span className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-control bg-brand-700 text-sm font-bold text-white">
          <CalendarCheck className="size-4" /> Request a booking
        </span>
      </div>

      {/* Real count of verified professionals */}
      <div className="absolute top-6 left-0 flex animate-float items-center gap-3 rounded-card bg-white px-4 py-3 text-ink shadow-pop">
        <div className="flex -space-x-2.5">
          {pros.slice(0, 3).map((p) => (
            <Avatar key={p.id} name={p.displayName} className="size-9 bg-brand-100 text-[0.6875rem] text-brand-800 ring-2 ring-white" />
          ))}
        </div>
        <div>
          <p className="text-lg leading-none font-extrabold">{total.toLocaleString("en-BD")}</p>
          <p className="mt-1 text-xs text-ink-muted">Verified professionals</p>
        </div>
      </div>

      {/* Real count of services with listings */}
      <div className="absolute right-0 bottom-6 flex animate-float-slow items-center gap-3 rounded-card bg-white px-4 py-3 text-ink shadow-pop">
        <span className="flex size-11 items-center justify-center rounded-control bg-accent-500 text-brand-950">
          <Zap className="size-5" />
        </span>
        <div className="text-sm leading-tight font-bold">
          <p>{services} services</p>
          <p className="font-medium text-ink-muted">Search · Compare · Book</p>
        </div>
      </div>
    </ShowcaseFrame>
  );
}
