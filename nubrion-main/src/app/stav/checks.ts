import "server-only";
import { connect } from "node:tls";

// Same checks as the "Nubrion Stav" menu bar app, run on the server so a phone
// only needs a browser. The n8n API key never leaves the server.

export type Health = "ok" | "warn" | "down" | "unknown";
export type Check = { id: string; title: string; health: Health; text: string; ms?: number };
export type Group = { title: string; checks: Check[] };

const SITE = "https://www.nubrion.cz";
const GITHUB_REPO = "greendelfin2008-glitch/nubrion";
const N8N = "https://n8n.nubrion.cz";
const IMAP_HOST = "imap.seznam.cz";
const MAIL_WORKFLOW = "NUBRION MAIL AUTOMATIZACE";
const CALENDAR_NODE = "Přidej do kalendáře";
const SHOULD_BE_OFF = ["Outlook automatizace", "WEB CHATBOT"];
const SLOW_MS = 1500;

const speed = (ms: number): Health => (ms > SLOW_MS ? "warn" : "ok");

async function timed(url: string, init: RequestInit = {}, timeoutMs = 10_000) {
  const t = performance.now();
  const res = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
  const body = await res.arrayBuffer();
  return { status: res.status, body, ms: performance.now() - t };
}

function tlsConnect(host: string, port: number, timeoutMs = 8000) {
  return new Promise<{ ok: boolean; ms: number; error?: string }>((resolve) => {
    const t = performance.now();
    const socket = connect({ host, port, servername: host, timeout: timeoutMs }, () => {
      socket.end();
      resolve({ ok: true, ms: performance.now() - t });
    });
    socket.on("timeout", () => {
      socket.destroy();
      resolve({ ok: false, ms: performance.now() - t, error: "Neodpovídá" });
    });
    socket.on("error", (e) => resolve({ ok: false, ms: performance.now() - t, error: e.message }));
  });
}

export function ago(date: Date) {
  const s = Math.max(0, (Date.now() - date.getTime()) / 1000);
  if (s < 60) return "před chvílí";
  if (s < 3600) return `před ${Math.round(s / 60)} min`;
  if (s < 86400) return `před ${Math.round(s / 3600)} h`;
  const d = Math.round(s / 86400);
  return d === 1 ? "včera" : `před ${d} dny`;
}

function duration(sec: number) {
  return sec < 60 ? `${Math.round(sec)} s` : `${Math.floor(sec / 60)} min ${Math.round(sec % 60)} s`;
}

// ---- Web

async function checkWeb(): Promise<Check> {
  const title = "Web nubrion.cz";
  try {
    const r = await timed(SITE);
    const ok = r.status === 200 && new TextDecoder().decode(r.body).includes("Nubrion");
    if (!ok) return { id: "web", title, health: "down", text: `HTTP ${r.status}`, ms: r.ms };
    return { id: "web", title, health: speed(r.ms), text: r.ms > SLOW_MS ? "Běží, pomalé" : "Běží", ms: r.ms };
  } catch {
    return { id: "web", title, health: "down", text: "Nedostupný" };
  }
}

async function checkOG(): Promise<Check> {
  const title = "Náhled odkazu (og:image)";
  try {
    const r = await timed(`${SITE}/opengraph-image`);
    return r.status === 200
      ? { id: "og", title, health: "ok", text: `Obrázek se načítá (${Math.round(r.body.byteLength / 1024)} kB)`, ms: r.ms }
      : { id: "og", title, health: "down", text: `HTTP ${r.status}`, ms: r.ms };
  } catch {
    return { id: "og", title, health: "down", text: "Nedostupné" };
  }
}

