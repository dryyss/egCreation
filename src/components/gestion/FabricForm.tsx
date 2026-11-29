"use client";

import { useActionState } from "react";
import { saveFabric } from "@/app/gestion/_actions/tissus";
import { FABRIC_FAMILIES, FABRIC_PATTERNS } from "@/lib/constants";
import { FormMessage, SelectField, Submit, TextField } from "./fields";

export type FabricValues = {
  id: string;
  name: string;
  color: string;
  pattern: string;
  family: string;
  gamme: string;
  formal: number;
  light: number;
  bold: number;
};

const toOptions = (map: Record<string, string>) => Object.entries(map).map(([value, label]) => ({ value, label }));
const NOTES = [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }));

export function FabricForm({ fabric }: { fabric?: FabricValues }) {
  const [state, action, pending] = useActionState(saveFabric, {});
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="id" value={fabric?.id ?? ""} />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Nom" name="name" state={state} initial={fabric?.name} required autoComplete="off" />
        <TextField
          label="Gamme"
          name="gamme"
          state={state}
          initial={fabric?.gamme}
          required
          autoComplete="off"
          hint="Par exemple : Super 120, lin et laine"
        />
        <TextField
          label="Couleur"
          name="color"
          type="color"
          state={state}
          initial={fabric?.color ?? "#24314a"}
          className="[&_input]:p-1"
        />
        <SelectField
          label="Motif"
          name="pattern"
          state={state}
          initial={fabric?.pattern ?? "uni"}
          options={toOptions(FABRIC_PATTERNS)}
        />
        <SelectField
          label="Famille"
          name="family"
          state={state}
          initial={fabric?.family ?? "laine"}
          options={toOptions(FABRIC_FAMILIES)}
        />
      </div>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="eyebrow mb-1 text-slate">Notes de 1 à 5</legend>
        <p className="text-sm text-slate sm:col-span-3">
          Elles servent à conseiller le client dans l'atelier de création : 1 pour peu, 5 pour beaucoup.
        </p>
        <SelectField label="Formalité" name="formal" state={state} initial={String(fabric?.formal ?? 3)} options={NOTES} />
        <SelectField label="Légèreté" name="light" state={state} initial={String(fabric?.light ?? 3)} options={NOTES} />
        <SelectField label="Audace" name="bold" state={state} initial={String(fabric?.bold ?? 3)} options={NOTES} />
      </fieldset>

      <div>
        <Submit pending={pending}>{fabric ? "Enregistrer" : "Ajouter le tissu"}</Submit>
      </div>
    </form>
  );
}
