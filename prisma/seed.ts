// Données de démonstration : clients, rendez-vous et commandes fictifs. Les tissus servent aussi au site public.
import { PrismaClient } from "@prisma/client";
import { parisDate, isoDay } from "../src/lib/format";

const db = new PrismaClient();

const FABRICS: [string, string, string, string, string, number, number, number][] = [
  ["Laine bleu marine", "#1E2B4A", "uni", "laine", "Super 120", 5, 3, 1],
  ["Laine anthracite", "#3B3F47", "uni", "laine", "Super 150", 5, 3, 1],
  ["Laine noire", "#0F1115", "uni", "laine", "Super 180", 5, 3, 1],
  ["Flanelle gris perle", "#8A8F98", "uni", "laine", "Super 120", 4, 2, 2],
  ["Bordeaux profond", "#5A1826", "uni", "laine", "Super 150", 4, 2, 4],
  ["Vert bouteille", "#1F3D33", "uni", "laine", "Super 150", 4, 2, 4],
  ["Rayure tennis marine", "#27344F", "rayure_fine", "motif", "Super 150", 5, 3, 3],
  ["Rayure craie anthracite", "#33373F", "rayure_fine", "motif", "Super 150", 5, 3, 3],
  ["Rouge à rayures fines", "#8E2430", "rayure_fine", "motif", "Super 120", 3, 3, 5],
  ["Prince-de-galles gris", "#6B7078", "carreaux", "motif", "Super 120", 4, 3, 3],
  ["Carreaux bleus", "#35506B", "carreaux", "motif", "Super 120", 3, 3, 4],
  ["Carreaux marron", "#6A4A32", "carreaux", "motif", "Super 120", 3, 3, 4],
  ["Lin bleu ciel", "#7FA6C9", "uni", "lin", "Lin et laine", 2, 5, 4],
  ["Lin rose", "#D9A5A8", "uni", "lin", "Lin et laine", 2, 5, 5],
  ["Lin sable", "#CDBE9F", "uni", "lin", "Lin", 2, 5, 3],
  ["Vert émeraude", "#1F5A44", "uni", "ceremonie", "Super 150", 4, 3, 5],
  ["Rouge", "#8E2430", "uni", "ceremonie", "Super 150", 3, 3, 5],
  ["Brocart ivoire et or", "#E8E2D2", "brocart", "ceremonie", "Brodé", 5, 2, 5],
];

/** Jour ouvré à J+n (saute samedi et dimanche). SEED_DATE=AAAA-MM-JJ cale la démo sur un autre jour. */
function workday(offset: number): string {
  const d = process.env.SEED_DATE ? new Date(`${process.env.SEED_DATE}T12:00:00`) : new Date();
  const weekend = () => [0, 6].includes(d.getDay());
  while (weekend()) d.setDate(d.getDate() + 1);
  for (let i = 0; i < offset; i++) {
    do d.setDate(d.getDate() + 1);
    while (weekend());
  }
  return isoDay(d);
}

