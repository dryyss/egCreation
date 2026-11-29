// Valeurs autorisées pour les champs à choix de la base (SQLite n'a pas d'enum).

export const NEEDS = {
  costume: "Costume sur mesure",
  mariage: "Tenue de mariage",
  chemise: "Chemise",
  chaussures: "Chaussures",
  retouche: "Retouche",
  essayage: "Essayage",
  retrait: "Retrait",
} as const;
export type Need = keyof typeof NEEDS;
/** Besoins proposés au public dans le formulaire de rendez-vous. */
export const PUBLIC_NEEDS: Need[] = ["costume", "mariage", "chemise", "chaussures", "retouche"];

export const PLACES = {
  atelier: "À l'atelier, Paris 8e",
  domicile: "À mon domicile",
} as const;
export type Place = keyof typeof PLACES;

export const APPOINTMENT_STATUS = {
  demande: "À confirmer",
  confirme: "Confirmé",
  termine: "Terminé",
  annule: "Annulé",
} as const;
export type AppointmentStatus = keyof typeof APPOINTMENT_STATUS;

export const ORDER_STEPS = {
  mesures: "Mesures",
  fabrication: "Fabrication",
  essayage: "Essayage",
  pret: "Prêt à livrer",
  livre: "Livré",
} as const;
export type OrderStep = keyof typeof ORDER_STEPS;

export const ALTERATION_STATUS = {
  a_faire: "À faire",
  en_cours: "En cours",
  pret: "Prêt",
  rendu: "Rendu",
} as const;
export type AlterationStatus = keyof typeof ALTERATION_STATUS;

export const FABRIC_PATTERNS = {
  uni: "Uni",
  raye: "Rayé",
  carreaux: "Carreaux",
  brocart: "Brocart",
} as const;
export type FabricPattern = keyof typeof FABRIC_PATTERNS;

export const FABRIC_FAMILIES = {
  laine: "Laines unies",
  motif: "Rayures et carreaux",
  lin: "Lins",
  ceremonie: "Cérémonie",
} as const;
export type FabricFamily = keyof typeof FABRIC_FAMILIES;

/** Les 17 points de mesure de la fiche client (valeurs en cm). */
export const MEASUREMENTS = {
  encolure: "Encolure",
  poitrine: "Poitrine",
  taille: "Taille",
  bassin: "Bassin",
  epaules: "Épaules",
  carrure_dos: "Carrure dos",
  longueur_dos: "Longueur dos",
  longueur_veste: "Longueur veste",
  manche: "Longueur manche",
  biceps: "Tour de bras",
  poignet: "Poignet",
  ceinture: "Ceinture pantalon",
  cuisse: "Cuisse",
  genou: "Genou",
  bas: "Bas de pantalon",
  entrejambe: "Entrejambe",
  longueur_pantalon: "Longueur pantalon",
} as const;
export type MeasurementKey = keyof typeof MEASUREMENTS;

/** Motif CSS d'un tissu, posé par-dessus sa couleur (background-image). */
export const PATTERN_CSS: Record<FabricPattern, string> = {
  uni: "none",
  raye: "repeating-linear-gradient(90deg, rgba(255,255,255,.3) 0 1px, transparent 1px 8px)",
  carreaux:
    "repeating-linear-gradient(0deg, rgba(0,0,0,.28) 0 1px, transparent 1px 12px), repeating-linear-gradient(90deg, rgba(255,255,255,.26) 0 1px, transparent 1px 12px)",
  brocart: "radial-gradient(circle at 50% 50%, #C9A24A 0 3px, transparent 3.5px)",
};

export function fabricSwatchStyle(color: string, pattern: string): React.CSSProperties {
  const p = (pattern in PATTERN_CSS ? pattern : "uni") as FabricPattern;
  return {
    backgroundColor: color,
    backgroundImage: PATTERN_CSS[p],
    backgroundSize: p === "brocart" ? "12px 12px" : "auto",
  };
}
