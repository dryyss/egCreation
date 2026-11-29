"use client";

import { useActionState } from "react";
import { createOrder, recordPayment, scheduleFitting } from "@/app/gestion/_actions/commandes";
import { FormMessage, SelectField, Submit, TextArea, TextField } from "./fields";

type Option = { value: string; label: string };

export function OrderForm({
  clients,
  fabrics,
  defaultClientId,
}: {
  clients: Option[];
  fabrics: Option[];
  defaultClientId?: string;
}) {
  const [state, action, pending] = useActionState(createOrder, {});
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Client"
          name="clientId"
          state={state}
          initial={defaultClientId}
          options={[{ value: "", label: "Choisir un client" }, ...clients]}
          required
        />
        <TextField
          label="Pièce"
          name="piece"
          state={state}
          required
          autoComplete="off"
          hint="Par exemple : costume croisé, smoking, blazer cintré"
        />
        <SelectField
          label="Tissu du catalogue"
          name="fabricId"
          state={state}
          options={[{ value: "", label: "Choisir un tissu" }, ...fabrics]}
          required
          className="sm:col-span-2"
        />
        <TextArea
          label="Détails (facultatif)"
          name="details"
          state={state}
          rows={4}
          maxLength={2000}
          hint="Revers, boutons, doublure, initiales…"
          className="sm:col-span-2"
        />
        <TextField
          label="Prix (€)"
          name="price"
          state={state}
          inputMode="decimal"
          autoComplete="off"
          hint="Laissez vide s'il reste à définir"
        />
        <TextField
          label="Acompte (€)"
          name="deposit"
          state={state}
          inputMode="decimal"
          autoComplete="off"
          hint="Engagement ferme du client, déduit du prix"
        />
      </div>
      <div>
        <Submit pending={pending}>Créer la commande</Submit>
      </div>
    </form>
  );
}

export function FittingForm({ orderId, day, time }: { orderId: string; day: string; time: string }) {
  const [state, action, pending] = useActionState(scheduleFitting, {});
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="id" value={orderId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Jour" name="day" type="date" state={state} initial={day} />
        <TextField label="Heure" name="time" type="time" step={300} state={state} initial={time} hint="Heure de Paris" />
      </div>
      <p className="text-sm text-slate">Videz les deux champs pour retirer la date.</p>
      <div>
        <Submit pending={pending} className="btn-outline">
          Planifier
        </Submit>
      </div>
    </form>
  );
}

export function PaymentForm({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState(recordPayment, {});
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="id" value={orderId} />
      <TextField
        label="Montant reçu (€)"
        name="amount"
        state={state}
        inputMode="decimal"
        autoComplete="off"
        hint="Espèces, chèque ou virement. Le montant s'ajoute au total réglé."
        className="sm:max-w-xs"
      />
      <div>
        <Submit pending={pending} className="btn-outline">
          Enregistrer
        </Submit>
      </div>
    </form>
  );
}
