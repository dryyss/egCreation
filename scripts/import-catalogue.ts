// Import du catalogue du fournisseur : tissus (catalogue-tissus.csv + photos) et styles (catalogue-styles.csv).
//
//   npm run import:catalogue
//
// Relançable sans risque : chaque ligne est retrouvée par sa référence fournisseur. Ce que le tailleur a pu
// corriger dans l'outil de gestion (nom, prix, mise en ligne, couleur, motif, notes) n'est jamais réécrit.
// Les tissus importés restent masqués : c'est le tailleur qui les met en ligne.
//
// Les références fournisseur ne quittent pas la base : les textures sont renommées avec l'identifiant public
// du tissu, et les fichiers d'origine (CSV, photos, zip) restent hors du dépôt.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import { FABRIC_COLORS, FABRIC_PATTERNS, VEST_SHAPES, patternKind } from "../src/lib/constants";
import { slugify } from "../src/lib/format";

const db = new PrismaClient();
const ROOT = process.cwd();
const ZIP = path.join(ROOT, "Textures-tissus-EG-Creation.zip");
const LOOSE = path.join(ROOT, "photos-cliente", "tissus");
const OUT = path.join(ROOT, "public", "images", "tissus");

/** Lit un CSV simple (virgules, guillemets doubles) en lignes d'objets. */
function readCsv(file: string): Record<string, string>[] {
  const text = readFileSync(path.join(ROOT, file), "utf8").replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") (row.push(cell), (cell = ""));
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((v) => v !== "")) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  const [header, ...lines] = rows;
  return lines.map((line) => Object.fromEntries(header.map((key, i) => [key.trim(), (line[i] ?? "").trim()])));
}

/** Clé de constants.ts pour un libellé du CSV (« Uni texturé » → "uni_texture"). */
function patternKey(label: string): string {
  const found = Object.entries(FABRIC_PATTERNS).find(([, l]) => l.toLowerCase() === label.toLowerCase());
  return found?.[0] ?? "autre";
}

