"use client";

import { useActionState } from "react";
import { saveStyle } from "@/app/gestion/_actions/styles";
import { CUTS, CUT_IDS } from "@/components/atelier/options";
import { FormMessage, Submit, TextField } from "./fields";

export type StyleValues = {
  id: string;
  reference: string;
  name: string;
  description: string | null;
  widthCm: number | null;
  supplementCents: number | null;
  compatible: string;
};

const comma = (n: number) => String(n).replace(".", ",");

export function StyleForm({ style }: { style: StyleValues }) {
  const [state, action, pending] = useActionState(saveStyle, {});
  const compatible = style.compatible.split(",");
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="id" value={style.id} />
      <p className="border-l-2 border-gold bg-mist px-3 py-2 text-[15px]">
        Référence fournisseur : <strong>{style.reference}</strong>. Elle n&apos;apparaît jamais sur le site.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Nom affiché sur le site" name="name" state={state} initial={style.name} required autoComplete="off" />
        <TextField label="Description" name="description" state={state} initial={style.description} autoComplete="off" />
        <TextField
          label="Largeur (cm)"
          name="widthCm"
          state={state}
          initial={style.widthCm != null ? comma(style.widthCm) : ""}
          inputMode="decimal"
          autoComplete="off"
          hint="Pour un revers : elle règle aussi le dessin dans l'aperçu"
        />
        <TextField
          label="Supplément (€)"
          name="supplement"
          state={state}
          initial={style.supplementCents != null ? comma(style.supplementCents / 100) : ""}
          inputMode="decimal"
          autoComplete="off"
          hint="Facultatif"
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="eyebrow mb-1 text-slate">Coupes compatibles</legend>
        <p className="text-sm text-slate">Le style n&apos;est proposé au client que pour les coupes cochées.</p>
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          {CUT_IDS.map((cut) => (
            <label key={cut} className="flex min-h-11 items-center gap-2.5">
              <input type="checkbox" name={`cut-${cut}`} defaultChecked={compatible.includes(cut)} className="size-5 accent-ink" />
              {CUTS[cut].label}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <Submit pending={pending}>Enregistrer</Submit>
      </div>
    </form>
  );
}
