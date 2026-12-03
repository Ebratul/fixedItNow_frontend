import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Sparkles } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkerDirectory } from "@/components/workers/worker-directory";
import { parseDirectoryParams } from "@/lib/search-params";

export const metadata: Metadata = {
  title: "Find professionals",
  description:
    "Search service professionals in Bangladesh by service, location, price, and experience. Only approved, published profiles are listed.",
};

export default function WorkersPage({ searchParams }: PageProps<"/workers">) {
  return (
    <>
      <div className="border-b border-line bg-canvas">
        <div className="container-wide flex flex-wrap items-center justify-between gap-3 py-3.5">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Find professionals" }]} />
          <Link
            href="/assistant"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"
          >
            <Sparkles className="size-4 text-accent-600" aria-hidden />
            Describe your job to the AI assistant
          </Link>
        </div>
      </div>
      <section className="bg-surface py-6 md:py-8" aria-label="Directory">
        <div className="container-wide">
          <Suspense fallback={<Fallback />}>
            <Directory searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </>
  );
}

async function Directory({ searchParams }: Pick<PageProps<"/workers">, "searchParams">) {
  const { params, hadInvalid } = parseDirectoryParams(await searchParams);
  return <WorkerDirectory basePath="/workers" params={params} hadInvalid={hadInvalid} headingLevel={1} />;
}

function Fallback() {
  return (
    <div aria-busy="true" aria-label="Loading professionals" className="grid gap-6 lg:grid-cols-[17.5rem_minmax(0,1fr)] xl:gap-8">
      <div className="hidden space-y-4 lg:block">
        <Skeleton className="h-40" />
        <Skeleton className="h-72" />
        <Skeleton className="h-64" />
      </div>
      <div className="space-y-5">
        <Skeleton className="h-24" />
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-[30rem]" />
          ))}
        </div>
      </div>
    </div>
  );
}
