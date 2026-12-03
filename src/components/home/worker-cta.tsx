import { ArrowRight, BadgeCheck, Banknote, Star } from "lucide-react";
import { LinkButton } from "@/components/ui/button";

const PERKS = [
  { icon: Banknote, label: "Publish clear prices" },
  { icon: BadgeCheck, label: "Admin-reviewed profile" },
  { icon: Star, label: "Reviews from real jobs" },
];

export function WorkerCta() {
  return (
    <section aria-labelledby="worker-cta-heading" className="section-y">
      <div className="container-page">
        <div className="relative overflow-hidden rounded-panel bg-gradient-to-br from-accent-300 via-accent-500 to-accent-600 p-8 text-brand-950 shadow-[0_30px_60px_-25px_rgb(247_132_26/0.65)] md:p-12">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-white/25 blur-2xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 [background-image:radial-gradient(rgb(11_26_69/0.12)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_left,black,transparent_70%)]"
          />
          <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2
                id="worker-cta-heading"
                className="text-h2 font-extrabold text-balance"
              >
                Are you a skilled professional?
              </h2>
              <p className="mt-3 text-lg text-brand-950/80 text-pretty">
                Create a worker profile, publish your services with clear
                prices, and build a reputation through reviews from completed
                jobs. An administrator reviews each profile before it appears
                publicly.
              </p>
              <ul className="mt-6 flex flex-wrap gap-2">
                {PERKS.map(({ icon: Icon, label }) => (
                  <li
                    key={label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-brand-950/10 bg-white/40 px-3 py-1 text-sm font-bold"
                  >
                    <Icon className="size-4 text-brand-800" aria-hidden />
                    {label}
                  </li>
                ))}
              </ul>
            </div>
            <LinkButton
              href="/become-a-worker"
              variant="primary"
              size="xl"
              className="rounded-full bg-brand-950 px-8 hover:bg-brand-900"
            >
              Become a worker
              <ArrowRight className="size-5" aria-hidden />
            </LinkButton>
          </div>
        </div>
      </div>
    </section>
  );
}
