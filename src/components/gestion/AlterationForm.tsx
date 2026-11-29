"use client";

import { useActionState } from "react";
import { createAlteration } from "@/app/gestion/_actions/retouches";
import { FormMessage, SelectField, Submit, TextArea, TextField } from "./fields";

export function AlterationForm({
  clients,
  defaultClientId,
}: {
  clients: { value: string; label: string }[];
  defaultClientId?: string;
}) {
  const [state, action, pending] = useActionState(createAlteration, {});
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Client existant (facultatif)"
          name="clientId"
          state={state}
          initial={defaultClientId}
          options={[{ value: "", label: "Aucun, client de passage" }, ...clients]}
          hint="Son nom et son téléphone sont repris de sa fiche si vous laissez les champs vides."
          className="sm:col-span-2"
        />
        <TextField label="Nom" name="clientName" state={state} autoComplete="off" />
        <TextField label="Téléphone (facultatif)" name="phone" type="tel" state={state} autoComplete="off" />
        <TextField
          label="Vêtement"
          name="garment"
          state={state}
          required
          autoComplete="off"
          hint="Par exemple : pantalon de costume gris"
        />
        <TextField label="Prix (€)" name="price" state={state} required inputMode="decimal" autoComplete="off" />
        <TextArea
          label="Travail à faire"
          name="work"
          state={state}
          maxLength={500}
          hint="Par exemple : ourlet bas simple, reprise de ceinture"
          className="sm:col-span-2"
        />
        <TextField label="À rendre le (facultatif)" name="dueDay" type="date" state={state} />
      </div>
      <div>
        <Submit pending={pending}>Enregistrer</Submit>
      </div>
    </form>
  );
}
