"use client";

import { useActionState } from "react";
import type { FormAction } from "./util";

/** Bouton qui déclenche une server action simple (changement de statut…) et affiche son erreur éventuelle. */
export function ActionButton({
  action,
  fields,
  children,
  variant = "outline",
}: {
  action: FormAction;
  fields: Record<string, string>;
  children: React.ReactNode;
  variant?: "outline" | "ink";
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="inline-flex flex-col items-start gap-1">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button
        type="submit"
        disabled={pending}
        className={`btn min-h-11 px-4 whitespace-nowrap ${
          variant === "ink" ? "btn-ink" : "btn-outline"
        }`}
      >
        {pending ? "En cours…" : children}
      </button>
      {state.message ? (
        <p
          role={state.ok ? "status" : "alert"}
          className={`max-w-xs text-sm font-medium border-l-2 pl-2 ${state.ok ? "border-gold text-body" : "border-ink text-ink"}`}
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
