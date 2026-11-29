"use client";

import { useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { FABRIC_FAMILIES, fabricSwatchStyle } from "@/lib/constants";
import { saveCreation } from "@/app/atelier/actions";
import { Figure } from "./Figure";
import {
  BUILDS,
  BUTTONS,
  BUTTON_IDS,
  CUTS,
  CUT_IDS,
  LAPELS,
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
  stats,
  summarize,
  type AtelierFabric,
  type Config,
} from "./options";

const TABS = [
  ["perso", "Personnage"],
  ["coupe", "Coupe"],
  ["tissu", "Tissu"],
  ["revers", "Revers"],
  ["details", "Détails"],
] as const;
type Tab = (typeof TABS)[number][0];

const FAMILIES = [["tous", "Tous"], ...Object.entries(FABRIC_FAMILIES)];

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
  initial,
  creation,
}: {
  /** Tissus en ligne, jamais vide (la page gère l'état vide). */
  fabrics: AtelierFabric[];
  initial: Config;
  /** Création rouverte ; `title` vide si le titre suit encore la proposition par défaut. */
  creation: { id: string; title: string } | null;
}) {
  const [config, setConfig] = useState(initial);
  const [tab, setTab] = useState<Tab>("tissu");
  const [family, setFamily] = useState("tous");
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
  const shown = fabrics.filter((f) => family === "tous" || f.family === family);
  const summary = summarize(config, fabric);

  const tabValues: Record<Tab, string> = {
    perso: `${SEXES[config.sex]}, ${BUILDS[config.build].toLowerCase()}`,
    coupe: CUTS[config.cut].label,
    tissu: fabric.name,
    revers: LAPELS[config.lapel].label,
    details: BUTTONS[config.btn].label,
  };

  function shuffle() {
    setFamily("tous");
    set({
      fabricId: pick(fabrics).id,
      cut: pick(CUT_IDS),
      lapel: pick(LAPEL_IDS),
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
          config: { ...config, fabricId: fabric.id },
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
    <div className="flex flex-1 flex-col gap-4 p-4 lg:flex-row lg:gap-6 lg:p-6">
      <nav aria-label="Étapes de la création" className="flex min-w-0 flex-col gap-2 lg:w-60 lg:shrink-0">
        <p className="eyebrow py-1 text-silver lg:pb-2">Votre création</p>
        <div className="-m-1 flex gap-2 overflow-x-auto p-1 lg:flex-col lg:overflow-visible">
          {TABS.map(([id, label], i) => (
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

      <div className="flex min-w-0 flex-1 flex-col gap-4 md:flex-row lg:gap-6">
        <section
          aria-label="Aperçu"
          className="flex min-w-0 flex-col items-center gap-4 border border-line bg-ink p-4 md:flex-2 lg:p-6"
        >
          <Figure
            config={config}
            fabric={fabric}
            className="h-[38vh] min-h-60 w-auto max-w-full md:h-auto md:w-full md:max-w-80"
          />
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
          <section className="flex flex-1 flex-col gap-5 border border-line bg-ink p-4 lg:p-6">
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
                  <p className={groupLabel}>
                    {fabrics.length > 1 ? `${fabrics.length} tissus disponibles` : "1 tissu disponible"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {FAMILIES.map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={family === id}
                      onClick={() => setFamily(id)}
                      className={opt(family === id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {shown.length > 0 ? (
                  <div className="grid grid-cols-5 gap-2.5 sm:grid-cols-6">
                    {shown.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        aria-label={f.name}
                        title={f.name}
                        aria-pressed={fabric.id === f.id}
                        onClick={() => set({ fabricId: f.id })}
                        className={`aspect-square min-h-11 ${ring(fabric.id === f.id, "shadow-[0_0_0_2px_var(--color-line)]")}`}
                        style={fabricSwatchStyle(f.color, f.pattern)}
                      />
                    ))}
                  </div>
                ) : (
                  <p className={groupLabel}>Aucun tissu dans cette famille pour le moment.</p>
                )}
                <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-line pt-4">
                  <div>
                    <p className="text-xl font-medium">{fabric.name}</p>
                    <p className={groupLabel}>Gamme {fabric.gamme}</p>
                  </div>
                  <p className="self-center text-[15px] text-gold">Le prix du costume dépend de ce tissu</p>
                </div>
              </>
            )}

            {tab === "revers" && (
              <>
                <h2 className="text-3xl lg:text-[34px]">Le revers</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {LAPEL_IDS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={config.lapel === id}
                      onClick={() => set({ lapel: id })}
                      className={card(config.lapel === id)}
                    >
                      <span className="text-lg font-medium">{LAPELS[id].label}</span>
                      <span className="text-sm opacity-85">{LAPELS[id].desc}</span>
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