async function checkDeploy(): Promise<Check> {
  const title = "Poslední nasazení";
  try {
    const r = await timed(`https://api.github.com/repos/${GITHUB_REPO}/commits/main/status`, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "nubrion-stav" },
    });
    if (r.status !== 200) return { id: "deploy", title, health: "unknown", text: `GitHub neodpověděl (${r.status})` };
    const o = JSON.parse(new TextDecoder().decode(r.body)) as { state?: string; statuses?: { updated_at?: string }[] };
    const statuses = o.statuses ?? [];
    const times = statuses.map((s) => Date.parse(s.updated_at ?? "")).filter((n) => !Number.isNaN(n));
    const when = times.length ? ", " + ago(new Date(Math.max(...times))) : "";
    if (o.state === "success") return { id: "deploy", title, health: "ok", text: "Úspěšné" + when };
    if (o.state === "pending") return { id: "deploy", title, health: "warn", text: "Právě se nasazuje" + when };
    return statuses.length
      ? { id: "deploy", title, health: "down", text: "Selhalo" + when }
      : { id: "deploy", title, health: "unknown", text: "Bez informací" };
  } catch {
    return { id: "deploy", title, health: "unknown", text: "GitHub nedostupný" };
  }
}

// ---- n8n

type Exec = { id: string | number; mode?: string; status?: string; startedAt?: string; stoppedAt?: string };

async function checkN8n(withDetails: boolean): Promise<Check[]> {
  const base: Check = { id: "n8n", title: "n8n server", health: "down", text: "" };
  const detailTitles = {
    mail: "Mailová automatizace",
    calendar: "Zápis do kalendáře",
    errors: "Chyby za 24 h",
    off: "Vypnuté automatizace",
  } as const;
  const details = (health: Health, text: string): Check[] =>
    Object.entries(detailTitles).map(([id, title]) => ({ id, title, health, text }));

  try {
    const r = await timed(`${N8N}/healthz`);
    if (r.status !== 200) return [{ ...base, text: `HTTP ${r.status}`, ms: r.ms }, ...details("unknown", "n8n je nedostupné")];
    base.health = speed(r.ms);
    base.text = "Běží";
    base.ms = r.ms;
  } catch {
    return [
      { ...base, text: "Nedostupné – neběží počítač s n8n, nebo je vypnutý tunel" },
      ...details("unknown", "n8n je nedostupné"),
    ];
  }

  const key = process.env.N8N_API_KEY;
  if (!withDetails) return [base];
  if (!key) return [base, ...details("unknown", "Chybí n8n API klíč na Vercelu")];

  const api = async (path: string, query: Record<string, string> = {}) => {
    const qs = new URLSearchParams(query).toString();
    const res = await timed(`${N8N}/api/v1/${path}${qs ? "?" + qs : ""}`, {
      headers: { "X-N8N-API-KEY": key, Accept: "application/json" },
    }, 20_000);
    if (res.status === 401 || res.status === 403) throw new Error("Neplatný n8n API klíč");
    return JSON.parse(new TextDecoder().decode(res.body));
  };

  const out: Check[] = [base];
  try {
    const wfs: { id: string; name: string; active: boolean }[] = (await api("workflows", { limit: "100" })).data ?? [];

    const wronglyOn = wfs.filter((w) => SHOULD_BE_OFF.includes(w.name) && w.active);
    const offCheck: Check = {
      id: "off",
      title: detailTitles.off,
      health: wronglyOn.length ? "warn" : "ok",
      text: wronglyOn.length ? "Běží, i když nemá: " + wronglyOn.map((w) => w.name).join(", ") : "Outlook a chatbot jsou vypnuté",
    };

    const wf = wfs.find((w) => w.name === MAIL_WORKFLOW);
    if (!wf) {
      out.push({ id: "mail", title: detailTitles.mail, health: "down", text: "Workflow nenalezeno" });
      out.push({ id: "calendar", title: detailTitles.calendar, health: "unknown", text: "–" });
    } else {
      const ex: Exec[] = (await api("executions", { workflowId: wf.id, limit: "10" })).data ?? [];
      const last = ex.find((e) => e.mode === "trigger") ?? ex[0];
      if (!last) {
        out.push({ id: "mail", title: detailTitles.mail, health: wf.active ? "ok" : "down", text: wf.active ? "Zapnutá, zatím žádný běh" : "VYPNUTÁ" });
        out.push({ id: "calendar", title: detailTitles.calendar, health: "unknown", text: "Zatím žádný běh" });
      } else {
        const start = last.startedAt ? new Date(last.startedAt) : undefined;
        const stop = last.stoppedAt ? new Date(last.stoppedAt) : undefined;
        const took = start && stop ? (stop.getTime() - start.getTime()) / 1000 : undefined;
        let text = wf.active ? "Zapnutá" : "VYPNUTÁ";
        if (start) text += ` · poslední mail ${ago(start)}`;
        if (took !== undefined) text += ` · zpracování ${duration(took)}`;
        const failed = last.status === "error";
        const health: Health = !wf.active || failed ? "down" : (took ?? 0) > 300 ? "warn" : "ok";
        out.push({ id: "mail", title: detailTitles.mail, health, text: failed ? text + " · SKONČILA CHYBOU" : text, ms: took !== undefined ? took * 1000 : undefined });

        const full = await api(`executions/${last.id}`, { includeData: "true" });
        const node = full?.data?.resultData?.runData?.[CALENDAR_NODE]?.[0];
        const item = node?.data?.main?.[0]?.[0]?.json;
        if (!node) {
          out.push({ id: "calendar", title: detailTitles.calendar, health: "unknown", text: "Poslední mail nebyl schůzka – zatím nevím" });
        } else if (typeof item?.error === "string") {
          out.push({
            id: "calendar",
            title: detailTitles.calendar,
            health: "down",
            text: item.error.includes("reconnect") ? "Přihlášení ke Googlu vypršelo – v n8n dát Reconnect" : item.error,
          });
        } else {
          out.push({ id: "calendar", title: detailTitles.calendar, health: "ok", text: "Poslední schůzka se zapsala" });
        }
      }
    }

    const errs: Exec[] = (await api("executions", { status: "error", limit: "100" })).data ?? [];
    const dayAgo = Date.now() - 86_400_000;
    const recent = errs.filter((e) => Date.parse(e.startedAt ?? "") > dayAgo && e.mode !== "manual");
    out.push({
      id: "errors",
      title: detailTitles.errors,
      health: recent.length ? "warn" : "ok",
      text: recent.length ? `${recent.length}× chyba při automatickém běhu` : "Žádné",
    });
    out.push(offCheck);
    return out;
  } catch (e) {
    return [base, ...details("unknown", e instanceof Error ? e.message : "Chyba n8n API")];
  }
}

