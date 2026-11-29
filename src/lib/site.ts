// Contenu du site : coordonnées, modèles, tarifs. Source : egcreation.fr (voir contenu-egcreation.md).
// Les points marqués "À CONFIRMER" sont incohérents sur le site actuel.

export const site = {
  name: "E-G Création",
  tagline: "Tailleur et retoucheur, Paris 8e",
  tailor: "Eric",
  phone: "06 98 29 18 58",
  phoneHref: "tel:+33698291858",
  email: "contact@egcreation.fr",
  // À CONFIRMER : la page contact du site actuel indique « 2 rue Ponthieu ».
  street: "25 rue de Ponthieu",
  postalCode: "75008",
  city: "Paris",
  // À CONFIRMER : le site actuel affiche trois horaires différents.
  hours: "Du lundi au vendredi, 8h à 19h",
  instagram: "https://www.instagram.com/egcreationfr/",
  facebook: "https://www.facebook.com/Egcreation-Eric/",
} as const;

/** Créneaux proposés à la réservation en ligne (heure de Paris), du lundi au vendredi. */
export const BOOKING_SLOTS = ["09:00", "10:30", "12:00", "14:00", "15:30", "17:00"] as const;

export type ModelCategory = "hommes" | "femmes" | "ceremonie";

export type Model = {
  slug: string;
  name: string;
  detail: string;
  categories: ModelCategory[];
  image: string;
  alt: string;
};

export const models: Model[] = [
  {
    slug: "herring-noir",
    name: "Herring noir classic",
    detail: "Costume deux pièces",
    categories: ["hommes"],
    image: "/images/modeles/herring-noir.jpg",
    alt: "Costume noir deux pièces sur buste de tailleur",
  },
  {
    slug: "cardiff-raye-marine",
    name: "Cardiff rayé bleu marine",
    detail: "Croisé 6 boutons, semi-entoilé",
    categories: ["hommes"],
    image: "/images/modeles/cardiff-raye-marine.jpg",
    alt: "Costume croisé bleu marine à fines rayures",
  },
  {
    slug: "croise-lin-violet",
    name: "Croisé lin et laine",
    detail: "Violet, bleu ciel, rose ou couleur au choix. Tissu léger",
    categories: ["hommes"],
    image: "/images/modeles/croise-lin-violet.jpg",
    alt: "Costume croisé en lin et laine violet",
  },
  {
    slug: "carreaux-bleu",
    name: "Carreaux bleus",
    detail: "Deux pièces, coupe ajustée",
    categories: ["hommes"],
    image: "/images/modeles/carreaux-bleu.jpg",
    alt: "Costume deux pièces à carreaux bleus",
  },
  {
    slug: "carreaux-marron",
    name: "Carreaux marron",
    detail: "Deux pièces, coupe ajustée",
    categories: ["hommes"],
    image: "/images/modeles/carreaux-marron.jpg",
    alt: "Costume croisé marron à carreaux",
  },
  {
    slug: "smoking-noir",
    name: "Smoking noir revers satin",
    detail: "Deux pièces, cérémonie",
    categories: ["hommes", "ceremonie"],
    image: "/images/modeles/smoking-noir.jpg",
    alt: "Smoking noir à revers satin",
  },
  {
    slug: "blazer-brode-ivoire-or",
    name: "Blazer brodé ivoire et or",
    detail: "Veste de cérémonie, col châle",
    categories: ["hommes", "ceremonie"],
    image: "/images/modeles/blazer-brode-ivoire-or.png",
    alt: "Veste de cérémonie ivoire brodée or, col châle",
  },
  {
    slug: "blazer-brode-bleu-blanc",
    name: "Blazer brodé bleu et blanc",
    detail: "Veste de cérémonie, col châle marine",
    categories: ["hommes", "ceremonie"],
    image: "/images/modeles/blazer-brode-bleu-blanc.jpg",
    alt: "Veste blanche à motif brodé bleu, col châle bleu marine",
  },
  {
    slug: "smoking-brode-noir-or",
    name: "Smoking noir brodé or",
    detail: "Veste de soirée, revers satin",
    categories: ["hommes", "ceremonie"],
    image: "/images/modeles/smoking-brode-noir-or.png",
    alt: "Veste de smoking noire à broderie dorée",
  },
  {
    slug: "smoking-brocart-rouge",
    name: "Smoking brocart rouge",
    detail: "Veste de soirée, col châle marine",
    categories: ["hommes", "ceremonie"],
    image: "/images/modeles/smoking-brocart-rouge.png",
    alt: "Veste de smoking en brocart rouge, col châle bleu marine",
  },
  {
    slug: "veste-ceremonie-argent",
    name: "Veste de cérémonie argentée",
    detail: "Motifs géométriques, col châle",
    categories: ["hommes", "ceremonie"],
    image: "/images/modeles/veste-ceremonie-argent.png",
    alt: "Veste de cérémonie argentée à motifs géométriques, col châle",
  },
  {
    slug: "blazer-femme-rouge-rayures",
    name: "Blazer femme rouge à rayures fines",
    detail: "100 % laine, coupe cintrée, couleur au choix",
    categories: ["femmes"],
    image: "/images/modeles/blazer-femme-bordeaux.png",
    alt: "Blazer femme croisé rouge profond à rayures fines",
  },
  {
    slug: "costume-femme-rouge",
    name: "Costume blazer femme rouge",
    detail: "100 % laine, veste et pantalon",
    categories: ["femmes"],
    image: "/images/univers/femme-rouge-piano.jpg",
    alt: "Femme en costume rouge, veste et pantalon, assise près d'un piano",
  },
  {
    slug: "blazer-femme-emeraude",
    name: "Costume blazer femme vert émeraude",
    detail: "100 % laine, un bouton, coupe cintrée",
    categories: ["femmes"],
    image: "/images/modeles/blazer-femme-emeraude.jpg",
    alt: "Blazer femme vert émeraude, coupe cintrée",
  },
];

