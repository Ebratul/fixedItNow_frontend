"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, LogIn, MessageCircle, RotateCcw, SendHorizontal, Sparkles, Star, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { authClient } from "@/lib/auth-client";
import {
  FIELD_KEYS,
  NOTE_TEXT,
  directorySearchHref,
  withoutField,
  type AssistantIntent,
  type AssistantResponse,
} from "@/lib/assistant";
import { cn } from "@/lib/cn";
import type { WorkerCardData } from "@/lib/discovery-types";
import { quickSearch, type QuickSearchResult } from "@/lib/quick-search";
import { useApi } from "@/lib/use-api";
import { useAssistantChat } from "@/lib/use-assistant-chat";

/** Example requests; one per language style the assistant understands. */
const SUGGESTIONS = [
  "AC servicing in Dhaka",
  "mirpur e plumber lagbe 1500 takar moddhe",
  "ঢাকায় একজন ইলেকট্রিশিয়ান দরকার",
  "House shifting in Chattogram",
];

const RELAX_TEXT = {
  category: "Any service",
  location: "Any area",
  max_budget_bdt: "No budget limit",
  min_experience_years: "Any experience",
} as const;

type Categories = { categories: { slug: string; name: string }[] };

/**
 * Floating chat assistant on every public page (not on /assistant, which is the full-page version, and not in the
 * admin panel). Two modes, decided per visitor:
 *  - "ai": signed in and the site's AI service is on. Uses the AI assistant (`/api/v1/ai/chat`), the same as the
 *    /assistant page: English, Bangla or Banglish, follow-up questions refine the same search, and it can answer
 *    questions about how FixedItNow works.
 *  - "quick": signed out, or no AI service. The message is matched with the deterministic smart-query rules and
 *    searched on the public directory, so it still returns real results (and offers to sign in for the full AI).
 * Either way every professional shown comes from the live directory, never from a model.
 */
export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const launcherRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (pathname?.startsWith("/admin") || pathname === "/assistant") return null;

  return (
    <>
      {open && <ChatPanel id={panelId} onClose={() => { setOpen(false); launcherRef.current?.focus(); }} />}
      <button
        ref={launcherRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={open ? "Close the assistant" : "Open the FixedItNow assistant"}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "fixed right-4 bottom-4 z-50 inline-flex items-center gap-2.5 rounded-full font-bold text-white shadow-pop ring-4 ring-white/70 transition-[transform,background-color] duration-200 hover:-translate-y-0.5 sm:right-6 sm:bottom-6",
          open ? "size-14 justify-center bg-brand-900" : "min-h-14 bg-gradient-to-br from-brand-600 to-brand-900 pr-5 pl-2",
        )}
      >
        {open ? (
          <X className="size-6" aria-hidden />
        ) : (
          <>
            <span className="flex size-10 items-center justify-center rounded-full bg-accent-500 text-brand-950">
              <Sparkles className="size-5" aria-hidden />
            </span>
            <span className="hidden sm:inline">Ask AI</span>
            <MessageCircle className="size-5 sm:hidden" aria-hidden />
          </>
        )}
      </button>
    </>
  );
}

function ChatPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { data: session, isPending } = authClient.useSession();
  const status = useApi<{ available: boolean }>("/ai/status");
  const categories = useApi<Categories>("/categories");
  const titleId = `${id}-title`;

  const aiReady = !!session && status.state.status === "ready" && status.state.data.available;
  const deciding = isPending || status.state.status === "loading";
  const cats = categories.state.status === "ready" ? categories.state.data.categories : [];

  return (
    <section
      id={id}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      className="animate-fade-up fixed inset-x-3 top-20 bottom-24 z-50 flex flex-col overflow-hidden rounded-panel bg-canvas shadow-pop ring-1 ring-line sm:inset-x-auto sm:top-auto sm:right-6 sm:bottom-24 sm:h-[min(40rem,calc(100dvh-8rem))] sm:w-[25rem]"
    >
      {deciding ? (
        <PanelHeader titleId={titleId} subtitle="Connecting…" onClose={onClose} />
      ) : aiReady ? (
        <AiChat titleId={titleId} onClose={onClose} categories={cats} />
      ) : (
        <QuickChat titleId={titleId} onClose={onClose} categories={cats} signedIn={!!session} />
      )}
    </section>
  );
}

