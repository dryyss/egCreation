"use client";

import { startTransition, useActionState, useId, useState } from "react";
import { deleteDesign, saveDesign } from "@/app/gestion/_actions/vitrine";
import { MODEL_CATEGORIES } from "@/lib/constants";
import { FormMessage, Submit, TextField } from "./fields";

export type DesignValues = {
  id: string;
  name: string;
  detail: string;
  alt: string;
  categories: string;
  image: string;
};

const MAX_SIDE = 1600;

/** Réduit la photo dans le navigateur : une photo de téléphone (5 à 10 Mo) devient un WebP de quelques centaines de Ko. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  return blob ?? file;
}

export function DesignForm({ design }: { design?: DesignValues }) {
  const [state, action, pending] = useActionState(saveDesign, {});
  const [preview, setPreview] = useState(design?.image ?? null);
  const [preparing, setPreparing] = useState(false);
  const categories = (state.values ? Object.keys(MODEL_CATEGORIES).filter((c) => state.values?.[`cat-${c}`] === "on") : design?.categories.split(",")) ?? [];
  const categoryError = state.errors?.categories?.[0];
  const photoError = state.errors?.photo?.[0];

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const file = data.get("photo");
    if (file instanceof File && file.size > 0) {
      setPreparing(true);
      try {
        data.set("photo", await shrink(file), "photo.webp");
      } catch {
        // Format que le navigateur ne sait pas lire : la photo part telle quelle, le serveur la vérifie.
      } finally {
        setPreparing(false);
      }
    }
    startTransition(() => action(data));
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="id" value={design?.id ?? ""} />

      <div className="grid gap-6 sm:grid-cols-[220px_1fr]">
        <div className="flex flex-col gap-2">
          <div className="relative aspect-4/3 border border-rule bg-mist">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- aperçu local avant envoi
              <img src={preview} alt="" className="absolute inset-0 size-full object-contain" />
            ) : (
              <span className="absolute inset-0 grid place-items-center text-sm text-slate">Aucune photo</span>
            )}
          </div>
          <label htmlFor="design-photo" className="text-[15px] font-medium">
            {design ? "Changer la photo" : "Photo du modèle"}
          </label>
          <input
            id="design-photo"
            type="file"
            name="photo"
            accept="image/jpeg,image/png,image/webp"
            aria-invalid={photoError ? true : undefined}
            aria-describedby={photoError ? "design-photo-err" : "design-photo-hint"}
            onChange={(e) => {
              const file = e.target.files?.[0];
              setPreview(file ? URL.createObjectURL(file) : (design?.image ?? null));
            }}
            className="text-sm file:mr-3 file:min-h-11 file:cursor-pointer file:border file:border-ink file:bg-white file:px-4 file:text-ink"
          />
          <p id="design-photo-hint" className="text-sm text-slate">
            JPEG, PNG ou WebP. Elle est réduite automatiquement avant l&apos;envoi.
          </p>
          {photoError ? (
            <p id="design-photo-err" role="alert" className="border-l-2 border-ink pl-2 text-sm font-medium text-ink">
              {photoError}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-4">
          <TextField label="Nom du modèle" name="name" state={state} initial={design?.name} required autoComplete="off" />
          <TextField
            label="Description courte"
            name="detail"
            state={state}
            initial={design?.detail}
            required
            autoComplete="off"
            hint="Une ligne : Costume deux pièces, Croisé 6 boutons…"
          />
          <TextField
            label="Description de la photo"
            name="alt"
            state={state}
            initial={design?.alt}
            required
            autoComplete="off"
            hint="Lue aux personnes malvoyantes et par Google : Costume croisé bleu marine à fines rayures"
          />
          <fieldset className="flex flex-col gap-1" aria-describedby={categoryError ? "design-cat-err" : undefined}>
            <legend className="mb-1 text-[15px] font-medium">Collections où il apparaît</legend>
            <div className="flex flex-wrap gap-x-6">
              {Object.entries(MODEL_CATEGORIES).map(([value, label]) => (
                <label key={value} className="flex min-h-11 items-center gap-2.5">
                  <input type="checkbox" name={`cat-${value}`} defaultChecked={categories.includes(value)} className="size-5 accent-ink" />
                  {label}
                </label>
              ))}
            </div>
            {categoryError ? (
              <p id="design-cat-err" role="alert" className="border-l-2 border-ink pl-2 text-sm font-medium text-ink">
                {categoryError}
              </p>
            ) : null}
          </fieldset>
        </div>
      </div>

      <div>
        <Submit pending={pending || preparing}>{design ? "Enregistrer" : "Ajouter le modèle"}</Submit>
      </div>
    </form>
  );
}

export function DeleteDesignForm({ designId, name }: { designId: string; name: string }) {
  const [state, action, pending] = useActionState(deleteDesign, {});
  const id = useId();
  const error = state.ok ? undefined : state.message;
  return (
    <form action={action} className="flex flex-col items-start gap-4">
      <input type="hidden" name="id" value={designId} />
      <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3">
        <input id={id} type="checkbox" name="confirm" aria-describedby={error ? `${id}-err` : undefined} className="mt-1 size-5 shrink-0 accent-ink" />
        <span>Je confirme la suppression définitive du modèle {name} et de sa photo.</span>
      </label>
      {error ? (
        <p id={`${id}-err`} role="alert" className="border-l-2 border-ink pl-2 text-sm font-medium">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="btn btn-outline">
        {pending ? "Suppression…" : "Supprimer le modèle"}
      </button>
    </form>
  );
}
