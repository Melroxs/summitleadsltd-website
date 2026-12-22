import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";

const url = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

function page(message: string, status: number) {
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Event Book album download</title><body style="font:16px system-ui;max-width:640px;margin:12vh auto;padding:24px;color:#172033"><h1>Final album download</h1><p>${message}</p><p><a href="https://summitleadsltd.com/services/event-experiences">The Event Book · Summit Leads</a></p></body></html>`, {
    status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method !== "GET") return page("This download link only supports GET requests.", 405);
  const slug = (new URL(req.url).searchParams.get("slug") || "").trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return page("The event link is invalid.", 400);

  const { data: event, error: eventError } = await admin.from("events")
    .select("id, event_name, status, page_expires_at").eq("slug", slug).maybeSingle();
  if (eventError || !event || event.status !== "live") return page("This event album is not currently available.", 404);
  if (event.page_expires_at && Date.now() >= new Date(event.page_expires_at).getTime()) {
    return page("This event's hosting period has ended. Please contact Summit Leads for assistance.", 410);
  }

  const { data: archive, error: archiveError } = await admin.from("event_final_albums")
    .select("id, object_path, asset_count, expires_at")
    .eq("event_id", event.id).gt("expires_at", new Date().toISOString())
    .order("generated_at", { ascending: false }).limit(1).maybeSingle();
  if (archiveError || !archive) return page("The organiser has not published the final approved digital album for download yet. Please check back later.", 404);

  const { count: pendingCount, error: pendingError } = await admin.from("memory_items")
    .select("id", { count: "exact", head: true }).eq("event_id", event.id).eq("moderation_status", "pending");
  const { count: approvedCount, error: approvedError } = await admin.from("memory_items")
    .select("id", { count: "exact", head: true }).eq("event_id", event.id).eq("moderation_status", "approved").not("object_path", "is", null);
  if (pendingError || approvedError) return page("We could not verify the album's approval status. Please try again shortly.", 503);
  if ((pendingCount || 0) > 0 || (approvedCount || 0) !== archive.asset_count) {
    return page("The approved collection has changed since this archive was published. The organiser must review and republish the final album before it can be downloaded.", 409);
  }

  const remaining = Math.max(1, Math.floor((new Date(archive.expires_at).getTime() - Date.now()) / 1000));
  const { data: signed, error: signError } = await admin.storage.from("event-final-albums")
    .createSignedUrl(archive.object_path, Math.min(300, remaining), { download: `${event.event_name.replace(/[^a-zA-Z0-9 -]/g, "").trim().replace(/\\s+/g, "-") || "Event"}-final-digital-album.zip` });
  if (signError || !signed?.signedUrl) return page("The final album is temporarily unavailable. Please contact Summit Leads.", 503);
  return new Response(null, { status: 302, headers: { Location: signed.signedUrl, "Cache-Control": "no-store" } });
});
