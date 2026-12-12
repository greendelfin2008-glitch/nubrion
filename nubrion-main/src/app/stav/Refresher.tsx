"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";

// Re-runs the server checks every minute and whenever the app comes back to the foreground.
export default function Refresher({ checkedAt }: { checkedAt: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  useEffect(() => {
    const refresh = () => start(() => router.refresh());
    const id = setInterval(refresh, 60_000);
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);

  const time = new Date(checkedAt).toLocaleTimeString("cs-CZ", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Prague",
  });

  return (
    <button
      type="button"
      onClick={() => start(() => router.refresh())}
      disabled={pending}
      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-4 py-3.5 text-sm text-muted active:bg-surface-2 disabled:opacity-60"
    >
      <span className={pending ? "animate-spin" : ""} aria-hidden>
        ↻
      </span>
      {pending ? "Kontroluji…" : `Zkontrolováno v ${time} · obnovit`}
    </button>
  );
}
