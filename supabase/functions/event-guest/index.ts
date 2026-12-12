import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";

const url = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

const allowedOrigins = new Set(["https://summitleadsltd.com", "https://www.summitleadsltd.com"]);
function headers(origin: string | null) {
  const preview = !!origin && /^https:\/\/[a-z0-9-]+-melroxs-projects\.vercel\.app$/.test(origin);
  const demo = !!origin && /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin);
  return {
    "Access-Control-Allow-Origin": origin && (allowedOrigins.has(origin) || preview || demo) ? origin : "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  };
}
function reply(data: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(data), { status, headers: { ...headers(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

const MAX_BYTES = 50 * 1024 * 1024;
const ALLOWED_IMAGE = new Set(["image/jpeg", "image/png", "image/webp", "image/heic"]);
const ALLOWED_VIDEO = new Set(["video/mp4", "video/quicktime", "video/webm"]);

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: headers(origin) });

  const requestUrl = new URL(req.url);
  const slug = requestUrl.searchParams.get("slug") || "";
  if (!slug) return reply({ error: "Event not found." }, 404, origin);

  const { data: event, error: eventError } = await admin.from("events")
    .select("id, slug, event_name, event_type, event_date, venue, welcome_message, cover_url, guest_upload_enabled, theme_config, status")
    .eq("slug", slug)
    .eq("status", "live")
    .maybeSingle();
  if (eventError || !event) return reply({ error: "Event not found." }, 404, origin);

  if (req.method === "GET") {
    const albumId = requestUrl.searchParams.get("album_id") || "";

    // Public albums with approved counts + covers
    const { data: albumsRaw } = await admin.from("contributor_albums")
      .select("id, album_title, first_name, last_name, created_at")
      .eq("event_id", event.id)
      .order("created_at", { ascending: true });

    const { data: approvedItems } = await admin.from("memory_items")
      .select("id, contributor_album_id, media_kind, object_path, message, contributor_name, created_at")
      .eq("event_id", event.id)
      .eq("moderation_status", "approved")
      .order("created_at", { ascending: false });

    const byAlbum: Record<string, typeof approvedItems> = {};
    for (const item of approvedItems || []) {
      const key = item.contributor_album_id || "_none";
      (byAlbum[key] ||= []).push(item);
    }

    const paths = (approvedItems || []).filter((i) => i.object_path).map((i) => i.object_path as string);
    const signed = paths.length ? await admin.storage.from("event-memories").createSignedUrls(paths, 3600) : { data: [] };
    const signedMap = new Map((signed.data || []).map((s) => [s.path, s.signedUrl]));

    if (albumId) {
      const album = (albumsRaw || []).find((a) => a.id === albumId);
      if (!album) return reply({ error: "Album not found." }, 404, origin);
      const items = byAlbum[albumId] || [];
      return reply({
        event: { event_name: event.event_name, theme_config: event.theme_config },
        album: {
          id: album.id,
          contributor_name: [album.first_name, album.last_name].filter(Boolean).join(" ").trim() || "Guests",
          album_title: album.album_title,
          item_count: items.length,
          cover_url: items.find((i) => i.media_kind === "photo" && i.object_path)?.object_path
            ? signedMap.get(items.find((i) => i.media_kind === "photo" && i.object_path)!.object_path!) || null
            : null,
        },
        memories: items.map((item) => ({
          id: item.id,
          contributor_name: item.contributor_name,
          message: item.message,
          media_kind: item.media_kind,
          created_at: item.created_at,
          media_url: item.object_path ? signedMap.get(item.object_path) || null : null,
        })),
      }, 200, origin);
    }

    const albums = (albumsRaw || []).map((album) => {
      const items = byAlbum[album.id] || [];
      const coverPath = items.find((i) => i.media_kind === "photo" && i.object_path)?.object_path || null;
      return {
        id: album.id,
        contributor_name: [album.first_name, album.last_name].filter(Boolean).join(" ").trim() || "Guests",
        album_title: album.album_title,
        item_count: items.length,
        cover_url: coverPath ? signedMap.get(coverPath) || null : null,
        created_at: album.created_at,
      };
    }).filter((a) => a.item_count > 0);

    return reply({
      event: {
        slug: event.slug,
        event_name: event.event_name,
        event_type: event.event_type,
        event_date: event.event_date,
        venue: event.venue,
        welcome_message: event.welcome_message,
        cover_url: event.cover_url,
        guest_upload_enabled: event.guest_upload_enabled,
        theme_config: event.theme_config,
      },
      memories: [],
      albums,
      selectable_albums: (albumsRaw || []).map((a) => ({
        id: a.id,
        album_title: a.album_title,
        first_name: a.first_name,
        last_name: a.last_name,
      })),
    }, 200, origin);
  }

  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405, origin);
  if (!event.guest_upload_enabled) return reply({ error: "Guest contributions are currently closed for this event." }, 403, origin);

  let form: FormData;
  try { form = await req.formData(); } catch { return reply({ error: "Invalid form data." }, 400, origin); }
  const action = String(form.get("action") || "");

  if (action === "create_album") {
    const albumTitle = String(form.get("album_title") || "").trim().slice(0, 100);
    const firstName = String(form.get("first_name") || "").trim().slice(0, 60);
    const lastName = String(form.get("last_name") || "").trim().slice(0, 60);
    if (!albumTitle) return reply({ error: "Please enter a title for your new album." }, 400, origin);
    if (!firstName || !lastName) return reply({ error: "Please enter your first name and surname before creating the album." }, 400, origin);
    const { data, error } = await admin.from("contributor_albums").insert({
      event_id: event.id,
      album_title: albumTitle,
      first_name: firstName,
      last_name: lastName,
    }).select("id, album_title, first_name, last_name").single();
    if (error) return reply({ error: "The album could not be created." }, 500, origin);
    return reply({ album: data }, 201, origin);
  }

  if (action === "contribute") {
    const albumId = String(form.get("album_id") || "");
    const firstName = String(form.get("first_name") || "").trim().slice(0, 60);
    const lastName = String(form.get("last_name") || "").trim().slice(0, 60);
    const message = String(form.get("message") || "").trim().slice(0, 1500);
    const consent = String(form.get("consent_to_display") || "");
    const file = form.get("file");

    if (!albumId) return reply({ error: "Please select an existing album or create a new one." }, 400, origin);
    if (!firstName || !lastName) return reply({ error: "Please enter your first name and surname." }, 400, origin);
    if (consent !== "true") return reply({ error: "Please confirm you have permission to share this content." }, 400, origin);

    const { data: album } = await admin.from("contributor_albums").select("id").eq("id", albumId).eq("event_id", event.id).maybeSingle();
    if (!album) return reply({ error: "The selected album was not found for this event." }, 400, origin);

    let mediaKind: "photo" | "video" | "message" = "message";
    let objectPath: string | null = null;

    if (file && typeof file === "object" && "size" in file && (file as File).size > 0) {
      const f = file as File;
      if (f.size > MAX_BYTES) return reply({ error: "Files must be 50 MB or smaller." }, 400, origin);
      const type = f.type || "";
      if (ALLOWED_IMAGE.has(type)) mediaKind = "photo";
      else if (ALLOWED_VIDEO.has(type)) mediaKind = "video";
      else return reply({ error: "Unsupported file type. Use JPG, PNG, WebP, HEIC, MP4, MOV or WebM." }, 400, origin);

      const ext = type === "image/jpeg" ? "jpg" : type === "image/png" ? "png" : type === "image/webp" ? "webp" : type === "image/heic" ? "heic" : type === "video/mp4" ? "mp4" : type === "video/quicktime" ? "mov" : "webm";
      objectPath = `${event.id}/${albumId}/${crypto.randomUUID()}.${ext}`;
      const bytes = new Uint8Array(await f.arrayBuffer());
      const { error: uploadError } = await admin.storage.from("event-memories").upload(objectPath, bytes, { contentType: type, upsert: false });
      if (uploadError) return reply({ error: "Your file could not be uploaded. Please try again." }, 500, origin);
    } else if (!message) {
      return reply({ error: "Add a message or choose a photo or video to share." }, 400, origin);
    }

    const contributorName = `${firstName} ${lastName}`.trim();
    const { error: insertError } = await admin.from("memory_items").insert({
      event_id: event.id,
      contributor_album_id: albumId,
      contributor_name: contributorName,
      message: message || null,
      media_kind: mediaKind,
      object_path: objectPath,
      moderation_status: "pending",
    });
    if (insertError) {
      if (objectPath) await admin.storage.from("event-memories").remove([objectPath]);
      return reply({ error: "Your contribution could not be saved. Please try again." }, 500, origin);
    }

    return reply({ message: "Your contribution has been added and sent to the organiser for review." }, 201, origin);
  }

  return reply({ error: "Unknown action." }, 400, origin);
});
