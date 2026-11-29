import Link from "next/link";
import type { Tone } from "./util";

const TONES: Record<Tone, string> = {
  wait: "bg-mist text-ink",
  work: "bg-navy text-white",
  fit: "bg-gold text-ink",
  done: "bg-ink text-white",
};

/** Pastille de statut : le libellé porte toujours l'information, la couleur ne fait que l'appuyer. */
export function Pill({ tone, children }: { tone: Tone | undefined; children: React.ReactNode }) {
  return (
    <span className={`inline-block px-2.5 py-1 text-sm whitespace-nowrap ${TONES[tone ?? "wait"]}`}>{children}</span>
  );
}

export function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-[32px] leading-tight">{title}</h1>
        {subtitle ? <p className="text-slate">{subtitle}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap gap-3">{children}</div> : null}
    </div>
  );
}

export function Card({
  title,
  aside,
  children,
  className = "",
}: {
  title?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`flex min-w-0 flex-col gap-4 border border-rule bg-white p-5 sm:p-6 ${className}`}>
      {title ? (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 className="text-[22px]">{title}</h2>
          {aside}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="border-t border-rule pt-4 text-slate">{children}</p>;
}

/** Lien discret d'en-tête de carte, avec une cible de 44 px. */
export function CardLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="link inline-flex min-h-11 items-center text-[15px]">
      {children}
    </Link>
  );
}

export function Tabs({ tabs, current }: { tabs: { href: string; label: string; key: string }[]; current: string }) {
  return (
    <nav aria-label="Filtrer la liste" className="flex flex-wrap gap-2">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === current ? "page" : undefined}
          className={`inline-flex min-h-11 items-center border px-4 ${
            t.key === current ? "border-ink bg-ink text-white" : "border-field bg-white hover:border-ink"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

/** Pastille de couleur d'un tissu, décorative : le nom du tissu est toujours écrit à côté. */
export function Chip({ style }: { style: React.CSSProperties }) {
  return (
    <span aria-hidden="true" className="mr-2 inline-block size-3.5 border border-field align-[-2px]" style={style} />
  );
}

export const TH = "eyebrow px-3 py-2.5 text-slate first:pl-0 last:pr-0";
export const TD = "px-3 py-3.5 first:pl-0 last:pr-0";
export const SMALL_BTN = "btn min-h-11 px-4";
