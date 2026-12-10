"use client";

import { useActionState, useId } from "react";
import { deletePrice, savePrice } from "@/app/gestion/_actions/vitrine";
import { PRICE_GRIDS } from "@/lib/constants";
import { FormMessage, SelectField, Submit, TextField } from "./fields";

type Row = { id: string; grid: string; group: string; label: string; price: string };

/** Une ligne de tarif, modifiable sur place. */
export function PriceRow({ row }: { row: Row }) {
  const [state, action, pending] = useActionState(savePrice, {});
  const [removed, remove, removing] = useActionState(deletePrice, {});
  const id = useId();
  const error = state.errors?.label?.[0] ?? state.errors?.price?.[0] ?? (state.ok ? undefined : state.message);
  return (
    <li className="flex flex-col gap-1 py-1.5">
      <div className="flex flex-wrap items-end gap-3">
        <form action={action} className="flex flex-1 flex-wrap items-end gap-3">
          <input type="hidden" name="id" value={row.id} />
          <input type="hidden" name="grid" value={row.grid} />
          <input type="hidden" name="group" value={row.group} />
          <label className="flex min-w-48 flex-3 flex-col">
            <span className="sr-only">Prestation</span>
            <input name="label" defaultValue={state.values?.label ?? row.label} required maxLength={80} className="field" aria-describedby={error ? `${id}-err` : undefined} />
          </label>
          <label className="flex min-w-32 flex-1 flex-col">
            <span className="sr-only">Prix</span>
            <input name="price" defaultValue={state.values?.price ?? row.price} required maxLength={40} className="field" aria-describedby={error ? `${id}-err` : undefined} />
          </label>
          <button type="submit" disabled={pending} className="btn btn-outline min-h-11 px-4">
            {pending ? "En cours…" : <>Enregistrer<span className="sr-only"> {row.label}</span></>}
          </button>
        </form>
        <form action={remove}>
          <input type="hidden" name="id" value={row.id} />
          <button type="submit" disabled={removing} className="link min-h-11 px-2 text-[15px]">
            {removing ? "En cours…" : <>Retirer<span className="sr-only"> {row.label}</span></>}
          </button>
        </form>
      </div>
      {error || removed.message ? (
        <p id={`${id}-err`} role="alert" className="border-l-2 border-ink pl-2 text-sm font-medium">
          {error ?? removed.message}
        </p>
      ) : state.ok ? (
        <p role="status" className="text-sm text-slate">
          {state.message}
        </p>
      ) : null}
    </li>
  );
}

/** Ajoute une prestation au sur-mesure ou à une rubrique de retouches (existante ou nouvelle). */
export function NewPriceForm({ groups }: { groups: string[] }) {
  const [state, action, pending] = useActionState(savePrice, {});
  const listId = useId();
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="id" value="" />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Grille"
          name="grid"
          state={state}
          initial="retouches"
          options={Object.entries(PRICE_GRIDS).map(([value, label]) => ({ value, label }))}
        />
        <TextField
          label="Rubrique (retouches)"
          name="group"
          state={state}
          list={listId}
          autoComplete="off"
          hint="Choisissez une rubrique ou tapez-en une nouvelle : Vestes, Robes…"
        />
        <datalist id={listId}>
          {groups.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
        <TextField label="Prestation" name="label" state={state} required autoComplete="off" />
        <TextField label="Prix" name="price" state={state} required autoComplete="off" hint="Tel qu'il s'affichera : 15 €, dès 590 €, sur devis" />
      </div>
      <div>
        <Submit pending={pending}>Ajouter la ligne</Submit>
      </div>
    </form>
  );
}
