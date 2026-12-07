"use client";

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

export function Questionnaire({ fabrics }: { fabrics: FabricLite[] }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [missing, setMissing] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const done = step >= THEMES.length;
  const proposal = useMemo(() => (done ? recommend(answers, fabrics) : null), [done, answers, fabrics]);

  // Le compte rendu est déposé pour le formulaire de rendez-vous, qui le joint à la demande.
  useEffect(() => {
    if (proposal) sessionStorage.setItem(PROFIL_KEY, proposal.note);
  }, [proposal]);

  const go = (next: number) => {
    setMissing(false);
    setStep(next);
    top.current?.scrollIntoView({ block: "start" });
    top.current?.focus();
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

  const theme = THEMES[step];
  const answered = Object.keys(answers).length;
  const complete = theme.questions.every((q) => answers[q.id]);

  return (
    <div ref={top} tabIndex={-1} className="flex flex-col gap-10 outline-none">
      <div className="flex flex-col gap-3">
        <div className="flex justify-between text-sm text-silver">
          <span>Thème {step + 1} sur {THEMES.length}</span>
          <span>{answered} réponses sur {QUESTION_COUNT}</span>
        </div>
        <div className="h-px bg-line" role="progressbar" aria-label="Avancement du questionnaire" aria-valuemin={0} aria-valuemax={QUESTION_COUNT} aria-valuenow={answered}>
          <div className="h-px bg-gold transition-[width] duration-300" style={{ width: `${(answered / QUESTION_COUNT) * 100}%` }} />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <p className="eyebrow text-gold">{String(step + 1).padStart(2, "0")}</p>
        <h1 className="text-4xl leading-[1.08] sm:text-5xl">{theme.title}</h1>
        <p className="text-lg text-silver">{theme.intro}</p>
      </div>

      <div className="flex flex-col gap-10">
        {theme.questions.map((q) => (
          <fieldset key={q.id} className="flex flex-col gap-4 border-t border-line pt-6">
            <legend className="float-left mb-4 w-full font-serif text-2xl">{q.label}</legend>
            <div className="flex flex-wrap gap-2.5">
              {q.options.map((o) => {
                const on = answers[q.id] === o.id;
                return (
                  <label
                    key={o.id}
                    className={`flex min-h-12 cursor-pointer items-center border px-5 text-[16px] transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold ${
                      on ? "border-gold bg-gold text-ink" : "border-edge hover:border-gold"
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      value={o.id}
                      checked={on}
                      onChange={() => setAnswers((a) => ({ ...a, [q.id]: o.id }))}
                      className="sr-only"
                    />
                    {o.label}
                  </label>
                );
              })}
            </div>
            {missing && !answers[q.id] && <p className="text-[15px] text-gold">Il manque une réponse ici.</p>}
          </fieldset>
        ))}
      </div>

      <div className="flex flex-wrap justify-between gap-4 border-t border-line pt-8">
        {step > 0 ? (
          <button type="button" onClick={() => go(step - 1)} className="btn btn-ghost">Thème précédent</button>
        ) : (
          <span />
        )}
        <button type="button" onClick={() => (complete ? go(step + 1) : setMissing(true))} className="btn btn-gold min-h-14">
          {step === THEMES.length - 1 ? "Voir ma proposition" : "Thème suivant"}
        </button>
      </div>
    </div>
  );
}
