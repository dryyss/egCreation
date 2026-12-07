// Questionnaire conseil : 20 questions en 5 thèmes, puis une proposition expliquée.
// La proposition oriente le client ; le tailleur l'affine au rendez-vous.
// Module partagé navigateur / serveur.
import { patternKind } from "./constants";

type Effect = {
  formal?: number;
  light?: number;
  bold?: number;
  /** Votes pour un choix, sous la forme "axe:valeur" (ex. "cut:croise"). Un "-" devant retire un vote. */
  votes?: string[];
};

export type Option = { id: string; label: string; fx?: Effect; why?: string };
export type Question = { id: string; label: string; options: Option[] };
export type Theme = { id: string; title: string; intro: string; questions: Question[] };

export const THEMES: Theme[] = [
  {
    id: "occasion",
    title: "L'occasion",
    intro: "Commençons par ce que ce costume va vivre.",
    questions: [
      {
        id: "occasion",
        label: "Pour quelle occasion souhaitez-vous ce costume ?",
        options: [
          { id: "marie", label: "Mon mariage", fx: { formal: 2, bold: 1, votes: ["family:ceremonie", "lapel:pointe"] }, why: "Pour votre mariage, on cherche une pièce habillée, qui vous distingue des invités sans vous déguiser." },
          { id: "invite", label: "Une cérémonie où je suis invité", fx: { formal: 1, votes: ["family:laine", "tone:blue"] }, why: "Invité à une cérémonie : une tenue soignée que vous reporterez ensuite facilement." },
          { id: "travail", label: "Le travail", fx: { formal: 1, bold: -1, votes: ["family:laine", "cut:droit", "pattern:uni"] }, why: "Pour le travail, la priorité va à un costume sobre, qui tient la journée et se porte souvent." },
          { id: "soiree", label: "Une soirée, un gala", fx: { formal: 2, votes: ["cut:smoking", "cut:smoking", "cut:smoking", "lapel:chale", "neck:noeud", "tone:dark"] }, why: "Pour une soirée habillée, le smoking reste la référence." },
          { id: "plaisir", label: "Le plaisir de bien m'habiller", fx: { formal: -1, bold: 1 }, why: "Sans contrainte d'occasion, on peut se permettre un tissu avec plus de caractère." },
        ],
      },
      {
        id: "saison",
        label: "À quelle saison le porterez-vous surtout ?",
        options: [
          { id: "ete", label: "Printemps et été", fx: { light: 2, votes: ["family:lin", "tone:light"] }, why: "Aux beaux jours, un tissu léger et respirant change tout." },
          { id: "hiver", label: "Automne et hiver", fx: { light: -2, votes: ["family:laine", "tone:dark"] }, why: "Pour la saison froide, une laine plus dense tombe mieux et tient chaud." },
          { id: "annee", label: "Toute l'année", fx: { votes: ["family:laine"] }, why: "Pour un port toute l'année, une laine de poids moyen est le choix sûr." },
        ],
      },
      {
        id: "lieu",
        label: "Dans quel cadre ?",
        options: [
          { id: "interieur", label: "Surtout en intérieur" },
          { id: "exterieur", label: "En extérieur, en plein air", fx: { light: 1, votes: ["tone:light"] } },
          { id: "soir", label: "Plutôt le soir", fx: { formal: 1, votes: ["tone:dark"] } },
          { id: "varie", label: "Un peu de tout" },
        ],
      },
      {
        id: "frequence",
        label: "Combien de fois pensez-vous le porter ?",
        options: [
          { id: "une", label: "Pour une grande occasion", fx: { bold: 1 } },
          { id: "parfois", label: "Quelques fois par an" },
          { id: "semaine", label: "Chaque semaine", fx: { bold: -1, votes: ["family:laine"] } },
          { id: "quotidien", label: "Presque tous les jours", fx: { bold: -2, votes: ["family:laine", "pattern:uni"] }, why: "Porté presque tous les jours, il doit être résistant et facile à associer." },
        ],
      },
    ],
  },
  {
    id: "activite",
    title: "Votre activité",
    intro: "Votre quotidien décide autant que vos goûts.",
    questions: [
      {
        id: "code",
        label: "Quel est le code vestimentaire de votre métier ?",
        options: [
          { id: "strict", label: "Très formel : finance, droit, direction", fx: { formal: 2, bold: -1, votes: ["tone:dark", "pattern:uni"] }, why: "Dans un milieu très formel, les tons sombres et unis sont attendus." },
          { id: "business", label: "Costume courant, sans rigidité", fx: { formal: 1, votes: ["tone:blue"] } },
          { id: "creatif", label: "Libre ou créatif", fx: { formal: -1, bold: 1, votes: ["cut:blazer"] }, why: "Dans un métier sans code strict, une veste qui se porte aussi dépareillée vous servira plus." },
          { id: "aucun", label: "Je ne porte pas de costume au travail" },
        ],
      },
      {
        id: "voyage",
        label: "Vous déplacez-vous souvent avec votre costume ?",
        options: [
          { id: "souvent", label: "Oui, train et avion régulièrement", fx: { votes: ["family:laine", "-family:lin"] }, why: "En déplacement, la laine se froisse bien moins que le lin." },
          { id: "parfois", label: "De temps en temps" },
          { id: "rarement", label: "Rarement" },
        ],
      },
      {
        id: "journee",
        label: "Comment se passe votre journée en costume ?",
        options: [
          { id: "assis", label: "Surtout assis", fx: { votes: ["cut:droit"] }, why: "Assis une bonne partie du temps, une veste droite reste plus confortable qu'un croisé." },
          { id: "debout", label: "Debout, en représentation", fx: { votes: ["cut:croise"] }, why: "Debout et en représentation, le croisé donne de la prestance." },
          { id: "mixte", label: "Un peu des deux" },
        ],
      },
      {
        id: "temperature",
        label: "Côté température, vous êtes plutôt…",
        options: [
          { id: "chaud", label: "Vite trop chaud", fx: { light: 2 }, why: "Vous avez vite chaud : on privilégie les tissus légers." },
          { id: "neutre", label: "Ni l'un ni l'autre" },
          { id: "froid", label: "Frileux", fx: { light: -2 } },
        ],
      },
    ],
  },
  {
    id: "style",
    title: "Votre style",
    intro: "Aucune bonne ou mauvaise réponse : dites ce qui vous ressemble.",
    questions: [
      {
        id: "temperament",
        label: "Comment aimez-vous être habillé ?",
        options: [
          { id: "discret", label: "Discret, sans faute", fx: { bold: -2 } },
          { id: "classique", label: "Élégant et classique", fx: { bold: -1 } },
          { id: "affirme", label: "Avec une touche personnelle", fx: { bold: 1 } },
          { id: "remarque", label: "J'aime qu'on me remarque", fx: { bold: 2 }, why: "Vous aimez être remarqué : on ose la couleur ou le motif." },
        ],
      },
      {
        id: "couleurs",
        label: "Vers quelles couleurs allez-vous naturellement ?",
        options: [
          { id: "sombres", label: "Les sombres : noir, anthracite", fx: { votes: ["tone:dark", "tone:dark"] } },
          { id: "bleus", label: "Les bleus", fx: { votes: ["tone:blue", "tone:blue"] } },
          { id: "clairs", label: "Les tons clairs et naturels", fx: { light: 1, votes: ["tone:light", "tone:light"] } },
          { id: "francs", label: "Les couleurs franches", fx: { bold: 1, votes: ["tone:vivid", "tone:vivid"] } },
        ],
      },
      {
        id: "motifs",
        label: "Et les motifs ?",
        options: [
          { id: "uni", label: "Uni", fx: { votes: ["pattern:uni", "pattern:uni"] } },
          { id: "rayures", label: "Rayures", fx: { votes: ["pattern:raye", "pattern:raye", "family:motif"] } },
          { id: "carreaux", label: "Carreaux", fx: { votes: ["pattern:carreaux", "pattern:carreaux", "family:motif"] } },
          { id: "brode", label: "Brodé ou brocart", fx: { bold: 1, votes: ["pattern:brocart", "pattern:brocart", "family:ceremonie"] } },
          { id: "ouvert", label: "Je me laisse conseiller" },
        ],
      },
      {
        id: "inspiration",
        label: "Quelle allure vous parle le plus ?",
        options: [
          { id: "anglais", label: "Le classique anglais, structuré", fx: { formal: 1, votes: ["cut:droit", "lapel:crante"] } },
          { id: "italien", label: "L'élégance italienne", fx: { votes: ["cut:croise", "lapel:pointe"] }, why: "L'allure italienne que vous aimez, c'est le croisé à revers en pointe." },
          { id: "moderne", label: "Moderne et épuré", fx: { votes: ["cut:droit", "lapel:crante", "btn:ton"] } },
          { id: "soiree", label: "L'esprit soirée", fx: { votes: ["cut:smoking", "lapel:chale"] } },
        ],
      },
    ],
  },
  {
    id: "silhouette",
    title: "Votre silhouette",
    intro: "Pour orienter la coupe. Les vraies mesures sont prises à l'atelier, en 17 points.",
    questions: [
      {
        id: "sexe",
        label: "Ce costume est pour…",
        options: [
          { id: "homme", label: "Un homme" },
          { id: "femme", label: "Une femme" },
        ],
      },
      {
        id: "carrure",
        label: "Votre carrure ?",
        options: [
          { id: "fine", label: "Fine", fx: { votes: ["cut:croise"] }, why: "Sur une carrure fine, le croisé étoffe le buste." },
          { id: "standard", label: "Standard" },
          { id: "athletique", label: "Athlétique ou forte", fx: { votes: ["cut:droit", "lapel:pointe"] }, why: "Sur une carrure marquée, une veste droite allonge la ligne." },
        ],
      },
      {
        id: "taille",
        label: "Votre taille ?",
        options: [
          { id: "petit", label: "Moins de 1,72 m", fx: { votes: ["pattern:raye", "cut:droit"] }, why: "Les lignes verticales et la veste droite allongent la silhouette." },
          { id: "moyen", label: "Entre 1,72 m et 1,85 m" },
          { id: "grand", label: "Plus de 1,85 m", fx: { votes: ["pattern:carreaux", "cut:croise"] } },
        ],
      },
      {
        id: "aisance",
        label: "Comment aimez-vous porter vos vestes ?",
        options: [
          { id: "ajuste", label: "Près du corps" },
          { id: "equilibre", label: "Ni serré ni ample" },
          { id: "aise", label: "Avec de l'aisance" },
        ],
      },
    ],
  },
  {
    id: "finitions",
    title: "Les finitions",
    intro: "Les détails qui font que ce costume est le vôtre.",
    questions: [
      {
        id: "col",
        label: "Au col, vous portez…",
        options: [
          { id: "cravate", label: "Une cravate", fx: { votes: ["neck:cravate", "neck:cravate"] } },
          { id: "noeud", label: "Un nœud papillon", fx: { votes: ["neck:noeud", "neck:noeud"] } },
          { id: "ouvert", label: "Le col ouvert", fx: { formal: -1, votes: ["neck:ouvert", "neck:ouvert"] } },
        ],
      },
      {
        id: "details",
        label: "Les détails, vous les voulez…",
        options: [
          { id: "discrets", label: "Discrets", fx: { votes: ["btn:corne", "lining:sobre"] } },
          { id: "pres", label: "Visibles seulement de près", fx: { votes: ["btn:nacre", "lining:vive"] }, why: "Une doublure de couleur : le détail que vous seul connaissez." },
          { id: "visibles", label: "Qui se remarquent", fx: { bold: 1, votes: ["btn:dore", "lining:vive"] } },
        ],
      },
      {
        id: "garderobe",
        label: "Où en est votre garde-robe ?",
        options: [
          { id: "premier", label: "C'est mon premier costume sur mesure", fx: { bold: -1, votes: ["pattern:uni", "tone:blue"] }, why: "Pour une première pièce sur mesure, un uni bleu marine ou anthracite se porte partout." },
          { id: "classiques", label: "J'ai déjà les classiques", fx: { bold: 1, votes: ["family:motif"] }, why: "Vous avez déjà les classiques : place à un motif ou une couleur." },
          { id: "unique", label: "Je veux une pièce unique", fx: { bold: 2 } },
        ],
      },
      {
        id: "priorite",
        label: "Votre priorité ?",
        options: [
          { id: "durer", label: "Qu'il dure des années", fx: { bold: -1, votes: ["family:laine"] } },
          { id: "leger", label: "Qu'il soit léger et confortable", fx: { light: 1 } },
          { id: "effet", label: "Qu'il fasse de l'effet", fx: { bold: 1 } },
          { id: "polyvalent", label: "Qu'il aille avec tout", fx: { votes: ["pattern:uni"] } },
        ],
      },
    ],
  },
];

