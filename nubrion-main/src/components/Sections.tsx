import FeatureToggle from "./FeatureToggle";
import ServicesList from "./ServicesList";
import Statement from "./motion/Statement";
import { Chat, Pen, Rocket } from "./icons";
import { CONTACT_MAILTO, EMAIL, mailto } from "@/lib/contact";

const wrap = "mx-auto w-full max-w-[1200px] px-4 sm:px-8 2xl:max-w-[1440px]";

/* ---------------- Co děláme ---------------- */
export function Intro() {
  return (
    <section id="co-delame" className="py-14 lg:py-20">
      <div className={wrap}>
        <div data-reveal className="max-w-[720px]">
          <span className="eyebrow">Co děláme</span>
          <h2 className="mb-5 mt-4 text-h2">AI nasazená tam, kde má reálný dopad</h2>
          <p className="max-w-[36em] text-lead text-muted">
            Pomáháme s administrativou, time managementem, fakturami a firemní inteligencí. Začínáme od vašich procesů, ne od technologie. Nejdřív najdeme místa, kde se ztrácí nejvíc času, a teprve pak vybereme nástroj.
          </p>
        </div>
        <FeatureToggle />
      </div>
    </section>
  );
}

/* ---------------- Oblasti ---------------- */
export function Services() {
  return (
    <section id="oblasti" className="pb-14 pt-10 lg:pb-20">
      <div className={wrap}>
        <span data-reveal className="eyebrow">Čtyři oblasti</span>
        <Statement
          text="Pracujeme ve čtyřech oblastech. V každé hledáme"
          accent="nejkratší cestu k měřitelnému výsledku."
        />
        <ServicesList />
      </div>
    </section>
  );
}

/* ---------------- Jak to probíhá ---------------- */
const steps = [
  { Icon: Chat, title: "Krátká konzultace", text: "Probereme, jak vám dnes funguje práce s daty, e-maily a schůzkami, a kde se ztrácí nejvíc času." },
  { Icon: Pen, title: "Návrh řešení", text: "Dostanete konkrétní návrh: co nasadit, kde to poběží (lokálně, nebo v cloudu) a co to přinese." },
  { Icon: Rocket, title: "Nasazení a provoz", text: "Řešení zprovozníme, ukážeme vám, jak s ním pracovat, a postaráme se o to, aby dál běželo." },
];

