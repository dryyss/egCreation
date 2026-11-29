import { useId } from "react";
import type { FormState } from "./util";

type Base = {
  label: string;
  name: string;
  state: FormState;
  /** Valeur initiale quand le formulaire n'a pas encore été renvoyé en erreur. */
  initial?: string | null;
  hint?: string;
  className?: string;
};

function useField({ name, state, initial, hint }: Base) {
  const id = useId();
  const error = state.errors?.[name]?.[0];
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-err` : null].filter(Boolean).join(" ") || undefined;
  const value = state.values?.[name] ?? initial ?? "";
  return { id, error, describedBy, value };
}

function Wrap({
  id,
  label,
  hint,
  error,
  className = "",
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[15px] font-medium">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-slate">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-err`} role="alert" className="border-l-2 border-ink pl-2 text-sm font-medium text-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TextField(
  props: Base & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name" | "id" | "defaultValue" | "className">,
) {
  const { label, name, state, initial, hint, className, ...input } = props;
  const f = useField(props);
  return (
    <Wrap id={f.id} label={label} hint={hint} error={f.error} className={className}>
      <input
        {...input}
        id={f.id}
        name={name}
        defaultValue={f.value}
        aria-invalid={f.error ? true : undefined}
        aria-describedby={f.describedBy}
        className="field"
      />
    </Wrap>
  );
}

export function TextArea(props: Base & { rows?: number; maxLength?: number }) {
  const f = useField(props);
  return (
    <Wrap id={f.id} label={props.label} hint={props.hint} error={f.error} className={props.className}>
      <textarea
        id={f.id}
        name={props.name}
        rows={props.rows ?? 3}
        maxLength={props.maxLength}
        defaultValue={f.value}
        aria-invalid={f.error ? true : undefined}
        aria-describedby={f.describedBy}
        className="field"
      />
    </Wrap>
  );
}

export function SelectField(props: Base & { options: { value: string; label: string }[]; required?: boolean }) {
  const f = useField(props);
  return (
    <Wrap id={f.id} label={props.label} hint={props.hint} error={f.error} className={props.className}>
      {/* key : React ne réaligne pas toujours un select sur sa nouvelle valeur par défaut après l'envoi. */}
      <select
        key={f.value}
        id={f.id}
        name={props.name}
        defaultValue={f.value}
        required={props.required}
        aria-invalid={f.error ? true : undefined}
        aria-describedby={f.describedBy}
        className="field"
      >
        {props.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrap>
  );
}

/** Message général du formulaire (succès ou erreur), annoncé aux lecteurs d'écran. */
export function FormMessage({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`border-l-2 bg-mist px-3 py-2 text-[15px] ${state.ok ? "border-gold text-body" : "border-ink font-medium text-ink"}`}
    >
      {state.message}
    </p>
  );
}

export function Submit({ pending, children, className = "btn-ink" }: { pending: boolean; children: React.ReactNode; className?: string }) {
  return (
    <button type="submit" disabled={pending} aria-disabled={pending} className={`btn ${className}`}>
      {pending ? "Enregistrement…" : children}
    </button>
  );
}
