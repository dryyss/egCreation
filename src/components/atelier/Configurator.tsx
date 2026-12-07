"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { FABRIC_PATTERNS, fabricSwatchStyle, fabricThumb } from "@/lib/constants";
import { saveCreation } from "@/app/atelier/actions";
import { Figure } from "./Figure";
import {
  BUILDS,
  BUTTONS,
  BUTTON_IDS,
  CUTS,
  CUT_IDS,
  LAPEL_IDS,
  LININGS,
  NECKS,
  NECK_IDS,
  SEXES,
  SEX_IDS,
  SKINS,
  TITLE_MAX,
  cleanInitials,
  defaultTitle,
  isCompatible,
  resolveLapel,
  resolveVest,
  stats,
  summarize,
  widthLabel,
  type AtelierFabric,
  type AtelierStyle,
  type Config,
} from "./options";

const TABS = [
  ["perso", "Personnage"],
  ["coupe", "Coupe"],
  ["tissu", "Tissu"],
  ["revers", "Revers"],
  ["gilet", "Gilet"],
  ["details", "Détails"],
] as const;
type Tab = (typeof TABS)[number][0];

const patternLabel = (pattern: string) => (FABRIC_PATTERNS as Record<string, string>)[pattern] ?? pattern;
/** Valeurs distinctes d'une liste, dans leur ordre d'apparition. */
const distinct = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => Boolean(v)))];
/** Forme de base d'un revers de la collection, pour le dessin et pour les créations relues plus tard. */
const lapelShape = (style: AtelierStyle): Config["lapel"] =>
  (LAPEL_IDS as readonly string[]).includes(style.shape) ? (style.shape as Config["lapel"]) : "crante";

const on = "border-gold bg-gold text-ink";
const off = "border-edge text-white hover:border-white";
const opt = (active: boolean) => `min-h-11 cursor-pointer border px-[18px] text-base ${active ? on : off}`;
const card = (active: boolean) =>
  `flex min-h-[84px] cursor-pointer flex-col gap-1.5 border px-4 py-3.5 text-left ${active ? on : off}`;
// La sélection est un anneau en box-shadow : l'outline reste libre pour le focus clavier.
const ring = (active: boolean, idle: string) =>
  `cursor-pointer border-2 border-night ${active ? "shadow-[0_0_0_2px_var(--color-gold)]" : idle}`;
const dot = (active: boolean) => `size-11 rounded-full ${ring(active, "shadow-[0_0_0_2px_var(--color-edge)]")}`;
const groupLabel = "text-[15px] text-silver";

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