function PanelHeader({ titleId, subtitle, onClose, onReset }: { titleId: string; subtitle: string; onClose: () => void; onReset?: () => void }) {
  return (
    <header className="bg-hero flex items-center gap-3 px-4 py-3.5 text-white">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-500 text-brand-950 ring-4 ring-white/10">
        <Sparkles className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h2 id={titleId} className="truncate font-extrabold">FixedItNow Assistant</h2>
        <p className="flex items-center gap-1.5 truncate text-xs text-brand-100">
          <span aria-hidden className="size-1.5 rounded-full bg-teal-500" />
          {subtitle}
        </p>
      </div>
      {onReset && (
        <button type="button" onClick={onReset} aria-label="Start over" title="Start over" className="flex size-10 items-center justify-center rounded-full text-brand-100 hover:bg-white/10 hover:text-white">
          <RotateCcw className="size-4" aria-hidden />
        </button>
      )}
      <button type="button" onClick={onClose} aria-label="Close the assistant" className="flex size-10 items-center justify-center rounded-full text-brand-100 hover:bg-white/10 hover:text-white">
        <X className="size-5" aria-hidden />
      </button>
    </header>
  );
}

/* ----------------------------------------------------------------------------------------------- AI mode */

function AiChat({ titleId, onClose, categories }: { titleId: string; onClose: () => void; categories: Categories["categories"] }) {
  const chat = useAssistantChat();
  const names = Object.fromEntries(categories.map((c) => [c.slug, c.name]));
  return (
    <>
      <PanelHeader titleId={titleId} subtitle="AI · finds verified professionals" onClose={onClose} onReset={chat.turns.length ? chat.reset : undefined} />
      <Conversation
        empty={chat.turns.length === 0}
        pending={chat.pending}
        onSuggestion={(s) => void chat.sendMessage(s)}
        scrollKey={chat.turns.length}
      >
        {chat.turns.map((turn) =>
          turn.role === "user" ? (
            <UserBubble key={turn.id}>{turn.text}</UserBubble>
          ) : turn.role === "error" ? (
            <BotBubble key={turn.id} tone="error">
              {turn.text}
              <div className="mt-2 flex flex-wrap gap-2">
                <ChipButton onClick={() => void chat.send(turn.retry)} disabled={chat.pending}>Try again</ChipButton>
                <Link href={directorySearchHref(chat.intent)} className="text-sm font-semibold text-brand-700 underline">Use the normal search</Link>
              </div>
            </BotBubble>
          ) : (
            <AiTurn
              key={turn.id}
              response={turn.response}
              names={names}
              active={turn.id === chat.lastAssistantId && !chat.pending}
              onPick={(next) => void chat.refresh(next)}
            />
          ),
        )}
      </Conversation>
      <Composer pending={chat.pending} maxLength={1000} onSend={(t) => void chat.sendMessage(t)} />
    </>
  );
}