export type Tarif = { label: string; price: string };

// À CONFIRMER : le site actuel affiche 590, 690 ou 790 € selon les pages pour les costumes.
export const tarifsSurMesure: Tarif[] = [
  { label: "Costume sur mesure", price: "dès 590 €" },
  { label: "Costume semi-entoilé", price: "dès 790 €" },
  { label: "Smoking", price: "dès 690 €" },
  { label: "Pantalon de ville", price: "dès 250 €" },
  { label: "Chino", price: "dès 190 €" },
  { label: "Chemise", price: "dès 140 €" },
];

export const tarifsRetouches: { title: string; rows: Tarif[] }[] = [
  {
    title: "Pantalons",
    rows: [
      { label: "Ourlet, bas simple", price: "15 €" },
      { label: "Ourlet, bas piqué", price: "15 €" },
      { label: "Reprise de ceinture", price: "15 €" },
      { label: "Entrejambe et cuisses", price: "15 €" },
      { label: "Largeur du bas", price: "20 €" },
      { label: "Fermeture", price: "20 €" },
      { label: "Création d'une poche", price: "20 €" },
      { label: "Doublure", price: "40 €" },
    ],
  },
  {
    title: "Jupes",
    rows: [
      { label: "Ceinture de jupe", price: "20 €" },
      { label: "Ceinture et côtés", price: "30 €" },
      { label: "Doublure, jupe droite", price: "30 €" },
      { label: "Doublure, jupe large", price: "40 €" },
    ],
  },
];

/** Extraits exacts des avis Google affichés sur egcreation.fr (relevés le 29/11/2026). */
export const reviews = [
  {
    tag: "Costume sur mesure",
    author: "Sacha Kerrouche",
    text: "Il n’hésite jamais à reprendre un costume autant de fois que nécessaire pour que le tombé soit irréprochable. Ce souci du détail est devenu très rare.",
  },
  {
    tag: "Mariage",
    author: "Samuel Allamy",
    text: "J’ai fait appel à Eric pour mon costume de mariage ainsi que la chemise. Tout est sur mesure et personnalisable.",
  },
  {
    tag: "Retouches",
    author: "Elisa",
    text: "Il connaît tout et sait tout faire. Il a toutes sortes de machines, son atelier est très impressionnant.",
  },
  {
    tag: "Ajustements",
    author: "Frederic Mado",
    text: "J'avais un costume qui avait quelques défauts, il a tout de suite su voir les détails à modifier qui ont fait toute la différence.",
  },
  {
    tag: "Conseil",
    author: "Seb Delmond",
    text: "Eric est un vrai partenaire, donne de bons conseils, écoute les demandes de ses clients.",
  },
];
