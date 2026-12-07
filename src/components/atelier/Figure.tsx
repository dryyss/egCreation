"use client";

import { useId } from "react";
import { patternKind } from "@/lib/constants";
import { BUTTONS, LININGS, SKINS, hasSatin, type AtelierFabric, type AtelierStyle, type Config } from "./options";

const BODY = "86,338 214,338 208,582 160,582 150,410 140,582 92,582";
const SLEEVE_L = "88,142 60,162 50,336 78,340";
const SLEEVE_R = "212,142 240,162 250,336 222,340";
const JACKET = "M86 142 L120 126 L150 246 L180 126 L214 142 L226 344 L74 344 Z";

const LAPEL_POINTS: Record<Config["lapel"], [string, string]> = {
  crante: ["120,126 150,246 126,206 104,170 114,156 106,148", "180,126 150,246 174,206 196,170 186,156 194,148"],
  pointe: ["120,126 150,246 124,210 96,152 112,158 108,140", "180,126 150,246 176,210 204,152 188,158 192,140"],
  chale: ["120,126 150,246 130,214 110,180 104,150", "180,126 150,246 170,214 190,180 196,150"],
};

const BUTTON_POINTS: Record<Config["cut"], [number, number][]> = {
  droit: [[150, 264], [150, 294]],
  blazer: [[150, 264], [150, 294]],
  smoking: [[150, 268]],
  croise: [[134, 262], [166, 262], [134, 290], [166, 290], [134, 318], [166, 318]],
};

/** Côté d'un carreau de photo de tissu, en unités du dessin (le personnage fait 300 de large). */
const TILE = 56;

/** Largeur de revers qui correspond au dessin de base, en centimètres. */
const BASE_WIDTH = 8.9;

/**
 * Élargit ou affine un revers : son bord intérieur (le long de la chemise) ne bouge pas, les autres points
 * s'en écartent en proportion de la largeur réelle du style.
 */
function widen(points: string, side: -1 | 1, k: number): string {
  return points
    .split(" ")
    .map((pair) => {
      const [x, y] = pair.split(",").map(Number);
      const inner = 150 + side * (30 - (y - 126) * 0.25);
      return `${(inner + (x - inner) * k).toFixed(1)},${y}`;
    })
    .join(" ");
}

/** Gilet du trois-pièces, visible dans l'ouverture de la veste : encolure en V ou en U, boutons droits ou croisés. */
function Vest({ shape, fill, button }: { shape: string; fill: string; button: string }) {
  const [closing, neck, count] = shape.split("-");
  const rows = closing === "croise" ? Math.min(3, Math.ceil(Number(count) / 2)) : Math.min(3, Number(count));
  return (
    <g>
      <path
        d={neck === "u" ? "M129 162 Q131 214 150 214 Q169 214 171 162 L150 246 Z" : "M129 162 L150 210 L171 162 L150 246 Z"}
        style={{ fill, stroke: "#000", strokeOpacity: 0.45, strokeWidth: 1 }}
      />
      {Array.from({ length: rows }, (_, i) => 219 + i * 7).map((y) =>
        (closing === "croise" ? [147, 153] : [150]).map((x) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill={button} stroke="#000" strokeOpacity="0.4" strokeWidth="0.5" />
        )),
      )}
    </g>
  );
}

