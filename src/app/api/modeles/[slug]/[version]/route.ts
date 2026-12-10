import { db } from "@/lib/db";

// Photo d'un modèle envoyée depuis la gestion. L'adresse change avec la photo : on peut la garder en cache longtemps.
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string; version: string }> }) {
  const { slug } = await params;
  const design = await db.design.findUnique({ where: { slug }, select: { photo: true, photoType: true, online: true } });
  if (!design?.photo || !design.photoType || !design.online) return new Response("Introuvable", { status: 404 });
  return new Response(design.photo, {
    headers: { "Content-Type": design.photoType, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
