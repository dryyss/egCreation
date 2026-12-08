"use client";

import { useId, type CSSProperties } from "react";
import { patternKind } from "@/lib/constants";
import { BUTTONS, LININGS, hasSatin, type AtelierFabric, type AtelierStyle, type Config } from "./options";

/** La forme et la lumière sont extraites des photos de la maison. La matière,
 * les revers et les finitions restent indépendants de ces deux calques. */
export function JacketPreview({ config, fabric, lapel, vest, className, style, detail = false, decorative = false }: {
  config: Config;
  fabric: AtelierFabric;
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
  const button = BUTTONS[config.btn].color ?? fabric.color;
  const kind = patternKind(fabric.pattern);
  const lapelKind = lapel?.shape ?? config.lapel;
  const width = Math.min(42, Math.max(19, (lapel?.widthCm ?? (lapel?.name.toLowerCase().includes("large") ? 11 : 8.9)) * 3.2));
  const widthScale = [0.94, 1, 1.07][config.build] * (config.sex === "femme" ? .92 : 1);
  const top = cross ? 10 : 4;
  const end = cross ? 159 : 192;
  const closing = cross ? 121 : 150;
  const opening = `M115 ${top} Q150 ${top+12} 185 ${top} Q177 98 150 ${end} Q124 97 115 ${top}Z`;
  const lapelPath = (side: number) => {
    const x = (n: number) => 150 + side * n;
    const point = `${cross ? closing : 150} ${cross ? 196 : end + 4}`;
    if (lapelKind === "chale") return `M${x(35)} ${top} Q${x(61 + width)} 42 ${x(32 + width)} 86 Q${x(18)} 158 ${point} Q${x(22)} 118 ${x(35)} ${top}Z`;
    const edge = lapelKind === "pointe" ? `L${x(47 + width)} 33` : `L${x(43 + width)} 54`;
    return `M${x(35)} ${top} Q${x(41)} 18 ${x(42 + width * .48)} 30 L${x(42 + width * .32)} 47 ${edge} Q${x(25 + width * .25)} 128 ${point} Q${x(23)} 112 ${x(35)} ${top}Z`;
  };
  const buttons = cross ? [[99,151],[200,151],[119,201],[181,201],[120,254],[181,254]] :
    config.cut === "smoking" ? [[150,222]] : [[150,222],[151,263]];
  const [vestClose, vestNeck, vestCount] = (vest?.shape ?? "").split("-");
  const vestRows = Math.min(5, Math.max(1, (Number(vestCount) || 3) / (vestClose === "croise" ? 2 : 1)));
  return (
    <svg role={decorative ? undefined : "img"} aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : `Aperçu de la veste en ${fabric.name}, coupe ${config.cut === "croise" ? "croisée" : config.cut}`}
      viewBox={detail ? "111 -5 144 129" : "-12 -15 324 430"} className={className} style={style}>
      <defs>
        <clipPath id={id("opening")}><path d={opening}/></clipPath>
        <mask id={id("body")} x="0" y="0" width="300" height="400" maskUnits="userSpaceOnUse">
          <image href={`${base}-forme.png`} width="300" height="400" preserveAspectRatio="none" />
        </mask>
        <pattern id={id("cloth")} width={fabric.image ? 64 : 14} height={fabric.image ? 64 : 14} patternUnits="userSpaceOnUse">
          <rect width="100%" height="100%" fill={fabric.color}/>
          {fabric.image ? (
            <g>
              <image id={id("sample")} href={fabric.image} width="32" height="32" preserveAspectRatio="xMidYMid slice"/>
              <use href={`#${id("sample")}`} transform="translate(64 0) scale(-1 1)"/>
              <use href={`#${id("sample")}`} transform="translate(0 64) scale(1 -1)"/>
              <use href={`#${id("sample")}`} transform="translate(64 64) scale(-1 -1)"/>
            </g>
          ) : kind === "brocart" ? <circle cx="7" cy="7" r="2" fill="#c2a36b" opacity=".55"/> :
            <path d={kind === "raye" ? "M2 0v14" : kind === "carreaux" ? "M2 0v14M0 2h14" : ""} stroke="white" opacity=".31"/>}
        </pattern>
        <linearGradient id={id("silk")} x2=".95" y2=".3">
          <stop stopColor="#0d1016"/><stop offset=".44" stopColor="#373940"/><stop offset=".56" stopColor="#202127"/><stop offset="1" stopColor="#090b10"/>
        </linearGradient>
        <linearGradient id={id("roll")}>
          <stop stopColor="#000" stopOpacity=".23"/><stop offset=".38" stopColor="#fff" stopOpacity=".1"/><stop offset=".79" stopColor="#fff" stopOpacity="0"/><stop offset="1" stopColor="#000" stopOpacity=".26"/>
        </linearGradient>
        <linearGradient id={id("shirt")}>
          <stop stopColor="#c5c0b9"/><stop offset=".35" stopColor="#faf8f3"/><stop offset=".72" stopColor="#ece9e2"/><stop offset="1" stopColor="#b8b2a8"/>
        </linearGradient>
      </defs>
      <g transform={`translate(150 0) scale(${widthScale} 1) translate(-150 0)`}>
        <g mask={paint("body")}>
          <rect width="300" height="400" fill={paint("cloth")}/>
          <image href={`${base}-volume.png`} width="300" height="400" preserveAspectRatio="none"/>
        </g>
        <path d={opening} fill={paint("shirt")}/>
        <path d={`M121 ${top+1} Q150 ${top+9} 179 ${top+1} Q161 ${top+24} 150 ${top+24} Q134 ${top+18} 121 ${top+1}Z`} fill="#ded9d1"/>
        {config.neck === "cravate" && <path clipPath={paint("opening")} d={`M142 ${top+21}h16l-4 11 11 167-15 17-15-17 12-167Z`} fill={lining}/>}
        <path d={`M115 ${top}l6 -3 29 24-17 18Z M185 ${top}l-6 -3-29 24 17 18Z`} fill={paint("shirt")} stroke="#a9a198" strokeWidth=".65"/>
        {config.neck === "noeud" && <path d={`M131 ${top+16}q10 0 19 6 9-6 19-6v15q-10 0-19-6-9 6-19 6Z`} fill="#171619"/>}
        {vest && <g>
          <path d={vestNeck === "u" ? `M124 66 Q150 178 176 66 L150 ${end+2}Z` : `M124 66 L150 133 176 66 150 ${end+2}Z`} fill={paint("cloth")} stroke="#171512" strokeOpacity=".38"/>
          {Array.from({ length: vestRows }, (_,i) => (vestClose === "croise" ? [147,153] : [150]).map(x =>
            <circle key={`${i}:${x}`} cx={x} cy={136+i*5} r="1.7" fill={button}/>))}
        </g>}
        <path d={cross ? "M121 194Q113 255 118 389" : "M150 191Q145 256 148 331"} stroke="#171512" strokeOpacity=".36" strokeWidth="1.3" fill="none"/>
        {[-1,1].map(side => <g key={side}>
          <path d={lapelPath(side)} fill={hasSatin(config) ? paint("silk") : paint("cloth")}/>
          <path d={lapelPath(side)} fill={paint("roll")} stroke="#171512" strokeOpacity=".35" strokeWidth=".85"/>
        </g>)}
        <path d="M194 120l6-8 4 3 6-6 7 9Z" fill={lining}/>
        <path d="M190 120l31-5v4l-31 6Z" fill={paint("cloth")} stroke="#171512" strokeWidth=".6" strokeOpacity=".56"/>
        {buttons.map(([x,y]) => <g key={`${x}-${y}`}>
          <circle cx={x} cy={y+1} r="4.3" opacity=".36"/>
          <circle cx={x} cy={y} r="3.9" fill={button} stroke="#29251f" strokeWidth=".7"/>
          <path d={`M${x-2.5} ${y-.7}q.5-2 2.6-2.1`} fill="none" stroke="#fff" opacity=".56" strokeWidth=".7"/>
          <path d={`M${x-.9} ${y}h1.8`} stroke="#191619" strokeWidth="1.3" strokeLinecap="round"/>
        </g>)}
      </g>
    </svg>
  );
}