export function Figure({
  config,
  fabric,
  lapel: lapelStyle,
  vest,
  className,
}: {
  config: Config;
  fabric: AtelierFabric;
  /** Revers et gilet de la collection ; sans eux, le dessin suit `config.lapel` et reste en deux pièces. */
  lapel?: AtelierStyle | null;
  vest?: AtelierStyle | null;
  className?: string;
}) {
  // Identifiants de motifs uniques, débarrassés des caractères qui gêneraient url(#…).
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  // Avec une photo, le costume est rempli par la photo elle-même ; sinon par la couleur, plus un motif dessiné.
  const photo = fabric.image;
  const kind = patternKind(fabric.pattern);
  const patternFill = !photo && kind !== "uni" ? `url(#${uid}-${kind})` : "none";
  const clothFill = photo ? `url(#${uid}-photo)` : fabric.color;

  const skin = SKINS[config.skin].color;
  const lining = LININGS[config.lining].color;
  const scale = [0.9, 1, 1.1][config.build] * (config.sex === "femme" ? 0.92 : 1);
  const cloth = { fill: clothFill, stroke: "#000", strokeOpacity: 0.25 };
  const lapel = {
    fill: hasSatin(config) ? "#0B0D12" : clothFill,
    stroke: "#000",
    strokeOpacity: 0.45,
    strokeWidth: 1.2,
  };
  const shape = lapelStyle && lapelStyle.shape in LAPEL_POINTS ? (lapelStyle.shape as Config["lapel"]) : config.lapel;
  // Sans largeur connue, un revers dit « large » est dessiné un quart plus large.
  const k = lapelStyle?.widthCm
    ? Math.max(0.6, Math.min(1.45, lapelStyle.widthCm / BASE_WIDTH))
    : lapelStyle && /large/i.test(lapelStyle.name)
      ? 1.25
      : 1;
  const lapelL = widen(LAPEL_POINTS[shape][0], -1, k);
  const lapelR = widen(LAPEL_POINTS[shape][1], 1, k);

  return (
    <svg viewBox="0 0 300 620" role="img" aria-label="Aperçu du personnage et de son costume" className={className}>
      <defs>
        {photo && (
          // Pavage miroir : chaque carreau est retourné par rapport à son voisin, les raccords ne se voient pas.
          <pattern id={`${uid}-photo`} width={TILE * 2} height={TILE * 2} patternUnits="userSpaceOnUse">
            <rect width={TILE * 2} height={TILE * 2} fill={fabric.color} />
            {[
              undefined,
              `translate(${TILE * 2} 0) scale(-1 1)`,
              `translate(0 ${TILE * 2}) scale(1 -1)`,
              `translate(${TILE * 2} ${TILE * 2}) scale(-1 -1)`,
            ].map((transform, i) => (
              <image key={i} href={photo} width={TILE} height={TILE} transform={transform} preserveAspectRatio="none" />
            ))}
          </pattern>
        )}
        <pattern id={`${uid}-raye`} width="9" height="9" patternUnits="userSpaceOnUse">
          <rect width="1.4" height="9" fill="#ffffff" opacity="0.32" />
        </pattern>
        <pattern id={`${uid}-carreaux`} width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="1.4" height="16" fill="#ffffff" opacity="0.28" />
          <rect width="16" height="1.4" fill="#000000" opacity="0.3" />
        </pattern>
        <pattern id={`${uid}-brocart`} width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="7" cy="7" r="3" fill="#C9A24A" opacity="0.8" />
          <circle cx="0" cy="0" r="2" fill="#C9A24A" opacity="0.6" />
        </pattern>
      </defs>

      {config.sex === "femme" && <path d="M104 70 Q104 22 150 22 Q196 22 196 70 L200 150 L100 150 Z" fill="#241A14" />}
      <rect x="138" y="100" width="24" height="32" fill={skin} />
      <circle cx="150" cy="70" r="38" fill={skin} />
      {config.sex === "homme" && (
        <path d="M112 66 Q112 30 150 30 Q188 30 188 66 Q170 46 150 48 Q130 46 112 66 Z" fill="#241A14" />
      )}

      <g style={{ transform: `scaleX(${scale})`, transformOrigin: "150px 300px" }}>
        <polygon points={BODY} style={cloth} />
        <polygon points={BODY} fill={patternFill} />
        <polygon points="118,128 182,128 168,250 132,250" fill="#F4F5F7" />
        {config.neck === "cravate" && <polygon points="144,134 156,134 161,216 150,236 139,216" fill={lining} />}
        {config.neck === "noeud" && <polygon points="130,128 150,138 170,128 170,150 150,140 130,150" fill="#0B0D12" />}
        {vest && <Vest shape={vest.shape} fill={clothFill} button={BUTTONS[config.btn].color ?? fabric.color} />}
        <polygon points={SLEEVE_L} style={cloth} />
        <polygon points={SLEEVE_R} style={cloth} />
        <polygon points={SLEEVE_L} fill={patternFill} />
        <polygon points={SLEEVE_R} fill={patternFill} />
        <path d={JACKET} style={cloth} />
        <path d={JACKET} fill={patternFill} />
        <polygon points={lapelL} style={lapel} />
        <polygon points={lapelR} style={lapel} />
        <line x1="150" y1="246" x2="150" y2="344" stroke="#000000" strokeOpacity="0.35" strokeWidth="1.5" />
        <rect x="176" y="196" width="24" height="5" fill={lining} />
        {BUTTON_POINTS[config.cut].map(([x, y]) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r="4.5"
            fill={BUTTONS[config.btn].color ?? fabric.color}
            stroke="#000"
            strokeOpacity="0.4"
          />
        ))}
      </g>

      <circle cx="62" cy="350" r="11" fill={skin} />
      <circle cx="238" cy="350" r="11" fill={skin} />
      <ellipse cx="114" cy="592" rx="30" ry="11" fill="#050608" />
      <ellipse cx="186" cy="592" rx="30" ry="11" fill="#050608" />
    </svg>
  );
}
