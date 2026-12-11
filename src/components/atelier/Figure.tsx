"use client";

import { useId } from "react";
import { patternKind } from "@/lib/constants";
import { BUTTONS, LININGS, SHIRTS, SKINS, TIES, hasSatin, type AtelierFabric, type AtelierStyle, type Config } from "./options";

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
  style,
}: {
  config: Config;
  fabric: AtelierFabric;
  /** Revers et gilet de la collection ; sans eux, le dessin suit `config.lapel` et reste en deux pièces. */
  lapel?: AtelierStyle | null;
  vest?: AtelierStyle | null;
  className?: string;
  style?: React.CSSProperties;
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
  const tie = TIES[config.tie].color;
  const shirt = SHIRTS[config.shirt].color;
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
    <svg viewBox="0 0 300 620" role="img" aria-label="Aperçu du personnage et de son costume" className={className} style={style}>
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
        {/* Volume : les flancs s'assombrissent, le milieu prend la lumière. */}
        <linearGradient id={`${uid}-volume`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.38" />
          <stop offset="0.3" stopColor="#000" stopOpacity="0" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.07" />
          <stop offset="0.7" stopColor="#000" stopOpacity="0.04" />
          <stop offset="1" stopColor="#000" stopOpacity="0.42" />
        </linearGradient>
        <linearGradient id={`${uid}-face`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0.45" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.22" />
        </linearGradient>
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

      {/* Ombre au sol */}
      <ellipse cx="150" cy="600" rx="104" ry="11" fill="#000" opacity="0.45" />

      {/* Tête : cheveux longs derrière les épaules pour la silhouette féminine */}
      {config.sex === "femme" && <path d="M115 74 Q112 28 150 28 Q188 28 185 74 L192 152 L108 152 Z" fill="#2A1D15" />}
      <rect x="139" y="98" width="22" height="34" fill={skin} />
      <rect x="139" y="98" width="22" height="16" fill="#000" opacity="0.18" />
      <ellipse cx="121" cy="76" rx="4" ry="7" fill={skin} />
      <ellipse cx="179" cy="76" rx="4" ry="7" fill={skin} />
      <ellipse cx="150" cy="72" rx="29" ry="35" fill={skin} />
      <ellipse cx="150" cy="72" rx="29" ry="35" fill={`url(#${uid}-face)`} />
      {config.sex === "homme" ? (
        <path d="M121 70 Q118 34 150 34 Q182 34 179 70 Q172 50 150 50 Q128 50 121 70 Z" fill="#2A1D15" />
      ) : (
        <path d="M121 74 Q116 32 150 32 Q184 32 179 74 Q174 48 146 46 Q130 52 121 74 Z" fill="#2A1D15" />
      )}

      <g style={{ transform: `scaleX(${scale})`, transformOrigin: "150px 300px" }}>
        {/* Pantalon, avec son pli et le creux entre les jambes */}
        <polygon points={BODY} style={cloth} />
        <polygon points={BODY} fill={patternFill} />
        <polygon points={BODY} fill={`url(#${uid}-volume)`} />
        <path d="M117 346 L115 580 M183 346 L185 580" stroke="#000" strokeOpacity="0.22" strokeWidth="1" fill="none" />
        <polygon points="86,338 214,338 213,356 87,356" fill="#000" opacity="0.16" />

        {/* Chemise, col et cravate */}
        <polygon points="118,128 182,128 168,250 132,250" fill={shirt} />
        <polygon points="118,128 182,128 168,250 132,250" fill={`url(#${uid}-volume)`} opacity="0.5" />
        {config.neck === "cravate" && (
          <>
            <polygon points="144,134 156,134 161,216 150,236 139,216" fill={tie} />
            <polygon points="150,134 156,134 161,216 150,236" fill="#000" opacity="0.18" />
            <polygon points="143,128 157,128 155,142 145,142" fill={tie} />
            <polygon points="143,128 157,128 155,142 145,142" fill="#000" opacity="0.25" />
          </>
        )}
        {config.neck === "noeud" && <polygon points="130,128 150,138 170,128 170,150 150,140 130,150" fill={tie} />}
        <path d="M126 122 L150 140 L138 152 L120 130 Z M174 122 L150 140 L162 152 L180 130 Z" fill="#FFFFFF" stroke="#000" strokeOpacity="0.2" strokeWidth="0.8" />
        {vest && <Vest shape={vest.shape} fill={clothFill} button={BUTTONS[config.btn].color ?? fabric.color} />}

        {/* Manches, un ton plus sombre que le buste, avec le poignet de chemise */}
        <polygon points="52,334 78,338 78,346 51,342" fill="#F4F5F7" />
        <polygon points="248,334 222,338 222,346 249,342" fill="#F4F5F7" />
        <polygon points={SLEEVE_L} style={cloth} />
        <polygon points={SLEEVE_R} style={cloth} />
        <polygon points={SLEEVE_L} fill={patternFill} />
        <polygon points={SLEEVE_R} fill={patternFill} />
        <polygon points={SLEEVE_L} fill="#000" opacity="0.2" />
        <polygon points={SLEEVE_R} fill="#000" opacity="0.26" />

        {/* Veste : tissu, volume, poches et pinces */}
        <path d={JACKET} style={cloth} />
        <path d={JACKET} fill={patternFill} />
        <path d={JACKET} fill={`url(#${uid}-volume)`} />
        <path d="M112 232 Q108 288 110 342 M188 232 Q192 288 190 342" stroke="#000" strokeOpacity="0.16" strokeWidth="1" fill="none" />
        {config.cut !== "smoking" && (
          <path d="M92 296 L128 293 L128 301 L92 304 Z M208 296 L172 293 L172 301 L208 304 Z" fill="#000" fillOpacity="0.14" stroke="#000" strokeOpacity="0.35" strokeWidth="0.8" />
        )}
        {config.cut === "smoking" && (
          <path d="M94 298 L128 295 M206 298 L172 295" stroke="#000" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />
        )}
        <polygon points={lapelL} style={lapel} />
        <polygon points={lapelR} style={lapel} />
        <polygon points={lapelR} fill="#000" opacity="0.12" />
        <line x1="150" y1="246" x2="150" y2="344" stroke="#000000" strokeOpacity="0.4" strokeWidth="1.5" />
        {/* Pochette */}
        <path d="M176 198 L200 196 L200 201 L176 203 Z" fill="#000" opacity="0.35" />
        <path d="M178 198 L184 189 L189 196 L194 188 L199 196 Z" fill={lining} />
        {BUTTON_POINTS[config.cut].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y + 0.8} r="4.6" fill="#000" opacity="0.35" />
            <circle cx={x} cy={y} r="4.2" fill={BUTTONS[config.btn].color ?? fabric.color} stroke="#000" strokeOpacity="0.45" />
            <circle cx={x - 1.2} cy={y - 1.2} r="1.3" fill="#fff" opacity="0.3" />
          </g>
        ))}
      </g>

      <ellipse cx="63" cy="352" rx="9.5" ry="12" fill={skin} />
      <ellipse cx="237" cy="352" rx="9.5" ry="12" fill={skin} />
      {/* Souliers */}
      <path d="M86 584 Q84 598 96 600 L140 600 Q146 592 138 584 Z" fill="#0B0A09" />
      <path d="M214 584 Q216 598 204 600 L160 600 Q154 592 162 584 Z" fill="#0B0A09" />
      <path d="M92 590 Q110 586 132 590 M208 590 Q190 586 168 590" stroke="#fff" strokeOpacity="0.18" strokeWidth="1.2" fill="none" />
    </svg>
  );
}
