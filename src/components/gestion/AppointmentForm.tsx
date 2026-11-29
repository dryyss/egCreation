"use client";

import { useActionState } from "react";
import { createAppointment } from "@/app/gestion/_actions/rendez-vous";
import { NEEDS } from "@/lib/constants";
import { BOOKING_SLOTS } from "@/lib/site";
import { FormMessage, SelectField, Submit, TextArea, TextField } from "./fields";
import { PLACE_SHORT } from "./util";

const DURATIONS = [15, 30, 45, 60, 90, 120].map((m) => ({ value: String(m), label: `${m} minutes` }));
const toOptions = (map: Record<string, string>) => Object.entries(map).map(([value, label]) => ({ value, label }));

export function AppointmentForm({
  clients,
  defaultDay,
  defaultClientId,
}: {
  clients: { value: string; label: string }[];
  defaultDay: string;
  defaultClientId?: string;
}) {
  const [state, action, pending] = useActionState(createAppointment, {});
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <FormMessage state={state} />

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="eyebrow mb-3 text-slate">Créneau</legend>
        <TextField label="Date" name="day" type="date" state={state} initial={defaultDay} required />
        <TextField
          label="Heure"
          name="time"
          type="time"
          step={300}
          list="creneaux"
          state={state}
          initial={BOOKING_SLOTS[0]}
          hint="Heure de Paris"
          required
        />
        <datalist id="creneaux">
          {BOOKING_SLOTS.map((slot) => (
            <option key={slot} value={slot} />
          ))}
        </datalist>
        <SelectField label="Durée" name="durationMin" state={state} initial="30" options={DURATIONS} />
        <SelectField label="Besoin" name="need" state={state} initial="costume" options={toOptions(NEEDS)} />
        <SelectField label="Lieu" name="place" state={state} initial="atelier" options={toOptions(PLACE_SHORT)} />
        <TextField
          label="Adresse"
          name="address"
          state={state}
          autoComplete="off"
          hint="Seulement pour un rendez-vous à domicile"
        />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="eyebrow mb-3 text-slate">Personne reçue</legend>
        <SelectField
          label="Client existant (facultatif)"
          name="clientId"
          state={state}
          initial={defaultClientId}
          options={[{ value: "", label: "Aucun, nouveau contact" }, ...clients]}
          hint="Son nom et son téléphone sont repris de sa fiche si vous laissez les champs vides."
          className="sm:col-span-2"
        />
        <TextField label="Nom" name="name" state={state} autoComplete="off" />
        <TextField label="Téléphone" name="phone" type="tel" state={state} autoComplete="off" />
        <TextField label="E-mail (facultatif)" name="email" type="email" state={state} autoComplete="off" />
        <TextArea label="Note (facultatif)" name="message" state={state} maxLength={1000} className="sm:col-span-2" />
      </fieldset>

      <div>
        <Submit pending={pending}>Enregistrer</Submit>
      </div>
    </form>
  );
}
