// Avis Google en direct, lus dans la fiche de l'établissement (Places API).
// Sans GOOGLE_PLACES_API_KEY et GOOGLE_PLACE_ID, ou si Google ne répond pas, le site garde la sélection de site.ts.
import { reviews as selection } from "./site";

export type Review = { author: string; text: string; tag?: string; when?: string };
export type Reviews = { live: boolean; rating?: number; count?: number; url?: string; items: Review[] };

const MAX_LENGTH = 320;

/** Coupe un avis long à la fin d'un mot. */
function shorten(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= MAX_LENGTH) return clean;
  return `${clean.slice(0, clean.lastIndexOf(" ", MAX_LENGTH))}…`;
}

type PlaceReview = {
  rating?: number;
  text?: { text?: string };
  originalText?: { text?: string };
  relativePublishTimeDescription?: string;
  authorAttribution?: { displayName?: string };
};

export async function getReviews(): Promise<Reviews> {
  const fallback: Reviews = { live: false, items: selection };
  const key = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;
  if (!key || !placeId) return fallback;

  try {
    const response = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=fr`, {
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "rating,userRatingCount,googleMapsUri,reviews" },
      // Une lecture par jour suffit, et garde l'usage de l'API dans la tranche gratuite.
      next: { revalidate: 86_400 },
    });
    if (!response.ok) {
      console.error("Avis Google indisponibles :", response.status);
      return fallback;
    }
    const place: { rating?: number; userRatingCount?: number; googleMapsUri?: string; reviews?: PlaceReview[] } =
      await response.json();

    // On ne met en avant que les avis rédigés, de 4 étoiles et plus.
    const items = (place.reviews ?? [])
      .map((r) => ({
        rating: r.rating ?? 0,
        author: r.authorAttribution?.displayName ?? "",
        text: shorten(r.originalText?.text ?? r.text?.text ?? ""),
        when: r.relativePublishTimeDescription,
      }))
      .filter((r) => r.rating >= 4 && r.author && r.text.length > 20)
      .map(({ author, text, when }) => ({ author, text, when }));
    if (items.length === 0) return fallback;

    return { live: true, rating: place.rating, count: place.userRatingCount, url: place.googleMapsUri, items };
  } catch (error) {
    console.error("Avis Google indisponibles :", error);
    return fallback;
  }
}
