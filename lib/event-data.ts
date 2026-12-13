/**
 * The single public data boundary for Event Book pages. Public event content is
 * always read from the event-guest Edge Function; no browser or page reads the
 * Supabase tables directly.
 */
export const PUBLIC_EVENT_ENDPOINT = "/functions/v1/event-guest";

type PublicEventQuery = Record<string, string>;

export async function getPublicEventResource<T>(slug: string, query: PublicEventQuery = {}): Promise<T | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  const search = new URLSearchParams({ slug, ...query });
  try {
    const response = await fetch(`${url}${PUBLIC_EVENT_ENDPOINT}?${search.toString()}`, {
      headers: { apikey: key },
      cache: "no-store",
    });
    if (!response.ok) return null;
    return await response.json() as T;
  } catch {
    return null;
  }
}

export function getPublicEvent<T>(slug: string): Promise<T | null> {
  return getPublicEventResource<T>(slug);
}

export function getPublicEventAlbum<T>(slug: string, albumId: string): Promise<T | null> {
  return getPublicEventResource<T>(slug, { album_id: albumId });
}