/** Notes de départ déduites de la couleur et du motif ; le tailleur les ajuste dans l'outil de gestion. */
function notes(color: string, pattern: string) {
  const n = parseInt(color.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const max = Math.max(r, g, b);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const sat = max === 0 ? 0 : (max - Math.min(r, g, b)) / max;
  const vivid = sat > 0.45;
  const kind = patternKind(pattern);
  const clamp = (x: number) => Math.max(1, Math.min(5, x));
  return {
    formal: clamp((lum < 0.3 ? 5 : lum < 0.5 ? 4 : 3) - (kind === "carreaux" ? 1 : 0) - (vivid ? 1 : 0)),
    light: lum > 0.55 ? 4 : 3,
    bold: clamp((kind === "uni" ? 1 : 3) + (vivid ? 3 : sat > 0.3 ? 1 : 0) + (lum > 0.55 ? 1 : 0)),
  };
}

/** Texture 480 px et vignette 160 px en WebP, nommées par l'identifiant public. Les bords crantés sont rognés. */
async function writeTexture(source: string, slug: string) {
  const { width = 600, height = 600 } = await sharp(source).metadata();
  const side = Math.round(Math.min(width, height) * 0.84);
  const crop = { left: Math.round((width - side) / 2), top: Math.round((height - side) / 2), width: side, height: side };
  await sharp(source).extract(crop).resize(480, 480).webp({ quality: 80 }).toFile(path.join(OUT, `${slug}.webp`));
  await sharp(source).extract(crop).resize(160, 160).webp({ quality: 72 }).toFile(path.join(OUT, "mini", `${slug}.webp`));
}

async function importFabrics() {
  // Les photos viennent du zip s'il est là, sinon du dossier photos-cliente/tissus.
  let photos = LOOSE;
  if (existsSync(ZIP)) {
    photos = mkdtempSync(path.join(tmpdir(), "tissus-"));
    execFileSync("tar", ["-xf", ZIP, "-C", photos]);
  }
  mkdirSync(path.join(OUT, "mini"), { recursive: true });

  // Anciennes valeurs de motif, et tissus encore sans identifiant public (démonstration, ajouts manuels).
  await db.fabric.updateMany({ where: { pattern: "raye" }, data: { pattern: "rayure_fine" } });
  await db.fabric.updateMany({ where: { reference: null, sortOrder: { lt: 1000 } }, data: { sortOrder: { increment: 1000 } } });
  const slugs = new Set((await db.fabric.findMany({ select: { slug: true } })).map((f) => f.slug).filter(Boolean));
  const freeSlug = (name: string) => {
    const base = slugify(name) || "tissu";
    let slug = base;
    for (let n = 2; slugs.has(slug); n++) slug = `${base}-${n}`;
    slugs.add(slug);
    return slug;
  };
  for (const f of await db.fabric.findMany({ where: { slug: null } })) {
    await db.fabric.update({ where: { id: f.id }, data: { slug: freeSlug(f.name) } });
  }

  const rows = readCsv("catalogue-tissus.csv");
  const books = new Map<string, string>();
  for (const row of rows) {
    if (books.has(row.livre)) continue;
    const book = await db.book.upsert({
      where: { name: row.livre },
      update: {},
      create: { name: row.livre, gamme: row.gamme, sortOrder: Number(row.livre.replace(/\D/g, "")) || 0 },
    });
    books.set(row.livre, book.id);
  }
  // Livre 1, puis Livre 2 ; dans un livre, l'ordre des références.
  rows.sort((a, b) => a.livre.localeCompare(b.livre) || a.ref_fournisseur.localeCompare(b.ref_fournisseur));

  let created = 0;
  let updated = 0;
  const missing: string[] = [];
  for (const [i, row] of rows.entries()) {
    const reference = row.ref_fournisseur;
    const existing = await db.fabric.findUnique({ where: { reference } });
    const slug = existing?.slug ?? freeSlug(row.nom_site || `${row.couleur} ${row.motif}`.trim());

    let source: string | null = path.join(photos, row.fichier);
    if (!existsSync(source)) {
      // Dans le zip, les photos peuvent être rangées dans un sous-dossier.
      const nested = path.join(photos, path.basename(ZIP, ".zip"), row.fichier);
      source = existsSync(nested) ? nested : null;
    }
    if (source) await writeTexture(source, slug);
    else missing.push(reference);
    const image = source ? `/images/tissus/${slug}.webp` : (existing?.image ?? null);

    const color = /^#[0-9a-fA-F]{6}$/.test(row.couleur_hex) ? row.couleur_hex.toLowerCase() : "#555555";
    const colorName = (FABRIC_COLORS as readonly string[]).includes(row.couleur) ? row.couleur : null;
    const pattern = patternKey(row.motif);
    const technical = { slug, image, color, gamme: row.gamme, bookId: books.get(row.livre), sortOrder: i };

    if (existing) {
      await db.fabric.update({
        where: { reference },
        data: { ...technical, colorName: existing.colorName ?? colorName },
      });
      updated++;
    } else {
      await db.fabric.create({
        data: {
          ...technical,
          reference,
          name: row.nom_site || `${row.couleur} ${row.motif.toLowerCase()}`.trim(),
          colorName,
          pattern,
          family: patternKind(pattern) === "uni" ? "laine" : "motif",
          online: false,
          ...notes(color, pattern),
        },
      });
      created++;
    }
  }
  console.log(`Tissus : ${created} créés, ${updated} mis à jour, ${missing.length} sans image.`);
  if (missing.length) console.log(`  Images manquantes : ${missing.join(", ")}`);
  const hidden = await db.fabric.count({ where: { reference: { not: null }, online: false } });
  console.log(`  ${hidden} tissus du catalogue sont masqués : à mettre en ligne dans /gestion/tissus.`);
}

/** Dessin de l'aperçu déduit du nom et de la description du style. */
function shapeOf(category: string, text: string): string {
  const t = text.toLowerCase();
  if (category === "revers") return t.includes("châle") ? "chale" : t.includes("pointe") ? "pointe" : "crante";
  const key = `${t.includes("croisé") ? "croise" : "droit"}-${t.includes("en u") || t.includes("col u") ? "u" : "v"}-${t.match(/(\d) boutons/)?.[1] ?? "6"}`;
  return key in VEST_SHAPES ? key : t.includes("croisé") ? "croise-v-6" : "droit-v-4";
}

/** Coupes proposées par défaut, selon les usages du métier ; le tailleur les ajuste. */
function compatibleWith(category: string, shape: string): string {
  if (category !== "revers") return "droit,croise,smoking";
  if (shape === "crante") return "droit,blazer";
  return shape === "chale" ? "droit,smoking,blazer" : "droit,croise,smoking,blazer";
}

async function importStyles() {
  let created = 0;
  let updated = 0;
  for (const [i, row] of readCsv("catalogue-styles.csv").entries()) {
    const reference = row.ref_fournisseur;
    const shape = shapeOf(row.categorie, `${row.nom_site} ${row.description}`);
    const widthCm = row.largeur_cm ? Number(row.largeur_cm.replace(",", ".")) : null;
    const existing = await db.style.findUnique({ where: { reference } });
    if (existing) {
      await db.style.update({ where: { reference }, data: { category: row.categorie, shape, widthCm: existing.widthCm ?? widthCm, sortOrder: i } });
      updated++;
    } else {
      await db.style.create({
        data: {
          reference,
          category: row.categorie,
          name: row.nom_site,
          description: row.description || null,
          widthCm,
          shape,
          compatible: compatibleWith(row.categorie, shape),
          sortOrder: i,
        },
      });
      created++;
    }
  }
  console.log(`Styles : ${created} créés, ${updated} mis à jour.`);
}

async function main() {
  await importFabrics();
  await importStyles();
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
