"use client";

import { useId, type CSSProperties } from "react";
import { patternKind } from "@/lib/constants";
import {
  BUTTONS,
  LININGS,
  SHIRTS,
  SHOES,
  TIES,
  hasSatin,
  type AtelierFabric,
  type AtelierStyle,
  type Config,
} from "./options";

/** Mélange deux couleurs hexadécimales (t = 0 : a, t = 1 : b). */
function mix(a: string, b: string, t: number): string {
  const ca = a.slice(1).match(/../g)!.map((h) => parseInt(h, 16));
  const cb = b.slice(1).match(/../g)!.map((h) => parseInt(h, 16));
  return `#${ca.map((v, i) => Math.round(v + (cb[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

/** Motif d'un tissu : photo en pavage miroir (les raccords ne se voient pas), sinon couleur et motif dessiné. */
function Cloth({ id, fabric }: { id: string; fabric: AtelierFabric }) {
  const kind = patternKind(fabric.pattern);
  return (
    <pattern id={id} width={fabric.image ? 64 : 14} height={fabric.image ? 64 : 14} patternUnits="userSpaceOnUse">
      <rect width="100%" height="100%" fill={fabric.color} />
      {fabric.image ? (
        <g>
          <image id={`${id}-s`} href={fabric.image} width="32" height="32" preserveAspectRatio="xMidYMid slice" />
          <use href={`#${id}-s`} transform="translate(64 0) scale(-1 1)" />
          <use href={`#${id}-s`} transform="translate(0 64) scale(1 -1)" />
          <use href={`#${id}-s`} transform="translate(64 64) scale(-1 -1)" />
        </g>
      ) : kind === "brocart" ? (
        <circle cx="7" cy="7" r="2" fill="#c2a36b" opacity=".55" />
      ) : (
        <path d={kind === "raye" ? "M2 0v14" : kind === "carreaux" ? "M2 0v14M0 2h14" : ""} stroke="white" opacity=".31" />
      )}
    </pattern>
  );
}

// Pantalon, dans le repère de la veste (300 × 400, l'ourlet de la veste vers y = 395).
// Proportions d'une silhouette de 1,80 m : le sol tombe vers y = 770.
const WAIST = 300;
const CROTCH = 398;
const KNEE = 545;
const HEM = 748;
/** Demi-largeurs de la jambe vue de face, au genou et à l'ourlet. */
const LEG: Record<Config["trouser"], { knee: number; hem: number }> = {
  droit: { knee: 35, hem: 32 },
  fusele: { knee: 32, hem: 25 },
  large: { knee: 42, hem: 42 },
};

/** La forme et la lumière de la veste sont extraites des photos de la maison. La matière,
 * les revers et les finitions restent indépendants de ces deux calques. En mode `full`,
 * l'ensemble complet : pantalon et souliers sous la veste. */
