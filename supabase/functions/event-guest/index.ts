import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const allowedOrigins = new Set([
  "https://summitleadsltd.com",
  "https://www.summitleadsltd.com",
  "https://event-book-wedding-demo.vercel.app",
  "https://event-book-wedding-demo-melroxs-projects.vercel.app",
  "https://event-book-wedding-demo-jietoa39p-melroxs-projects.vercel.app",
]);

function corsHeaders(origin: string | null) {
  const isPreview = !!origin && /^https:\/\/[a-z0-9-]+-melroxs-projects\.vercel\.app$/.test(origin);
  const allowed = origin && (allowedOrigins.has(origin) || isPreview) ? origin : "https://summitleadsltd.com";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  };
}

function json(data: unknown, status = 200, origin: string | null = null, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json", "Cache-Control": "no-store", ...extra },
  });
}

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const allowedMime = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/heic", "heic"],
  ["video/mp4", "mp4"],
  ["video/quicktime", "mov"],
  ["video/webm", "webm"],
]);

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });

  const url = new URL(req.url);
  const slug = (url.searchParams.get("slug") || "").toLowerCase().trim();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return json({ error: "A valid event link is required." }, 400, origin);

  const { data: event, error: eventError } = await admin
    .from("events")
    .select("id, slug, event_name, event_type, event_date, venue, welcome_message, cover_image_path, status, guest_upload_enabled, theme_config")
    .eq("slug", slug)
    .eq("status", "live")
    .maybeSingle();

  if (eventError || !event) return json({ error: "This event is not available." }, 404, origin);
  // Keep a non-null binding for the helpers below; TypeScript drops the check
  // above inside a nested function.
  const activeEvent = event;

  if (req.method === "GET") {
    const albumId = url.searchParams.get("album_id");
    let albumQuery = admin.from("contributor_albums")
      .select("id, first_name, last_name, album_title, created_at")
      .eq("event_id", event.id)
      .order("created_at", { ascending: false });
    if (albumId) albumQuery = albumQuery.eq("id", albumId);
    const { data: albums, error: albumError } = await albumQuery;
    if (albumError) return json({ error: "Could not load this event's albums." }, 500, origin);
    if (albumId && !albums?.length) return json({ error: "This contributor album is not available." }, 404, origin);

    let memoryQuery = admin.from("memory_items")
      .select("id, contributor_name, message, media_kind, object_path, created_at, contributor_album_id")
      .eq("event_id", event.id)
      .eq("moderation_status", "approved")
      .eq("consent_to_display", true)
      .order("created_at", { ascending: false })
      .limit(200);
    if (albumId) memoryQuery = memoryQuery.eq("contributor_album_id", albumId);
    const { data: memories, error } = await memoryQuery;
    if (error) return json({ error: "Could not load this event's memories." }, 500, origin);

    const paths = (memories || []).filter((item) => item.object_path).map((item) => item.object_path);
    const signed = paths.length ? await admin.storage.from("event-memories").createSignedUrls(paths, 3600) : { data: [] };
    const signedMap = new Map((signed.data || []).map((item) => [item.path, item.signedUrl]));
    let coverUrl: string | null = null;
    if (event.cover_image_path) {
      const cover = await admin.storage.from("event-memories").createSignedUrl(event.cover_image_path, 3600);
      coverUrl = cover.data?.signedUrl || null;
    }

    const shapedMemories = (memories || []).map((item) => ({
      id: item.id,
      contributor_album_id: item.contributor_album_id,
      contributor_name: item.contributor_name,
      message: item.message,
      media_kind: item.media_kind,
      created_at: item.created_at,
      media_url: item.object_path ? signedMap.get(item.object_path) || null : null,
    }));
    const groupedAlbums = (albums || []).map((album) => {
      const items = shapedMemories.filter((item) => item.contributor_album_id === album.id);
      const firstMedia = items.find((item) => item.media_url);
      return {
        id: album.id,
        first_name: album.first_name,
        last_name: album.last_name,
        contributor_name: [album.first_name, album.last_name].filter(Boolean).join(" "),
        album_title: album.album_title,
        created_at: album.created_at,
        item_count: items.length,
        cover_url: firstMedia?.media_url || null,
      };
    }).filter((album) => album.item_count > 0 || !!albumId);

    return json({
      event: {
        slug: event.slug,
        event_name: event.event_name,
        event_type: event.event_type,
        event_date: event.event_date,
        venue: event.venue,
        welcome_message: event.welcome_message,
        theme_config: event.theme_config,
        cover_url: coverUrl,
        guest_upload_enabled: event.guest_upload_enabled,
      },
      albums: groupedAlbums,
      selectable_albums: (albums || []).map((album) => ({ id: album.id, album_title: album.album_title, first_name: album.first_name, last_name: album.last_name })),
      album: albumId ? groupedAlbums[0] || null : null,
      memories: shapedMemories,
    }, 200, origin);
  }

  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  if (!event.guest_upload_enabled) return json({ error: "Guest contributions are currently closed." }, 403, origin);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "Please submit a valid form." }, 400, origin);
  }

  const action = String(form.get("action") || "contribute");
  const firstName = String(form.get("first_name") || "").trim().slice(0, 60);
  const lastName = String(form.get("last_name") || "").trim().slice(0, 60);
  const albumTitle = String(form.get("album_title") || "").trim().slice(0, 100);

  // Guests at one venue share one Wi-Fi address, so a limit per address punishes
  // the whole room. Give each guest device a small limit and keep a much higher
  // limit per network to stop abuse from a single host. The prefix keeps album
  // creation and uploads on separate budgets, so a guest who creates an album
  // still has the full upload allowance.
  const clientIp = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const deviceId = String(form.get("device_id") || "").trim().slice(0, 80);
  const windowStart = new Date(Date.now() - 10 * 60 * 1000).toISOString();

  await admin.from("guest_submission_rate_limits").delete().eq("event_id", activeEvent.id).lt("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

  async function countRecent(key: string) {
    const { count } = await admin.from("guest_submission_rate_limits")
      .select("id", { count: "exact", head: true })
      .eq("event_id", activeEvent.id)
      .eq("ip_hash", key)
      .gte("created_at", windowStart);
    return count || 0;
  }

  async function enforceLimit(prefix: string, deviceLimit: number, networkLimit: number, tooMany: string) {
    const networkKey = `${prefix}i:` + await sha256(clientIp + ":" + activeEvent.id);
    const deviceKey = deviceId ? `${prefix}d:` + await sha256(deviceId + ":" + activeEvent.id) : null;
    if (deviceKey && await countRecent(deviceKey) >= deviceLimit) {
      return json({ error: tooMany }, 429, origin, { "Retry-After": "300" });
    }
    if (await countRecent(networkKey) >= networkLimit) {
      return json({ error: "Many memories were sent from this network in the last 10 minutes. Please try again in a few minutes." }, 429, origin, { "Retry-After": "300" });
    }
    await admin.from("guest_submission_rate_limits").insert(deviceKey
      ? [{ event_id: activeEvent.id, ip_hash: networkKey }, { event_id: activeEvent.id, ip_hash: deviceKey }]
      : [{ event_id: activeEvent.id, ip_hash: networkKey }]);
    return null;
  }

  if (action === "create_album") {
    if (!albumTitle) return json({ error: "Please enter a title for the new album." }, 400, origin);
    if (!firstName || !lastName) return json({ error: "Please enter your first name and surname so the album organiser details can be recorded." }, 400, origin);
    const limited = await enforceLimit("a:", 5, 60, "You have created several albums in the last 10 minutes. Please use one of them, or wait a few minutes.");
    if (limited) return limited;
    const { data: createdAlbum, error: createError } = await admin.from("contributor_albums")
      .insert({ event_id: event.id, browser_token_hash: null, first_name: firstName, last_name: lastName, album_title: albumTitle })
      .select("id, album_title, first_name, last_name")
      .single();
    if (createError || !createdAlbum) return json({ error: "The album could not be created. Please try again." }, 500, origin);
    return json({ success: true, album: createdAlbum, message: "Your shared album has been created. Anyone can now contribute from their own device." }, 201, origin);
  }

  const albumId = String(form.get("album_id") || "").trim();
  const contributorName = [firstName, lastName].filter(Boolean).join(" ").slice(0, 120);
  const message = String(form.get("message") || "").trim().slice(0, 1500);
  const consent = form.get("consent_to_display") === "true";
  const fileEntry = form.get("file");
  const file = fileEntry instanceof File && fileEntry.size > 0 ? fileEntry : null;

  if (!/^[0-9a-f-]{36}$/i.test(albumId)) return json({ error: "Please select an album or create a new one before contributing." }, 400, origin);
  if (!contributorName) return json({ error: "Please enter your name so the organiser knows who shared this contribution." }, 400, origin);
  const { data: selectedAlbum } = await admin.from("contributor_albums").select("id").eq("id", albumId).eq("event_id", event.id).maybeSingle();
  if (!selectedAlbum) return json({ error: "That album could not be found for this event. Please refresh and select an album again." }, 404, origin);
  if (!consent) return json({ error: "Please confirm that the organiser may review and display your contribution." }, 400, origin);
  if (!message && !file) return json({ error: "Add a photo, video or message before submitting." }, 400, origin);
  if (file && file.size > 50 * 1024 * 1024) return json({ error: "Each upload must be 50 MB or smaller." }, 413, origin);

  const limited = await enforceLimit("", 10, 300, "You have sent 10 memories in the last 10 minutes. Please wait a few minutes and try again.");
  if (limited) return limited;

  let objectPath: string | null = null;
  let mediaKind: "photo" | "video" | "message" = "message";
  if (file) {
    const mime = file.type.toLowerCase();
    const extension = allowedMime.get(mime);
    if (!extension) return json({ error: "Please upload a JPG, PNG, WebP, HEIC, MP4, MOV or WebM file." }, 415, origin);
    mediaKind = mime.startsWith("video/") ? "video" : "photo";
    objectPath = `${event.id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await admin.storage.from("event-memories").upload(objectPath, await file.arrayBuffer(), {
      contentType: mime,
      cacheControl: "3600",
      upsert: false,
    });
    if (uploadError) return json({ error: "The upload could not be saved. Please try again." }, 500, origin);
  }

  const { error: insertError } = await admin.from("memory_items").insert({
    event_id: event.id,
    contributor_album_id: albumId,
    contributor_name: contributorName,
    message: message || null,
    media_kind: mediaKind,
    object_path: objectPath,
    moderation_status: "pending",
    consent_to_display: true,
  });

  if (insertError) {
    if (objectPath) await admin.storage.from("event-memories").remove([objectPath]);
    return json({ error: "Your contribution could not be saved. Please try again." }, 500, origin);
  }

  return json({ success: true, album_id: albumId, message: "Thank you. Your contribution has been added to the selected album and sent to the event organiser for review." }, 201, origin);
});
