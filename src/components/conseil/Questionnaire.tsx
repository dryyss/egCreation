"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { fabricSwatchStyle } from "@/lib/constants";
import { BUTTONS, CUTS, LAPELS, LININGS, NECKS, QUESTION_COUNT, THEMES, recommend, type Answers, type FabricLite } from "@/lib/conseil";
import { PROFIL_KEY } from "@/components/site/BookingForm";

const GAUGES = [
  ["formal", "Formalité"],
  ["light", "Légèreté"],
  ["bold", "Audace"],
] as const;

/** Les 20 questions à la suite, avec leur thème et leur rang dans le thème. */
const QUESTIONS = THEMES.flatMap((theme, themeIndex) =>
  theme.questions.map((question, number) => ({ theme, themeIndex, question, number })),
);

const THEME_IMAGES: Record<string, string> = {
  occasion: "/ambiance/11-noeud-papillon-ivoire.webp",
  activite: "/ambiance/15-laine-marine-rayee.webp",
  style: "/ambiance/10-revers-marine.webp",
  silhouette: "/ambiance/06-trace-a-la-craie.webp",
  finitions: "/ambiance/18-boutons-en-corne.webp",
};

export function Questionnaire({ fabrics }: { fabrics: FabricLite[] }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const top = useRef<HTMLDivElement>(null);
  const advance = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointer = useRef(false);
  const done = step >= QUESTIONS.length;
  const proposal = useMemo(() => (done ? recommend(answers, fabrics) : null), [done, answers, fabrics]);

  // Le compte rendu est déposé pour le formulaire de rendez-vous, qui le joint à la demande.
  useEffect(() => {
    if (proposal) sessionStorage.setItem(PROFIL_KEY, proposal.note);
  }, [proposal]);

  const go = (next: number) => {
    if (advance.current) clearTimeout(advance.current);
    setStep(next);
    // Sur téléphone, on remonte au début de la question ; le focus suit pour les lecteurs d'écran.
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: "start" });
    top.current?.focus({ preventScroll: true });
  };

  if (proposal) {
    return (
      <div ref={top} tabIndex={-1} className="flex flex-col gap-14 outline-none">
        <div className="flex max-w-[720px] flex-col gap-4">
          <p className="eyebrow text-gold">Votre proposition</p>
          <h1 className="text-4xl leading-[1.08] sm:text-6xl">
            {CUTS[proposal.cut]}, <em>revers {LAPELS[proposal.lapel]}</em>
          </h1>
          <p className="text-lg leading-relaxed text-silver">
            Voici un point de départ construit à partir de vos réponses. Eric l'affine avec vous au rendez-vous, tissus
            en main, et prend vos mesures en 17 points.
          </p>
        </div>

        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <section aria-labelledby="tissus" className="flex flex-col gap-6">
            <h2 id="tissus" className="text-3xl">Trois tissus pour vous</h2>
            {proposal.fabrics.length === 0 && <p className="text-silver">Le catalogue de tissus est en cours de mise à jour.</p>}
            <ol className="flex flex-col">
              {proposal.fabrics.map((f, i) => (
                <li key={f.id} className="flex items-center gap-5 border-t border-line py-5">
                  <span aria-hidden="true" className="size-20 shrink-0 border border-line" style={fabricSwatchStyle(f.color, f.pattern, f.image)} />
                  <div className="flex flex-col gap-1">
                    <p className="eyebrow text-gold">{i === 0 ? "Notre premier choix" : `Alternative ${i}`}</p>
                    <p className="font-serif text-2xl">{f.name}</p>
                    <p className="text-[15px] text-silver">Gamme {f.gamme}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <div className="flex flex-col gap-10">
            <section aria-labelledby="finitions" className="flex flex-col gap-4">
              <h2 id="finitions" className="text-3xl">Les finitions</h2>
              <dl className="text-[17px]">
                {[
                  ["Boutons", BUTTONS[proposal.btn]],
                  ["Doublure", LININGS[proposal.lining]],
                  ["Au col", NECKS[proposal.neck]],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-t border-line py-3">
                    <dt className="text-silver">{k}</dt>
                    <dd className="first-letter:uppercase">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section aria-label="Profil du costume" className="flex flex-col gap-4">
              {GAUGES.map(([key, label]) => (
                <div key={key} className="flex flex-col gap-2">
                  <div className="flex justify-between text-sm text-silver">
                    <span>{label}</span>
                    <span>{proposal.scores[key]} / 5</span>
                  </div>
                  <div className="h-1 bg-line">
                    <div className="h-1 bg-gold" style={{ width: `${proposal.scores[key] * 20}%` }} />
                  </div>
                </div>
              ))}
            </section>
          </div>
        </div>

        {proposal.reasons.length > 0 && (
          <section aria-labelledby="pourquoi" className="flex flex-col gap-5 border-t border-line pt-10">
            <h2 id="pourquoi" className="text-3xl">Pourquoi cette proposition</h2>
            <ul className="grid gap-x-12 gap-y-4 md:grid-cols-2">
              {proposal.reasons.map((r) => (
                <li key={r} className="border-l border-gold pl-4 text-[17px] leading-relaxed text-silver">{r}</li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex flex-col gap-4 border border-gold/60 p-6 sm:p-8">
          <p className="text-[17px] leading-relaxed">
            Vos réponses sont jointes à votre demande de rendez-vous : Eric les aura sous les yeux pour préparer vos
            tissus.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/#rdv" className="btn btn-gold min-h-14">Prendre rendez-vous</Link>
            <Link href={proposal.atelierHref} className="btn btn-ghost min-h-14">Voir ce costume dans l'atelier</Link>
            <button type="button" onClick={() => go(0)} className="btn btn-ghost min-h-14">Modifier mes réponses</button>
          </div>
          <p className="text-sm text-silver">L'atelier de création demande un compte gratuit, pour garder vos créations.</p>
        </div>
      </div>
    );
  }

  const answered = Object.keys(answers).length;
  const { theme, themeIndex, question, number } = QUESTIONS[step];
  const value = answers[question.id];
  const isLast = step === QUESTIONS.length - 1;

  /** Choix d'une réponse. À la souris ou au doigt, on passe seul à la question suivante ;
   * au clavier (flèches, espace), on reste sur place : le bouton « Suivant » fait avancer. */
  function choose(optionId: string, pointer: boolean) {
    setAnswers((a) => ({ ...a, [question.id]: optionId }));
    if (!pointer) return;
    if (advance.current) clearTimeout(advance.current);
    advance.current = setTimeout(() => go(step + 1), 380);
  }

  return (
    <div ref={top} tabIndex={-1} className="grid gap-6 outline-none lg:grid-cols-[320px_1fr] lg:gap-16">
      {/* Parcours : les cinq thèmes, avec une photo d'ambiance pour celui en cours */}
      <aside className="hidden flex-col gap-6 lg:sticky lg:top-8 lg:flex lg:self-start">
        <div className="relative hidden aspect-[4/5] overflow-hidden lg:block">
          {THEMES.map((t, i) => (
            <Image
              key={t.id}
              src={THEME_IMAGES[t.id]}
              alt=""
              fill
              sizes="320px"
              className={`object-cover transition-opacity duration-700 motion-reduce:transition-none ${i === themeIndex ? "opacity-100" : "opacity-0"}`}
            />
          ))}
          <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-ink via-ink/20 to-transparent" />
          <p className="absolute right-5 bottom-4 left-5 font-serif text-3xl leading-tight">{theme.title}</p>
        </div>
        <ol className="hidden lg:flex lg:flex-col" aria-label="Thèmes du questionnaire">
          {THEMES.map((t, i) => {
            const count = t.questions.filter((q) => answers[q.id]).length;
            const state = i === themeIndex ? "current" : count === t.questions.length ? "done" : "todo";
            return (
              <li key={t.id} className="flex-1 lg:flex-none">
                <button
                  type="button"
                  onClick={() => go(QUESTIONS.findIndex((q) => q.themeIndex === i))}
                  disabled={state === "todo" && i > themeIndex}
                  aria-current={state === "current" ? "step" : undefined}
                  className="group flex w-full cursor-pointer flex-col gap-2 text-left disabled:cursor-default lg:flex-row lg:items-center lg:gap-4 lg:border-b lg:border-line lg:py-3.5"
                >
                  <span
                    aria-hidden="true"
                    className={`h-1 w-full lg:flex lg:size-8 lg:shrink-0 lg:items-center lg:justify-center lg:rounded-full lg:border lg:text-sm ${
                      state === "done"
                        ? "bg-gold lg:border-gold lg:text-ink"
                        : state === "current"
                          ? "bg-gold/60 lg:border-gold lg:bg-transparent lg:text-gold"
                          : "bg-line lg:border-edge lg:bg-transparent lg:text-silver"
                    }`}
                  >
                    <span className="hidden lg:inline">{state === "done" ? "✓" : i + 1}</span>
                  </span>
                  <span className={`hidden lg:flex lg:flex-1 lg:items-baseline lg:justify-between ${state === "todo" ? "text-silver" : "text-white"}`}>
                    <span className={state === "current" ? "font-medium" : ""}>{t.title}</span>
                    <span className="text-sm text-silver">
                      {count}/{t.questions.length}
                    </span>
                  </span>
                  <span className="sr-only">
                    {t.title}, {count} réponses sur {t.questions.length}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="hidden text-sm leading-relaxed text-silver lg:block">
          Environ 3 minutes. Vos réponses restent sur cet appareil jusqu&apos;à votre demande de rendez-vous.
        </p>
      </aside>

      <div className="flex min-h-[32rem] flex-col gap-8">
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-4 text-sm text-silver">
            <span className="eyebrow text-gold">{theme.title}</span>
            <span>
              Question {step + 1} sur {QUESTION_COUNT}
            </span>
          </div>
          <div className="h-1 bg-line" role="progressbar" aria-label="Avancement du questionnaire" aria-valuemin={0} aria-valuemax={QUESTION_COUNT} aria-valuenow={answered}>
            <div className="h-1 bg-gold transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${(answered / QUESTION_COUNT) * 100}%` }} />
          </div>
          {number === 0 && <p className="text-lg text-silver">{theme.intro}</p>}
        </div>

        <fieldset key={question.id} className="flex flex-col gap-6 motion-safe:animate-[questionIn_.45s_cubic-bezier(.2,.7,.2,1)_both]">
          <legend className="mb-6 font-serif text-[clamp(2rem,4vw,3.25rem)] leading-[1.1]">{question.label}</legend>
          <div className="grid gap-3">
            {question.options.map((o, i) => {
              const on = value === o.id;
              return (
                <label
                  key={o.id}
                  onPointerDown={() => (pointer.current = true)}
                  className={`group flex min-h-16 cursor-pointer items-center gap-4 border px-5 py-3 text-lg transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold ${
                    on ? "border-gold bg-gold/12 text-white" : "border-edge hover:border-gold hover:bg-white/4"
                  }`}
                >
                  <input
                    type="radio"
                    name={question.id}
                    value={o.id}
                    checked={on}
                    onChange={() => {
                      // Appui à la souris ou au doigt : on avance seul. Flèches ou espace : on reste.
                      choose(o.id, pointer.current);
                      pointer.current = false;
                    }}
                    onKeyDown={() => (pointer.current = false)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`flex size-8 shrink-0 items-center justify-center border text-sm ${
                      on ? "border-gold bg-gold text-ink" : "border-edge text-silver group-hover:border-gold"
                    }`}
                  >
                    {on ? "✓" : String.fromCharCode(65 + i)}
                  </span>
                  <span className="flex-1">{o.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          {step > 0 ? (
            <button type="button" onClick={() => go(step - 1)} className="btn btn-ghost gap-2">
              <span aria-hidden="true">←</span> Précédente
            </button>
          ) : (
            <span />
          )}
          <button type="button" disabled={!value} onClick={() => go(step + 1)} className="btn btn-gold min-h-14 gap-2 disabled:opacity-40">
            {isLast ? "Voir ma proposition" : "Suivante"} <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