export const QUESTION_COUNT = THEMES.reduce((n, t) => n + t.questions.length, 0);

export const CUTS = { droit: "Droit 2 boutons", croise: "Croisé 6 boutons", smoking: "Smoking", blazer: "Blazer" } as const;
export const LAPELS = { crante: "cranté", pointe: "en pointe", chale: "châle" } as const;
export const BUTTONS = { corne: "corne noire", nacre: "nacre", dore: "métal doré", ton: "ton sur ton" } as const;
export const NECKS = { cravate: "cravate", noeud: "nœud papillon", ouvert: "col ouvert" } as const;
/** Même ordre que les doublures de l'atelier de création. */
export const LININGS = ["bordeaux", "bleu roi", "or", "vert sapin", "ivoire", "noire"] as const;

export type FabricLite = {
  id: string;
  name: string;
  color: string;
  pattern: string;
  image: string | null;
  family: string;
  gamme: string;
  formal: number;
  light: number;
  bold: number;
};

export type Answers = Record<string, string>;

export type Proposal = {
  sex: "homme" | "femme";
  cut: keyof typeof CUTS;
  lapel: keyof typeof LAPELS;
  btn: keyof typeof BUTTONS;
  neck: keyof typeof NECKS;
  lining: number;
  fabrics: FabricLite[];
  scores: { formal: number; light: number; bold: number };
  reasons: string[];
  /** Lien vers l'atelier de création pré-rempli avec le premier tissu. */
  atelierHref: string;
  /** Texte joint à la demande de rendez-vous, pour le tailleur. */
  note: string;
};