export function Steps() {
  return (
    <section id="prubeh" className="pb-14 pt-10 lg:pb-20">
      <div className={wrap}>
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_220px]">
          <div>
            <span data-reveal className="eyebrow">Jak to probíhá</span>
            <Statement text="Od krátké konzultace přes konkrétní návrh až" accent="k řešení, které ve vaší firmě dál běží." />
          </div>
          <div data-orb="sphere" aria-hidden="true" className="mx-auto aspect-square w-[160px] lg:w-full" />
        </div>

        <ol className="relative mt-16 grid gap-10 md:grid-cols-3 md:gap-6">
          {/* the path the three steps sit on */}
          <span aria-hidden="true" className="absolute left-0 right-0 top-6 hidden h-px bg-[linear-gradient(90deg,var(--color-gold),rgb(217_164_65/.15))] md:block" />
          {steps.map(({ Icon, title, text }, i) => (
            <li key={title} data-reveal className="relative">
              <div data-pop className="relative mb-7 grid h-12 w-12 place-items-center rounded-xl border border-gold-line bg-ink text-gold">
                <Icon className="h-[22px] w-[22px]" />
              </div>
              <small className="text-sm font-semibold text-gold">Krok {i + 1}</small>
              <h3 className="mb-3 mt-1.5 text-h4 font-semibold">{title}</h3>
              <p className="max-w-[34ch] text-body text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------------- Časté otázky ---------------- */
const faqs = [
  {
    q: "Kolik to stojí?",
    a: "Cenu stanovujeme individuálně podle rozsahu a složitosti řešení. Po úvodní konzultaci dostanete konkrétní návrh i s cenou, abyste věděli, do čeho jdete.",
  },
  {
    q: "Kde budou naše data?",
    a: "Tam, kde je chcete mít. Citlivá data mohou zůstat na serveru ve vaší firmě, jinde dává smysl cloud. Máme také vlastní zabezpečený server, který můžeme pro vaše řešení využít. Variantu vybíráme podle citlivosti dat, výkonu a rozpočtu.",
  },
  {
    q: "Potřebujeme vlastní IT tým?",
    a: "Ne. Řešení zprovozníme, ukážeme vašim lidem, jak s ním pracovat, a postaráme se o to, aby dál běželo.",
  },
  {
    q: "S jakými nástroji umíte AI propojit?",
    a: [
      "E-mail a kalendář: Outlook, Gmail, Microsoft 365, Google Workspace.",
      "Komunikace: Microsoft Teams, Slack, WhatsApp Business.",
      "Dokumenty: SharePoint, OneDrive, Google Disk, firemní síťové disky, PDF a skeny.",
      "Tabulky a data: Excel, Google Tabulky, CSV, SQL databáze.",
      "Účetnictví a ERP: Pohoda, Money, ABRA, Helios, Fakturoid, iDoklad.",
      "CRM a obchod: Raynet, HubSpot, Pipedrive, Shoptet.",
      "A další systémy, které mají API nebo umí export. U některých záleží na verzi nebo tarifu. Na konzultaci projdeme, co používáte vy.",
    ].join("\n"),
  },
  {
    q: "Jak začít?",
    a: "Domluvte si krátkou konzultaci. Projdeme, kde vám dnes utíká nejvíc času, a řekneme vám, jestli a kde má AI smysl.",
  },
];

export function Faq() {
  return (
    <section id="otazky" className="pb-14 pt-10 lg:pb-20">
      <div className={`${wrap} grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16`}>
        <div data-reveal>
          <span className="eyebrow">Časté otázky</span>
          <h2 className="mb-5 mt-4 text-h2">Na co se nás ptáte</h2>
          <p className="max-w-[30em] text-lead text-muted">
            Nenašli jste odpověď? Napište na{" "}
            <a href={mailto("Dotaz z webu")} className="text-text underline decoration-gold-line underline-offset-4 hover:text-gold">
              info@nubrion.cz
            </a>
            .
          </p>
        </div>
        <div data-reveal className="border-b border-white/10">
          {faqs.map(({ q, a }) => (
            <details key={q} className="group border-t border-white/10">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-6 py-5 font-head text-h4 font-semibold transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-gold [&::-webkit-details-marker]:hidden">
                {q}
                <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4 shrink-0 text-gold transition-transform duration-300 group-open:rotate-45" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M8 2v12M2 8h12" />
                </svg>
              </summary>
              <p className="max-w-[60ch] whitespace-pre-line pb-6 text-body text-muted">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- CTA ---------------- */
export function Cta() {
  return (
    <section id="kontakt" className="pb-16">
      <div className={wrap}>
        <div
          data-reveal
          className="cta-card relative grid items-center gap-10 overflow-hidden rounded-[28px] border border-gold-line px-5 py-14 sm:px-12 sm:py-20 md:grid-cols-[1.25fr_1fr] lg:px-16"
        >
          <div className="relative">
            <h2 className="max-w-[16ch] text-[clamp(2.25rem,1.4rem+2.6vw,4rem)] font-semibold leading-[1.02] tracking-[-0.04em]">
              Zjistěte, kde vám AI ušetří nejvíc času.
            </h2>
            <p className="mb-10 mt-6 max-w-[30em] text-lead text-muted">
              Napište nám, co vás zdržuje. Projdeme vaše procesy a ukážeme, kde má nasazení AI smysl a kde zatím ne.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href={CONTACT_MAILTO} data-magnetic className="btn btn-gold btn-lg cta-glow grow sm:grow-0">
                Kontaktujte nás
              </a>
              <a href={mailto()} data-magnetic className="btn btn-ghost btn-lg grow sm:grow-0">
                {EMAIL}
              </a>
            </div>
            <div className="mt-8 flex items-center gap-3 text-sm text-muted">
              <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold-line bg-gold-soft font-head text-lg font-semibold text-gold">
                L
              </span>
              <p>
                <span className="block font-semibold text-text">Lukáš z Nubrionu</span>
                Na e-maily odpovídá osobně.
              </p>
            </div>
          </div>
          {/* particle envelope */}
          <div data-orb="mail" aria-hidden="true" className="order-first mx-auto -mb-4 aspect-square w-[150px] sm:w-[220px] md:order-none md:mb-0 md:w-full md:max-w-[360px]" />
        </div>
      </div>
    </section>
  );
}

/* ---------------- Footer ---------------- */
const footCols = [
  { h: "Navigace", links: [["#co-delame", "Co děláme"], ["#oblasti", "Oblasti"], ["#prubeh", "Jak to probíhá"], ["#otazky", "Časté otázky"]] },
  { h: "Oblasti", links: [["#oblasti", "Administrativa"], ["#oblasti", "Time management"], ["#oblasti", "Faktury"], ["#oblasti", "Firemní inteligence"]] },
  { h: "Kontakt", links: [["mailto:info@nubrion.cz", "info@nubrion.cz"], [mailto(), "Napište nám"]] },
];

export function Footer() {
  return (
    <footer className="relative border-t border-line bg-ink-deep pb-8 pt-16">
      <div className={wrap}>
        <div className="grid grid-cols-2 gap-8 pb-12 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <a href="#top" className="flex items-center gap-4 font-head text-h4 font-semibold">
              {/* particle version of the mark */}
              <span data-orb="logo" aria-hidden="true" className="block h-[84px] w-[84px]" />
              Nubrion
            </a>
            <p className="mt-4 max-w-[300px] text-sm text-muted">
              AI, která ve firmě opravdu běží. Administrativa, time management, faktury a firemní inteligence.
            </p>
          </div>
          {footCols.map((c) => (
            <div key={c.h} className="flex flex-col text-sm text-muted">
              <h4 className="mb-1 font-body text-sm font-semibold tracking-normal text-text">{c.h}</h4>
              {c.links.map(([href, label]) => (
                <a key={label} href={href} className="py-3 transition-colors hover:text-gold xl:py-1.5">
                  {label}
                </a>
              ))}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-sm text-muted">
          <span>© 2026 Nubrion. Všechna práva vyhrazena.</span>
          <a href="#top" className="-my-3 inline-flex min-h-11 items-center hover:text-gold">Nahoru</a>
        </div>
      </div>
    </footer>
  );
}