function AiTurn({ response, names, active, onPick }: { response: AssistantResponse; names: Record<string, string>; active: boolean; onPick: (i: AssistantIntent) => void }) {
  const { clarification, relaxations, answer, recommendations } = response;
  const total = response.total ?? recommendations.length;
  const filters = [
    response.intent.category ? (names[response.intent.category] ?? response.intent.category) : undefined,
    response.intent.location ?? undefined,
    typeof response.intent.maxBudgetBdt === "number" ? `Up to ৳${response.intent.maxBudgetBdt.toLocaleString("en-BD")}` : undefined,
    typeof response.intent.minExperienceYears === "number" ? `${response.intent.minExperienceYears}+ years` : undefined,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-2.5">
      <BotBubble>
        <p className="whitespace-pre-wrap">{response.message}</p>
        {answer && answer.grounded && answer.sources.length > 0 && (
          <p className="mt-2 text-xs text-ink-muted">
            Sources:{" "}
            {answer.sources.map((s, i) => (
              <span key={s.id}>
                {i > 0 && ", "}
                <Link href={s.url} className="font-semibold text-brand-700 underline">{s.title}</Link>
              </span>
            ))}
          </p>
        )}
      </BotBubble>
      {filters.length > 0 && recommendations.length > 0 && <Understood labels={filters} />}
      {recommendations.length > 0 && (
        <Results workers={recommendations.map((r) => r.worker)} total={total} href={directorySearchHref(response.intent)} category={response.intent.category ?? undefined} location={response.intent.location ?? undefined} />
      )}
      {clarification && (
        <div role="group" aria-label={clarification.question} className="flex flex-wrap gap-2 pl-1">
          {clarification.options.map((o) => (
            <ChipButton key={o.value} disabled={!active} onClick={() => onPick({ ...response.intent, [clarification.field]: o.value })}>
              {o.label}
            </ChipButton>
          ))}
        </div>
      )}
      {response.kind === "no_results" && relaxations.length > 0 && (
        <div role="group" aria-label="Relax a filter" className="flex flex-wrap gap-2 pl-1">
          {relaxations.map((r) => (
            <ChipButton key={r.drop} disabled={!active} onClick={() => onPick(withoutField(response.intent, FIELD_KEYS[r.drop]))}>
              {RELAX_TEXT[r.drop]} ({r.matchCount})
            </ChipButton>
          ))}
        </div>
      )}
      {response.notes.includes("SIMPLE_MODE") && <p className="pl-1 text-xs text-ink-subtle">{NOTE_TEXT.SIMPLE_MODE}</p>}
    </div>
  );
}

/* --------------------------------------------------------------------------------------------- quick mode */

type QuickTurn = { id: number; role: "user"; text: string } | { id: number; role: "bot"; result: QuickSearchResult } | { id: number; role: "error"; text: string };

