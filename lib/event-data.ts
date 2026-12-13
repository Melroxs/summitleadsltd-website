/**
 * One place that talks to the public Event Book API.
 *
 * Every event website, whether the shared design in app/e/[slug] or a bespoke
 * design built for one customer, reads its data here. That keeps the backend
 * contract in one file and keeps each event's data isolated.
 */

export const PUBLIC_EVENT_ENDPOINT = "/functions/v1/event-guest";

export async function getPublicEvent<T>(slug: string, albumId?: string): Promise<T | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  try {
    const query = new URLSearchParams({ slug });
    if (albumId) query.set("album_id", albumId);
    const response = await fetch(`${url}${PUBLIC_EVENT_ENDPOINT}?${query.toString()}`, {
      headers: { apikey: key },
      cache: "no-store",
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}
