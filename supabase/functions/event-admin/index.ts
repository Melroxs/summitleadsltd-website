import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";

const url = Deno.env.get("SUPABASE_URL")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

const allowedOrigins = new Set(["https://summitleadsltd.com", "https://www.summitleadsltd.com"]);
function headers(origin: string | null) {
  const preview = !!origin && /^https:\/\/[a-z0-9-]+-melroxs-projects\.vercel\.app$/.test(origin);
  const demo = !!origin && /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin);
  return {
    "Access-Control-Allow-Origin": origin && (allowedOrigins.has(origin) || preview || demo) ? origin : "https://summitleadsltd.com",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  };
}
function reply(data: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(data), { status, headers: { ...headers(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
function normalizeTheme(value: unknown) {
  const ids = new Set(["midnight-gold", "ivory-bloom", "garden-party", "modern-minimal", "confetti-pop", "corporate-noir"]);
  const id = value && typeof value === "object" ? String((value as Record<string, unknown>).id || "") : "";
  const themes: Record<string, Record<string, unknown>> = {
    "midnight-gold": { id: "midnight-gold", name: "Midnight Gold", mood: "Elegant, timeless and premium", fontStyle: "editorial", backgroundStyle: "midnight", palette: { background: "#080b12", surface: "#121a27", text: "#f6f3ed", muted: "#aeb7c1", accent: "#d6bf88", accentSoft: "#eadfc4" } },
    "ivory-bloom": { id: "ivory-bloom", name: "Ivory Bloom", mood: "Romantic, gentle and refined", fontStyle: "classic", backgroundStyle: "ivory", palette: { background: "#fbf7f1", surface: "#fffdf9", text: "#382f31", muted: "#84777a", accent: "#b77e83", accentSoft: "#ead5d2" } },
    "garden-party": { id: "garden-party", name: "Garden Party", mood: "Fresh, relaxed and organic", fontStyle: "classic", backgroundStyle: "garden", palette: { background: "#f3f4ec", surface: "#fbfcf7", text: "#26372e", muted: "#6f8074", accent: "#718b69", accentSoft: "#dce6d5" } },
    "modern-minimal": { id: "modern-minimal", name: "Modern Minimal", mood: "Clean, modern and understated", fontStyle: "modern", backgroundStyle: "minimal", palette: { background: "#f4f5f6", surface: "#ffffff", text: "#171b20", muted: "#68727d", accent: "#397b88", accentSoft: "#d9e9eb" } },
    "confetti-pop": { id: "confetti-pop", name: "Confetti Pop", mood: "Joyful, colourful and youthful", fontStyle: "playful", backgroundStyle: "confetti", palette: { background: "#fff8ef", surface: "#ffffff", text: "#29243a", muted: "#777187", accent: "#e2765b", accentSoft: "#f9dfd4" } },
    "corporate-noir": { id: "corporate-noir", name: "Corporate Noir", mood: "Executive, composed and contemporary", fontStyle: "modern", backgroundStyle: "corporate", palette: { background: "#111820", surface: "#1b2732", text: "#f1f4f6", muted: "#a4b0bb", accent: "#78a9b3", accentSoft: "#c8e0e2" } },
  };
  return ids.has(id) ? themes[id] : themes["midnight-gold"];
}

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: headers(origin) });
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!token) return reply({ error: "Please sign in to manage your events." }, 401, origin);

  const authClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  const user = authData?.user;
  if (authError || !user) return reply({ error: "Your session has expired. Please sign in again." }, 401, origin);

  const requestUrl = new URL(req.url);
  if (req.method === "GET") {
    const action = requestUrl.searchParams.get("action") || "list";
    if (action === "list") {
      const { data, error } = await admin.from("events")
        .select("id, slug, event_name, event_type, event_date, venue, status, guest_upload_enabled, theme_config, created_at")
        .eq("owner_id", user.id).order("created_at", { ascending: false });
      if (error) return reply({ error: "Could not load your events." }, 500, origin);
      const eventIds = (data || []).map((event) => event.id);
      let counts: Record<string, { pending: number; approved: number }> = {};
      if (eventIds.length) {
        const { data: items } = await admin.from("memory_items").select("event_id, moderation_status").in("event_id", eventIds);
        for (const item of items || []) {
          counts[item.event_id] ||= { pending: 0, approved: 0 };
          if (item.moderation_status === "pending") counts[item.event_id].pending++;
          if (item.moderation_status === "approved") counts[item.event_id].approved++;
        }
      }
      return reply({ events: (data || []).map((event) => ({ ...event, counts: counts[event.id] || { pending: 0, approved: 0 }, guest_url: `https://summitleadsltd.com/e/${event.slug}` })) }, 200, origin);
    }
    if (action === "memories") {
      const eventId = requestUrl.searchParams.get("event_id") || "";
      const { data: event } = await admin.from("events").select("id").eq("id", eventId).eq("owner_id", user.id).maybeSingle();
      if (!event) return reply({ error: "Event not found." }, 404, origin);
      const status = requestUrl.searchParams.get("status") || "pending";
      let query = admin.from("memory_items")
        .select("id, contributor_name, message, media_kind, object_path, moderation_status, created_at, contributor_album_id")
        .eq("event_id", eventId)
        .order("created_at", { ascending: false }).limit(200);
      if (status !== "all") query = query.eq("moderation_status", status);
      const { data, error } = await query;
      if (error) return reply({ error: "Could not load event memories." }, 500, origin);

      const { data: albums, error: albumsError } = await admin.from("contributor_albums")
        .select("id, album_title, first_name, last_name, created_at")
        .eq("event_id", eventId)
        .order("created_at", { ascending: true });
      if (albumsError) return reply({ error: "Could not load albums." }, 500, origin);

      const albumMap = new Map((albums || []).map((a) => [a.id, a]));
      const paths = (data || []).filter((item) => item.object_path).map((item) => item.object_path);
      const signed = paths.length ? await admin.storage.from("event-memories").createSignedUrls(paths, 3600) : { data: [] };
      const signedMap = new Map((signed.data || []).map((item) => [item.path, item.signedUrl]));

      return reply({
        memories: (data || []).map((item) => {
          const album = item.contributor_album_id ? albumMap.get(item.contributor_album_id) : null;
          return {
            ...item,
            album_title: album?.album_title || null,
            media_url: item.object_path ? signedMap.get(item.object_path) || null : null,
          };
        }),
        albums: (albums || []).map((a) => ({
          id: a.id,
          album_title: a.album_title,
          first_name: a.first_name || "",
          last_name: a.last_name || "",
        })),
      }, 200, origin);
    }
    return reply({ error: "Unknown action." }, 400, origin);
  }

  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405, origin);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ error: "Invalid request body." }, 400, origin); }

  if (body.action === "create") {
    const eventName = String(body.event_name || "").trim().slice(0, 120);
    const eventType = String(body.event_type || "").trim().slice(0, 60);
    if (eventName.length < 2 || eventType.length < 2) return reply({ error: "Please provide an event name and event type." }, 400, origin);
    const baseSlug = slugify(String(body.slug || eventName)) || "event";
    const slug = `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;
    const { data, error } = await admin.from("events").insert({
      owner_id: user.id,
      slug,
      event_name: eventName,
      event_type: eventType,
      event_date: body.event_date || null,
      venue: String(body.venue || "").trim().slice(0, 180) || null,
      welcome_message: String(body.welcome_message || "").trim().slice(0, 1200) || null,
      theme_config: normalizeTheme(body.theme_config),
      status: "draft",
      guest_upload_enabled: true,
    }).select("id, slug, event_name, event_type, event_date, venue, status, guest_upload_enabled, created_at").single();
    if (error) return reply({ error: "Could not create the event. Please check the details and try again." }, 500, origin);
    return reply({ event: { ...data, guest_url: `https://summitleadsltd.com/e/${data.slug}` } }, 201, origin);
  }

  if (body.action === "update") {
    const eventId = String(body.event_id || "");
    const { data: event } = await admin.from("events").select("id").eq("id", eventId).eq("owner_id", user.id).maybeSingle();
    if (!event) return reply({ error: "Event not found." }, 404, origin);
    const updates: Record<string, unknown> = {};
    for (const field of ["event_name", "event_type", "event_date", "venue", "welcome_message", "status", "guest_upload_enabled"]) {
      if (body[field] !== undefined) updates[field] = body[field];
    }
    if (body.theme_config !== undefined) updates.theme_config = normalizeTheme(body.theme_config);
    if (updates.status && !["draft", "live", "archived"].includes(String(updates.status))) return reply({ error: "Invalid event status." }, 400, origin);
    const { data, error } = await admin.from("events").update(updates).eq("id", eventId)
      .select("id, slug, event_name, event_type, event_date, venue, status, guest_upload_enabled").single();
    if (error) return reply({ error: "Could not update this event." }, 500, origin);
    return reply({ event: data }, 200, origin);
  }

  if (body.action === "delete") {
    const eventId = String(body.event_id || "");
    if (!eventId) return reply({ error: "Choose an event to delete." }, 400, origin);

    const { data: event, error: eventLookupError } = await admin.from("events")
      .select("id, event_name").eq("id", eventId).eq("owner_id", user.id).maybeSingle();
    if (eventLookupError) return reply({ error: "Could not verify event ownership." }, 500, origin);
    if (!event) return reply({ error: "Event not found." }, 404, origin);

    const { data: memories, error: memoriesError } = await admin.from("memory_items")
      .select("object_path").eq("event_id", eventId);
    if (memoriesError) return reply({ error: "Could not prepare this event for deletion." }, 500, origin);

    const objectPaths = (memories || []).map((item) => item.object_path).filter((path): path is string => !!path);
    for (let index = 0; index < objectPaths.length; index += 100) {
      const { error: storageError } = await admin.storage.from("event-memories")
        .remove(objectPaths.slice(index, index + 100));
      if (storageError) return reply({ error: "Could not remove all uploaded event files. The event has been kept; please try again." }, 500, origin);
    }

    await admin.from("memory_items").delete().eq("event_id", eventId);
    await admin.from("contributor_albums").delete().eq("event_id", eventId);

    const { error: deleteError } = await admin.from("events").delete()
      .eq("id", eventId).eq("owner_id", user.id);
    if (deleteError) return reply({ error: "Uploaded files were removed, but the event record could not be deleted. Please retry." }, 500, origin);

    return reply({ success: true, deleted_event_id: eventId }, 200, origin);
  }

  if (body.action === "create_album") {
    const eventId = String(body.event_id || "");
    const albumTitle = String(body.album_title || "").trim().slice(0, 100);
    if (!eventId || albumTitle.length < 1) return reply({ error: "Provide an event and album title." }, 400, origin);
    const { data: event } = await admin.from("events").select("id").eq("id", eventId).eq("owner_id", user.id).maybeSingle();
    if (!event) return reply({ error: "Event not found." }, 404, origin);
    const { data, error } = await admin.from("contributor_albums").insert({
      event_id: eventId,
      album_title: albumTitle,
      first_name: "Organiser",
      last_name: "Album",
    }).select("id, album_title, first_name, last_name").single();
    if (error) return reply({ error: "Could not create album." }, 500, origin);
    return reply({ album: data }, 201, origin);
  }

  if (body.action === "move_memory") {
    const memoryId = String(body.memory_id || "");
    const albumId = String(body.album_id || "");
    if (!memoryId || !albumId) return reply({ error: "Choose a contribution and destination album." }, 400, origin);
    const { data: item } = await admin.from("memory_items").select("id, event_id, moderation_status").eq("id", memoryId).maybeSingle();
    if (!item) return reply({ error: "Contribution not found." }, 404, origin);
    const { data: event } = await admin.from("events").select("id").eq("id", item.event_id).eq("owner_id", user.id).maybeSingle();
    if (!event) return reply({ error: "Contribution not found." }, 404, origin);
    const { data: album } = await admin.from("contributor_albums").select("id").eq("id", albumId).eq("event_id", item.event_id).maybeSingle();
    if (!album) return reply({ error: "Album does not belong to this event." }, 400, origin);
    const { error } = await admin.from("memory_items").update({ contributor_album_id: albumId }).eq("id", memoryId);
    if (error) return reply({ error: "Could not move contribution." }, 500, origin);
    return reply({ success: true }, 200, origin);
  }

  if (body.action === "moderate") {
    const memoryId = String(body.memory_id || "");
    const moderationStatus = String(body.moderation_status || "");
    const albumId = String(body.album_id || "");
    if (!["approved", "rejected"].includes(moderationStatus)) return reply({ error: "Choose approve or reject." }, 400, origin);
    const { data: item } = await admin.from("memory_items").select("id, event_id, object_path")
      .eq("id", memoryId).maybeSingle();
    if (!item) return reply({ error: "Memory not found." }, 404, origin);
    const { data: event } = await admin.from("events").select("id").eq("id", item.event_id).eq("owner_id", user.id).maybeSingle();
    if (!event) return reply({ error: "Memory not found." }, 404, origin);

    if (moderationStatus === "approved") {
      if (!albumId) return reply({ error: "Choose an album before approving." }, 400, origin);
      const { data: album } = await admin.from("contributor_albums").select("id").eq("id", albumId).eq("event_id", item.event_id).maybeSingle();
      if (!album) return reply({ error: "Album does not belong to this event." }, 400, origin);
      const { error } = await admin.from("memory_items").update({
        moderation_status: "approved",
        contributor_album_id: albumId,
      }).eq("id", memoryId);
      if (error) return reply({ error: "Could not update this memory." }, 500, origin);
      return reply({ success: true }, 200, origin);
    }

    // rejected
    const { error } = await admin.from("memory_items").update({ moderation_status: "rejected" }).eq("id", memoryId);
    if (error) return reply({ error: "Could not update this memory." }, 500, origin);
    if (item.object_path) await admin.storage.from("event-memories").remove([item.object_path]);
    return reply({ success: true }, 200, origin);
  }

  return reply({ error: "Unknown action." }, 400, origin);
});