// ---- Services

async function checkImap(): Promise<Check> {
  const r = await tlsConnect(IMAP_HOST, 993);
  return { id: "imap", title: "Pošta Seznam (IMAP)", health: r.ok ? speed(r.ms) : "down", text: r.ok ? "Server odpovídá" : r.error ?? "Nedostupný", ms: r.ms };
}

async function checkNtfy(): Promise<Check> {
  const title = "Upozornění na mobil (ntfy)";
  try {
    const r = await timed("https://ntfy.sh/v1/health");
    return { id: "ntfy", title, health: r.status === 200 ? speed(r.ms) : "down", text: r.status === 200 ? "Běží" : `HTTP ${r.status}`, ms: r.ms };
  } catch {
    return { id: "ntfy", title, health: "down", text: "Nedostupné" };
  }
}

export async function runChecks(withDetails: boolean): Promise<Group[]> {
  const [web, og, deploy, n8n, imap, ntfy] = await Promise.all([
    checkWeb(),
    checkOG(),
    checkDeploy(),
    checkN8n(withDetails),
    checkImap(),
    checkNtfy(),
  ]);
  return [
    { title: "Web", checks: [web, og, deploy] },
    { title: "Automatizace", checks: n8n },
    { title: "Služby", checks: [imap, ntfy] },
  ];
}

export function overall(groups: Group[]): Health {
  const all = groups.flatMap((g) => g.checks.map((c) => c.health));
  if (all.includes("down")) return "down";
  if (all.includes("warn")) return "warn";
  return "ok";
}