function QuickChat({ titleId, onClose, categories, signedIn }: { titleId: string; onClose: () => void; categories: Categories["categories"]; signedIn: boolean }) {
  const [turns, setTurns] = useState<QuickTurn[]>([]);
  const [pending, setPending] = useState(false);
  const nextId = useRef(1);
  const pathname = usePathname();

  async function ask(text: string) {
    setTurns((t) => [...t, { id: nextId.current++, role: "user", text }]);
    setPending(true);
    try {
      const result = await quickSearch(text, categories);
      setTurns((t) => [...t, { id: nextId.current++, role: "bot", result }]);
    } catch {
      setTurns((t) => [...t, { id: nextId.current++, role: "error", text: "I couldn't reach the directory just now. Please try again in a moment." }]);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <PanelHeader titleId={titleId} subtitle="Quick search · real, verified results" onClose={onClose} onReset={turns.length ? () => setTurns([]) : undefined} />
      <Conversation empty={turns.length === 0} pending={pending} onSuggestion={(s) => void ask(s)} scrollKey={turns.length}>
        {turns.map((turn) =>
          turn.role === "user" ? (
            <UserBubble key={turn.id}>{turn.text}</UserBubble>
          ) : turn.role === "error" ? (
            <BotBubble key={turn.id} tone="error">{turn.text}</BotBubble>
          ) : (
            <div key={turn.id} className="space-y-2.5">
              <BotBubble>{turn.result.reply}</BotBubble>
              {turn.result.understood.length > 0 && <Understood labels={turn.result.understood} />}
              {turn.result.workers.length > 0 && <Results workers={turn.result.workers} total={turn.result.total} href={turn.result.href} category={turn.result.category} location={turn.result.location} />}
              {turn.result.needsService && (
                <div className="flex flex-wrap gap-2 pl-1">
                  {categories.slice(0, 6).map((c) => (
                    <ChipButton key={c.slug} disabled={pending} onClick={() => void ask(c.name)}>{c.name}</ChipButton>
                  ))}
                </div>
              )}
            </div>
          ),
        )}
      </Conversation>
      {!signedIn && (
        <p className="border-t border-line bg-surface px-4 py-2 text-xs text-ink-muted">
          <LogIn className="mr-1.5 inline size-3.5 align-[-2px] text-brand-600" aria-hidden />
          <Link href={`/login?next=${encodeURIComponent(pathname ?? "/")}`} className="font-semibold whitespace-nowrap text-brand-700 underline">Log in</Link>{" "}
          for the full AI assistant: follow-up questions and answers about how FixedItNow works.
        </p>
      )}
      <Composer pending={pending} maxLength={200} onSend={(t) => void ask(t)} />
    </>
  );
}

/* ------------------------------------------------------------------------------------------ shared parts */

function Conversation({ empty, pending, onSuggestion, scrollKey, children }: { empty: boolean; pending: boolean; onSuggestion: (s: string) => void; scrollKey: number; children: ReactNode }) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end", behavior: "smooth" });
  }, [scrollKey, pending]);

  return (
    <div role="log" aria-live="polite" aria-label="Conversation" className="flex-1 space-y-4 overflow-y-auto bg-surface/60 px-4 py-4">
      <BotBubble>
        Hi! Tell me what needs fixing and where, in English, বাংলা or Banglish. I&apos;ll find verified professionals
        from the live directory.
      </BotBubble>
      {empty && (
        <div className="space-y-2 pl-1">
          <p className="text-xs font-bold tracking-wide text-ink-subtle uppercase">Try asking</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <ChipButton key={s} disabled={pending} onClick={() => onSuggestion(s)}>{s}</ChipButton>
            ))}
          </div>
        </div>
      )}
      {children}
      {pending && (
        <div role="status" className="flex w-fit items-center gap-1.5 rounded-2xl rounded-bl-md bg-canvas px-4 py-3 shadow-card ring-1 ring-line">
          <span className="sr-only">Searching the directory…</span>
          {[0, 1, 2].map((i) => (
            <span key={i} aria-hidden className="size-2 animate-bounce rounded-full bg-brand-400" style={{ animationDelay: `${i * 120}ms` }} />
          ))}
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}

function Composer({ pending, maxLength, onSend }: { pending: boolean; maxLength: number; onSend: (text: string) => void }) {
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => ref.current?.focus(), []);

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const message = text.trim();
    if (!message || pending) return;
    setText("");
    onSend(message);
  }

  return (
    <form onSubmit={submit} className="flex items-end gap-2 border-t border-line bg-canvas p-3">
      <label htmlFor="chat-widget-input" className="sr-only">Message the assistant</label>
      <textarea
        ref={ref}
        id="chat-widget-input"
        rows={1}
        value={text}
        maxLength={maxLength}
        placeholder="e.g. AC servicing in Mirpur under ৳2,000"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
        className="max-h-32 min-h-11 flex-1 resize-none rounded-control border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:bg-canvas"
      />
      <button
        type="submit"
        disabled={pending || !text.trim()}
        aria-label="Send"
        className="flex size-11 shrink-0 items-center justify-center rounded-control bg-accent-500 text-brand-950 shadow-glow transition-colors hover:bg-accent-400 disabled:opacity-50 disabled:shadow-none"
      >
        <SendHorizontal className="size-5" aria-hidden />
      </button>
    </form>
  );
}

function BotBubble({ children, tone }: { children: ReactNode; tone?: "error" }) {
  return (
    <div
      className={cn(
        "max-w-[88%] rounded-2xl rounded-bl-md px-4 py-3 text-sm leading-relaxed shadow-card ring-1",
        tone === "error" ? "bg-danger-soft text-danger ring-danger/20" : "bg-canvas text-ink ring-line",
      )}
    >
      {children}
    </div>
  );
}