export function Configurator({
  fabrics,
  lapels,
  vests,
  initial,
  creation,
}: {
  /** Tissus en ligne, jamais vide (la page gère l'état vide). */
  fabrics: AtelierFabric[];
  /** Revers et gilets en ligne de la collection. Sans gilet en ligne, l'onglet Gilet disparaît. */
  lapels: AtelierStyle[];
  vests: AtelierStyle[];
  initial: Config;
  /** Création rouverte ; `title` vide si le titre suit encore la proposition par défaut. */
  creation: { id: string; title: string } | null;
}) {
  const [config, setConfig] = useState(initial);
  const [tab, setTab] = useState<Tab>("tissu");
  const [book, setBook] = useState("tous");
  const [color, setColor] = useState("");
  const [pattern, setPattern] = useState("");
  const [gamme, setGamme] = useState("");
  const [title, setTitle] = useState(creation?.title ?? "");
  const [creationId, setCreationId] = useState(creation?.id ?? null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [pending, startTransition] = useTransition();

  // Photographie de ce qui a été enregistré, pour signaler les modifications en attente.
  const snapshot = JSON.stringify([config, title]);
  const [savedSnapshot, setSavedSnapshot] = useState(creation ? snapshot : null);

  const fabric = fabrics.find((f) => f.id === config.fabricId) ?? fabrics[0];
  const set = (patch: Partial<Config>) => setConfig((c) => ({ ...c, ...patch }));
  // Les filtres proposent ce qui existe dans le livre choisi, et se combinent.
  const books = distinct(fabrics.map((f) => f.book));
  const inBook = fabrics.filter((f) => book === "tous" || f.book === book);
  const colors = distinct(inBook.map((f) => f.colorName));
  const patterns = distinct(inBook.map((f) => f.pattern));
  const gammes = distinct(inBook.map((f) => f.gamme));
  const shown = inBook.filter(
    (f) => (!color || f.colorName === color) && (!pattern || f.pattern === pattern) && (!gamme || f.gamme === gamme),
  );
  const filtered = shown.length !== fabrics.length;
  function resetFilters() {
    setBook("tous");
    setColor("");
    setPattern("");
    setGamme("");
  }

  const lapel = resolveLapel(config, lapels);
  const vest = resolveVest(config, vests);
  const summary = summarize(config, fabric, { lapel, vest });
  const tabs = TABS.filter(([id]) => id !== "gilet" || vests.length > 0);

  const tabValues: Record<Tab, string> = {
    perso: `${SEXES[config.sex]}, ${BUILDS[config.build].toLowerCase()}`,
    coupe: CUTS[config.cut].label,
    tissu: fabric.name,
    revers: lapel?.name ?? "",
    gilet: vest?.name ?? "Sans gilet",
    details: BUTTONS[config.btn].label,
  };

  function shuffle() {
    resetFilters();
    const cut = pick(CUT_IDS);
    const randomLapel = pick(lapels.filter((s) => isCompatible(s, cut)));
    set({
      fabricId: pick(fabrics).id,
      cut,
      lapelStyle: randomLapel?.id,
      lapel: randomLapel ? lapelShape(randomLapel) : pick(LAPEL_IDS),
      btn: pick(BUTTON_IDS),
      lining: Math.floor(Math.random() * LININGS.length),
      neck: pick(NECK_IDS),
    });
  }

  function save(send: boolean) {
    setError(null);
    setSending(send);
    startTransition(async () => {
      try {
        const result = await saveCreation({
          id: creationId ?? undefined,
          title,
          // Ce qui est enregistré est ce qui est affiché : revers et gilet réellement retenus pour cette coupe.
          config: {
            ...config,
            fabricId: fabric.id,
            lapelStyle: lapel?.id,
            lapel: lapel ? lapelShape(lapel) : config.lapel,
            vest: vest?.id ?? null,
          },
          send,
        });
        if (!result.ok) return setError(result.error);
        setCreationId(result.id);
        setSavedSnapshot(snapshot);
        // Un rechargement de la page rouvre la création enregistrée.
        window.history.replaceState(null, "", `/atelier?creation=${result.id}`);
      } catch (e) {
        unstable_rethrow(e); // laisse passer la redirection vers la prise de rendez-vous
        setError("L'enregistrement n'a pas abouti. Vérifiez votre connexion puis réessayez.");
      }
    });
  }

  const status = pending
    ? sending
      ? "Envoi au tailleur en cours…"
      : "Enregistrement en cours…"
    : savedSnapshot === snapshot
      ? "Création enregistrée"
      : creationId
        ? "Modifications non enregistrées"
        : "";

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col gap-4 p-4 lg:flex-row lg:items-start lg:gap-6 lg:p-6">
      <nav aria-label="Étapes de la création" className="flex min-w-0 flex-col gap-2 lg:sticky lg:top-6 lg:w-60 lg:shrink-0">
        <p className="eyebrow py-1 text-silver lg:pb-2">Votre création</p>
        <div className="-m-1 flex gap-2 overflow-x-auto p-1 lg:flex-col lg:overflow-visible">
          {tabs.map(([id, label], i) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              className={`flex min-h-16 w-44 shrink-0 cursor-pointer items-center gap-3.5 border px-3.5 py-2.5 lg:w-auto ${
                tab === id ? on : "border-line bg-ink text-white hover:border-edge"
              }`}
            >
              <span className="text-[13px] opacity-80">0{i + 1}</span>
              <span className="flex min-w-0 flex-col gap-0.5 text-left">
                <span className="text-[17px] font-medium">{label}</span>
                <span className="truncate text-sm opacity-85 lg:whitespace-normal">{tabValues[id]}</span>
              </span>
            </button>
          ))}
        </div>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col gap-4 md:flex-row md:items-start lg:gap-6">
        <section
          aria-label="Aperçu"
          className="flex min-w-0 flex-col items-center gap-5 border border-line bg-[radial-gradient(ellipse_at_50%_30%,#3b352b_0%,#1d1a16_52%,#131210_100%)] p-4 md:sticky md:top-6 md:flex-2 lg:p-6"
        >
          <Figure
            config={config}
            fabric={fabric}
            lapel={lapel}
            vest={vest}
            className="h-[42vh] min-h-64 w-auto max-w-full drop-shadow-[0_18px_30px_rgba(0,0,0,0.5)] md:h-[min(62vh,600px)]"
          />
          <div className="flex flex-col items-center gap-1 text-center">
            <p className="font-serif text-2xl leading-tight">{fabric.name}</p>
            <p className={groupLabel}>
              {[CUTS[config.cut].label, lapel ? `revers ${lapel.name.toLowerCase()}` : null, vest ? "trois-pièces" : null]
                .filter(Boolean)
                .join(", ")}
            </p>
          </div>
          <div className="grid w-full grid-cols-3 gap-3 lg:gap-6">
            {stats(config, fabric).map((s) => (
              <div key={s.label} className="flex flex-col gap-1.5">
                <div className="flex flex-wrap justify-between gap-x-1 text-[13px] text-silver sm:text-sm">
                  <span>{s.label}</span>
                  <span>{s.value} / 5</span>
                </div>
                <div className="h-1.5 bg-line">
                  <div className="h-1.5 bg-gold" style={{ width: `${s.value * 20}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="flex min-w-0 flex-col gap-4 md:flex-3 lg:gap-5">
          <section className="flex flex-col gap-5 border border-line bg-ink p-4 lg:p-6">
            {tab === "perso" && (
              <>
                <h2 className="text-3xl lg:text-[34px]">Votre personnage</h2>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>Silhouette</p>
                  <div className="flex flex-wrap gap-2">
                    {SEX_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={config.sex === id}
                        onClick={() => set({ sex: id })}
                        className={opt(config.sex === id)}
                      >
                        {SEXES[id]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>Carrure</p>
                  <div className="flex flex-wrap gap-2">
                    {BUILDS.map((label, i) => (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={config.build === i}
                        onClick={() => set({ build: i })}
                        className={opt(config.build === i)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>Carnation</p>
                  <div className="flex flex-wrap gap-2.5">
                    {SKINS.map((s, i) => (
                      <button
                        key={s.label}
                        type="button"
                        aria-label={s.label}
                        title={s.label}
                        aria-pressed={config.skin === i}
                        onClick={() => set({ skin: i })}
                        className={dot(config.skin === i)}
                        style={{ backgroundColor: s.color }}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-[15px] leading-relaxed text-silver">
                  Ce personnage sert à visualiser. Vos vraies mesures sont prises par le tailleur, en 17 points.
                </p>
              </>
            )}

            {tab === "coupe" && (
              <>
                <h2 className="text-3xl lg:text-[34px]">La coupe</h2>
                <div className="grid grid-cols-2 gap-3">
                  {CUT_IDS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={config.cut === id}
                      onClick={() => set({ cut: id })}
                      className={card(config.cut === id)}
                    >
                      <span className="text-lg font-medium">{CUTS[id].label}</span>
                      <span className="text-sm opacity-85">{CUTS[id].desc}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {tab === "tissu" && (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h2 className="text-3xl lg:text-[34px]">Le tissu</h2>
                  <p className={groupLabel} role="status">
                    {shown.length > 1 ? `${shown.length} tissus` : shown.length === 1 ? "1 tissu" : "Aucun tissu"}
                    {filtered ? ` sur ${fabrics.length}` : ""}
                  </p>
                </div>
                {books.length > 1 && (
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Choisir un livre de tissus">
                    {["tous", ...books].map((id) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={book === id}
                        onClick={() => setBook(id)}
                        className={opt(book === id)}
                      >
                        {id === "tous" ? "Tous les livres" : id}
                      </button>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(
                    [
                      ["Couleur", "Toutes les couleurs", color, setColor, colors.map((c) => [c, c])],
                      ["Motif", "Tous les motifs", pattern, setPattern, patterns.map((p) => [p, patternLabel(p)])],
                      ["Gamme", "Toutes les gammes", gamme, setGamme, gammes.map((g) => [g, g])],
                    ] as const
                  ).map(([label, all, value, setValue, options]) => (
                    <select
                      key={label}
                      aria-label={label}
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      disabled={options.length < 2 && !value}
                      className="h-11 border border-edge bg-night px-3 text-base text-white disabled:opacity-50"
                    >
                      <option value="">{all}</option>
                      {options.map(([id, text]) => (
                        <option key={id} value={id}>
                          {text}
                        </option>
                      ))}
                    </select>
                  ))}
                </div>
                {shown.length > 0 ? (
                  // Le défilement est porté par l'enveloppe : dans la grille elle-même, les rangées s'écraseraient.
                  <div className="max-h-[320px] overflow-y-auto p-1 [scrollbar-color:var(--color-edge)_transparent] [scrollbar-width:thin]">
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-2.5">
                    {shown.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        aria-label={f.name}
                        title={f.name}
                        aria-pressed={fabric.id === f.id}
                        onClick={() => set({ fabricId: f.id })}
                        className={`relative aspect-square min-h-11 overflow-hidden ${ring(fabric.id === f.id, "shadow-[0_0_0_2px_var(--color-line)]")}`}
                        style={f.image ? { backgroundColor: f.color } : fabricSwatchStyle(f.color, f.pattern)}
                      >
                        {f.image && (
                          <Image src={fabricThumb(f.image)} alt="" fill sizes="80px" loading="lazy" unoptimized className="object-cover" />
                        )}
                      </button>
                    ))}
                  </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-start gap-3">
                    <p className={groupLabel}>Aucun tissu ne correspond à ces critères.</p>
                    <button type="button" onClick={resetFilters} className={opt(false)}>
                      Voir tous les tissus
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-4 border-t border-line pt-4">
                  <div
                    className="relative size-24 shrink-0 overflow-hidden border border-gold"
                    style={fabric.image ? { backgroundColor: fabric.color } : fabricSwatchStyle(fabric.color, fabric.pattern)}
                  >
                    {fabric.image && <Image src={fabric.image} alt="" fill sizes="96px" className="object-cover" />}
                  </div>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="font-serif text-2xl leading-tight">{fabric.name}</p>
                    <p className={groupLabel}>
                      {[fabric.book, `gamme ${fabric.gamme}`, patternLabel(fabric.pattern).toLowerCase()].filter(Boolean).join(", ")}
                    </p>
                    <p className="text-[15px] text-gold">Le prix du costume dépend de ce tissu</p>
                  </div>
                </div>
              </>
            )}

            {tab === "revers" && (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h2 className="text-3xl lg:text-[34px]">Le revers</h2>
                  <p className={groupLabel}>Pour la coupe {CUTS[config.cut].short.toLowerCase()}</p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {lapels
                    .filter((s) => isCompatible(s, config.cut))
                    .map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={lapel?.id === s.id}
                        onClick={() => set({ lapelStyle: s.id, lapel: lapelShape(s) })}
                        className={card(lapel?.id === s.id)}
                      >
                        <span className="text-lg font-medium">{s.name}</span>
                        <span className="text-sm opacity-85">
                          {[s.description, widthLabel(s.widthCm)].filter(Boolean).join(", ")}
                        </span>
                      </button>
                    ))}
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>Finition du revers</p>
                  <div className="flex flex-wrap gap-2">
                    {[false, true].map((satin) => (
                      <button
                        key={String(satin)}
                        type="button"
                        aria-pressed={config.satin === satin}
                        onClick={() => set({ satin })}
                        className={opt(config.satin === satin)}
                      >
                        {satin ? "Satin noir" : "Même tissu"}
                      </button>
                    ))}
                  </div>
                  {config.cut === "smoking" && !config.satin && (
                    <p className={groupLabel}>Le smoking se porte toujours avec un revers satin.</p>
                  )}
                </div>
              </>
            )}

            {tab === "gilet" && (
              <>
                <h2 className="text-3xl lg:text-[34px]">Le gilet</h2>
                <p className={groupLabel}>
                  Avec un gilet, le costume devient un trois-pièces. Il est taillé dans le même tissu que la veste.
                </p>
                {vests.some((s) => isCompatible(s, config.cut)) ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button type="button" aria-pressed={!vest} onClick={() => set({ vest: null })} className={card(!vest)}>
                      <span className="text-lg font-medium">Sans gilet</span>
                      <span className="text-sm opacity-85">Costume deux pièces</span>
                    </button>
                    {vests
                      .filter((s) => isCompatible(s, config.cut))
                      .map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          aria-pressed={vest?.id === s.id}
                          onClick={() => set({ vest: s.id })}
                          className={card(vest?.id === s.id)}
                        >
                          <span className="text-lg font-medium">{s.name}</span>
                          <span className="text-sm opacity-85">{s.description}</span>
                        </button>
                      ))}
                  </div>
                ) : (
                  <p className={groupLabel}>Le {CUTS[config.cut].short.toLowerCase()} se porte sans gilet.</p>
                )}
              </>
            )}

            {tab === "details" && (
              <>
                <h2 className="text-3xl lg:text-[34px]">Les détails</h2>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>Boutons</p>
                  <div className="flex flex-wrap gap-2">
                    {BUTTON_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={config.btn === id}
                        onClick={() => set({ btn: id })}
                        className={opt(config.btn === id)}
                      >
                        {BUTTONS[id].label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>
                    Doublure, pochette et cravate :{" "}
                    <span className="text-white">{LININGS[config.lining].label.toLowerCase()}</span>
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {LININGS.map((l, i) => (
                      <button
                        key={l.label}
                        type="button"
                        aria-label={`Doublure ${l.label.toLowerCase()}`}
                        title={l.label}
                        aria-pressed={config.lining === i}
                        onClick={() => set({ lining: i })}
                        className={dot(config.lining === i)}
                        style={{ backgroundColor: l.color }}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>Au col</p>
                  <div className="flex flex-wrap gap-2">
                    {NECK_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={config.neck === id}
                        onClick={() => set({ neck: id })}
                        className={opt(config.neck === id)}
                      >
                        {NECKS[id]}
                      </button>
                    ))}
                  </div>
                </div>
                <label className={`flex max-w-55 flex-col gap-2 ${groupLabel}`}>
                  Initiales brodées à l&apos;intérieur
                  <input
                    type="text"
                    maxLength={3}
                    autoComplete="off"
                    value={config.initials}
                    onChange={(e) => set({ initials: cleanInitials(e.target.value) })}
                    className="h-12 border border-edge bg-night px-3 text-lg uppercase tracking-[0.2em] text-white"
                  />
                </label>
              </>
            )}
          </section>

          <section aria-label="Votre costume" className="flex flex-col gap-4 border border-gold bg-ink p-4 lg:px-6 lg:py-5">
            <div>
              <p className="eyebrow pb-1 text-gold">Votre costume</p>
              <p className="text-[17px] leading-normal">{summary}</p>
            </div>
            <label className={`flex max-w-md flex-col gap-2 ${groupLabel}`}>
              Nom de cette création
              <input
                type="text"
                maxLength={TITLE_MAX}
                autoComplete="off"
                value={title}
                placeholder={defaultTitle(config, fabric)}
                onChange={(e) => setTitle(e.target.value)}
                className="h-12 border border-edge bg-night px-3 text-base text-white placeholder:text-silver"
              />
            </label>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={shuffle} className="btn btn-ghost">
                Surprenez-moi
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => save(false)}
                className="btn btn-ghost"
              >
                Enregistrer
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => save(true)}
                aria-describedby="envoi-aide"
                className="btn btn-gold"
              >
                Envoyer au tailleur
              </button>
            </div>
            <p id="envoi-aide" className={groupLabel}>
              L&apos;envoi au tailleur enregistre votre création, puis vous réservez l&apos;essayage.
            </p>
            <p role="status" className={`min-h-6 text-[15px] ${error ? "text-white" : "text-gold"}`}>
              {error ?? status}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
