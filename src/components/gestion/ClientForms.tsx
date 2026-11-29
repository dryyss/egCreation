"use client";

import { useActionState, useId } from "react";
import { deleteClient, saveClient, saveMeasurements } from "@/app/gestion/_actions/clients";
import { MEASUREMENTS } from "@/lib/constants";
import { FormMessage, Submit, TextArea, TextField } from "./fields";

export type ClientValues = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
};

/** Création (sans `client`) ou modification des coordonnées. */
export function ClientForm({ client }: { client?: ClientValues }) {
  const [state, action, pending] = useActionState(saveClient, {});
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="id" value={client?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Prénom" name="firstName" state={state} initial={client?.firstName} required autoComplete="off" />
        <TextField label="Nom" name="lastName" state={state} initial={client?.lastName} required autoComplete="off" />
        <TextField label="Téléphone" name="phone" type="tel" state={state} initial={client?.phone} autoComplete="off" />
        <TextField label="E-mail" name="email" type="email" state={state} initial={client?.email} autoComplete="off" />
        <TextField
          label="Adresse"
          name="address"
          state={state}
          initial={client?.address}
          autoComplete="off"
          className="sm:col-span-2"
        />
        <TextArea
          label="Notes"
          name="notes"
          state={state}
          initial={client?.notes}
          rows={4}
          maxLength={2000}
          hint="Préférences de coupe, morphologie, occasions à venir…"
          className="sm:col-span-2"
        />
      </div>
      <div>
        <Submit pending={pending}>{client ? "Enregistrer" : "Créer la fiche"}</Submit>
      </div>
    </form>
  );
}

export function MeasurementsForm({
  clientId,
  measurements,
  measuredDay,
}: {
  clientId: string;
  measurements: Record<string, number>;
  measuredDay: string;
}) {
  const [state, action, pending] = useActionState(saveMeasurements, {});
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="id" value={clientId} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {Object.entries(MEASUREMENTS).map(([key, label]) => (
          <TextField
            key={key}
            label={`${label} (cm)`}
            name={key}
            type="number"
            inputMode="decimal"
            min={1}
            max={300}
            step={0.5}
            state={state}
            initial={measurements[key] != null ? String(measurements[key]) : ""}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <TextField
          label="Mesures prises le"
          name="measuredDay"
          type="date"
          state={state}
          initial={measuredDay}
          className="w-full sm:w-56"
        />
        <Submit pending={pending}>Enregistrer les mesures</Submit>
      </div>
    </form>
  );
}

export function DeleteClientForm({ clientId, name }: { clientId: string; name: string }) {
  const [state, action, pending] = useActionState(deleteClient, {});
  const id = useId();
  const error = state.errors?.confirm?.[0] ?? (state.ok ? undefined : state.message);
  return (
    <form action={action} className="flex flex-col items-start gap-4">
      <input type="hidden" name="id" value={clientId} />
      <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3">
        <input
          id={id}
          type="checkbox"
          name="confirm"
          aria-describedby={error ? `${id}-err` : undefined}
          className="mt-1 size-5 shrink-0 accent-ink"
        />
        <span>
          Je confirme la suppression définitive de la fiche de {name}, de ses mesures, de ses commandes et de ses
          rendez-vous.
        </span>
      </label>
      {error ? (
        <p id={`${id}-err`} role="alert" className="border-l-2 border-ink pl-2 text-sm font-medium">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="btn btn-outline">
        {pending ? "Suppression…" : "Supprimer la fiche"}
      </button>
    </form>
  );
}