const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n)));

/** Luminosité perçue d'une couleur hexadécimale, de 0 (noir) à 1 (blanc). */
function luminance(hex: string): number {
  const n = parseInt(hex.replace("#", ""), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

/** Famille de couleur d'un tissu, déduite de son code hexadécimal. */
function tone(hex: string): "dark" | "blue" | "light" | "vivid" {
  const n = parseInt(hex.replace("#", ""), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const sat = max === 0 ? 0 : (max - min) / max;
  if (lum > 0.62) return "light";
  if (b === max && sat > 0.25) return "blue";
  if (sat > 0.45 && lum > 0.2) return "vivid";
  return "dark";
}

export function recommend(answers: Answers, fabrics: FabricLite[]): Proposal {
  let formal = 0;
  let light = 0;
  let bold = 0;
  const votes: Record<string, number> = {};
  const reasons: string[] = [];
  const noteLines: string[] = [];

  for (const theme of THEMES) {
    for (const q of theme.questions) {
      const opt = q.options.find((o) => o.id === answers[q.id]);
      if (!opt) continue;
      noteLines.push(`${q.label} ${opt.label}`);
      formal += opt.fx?.formal ?? 0;
      light += opt.fx?.light ?? 0;
      bold += opt.fx?.bold ?? 0;
      for (const v of opt.fx?.votes ?? []) {
        if (v.startsWith("-")) votes[v.slice(1)] = (votes[v.slice(1)] ?? 0) - 1;
        else votes[v] = (votes[v] ?? 0) + 1;
      }
      if (opt.why) reasons.push(opt.why);
    }
  }

  const scores = { formal: clamp(3 + formal / 2), light: clamp(3 + light / 2), bold: clamp(3 + bold / 2) };
  const best = <T extends string>(axis: string, choices: readonly T[], fallback: T): T =>
    choices.reduce((a, c) => ((votes[`${axis}:${c}`] ?? 0) > (votes[`${axis}:${a}`] ?? 0) ? c : a), fallback);

  const cut = best("cut", ["droit", "croise", "smoking", "blazer"] as const, "droit");
  // Le smoking appelle le col châle, le croisé le revers en pointe : ce sont les usages du métier.
  const lapel = cut === "smoking" ? "chale" : cut === "croise" ? "pointe" : best("lapel", ["crante", "pointe"] as const, "crante");
  const btn = best("btn", ["corne", "nacre", "dore", "ton"] as const, "corne");
  const neck = cut === "smoking" ? "noeud" : best("neck", ["cravate", "noeud", "ouvert"] as const, "cravate");
  const vive = (votes["lining:vive"] ?? 0) > (votes["lining:sobre"] ?? 0);
  const lining = vive ? (scores.bold >= 4 ? 2 : 0) : scores.formal >= 4 ? 5 : 1;

  const ranked = fabrics
    .map((f) => ({
      f,
      score:
        -(Math.abs(f.formal - scores.formal) + Math.abs(f.light - scores.light) + Math.abs(f.bold - scores.bold)) +
        1.5 * (votes[`family:${f.family}`] ?? 0) +
        1.5 * (votes[`pattern:${patternKind(f.pattern)}`] ?? 0) +
        1 * (votes[`tone:${tone(f.color)}`] ?? 0) +
        // Un smoking se taille d'abord dans un noir ou un bleu nuit.
        (cut === "smoking" ? 3 * (1 - Math.min(1, luminance(f.color) * 6)) : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.f);

  const sex = answers.sexe === "femme" ? "femme" : "homme";
  const params = new URLSearchParams({ sex, cut, lapel, btn, neck, lining: String(lining) });
  if (ranked[0]) params.set("fabricId", ranked[0].id);

  const summary = `${CUTS[cut]}, revers ${LAPELS[lapel]}, boutons ${BUTTONS[btn]}, ${NECKS[neck]}, doublure ${LININGS[lining]}`;
  const note = [
    `Proposition du questionnaire conseil : ${summary}.`,
    ranked.length ? `Tissus suggérés : ${ranked.map((f) => f.name).join(", ")}.` : "",
    "Réponses :",
    ...noteLines.map((l) => `- ${l}`),
  ]
    .filter(Boolean)
    .join("\n");

  return {
    sex,
    cut,
    lapel,
    btn,
    neck,
    lining,
    fabrics: ranked,
    scores,
    reasons: reasons.slice(0, 5),
    atelierHref: `/atelier?${params}`,
    note,
  };
}