async function main() {
  await db.creation.deleteMany();
  await db.alteration.deleteMany();
  await db.order.deleteMany();
  await db.appointment.deleteMany();
  await db.client.deleteMany();
  // Le catalogue réel (tissus à référence, voir import-tissus.ts) est conservé.
  await db.fabric.deleteMany({ where: { reference: null } });

  const fabrics: Record<string, string> = {};
  for (const [i, [name, color, pattern, family, gamme, formal, light, bold]] of FABRICS.entries()) {
    const f = await db.fabric.create({
      data: { name, color, pattern, family, gamme, formal, light, bold, sortOrder: 1000 + i, online: name !== "Bordeaux profond" },
    });
    fabrics[name] = f.id;
  }

  const marc = await db.client.create({
    data: {
      firstName: "Marc",
      lastName: "Delmas",
      email: "marc.delmas@example.com",
      phone: "06 12 00 00 01",
      notes: "Préfère les vestes légèrement cintrées. Porte la montre à gauche.",
      measuredAt: parisDate("2026-03-12", "10:00"),
      measurements: JSON.stringify({
        encolure: 40, poitrine: 102, taille: 88, bassin: 100, epaules: 46, carrure_dos: 44, longueur_dos: 76,
        longueur_veste: 75, manche: 64, biceps: 33, poignet: 18, ceinture: 86, cuisse: 58, genou: 41, bas: 19,
        entrejambe: 81, longueur_pantalon: 104,
      }),
    },
  });
  const julien = await db.client.create({
    data: { firstName: "Julien", lastName: "Roche", email: "julien.roche@example.com", phone: "06 12 00 00 02", notes: "Mariage prévu en juin." },
  });
  const sophie = await db.client.create({
    data: { firstName: "Sophie", lastName: "Lambert", email: "sophie.lambert@example.com", phone: "06 12 00 00 03", address: "14 avenue de Wagram, 75017 Paris" },
  });
  const antoine = await db.client.create({
    data: { firstName: "Antoine", lastName: "Perrin", phone: "06 12 00 00 04" },
  });
  const david = await db.client.create({
    data: { firstName: "David", lastName: "Marchand", email: "david.marchand@example.com", phone: "06 12 00 00 05" },
  });

  const today = workday(0);
  const appt = (day: string, time: string, data: object) =>
    db.appointment.create({ data: { startsAt: parisDate(day, time), ...(data as any) } });

  await appt(today, "09:00", { need: "mariage", place: "atelier", name: "Julien Roche", phone: julien.phone, status: "confirme", clientId: julien.id, message: "Prise de mesures, costume de mariage" });
  await appt(today, "10:30", { need: "essayage", place: "atelier", name: "Marc Delmas", phone: marc.phone, status: "confirme", clientId: marc.id, durationMin: 15, message: "Essayage, croisé rayure tennis" });
  await appt(today, "14:00", { need: "costume", place: "domicile", address: sophie.address, name: "Sophie Lambert", phone: sophie.phone, status: "confirme", clientId: sophie.id, message: "Prise de mesures, blazer cintré" });
  await appt(today, "17:00", { need: "retrait", place: "atelier", name: "Karim Benali", phone: "06 12 00 00 06", status: "confirme", durationMin: 15, message: "Retrait, ourlets de pantalon" });
  await appt(workday(1), "10:30", {
    need: "costume", place: "atelier", name: "Thomas Girard", phone: "06 12 00 00 07", email: "thomas.girard@example.com",
    creation: "Croisé 6 boutons, laine bleu marine, revers en pointe, boutons nacre, doublure bordeaux, initiales TG",
  });
  await appt(workday(2), "15:30", { need: "chemise", place: "atelier", name: "Nadia Haddad", phone: "06 12 00 00 08" });
  await appt(workday(3), "15:30", { need: "essayage", place: "atelier", name: "Antoine Perrin", phone: antoine.phone, status: "confirme", clientId: antoine.id, durationMin: 15 });

  await db.order.create({
    data: {
      clientId: marc.id, piece: "Costume croisé", fabricId: fabrics["Rayure tennis marine"], fabricLabel: "Rayure tennis marine",
      details: "Croisé 6 boutons, revers en pointe, boutons nacre, doublure bordeaux, initiales MD",
      step: "essayage", fittingAt: parisDate(today, "10:30"), priceCents: 79000, depositCents: 30000, paidCents: 30000,
    },
  });
  await db.order.create({
    data: { clientId: julien.id, piece: "Smoking de mariage", fabricId: fabrics["Laine noire"], fabricLabel: "Laine noire", details: "Col châle satin, nœud papillon", step: "mesures", priceCents: 69000, depositCents: 25000 },
  });
  await db.order.create({
    data: { clientId: sophie.id, piece: "Blazer cintré", fabricId: fabrics["Vert émeraude"], fabricLabel: "Vert émeraude", step: "mesures", priceCents: 59000, depositCents: 20000 },
  });
  await db.order.create({
    data: {
      clientId: antoine.id, piece: "Costume 2 boutons", fabricId: fabrics["Prince-de-galles gris"], fabricLabel: "Prince-de-galles gris",
      step: "fabrication", fittingAt: parisDate(workday(3), "15:30"), priceCents: 79000, depositCents: 30000, paidCents: 30000,
    },
  });
  await db.order.create({
    data: { clientId: david.id, piece: "Costume lin", fabricId: fabrics["Lin bleu ciel"], fabricLabel: "Lin bleu ciel", step: "pret", priceCents: 79000, depositCents: 30000, paidCents: 79000 },
  });

  const alt = (data: object) => db.alteration.create({ data: data as any });
  await alt({ clientName: "Karim Benali", phone: "06 12 00 00 06", garment: "2 pantalons", work: "Ourlets, bas simple", priceCents: 3000, dueAt: parisDate(today, "17:00"), status: "pret" });
  await alt({ clientName: "Claire Morel", phone: "06 12 00 00 09", garment: "Jupe droite", work: "Ceinture et côtés", priceCents: 3000, dueAt: parisDate(workday(1), "12:00"), status: "en_cours" });
  await alt({ clientName: "Marc Delmas", clientId: marc.id, garment: "Pantalon de costume", work: "Largeur du bas", priceCents: 2000, dueAt: parisDate(workday(1), "17:00"), status: "a_faire" });
  await alt({ clientName: "Hugo Lefèvre", garment: "Veste", work: "Doublure", priceCents: 4000, dueAt: parisDate(workday(4), "12:00"), status: "a_faire" });
  await alt({ clientName: "Inès Carré", garment: "Pantalon", work: "Fermeture", priceCents: 2000, dueAt: parisDate(workday(2), "12:00"), status: "a_faire", paid: true });

  await db.creation.create({
    data: {
      userSub: "demo|thomas", email: "thomas.girard@example.com", name: "Thomas Girard", title: "Mon croisé marine",
      summary: "Croisé 6 boutons, laine bleu marine, revers en pointe, boutons nacre, doublure bordeaux, initiales TG",
      config: JSON.stringify({ sex: "homme", build: 1, skin: 1, cut: "croise", fabricId: fabrics["Laine bleu marine"], lapel: "pointe", satin: false, btn: "nacre", lining: 0, neck: "cravate", initials: "TG" }),
      sentAt: new Date(),
    },
  });

  console.log("Base de démonstration prête.");
}

main().finally(() => db.$disconnect());
