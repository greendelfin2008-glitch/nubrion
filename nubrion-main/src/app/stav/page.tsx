import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { hasAccess } from "./access";
import { lock, unlock } from "./actions";
import { overall, runChecks, type Health } from "./checks";
import Refresher from "./Refresher";

export const metadata: Metadata = {
  title: "Nubrion Stav",
  description: "Co jede a co ne.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Nubrion Stav", statusBarStyle: "black-translucent" },
  openGraph: null,
  twitter: null,
};

export const viewport: Viewport = {
  themeColor: "#10151c",
  viewportFit: "cover",
};

const DOT: Record<Health, string> = {
  ok: "bg-emerald-400",
  warn: "bg-amber-400",
  down: "bg-red-500",
  unknown: "bg-dim",
};

const SUMMARY: Record<Health, { label: string; text: string; ring: string }> = {
  ok: { label: "Všechno jede", text: "Web, automatizace i služby odpovídají.", ring: "border-emerald-400/40 bg-emerald-400/10" },
  warn: { label: "Jede, ale něco zlobí", text: "Něco je pomalé nebo potřebuje pozornost.", ring: "border-amber-400/40 bg-amber-400/10" },
  down: { label: "Něco nejede", text: "Aspoň jedna část nefunguje – detail níže.", ring: "border-red-500/40 bg-red-500/10" },
  unknown: { label: "Nevím", text: "Nepodařilo se nic ověřit.", ring: "border-line bg-surface" },
};

function ms(value?: number) {
  if (value === undefined) return null;
  return value >= 10_000 ? `${Math.round(value / 1000)} s` : value >= 1000 ? `${(value / 1000).toFixed(1)} s` : `${Math.round(value)} ms`;
}

export default function StavPage({ searchParams }: PageProps<"/stav">) {
  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-ink px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] font-body text-text">
      <header className="mb-5 flex items-center gap-3 pt-2">
        <div className="grid size-9 place-items-center rounded-xl bg-gold font-head text-lg font-bold text-ink">N</div>
        <h1 className="font-head text-2xl font-semibold tracking-tight">Nubrion Stav</h1>
      </header>
      <Suspense fallback={<Loading />}>
        <Status searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function Loading() {
  return (
    <div className="space-y-3" aria-busy>
      <div className="h-24 animate-pulse rounded-3xl bg-surface" />
      <div className="h-48 animate-pulse rounded-3xl bg-surface" />
      <div className="h-48 animate-pulse rounded-3xl bg-surface" />
    </div>
  );
}

async function Status({ searchParams }: { searchParams: PageProps<"/stav">["searchParams"] }) {
  const [access, params] = await Promise.all([hasAccess(), searchParams]);
  const groups = await runChecks(access);
  const health = overall(groups);
  const s = SUMMARY[health];
  const checkedAt = new Date().toISOString();

  return (
    <div className="space-y-4">
      <section className={`rounded-3xl border p-5 ${s.ring}`}>
        <div className="flex items-center gap-3">
          <span className={`size-3.5 shrink-0 rounded-full ${DOT[health]}`} />
          <h2 className="font-head text-xl font-semibold">{s.label}</h2>
        </div>
        <p className="mt-1.5 pl-6.5 text-sm text-muted">{s.text}</p>
      </section>

      {groups.map((g) => (
        <section key={g.title}>
          <h3 className="mb-2 px-1 text-sm font-medium tracking-wide text-muted uppercase">{g.title}</h3>
          <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-surface">
            {g.checks.map((c) => (
              <li key={c.id} className="flex items-start gap-3 px-4 py-3.5">
                <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${DOT[c.health]}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-medium">{c.title}</span>
                    {ms(c.ms) && <span className="shrink-0 font-mono text-sm text-dim">{ms(c.ms)}</span>}
                  </div>
                  <p className="text-sm text-muted">{c.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <Refresher checkedAt={checkedAt} />

      {access ? (
        <form action={lock} className="text-center">
          <button className="text-sm text-dim underline underline-offset-4">Skrýt detaily automatizací</button>
        </form>
      ) : process.env.STAV_KOD ? (
        <form action={unlock} className="rounded-3xl bg-surface p-4">
          <label htmlFor="kod" className="text-sm text-muted">
            Pro detaily mailů a kalendáře zadej kód
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="kod"
              name="kod"
              type="password"
              autoComplete="off"
              className="min-w-0 flex-1 rounded-xl border border-line bg-ink px-3 py-2.5 text-base outline-none focus:border-gold-line"
            />
            <button className="rounded-xl bg-gold px-4 font-medium text-ink active:bg-gold-light">Odemknout</button>
          </div>
          {params.chyba && <p className="mt-2 text-sm text-red-400">Špatný kód.</p>}
        </form>
      ) : null}
    </div>
  );
}