function UserBubble({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[85%] rounded-2xl rounded-br-md bg-brand-700 px-4 py-3 text-sm whitespace-pre-wrap text-white shadow-card">{children}</p>
    </div>
  );
}

function ChipButton({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="min-h-9 rounded-full border border-brand-200 bg-canvas px-3 text-left text-xs font-semibold text-brand-800 transition-colors hover:border-brand-400 hover:bg-brand-50 disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function Understood({ labels }: { labels: string[] }) {
  return (
    <p className="flex flex-wrap items-center gap-1.5 pl-1 text-xs text-ink-subtle">
      <span className="font-semibold">Understood:</span>
      {labels.map((l) => (
        <span key={l} className="rounded-full bg-brand-50 px-2 py-0.5 font-semibold text-brand-800 ring-1 ring-brand-100">{l}</span>
      ))}
    </p>
  );
}

function Results({ workers, total, href, category, location }: { workers: WorkerCardData[]; total: number; href: string; category?: string; location?: string }) {
  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {workers.map((w) => (
          <li key={w.id}>
            <MiniCard pro={w} category={category} location={location} />
          </li>
        ))}
      </ul>
      <Link
        href={href}
        className="flex min-h-11 items-center justify-center gap-2 rounded-control bg-brand-700 text-sm font-bold text-white shadow-card transition-colors hover:bg-brand-800"
      >
        {total > workers.length ? `See all ${total.toLocaleString("en-BD")} results` : "Open in search"}
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}

/**
 * `category` / `location`: what was searched. The card names the searched service when the professional offers it
 * (else their main service) and lists the searched area first.
 */
function MiniCard({ pro, category, location }: { pro: WorkerCardData; category?: string; location?: string }) {
  const main = pro.categories.find((c) => c.slug === category) ?? pro.primaryCategory ?? pro.categories[0];
  // Exact areas when chosen (searched division first), else the divisions.
  const names = pro.areas?.length ? pro.areas.map((a) => a.name) : pro.serviceAreas;
  const areas = location && names.includes(location) ? [location, ...names.filter((a) => a !== location)] : names;
  return (
    <Link
      href={`/workers/${pro.slug}`}
      className="flex items-center gap-3 rounded-card bg-canvas p-3 shadow-card ring-1 ring-line transition-[box-shadow,transform] hover:-translate-y-px hover:shadow-lift hover:ring-brand-200"
    >
      <Avatar name={pro.displayName} className="size-11 bg-gradient-to-br from-brand-600 to-brand-800 text-xs text-white" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-sm font-bold text-ink">
          <span className="truncate">{pro.displayName}</span>
          {pro.isSample && <span className="shrink-0 rounded-full bg-accent-100 px-1.5 py-px text-[0.625rem] font-bold text-accent-800">Sample</span>}
        </span>
        <span className="block truncate text-xs text-ink-muted">
          {main?.name}
          {pro.experienceYears !== null && ` · ${pro.experienceYears} yrs`}
          {areas.length > 0 && ` · ${areas.slice(0, 2).join(", ")}`}
        </span>
        {pro.rating !== null && pro.reviewCount > 0 && (
          <span className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
            <Star className="size-3 fill-accent-500 text-accent-500" aria-hidden />
            {pro.rating.toFixed(1)} ({pro.reviewCount})
          </span>
        )}
      </span>
      <span className="shrink-0 text-right">
        {pro.startingPriceBdt !== null ? (
          <>
            <span className="block text-[0.625rem] font-semibold text-ink-subtle uppercase">From</span>
            <span className="text-sm font-extrabold text-accent-700">৳{pro.startingPriceBdt.toLocaleString("en-BD")}</span>
          </>
        ) : (
          <span className="text-xs font-semibold text-ink-subtle">On request</span>
        )}
      </span>
    </Link>
  );
}