export function JacketPreview({
  config,
  fabric,
  trouserFabric,
  full = false,
  lapel,
  vest,
  className,
  style,
  detail = false,
  decorative = false,
}: {
  config: Config;
  fabric: AtelierFabric;
  /** Tissu du pantalon s'il est dépareillé ; par défaut celui de la veste. */
  trouserFabric?: AtelierFabric | null;
  full?: boolean;
  lapel: AtelierStyle | null;
  vest: AtelierStyle | null;
  className?: string;
  style?: CSSProperties;
  detail?: boolean;
  decorative?: boolean;
}) {
  const prefix = useId().replace(/[^a-z0-9]/gi, "");
  const id = (name: string) => `${prefix}-${name}`;
  const paint = (name: string) => `url(#${id(name)})`;
  const cross = config.cut === "croise";
  const base = `/images/atelier/${cross ? "croise" : "droit"}`;
  const lining = LININGS[config.lining].color;
  const tie = TIES[config.tie].color;
  const shirt = SHIRTS[config.shirt];
  const button = BUTTONS[config.btn].color ?? fabric.color;
  const lapelKind = lapel?.shape ?? config.lapel;
  const width = Math.min(42, Math.max(19, (lapel?.widthCm ?? (lapel?.name.toLowerCase().includes("large") ? 11 : 8.9)) * 3.2));
  const widthScale = [0.94, 1, 1.07][config.build] * (config.sex === "femme" ? 0.92 : 1);
  const top = cross ? 10 : 4;
  const end = cross ? 159 : 192;
  const closing = cross ? 121 : 150;
  const opening = `M115 ${top} Q150 ${top + 12} 185 ${top} Q177 98 150 ${end} Q124 97 115 ${top}Z`;
  const lapelPath = (side: number) => {
    const x = (n: number) => 150 + side * n;
    const point = `${cross ? closing : 150} ${cross ? 196 : end + 4}`;
    if (lapelKind === "chale")
      return `M${x(35)} ${top} Q${x(61 + width)} 42 ${x(32 + width)} 86 Q${x(18)} 158 ${point} Q${x(22)} 118 ${x(35)} ${top}Z`;
    const edge = lapelKind === "pointe" ? `L${x(47 + width)} 33` : `L${x(43 + width)} 54`;
    return `M${x(35)} ${top} Q${x(41)} 18 ${x(42 + width * 0.48)} 30 L${x(42 + width * 0.32)} 47 ${edge} Q${x(25 + width * 0.25)} 128 ${point} Q${x(23)} 112 ${x(35)} ${top}Z`;
  };
  const buttons = cross
    ? [[99, 151], [200, 151], [119, 201], [181, 201], [120, 254], [181, 254]]
    : config.cut === "smoking"
      ? [[150, 222]]
      : [[150, 222], [151, 263]];
  const [vestClose, vestNeck, vestCount] = (vest?.shape ?? "").split("-");
  const vestRows = Math.min(5, Math.max(1, (Number(vestCount) || 3) / (vestClose === "croise" ? 2 : 1)));

  // Jambes : le bord intérieur passe juste à côté de l'axe au genou.
  const leg = LEG[config.trouser];
  const legX = (side: -1 | 1) => 150 + side * (leg.knee + 3);
  const legPath = (side: -1 | 1) => {
    const c = legX(side);
    const x = (n: number) => c + side * n;
    return `M${150 + side * 86} ${WAIST}
      C${150 + side * 84} ${WAIST + 120} ${x(leg.knee + 2)} ${KNEE - 90} ${x(leg.knee)} ${KNEE}
      L${x(leg.hem)} ${HEM} Q${c} ${HEM + 3} ${x(-leg.hem)} ${HEM} L${x(-leg.knee)} ${KNEE}
      C${150 + side * 3} ${KNEE - 70} ${150 + side * 1.5} ${CROTCH + 26} 150 ${CROTCH} L150 ${WAIST}Z`;
  };
  const cutName = config.cut === "croise" ? "croisée" : config.cut;
  const pants = trouserFabric ?? fabric;

  return (
    <svg
      role={decorative ? undefined : "img"}
      aria-hidden={decorative || undefined}
      aria-label={
        decorative
          ? undefined
          : full
            ? `Aperçu de l'ensemble : veste ${cutName} en ${fabric.name}, pantalon en ${pants.name}, chemise ${shirt.label.toLowerCase()}`
            : `Aperçu de la veste en ${fabric.name}, coupe ${cutName}`
      }
      viewBox={detail ? "111 -5 144 129" : full ? `-30 -18 360 ${HEM + 62}` : "-12 -15 324 430"}
      className={className}
      style={style}
    >
      <defs>
        <clipPath id={id("opening")}>
          <path d={opening} />
        </clipPath>
        <mask id={id("body")} x="0" y="0" width="300" height="400" maskUnits="userSpaceOnUse">
          <image href={`${base}-forme.png`} width="300" height="400" preserveAspectRatio="none" />
        </mask>
        <Cloth id={id("cloth")} fabric={fabric} />
        {full && (
          <>
            {pants !== fabric && <Cloth id={id("tcloth")} fabric={pants} />}
            <clipPath id={id("legs")}>
              <path d={legPath(-1)} />
              <path d={legPath(1)} />
            </clipPath>
            {/* Modelé d'une jambe : flancs dans l'ombre, lumière sur le devant. */}
            <linearGradient id={id("leg")}>
              <stop stopColor="#000" stopOpacity=".44" />
              <stop offset=".26" stopColor="#000" stopOpacity=".06" />
              <stop offset=".46" stopColor="#fff" stopOpacity=".11" />
              <stop offset=".7" stopColor="#000" stopOpacity=".04" />
              <stop offset="1" stopColor="#000" stopOpacity=".42" />
            </linearGradient>
            <linearGradient id={id("under")} x2="0" y2="1">
              <stop stopColor="#000" stopOpacity=".5" />
              <stop offset="1" stopColor="#000" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={id("shoe")} x2="0" y2="1">
              <stop stopColor={mix(SHOES[config.shoes].color, "#ffffff", 0.16)} />
              <stop offset="1" stopColor={SHOES[config.shoes].color} />
            </linearGradient>
            <radialGradient id={id("floor")}>
              <stop stopColor="#171512" stopOpacity=".3" />
              <stop offset="1" stopColor="#171512" stopOpacity="0" />
            </radialGradient>
          </>
        )}
        {shirt.stripe && (
          <pattern id={id("stripe")} width="3.6" height="4" patternUnits="userSpaceOnUse">
            <rect width=".9" height="4" fill={shirt.stripe} />
          </pattern>
        )}
        <linearGradient id={id("silk")} x2=".95" y2=".3">
          <stop stopColor="#0d1016" />
          <stop offset=".44" stopColor="#373940" />
          <stop offset=".56" stopColor="#202127" />
          <stop offset="1" stopColor="#090b10" />
        </linearGradient>
        <linearGradient id={id("roll")}>
          <stop stopColor="#000" stopOpacity=".23" />
          <stop offset=".38" stopColor="#fff" stopOpacity=".1" />
          <stop offset=".79" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".26" />
        </linearGradient>
        <linearGradient id={id("shirt")}>
          <stop stopColor={mix(shirt.color, "#3d3830", 0.26)} />
          <stop offset=".35" stopColor={mix(shirt.color, "#ffffff", 0.3)} />
          <stop offset=".72" stopColor={shirt.color} />
          <stop offset="1" stopColor={mix(shirt.color, "#3d3830", 0.3)} />
        </linearGradient>
      </defs>

      {full && <ellipse cx="150" cy={HEM + 24} rx="104" ry="11" fill={paint("floor")} />}

      <g transform={`translate(150 0) scale(${widthScale} 1) translate(-150 0)`}>
        {full && (
          <g>
            {/* Souliers, sous l'ourlet */}
            {([-1, 1] as const).map((side) => {
              const c = legX(side) + side * 3;
              const w = Math.max(leg.hem, 27);
              return (
                <g key={side}>
                  <path
                    d={`M${c - w} ${HEM - 6} Q${c - w - 6} ${HEM + 16} ${c - w + 8} ${HEM + 21} L${c + w - 8} ${HEM + 21} Q${c + w + 6} ${HEM + 16} ${c + w} ${HEM - 6}Z`}
                    fill={paint("shoe")}
                  />
                  <path d={`M${c - w + 2} ${HEM + 19} H${c + w - 2}`} stroke="#000" strokeOpacity=".5" strokeWidth="2.4" />
                  <path d={`M${c - w + 8} ${HEM + 8} Q${c} ${HEM + 2} ${c + w - 8} ${HEM + 8}`} stroke="#fff" strokeOpacity=".28" strokeWidth="1.3" fill="none" />
                </g>
              );
            })}
            {/* Pantalon : tissu, modelé de chaque jambe, ombre portée de la veste, pli, pinces, revers */}
            <g clipPath={paint("legs")}>
              <rect x="40" y={WAIST} width="220" height={HEM - WAIST + 6} fill={paint(pants !== fabric ? "tcloth" : "cloth")} />
              {([-1, 1] as const).map((side) => {
                const c = legX(side);
                const half = Math.max(leg.knee, leg.hem) + 10;
                return <rect key={side} x={c - half} y={WAIST} width={half * 2} height={HEM - WAIST + 6} fill={paint("leg")} />;
              })}
              <rect x="40" y="350" width="220" height="90" fill={paint("under")} />
              {([-1, 1] as const).map((side) => {
                const c = legX(side);
                const drift = side * (leg.hem - leg.knee) * 0.35;
                return (
                  <g key={side} fill="none">
                    <path d={`M${c - side * 2} 400 L${c + drift} ${HEM}`} stroke="#fff" strokeOpacity=".11" strokeWidth="1.4" />
                    <path d={`M${c - side * 2 + 1.6} 400 L${c + drift + 1.6} ${HEM}`} stroke="#000" strokeOpacity=".2" strokeWidth="1" />
                    {config.pleats && (
                      <path d={`M${c - side * 12} 396 Q${c - side * 11} 432 ${c - side * 8} 470`} stroke="#000" strokeOpacity=".32" strokeWidth="1.1" />
                    )}
                    {config.cuffs ? (
                      <>
                        <rect x={c - 60} y={HEM - 17} width="120" height="20" fill="#000" fillOpacity=".1" />
                        <path d={`M${c - 60} ${HEM - 17} H${c + 60}`} stroke="#000" strokeOpacity=".5" strokeWidth="1.3" />
                        <path d={`M${c - 60} ${HEM - 15.5} H${c + 60}`} stroke="#fff" strokeOpacity=".18" strokeWidth="1" />
                      </>
                    ) : (
                      // Cassure du pantalon sur le soulier
                      <path d={`M${c - leg.hem + 4} ${HEM - 10} Q${c} ${HEM - 18} ${c + leg.hem - 4} ${HEM - 10}`} stroke="#000" strokeOpacity=".18" strokeWidth="2" />
                    )}
                  </g>
                );
              })}
            </g>
            {([-1, 1] as const).map((side) => (
              <path key={side} d={legPath(side)} fill="none" stroke="#171512" strokeOpacity=".22" strokeWidth="1" />
            ))}
          </g>
        )}

        <g mask={paint("body")}>
          <rect width="300" height="400" fill={paint("cloth")} />
          <image href={`${base}-volume.png`} width="300" height="400" preserveAspectRatio="none" />
        </g>
        <path d={opening} fill={paint("shirt")} />
        {shirt.stripe && <path d={opening} fill={paint("stripe")} opacity=".6" />}
        <path
          d={`M121 ${top + 1} Q150 ${top + 9} 179 ${top + 1} Q161 ${top + 24} 150 ${top + 24} Q134 ${top + 18} 121 ${top + 1}Z`}
          fill={mix(shirt.color, "#3d3830", 0.12)}
        />
        {config.neck === "cravate" && (
          <g clipPath={paint("opening")}>
            <path d={`M142 ${top + 21}h16l-4 11 11 167-15 17-15-17 12-167Z`} fill={tie} />
            <path d={`M150 ${top + 32}h4l11 167-15 17Z`} fill="#000" opacity=".16" />
            <path d={`M142 ${top + 21}h16l-4 11h-8Z`} fill="#000" opacity=".18" />
          </g>
        )}
        <path
          d={
            config.collar === "italien"
              ? `M113 ${top}l7 -4 30 22-25 13Z M187 ${top}l-7 -4-30 22 25 13Z`
              : config.collar === "casse"
                ? `M137 ${top + 13}l-10 7 9 3Z M163 ${top + 13}l10 7-9 3Z`
                : `M115 ${top}l6 -3 29 24-17 18Z M185 ${top}l-6 -3-29 24 17 18Z`
          }
          fill={paint("shirt")}
          stroke={mix(shirt.color, "#000000", 0.34)}
          strokeWidth=".65"
        />
        {config.collar === "boutonne" && (
          <g fill={mix(shirt.color, "#000000", 0.32)}>
            <circle cx="135" cy={top + 37} r="1.3" />
            <circle cx="165" cy={top + 37} r="1.3" />
          </g>
        )}
        {config.neck === "noeud" && (
          <g>
            <path d={`M131 ${top + 16}q10 0 19 6 9-6 19-6v15q-10 0-19-6-9 6-19 6Z`} fill={tie} />
            <path d={`M146 ${top + 20}h8v7h-8Z`} fill={tie} stroke="#000" strokeOpacity=".35" strokeWidth=".6" />
          </g>
        )}
        {vest && (
          <g>
            <path
              d={vestNeck === "u" ? `M124 66 Q150 178 176 66 L150 ${end + 2}Z` : `M124 66 L150 133 176 66 150 ${end + 2}Z`}
              fill={paint("cloth")}
              stroke="#171512"
              strokeOpacity=".38"
            />
            {Array.from({ length: vestRows }, (_, i) =>
              (vestClose === "croise" ? [147, 153] : [150]).map((x) => <circle key={`${i}:${x}`} cx={x} cy={136 + i * 5} r="1.7" fill={button} />),
            )}
          </g>
        )}
        <path d={cross ? "M121 194Q113 255 118 389" : "M150 191Q145 256 148 331"} stroke="#171512" strokeOpacity=".36" strokeWidth="1.3" fill="none" />
        {[-1, 1].map((side) => (
          <g key={side}>
            <path d={lapelPath(side)} fill={hasSatin(config) ? paint("silk") : paint("cloth")} />
            <path d={lapelPath(side)} fill={paint("roll")} stroke="#171512" strokeOpacity=".35" strokeWidth=".85" />
          </g>
        ))}
        <path d="M194 120l6-8 4 3 6-6 7 9Z" fill={lining} />
        <path d="M190 120l31-5v4l-31 6Z" fill={paint("cloth")} stroke="#171512" strokeWidth=".6" strokeOpacity=".56" />
        {buttons.map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y + 1} r="4.3" opacity=".36" />
            <circle cx={x} cy={y} r="3.9" fill={button} stroke="#29251f" strokeWidth=".7" />
            <path d={`M${x - 2.5} ${y - 0.7}q.5-2 2.6-2.1`} fill="none" stroke="#fff" opacity=".56" strokeWidth=".7" />
            <path d={`M${x - 0.9} ${y}h1.8`} stroke="#191619" strokeWidth="1.3" strokeLinecap="round" />
          </g>
        ))}
      </g>
    </svg>
  );
}
