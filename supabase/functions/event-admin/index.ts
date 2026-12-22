import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";

const url = Deno.env.get("SUPABASE_URL")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

const allowedOrigins = new Set(["https://summitleadsltd.com","https://www.summitleadsltd.com","https://event-book-wedding-demo.vercel.app","https://event-book-wedding-demo-melroxs-projects.vercel.app","https://event-book-wedding-demo-jietoa39p-melroxs-projects.vercel.app"]);
function headers(origin: string | null) {
  const preview = !!origin && /^https:\/\/[a-z0-9-]+-melroxs-projects\.vercel\.app$/.test(origin);
  return {
    "Access-Control-Allow-Origin": origin && (allowedOrigins.has(origin) || preview) ? origin : "https://summitleadsltd.com",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  };
}
function guestBaseUrl(origin: string | null) {
  // Keep campaign links on the live site, but let preview and deployment hosts
  // share their own guest links instead of pointing every visitor at production.
  if (origin) {
    try {
      const { protocol, hostname } = new URL(origin);
      const isKnownHost = hostname === "summitleadsltd.com" || hostname === "www.summitleadsltd.com" || /(^|\.)vercel\.app$/.test(hostname);
      if (protocol === "https:" && isKnownHost) return origin.replace(/\/$/, "");
    } catch {
      // fall through to the production site
    }
  }
  return "https://summitleadsltd.com";
}
function reply(data: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(data), { status, headers: { ...headers(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });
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

  const normalizedEmail = (user.email || "").trim().toLowerCase();
  async function isSummitAdmin(): Promise<boolean> {
    if (!normalizedEmail) return false;
    const { data } = await admin.from("event_book_admins").select("id").eq("admin_email", normalizedEmail).eq("active", true).maybeSingle();
    return !!data;
  }
  async function eventAccess(eventId: string): Promise<"owner" | "moderator" | null> {
    const { data: owned } = await admin.from("events").select("id").eq("id", eventId).eq("owner_id", user.id).maybeSingle();
    if (owned) return "owner";
    if (!normalizedEmail) return null;
    const { data: assignment } = await admin.from("event_moderator_assignments").select("id")
      .eq("event_id", eventId).eq("moderator_email", normalizedEmail).eq("active", true).maybeSingle();
    return assignment ? "moderator" : null;
  }

  const requestUrl = new URL(req.url);
  if (req.method === "GET") {
    const action = requestUrl.searchParams.get("action") || "list";
    if (action === "list") {
      const fields = "id, slug, event_name, event_type, event_date, venue, status, guest_upload_enabled, theme_config, created_at";
      const { data: owned, error: ownerError } = await admin.from("events").select(fields)
        .eq("owner_id", user.id).order("created_at", { ascending: false });
      if (ownerError) return reply({ error: "Could not load your events." }, 500, origin);
      const ownedIds = new Set((owned || []).map((event) => event.id));
      const { data: assignments, error: assignmentError } = normalizedEmail
        ? await admin.from("event_moderator_assignments").select("event_id").eq("moderator_email", normalizedEmail).eq("active", true)
        : { data: [], error: null };
      if (assignmentError) return reply({ error: "Could not load moderator assignments." }, 500, origin);
      const assignedIds = [...new Set((assignments || []).map((item) => item.event_id).filter((id) => !ownedIds.has(id)))];
      const { data: assigned, error: assignedError } = assignedIds.length
        ? await admin.from("events").select(fields).in("id", assignedIds)
        : { data: [], error: null };
      if (assignedError) return reply({ error: "Could not load assigned events." }, 500, origin);
      const allEvents = [
        ...(owned || []).map((event) => ({ ...event, access_role: "owner" as const })),
        ...(assigned || []).map((event) => ({ ...event, access_role: "moderator" as const })),
      ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      const eventIds = allEvents.map((event) => event.id);
      const counts: Record<string, { pending: number; approved: number }> = {};
      if (eventIds.length) {
        const { data: items } = await admin.from("memory_items").select("event_id, moderation_status").in("event_id", eventIds);
        for (const item of items || []) {
          counts[item.event_id] ||= { pending: 0, approved: 0 };
          if (item.moderation_status === "pending") counts[item.event_id].pending++;
          if (item.moderation_status === "approved") counts[item.event_id].approved++;
        }
      }
      return reply({ events: allEvents.map((event) => ({ ...event, counts: counts[event.id] || { pending: 0, approved: 0 }, guest_url: `${guestBaseUrl(origin)}/e/${event.slug}` })), is_admin: await isSummitAdmin() }, 200, origin);
    }
    if (action === "final_album_items") {
      const eventId = requestUrl.searchParams.get("event_id") || "";
      if (!await eventAccess(eventId)) return reply({ error: "Event not found." }, 404, origin);
      const { data: event, error: eventError } = await admin.from("events")
        .select("id, event_name, event_date, package_code, asset_limit, storage_limit_bytes")
        .eq("id", eventId).maybeSingle();
      if (eventError || !event) return reply({ error: "Could not load this event." }, 404, origin);
      const { count: pendingCount, error: pendingError } = await admin.from("memory_items")
        .select("id", { count: "exact", head: true }).eq("event_id", eventId).eq("moderation_status", "pending");
      if (pendingError) return reply({ error: "Could not verify moderation status." }, 500, origin);
      if ((pendingCount || 0) > 0) return reply({ error: `There are ${pendingCount} submissions still awaiting moderation. Finish reviewing them before generating the final album.` }, 409, origin);
      const { data: items, error: itemError } = await admin.from("memory_items")
        .select("id, contributor_name, media_kind, object_path, file_size_bytes, created_at, contributor_album_id")
        .eq("event_id", eventId).eq("moderation_status", "approved").not("object_path", "is", null)
        .order("created_at", { ascending: true });
      if (itemError) return reply({ error: "Could not load approved media." }, 500, origin);
      const albumIds = [...new Set((items || []).map((item) => item.contributor_album_id).filter(Boolean))];
      const { data: albums } = albumIds.length
        ? await admin.from("contributor_albums").select("id, album_title, first_name, last_name").in("id", albumIds)
        : { data: [] };
      const albumMap = new Map((albums || []).map((album) => [album.id, album]));
      const signedMap = new Map<string, string>();
      const paths = (items || []).map((item) => item.object_path).filter(Boolean) as string[];
      for (let i = 0; i < paths.length; i += 100) {
        const { data: signed, error: signedError } = await admin.storage.from("event-memories").createSignedUrls(paths.slice(i, i + 100), 86400);
        if (signedError) return reply({ error: "Could not prepare secure media downloads." }, 500, origin);
        for (const item of signed || []) if (item.path && item.signedUrl) signedMap.set(item.path, item.signedUrl);
      }
      const media = (items || []).filter((item) => item.object_path && signedMap.has(item.object_path)).map((item) => {
        const album = item.contributor_album_id ? albumMap.get(item.contributor_album_id) : null;
        return { id: item.id, media_kind: item.media_kind, object_path: item.object_path, file_size_bytes: item.file_size_bytes,
          created_at: item.created_at, contributor_name: album ? [album.first_name, album.last_name].filter(Boolean).join(" ") : item.contributor_name,
          album_title: album?.album_title || "Unsorted", signed_url: signedMap.get(item.object_path) };
      });
      return reply({ event, media, asset_count: media.length }, 200, origin);
    }
    if (action === "admin_events") {
      if (!await isSummitAdmin()) return reply({ error: "Summit Leads administrator access required." }, 403, origin);
      const { data, error } = await admin.from("events").select("id, event_name, slug, event_type, status, created_at, package_code, asset_limit, photo_limit, video_limit, storage_limit_bytes, hosting_days, uploaded_asset_count, uploaded_bytes").order("created_at", { ascending: false });
      if (error) return reply({ error: "Could not load events for moderator assignment." }, 500, origin);
      return reply({ events: data || [] }, 200, origin);
    }
    if (action === "admin_assignments") {
      if (!await isSummitAdmin()) return reply({ error: "Summit Leads administrator access required." }, 403, origin);
      const { data: assignments, error } = await admin.from("event_moderator_assignments").select("id, event_id, moderator_email, active, created_at").order("created_at", { ascending: false });
      if (error) return reply({ error: "Could not load moderator assignments." }, 500, origin);
      const ids = [...new Set((assignments || []).map((item) => item.event_id))];
      const { data: events } = ids.length ? await admin.from("events").select("id, event_name, slug").in("id", ids) : { data: [], error: null };
      const eventMap = new Map((events || []).map((event) => [event.id, event]));
      return reply({ assignments: (assignments || []).map((item) => ({ ...item, event: eventMap.get(item.event_id) || null })) }, 200, origin);
    }
    if (action === "memories") {
      const eventId = requestUrl.searchParams.get("event_id") || "";
      if (!await eventAccess(eventId)) return reply({ error: "Event not found." }, 404, origin);
      const status = requestUrl.searchParams.get("status") || "pending";
      const pageSize = 100;
      const requestedOffset = Number.parseInt(requestUrl.searchParams.get("offset") || "0", 10);
      const offset = Number.isFinite(requestedOffset) ? Math.max(0, Math.min(requestedOffset, 1000000)) : 0;
      const { data: eventAlbums, error: albumsError } = await admin.from("contributor_albums")
        .select("id, album_title, first_name, last_name").eq("event_id", eventId).order("created_at", { ascending: true });
      if (albumsError) return reply({ error: "Could not load event albums." }, 500, origin);
      let memoryQuery = admin.from("memory_items")
        .select("id, contributor_name, contributor_album_id, message, media_kind, object_path, moderation_status, created_at")
        .eq("event_id", eventId);
      // "all" includes rejected items so a moderator can see them and undo a mistake.
      if (status !== "all") memoryQuery = memoryQuery.eq("moderation_status", status);
      // Fetch one extra row to determine whether another page exists.
      const { data: pageData, error } = await memoryQuery.order("created_at", { ascending: false })
        .range(offset, offset + pageSize);
      if (error) return reply({ error: "Could not load event memories." }, 500, origin);
      const hasMore = (pageData || []).length > pageSize;
      const data = (pageData || []).slice(0, pageSize);
      const albumIds = [...new Set((data || []).map((item) => item.contributor_album_id).filter(Boolean))];
      const { data: albums } = albumIds.length
        ? await admin.from("contributor_albums").select("id, album_title, first_name, last_name").in("id", albumIds)
        : { data: [] };
      const albumMap = new Map((albums || []).map((album) => [album.id, album]));
      const paths = (data || []).filter((item) => item.object_path).map((item) => item.object_path);
      const signed = paths.length ? await admin.storage.from("event-memories").createSignedUrls(paths, 3600) : { data: [] };
      const signedMap = new Map((signed.data || []).map((item) => [item.path, item.signedUrl]));
      return reply({ albums: eventAlbums || [], memories: (data || []).map((item) => ({
        ...item,
        album_title: item.contributor_album_id ? albumMap.get(item.contributor_album_id)?.album_title || null : null,
        contributor_name: item.contributor_album_id && albumMap.get(item.contributor_album_id)
          ? [albumMap.get(item.contributor_album_id)?.first_name, albumMap.get(item.contributor_album_id)?.last_name].filter(Boolean).join(" ")
          : item.contributor_name,
        media_url: item.object_path ? signedMap.get(item.object_path) || null : null,
      })), has_more: hasMore, next_offset: hasMore ? offset + pageSize : null }, 200, origin);
    }
    return reply({ error: "Unknown action." }, 400, origin);
  }

  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405, origin);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ error: "Invalid request body." }, 400, origin); }

  if (body.action === "final_album_refresh_link") {
    const eventId = String(body.event_id || "");
    if (!await eventAccess(eventId)) return reply({ error: "Event not found." }, 404, origin);
    const { data: archive, error } = await admin.from("event_final_albums")
      .select("id, expires_at").eq("event_id", eventId).gt("expires_at", new Date().toISOString())
      .order("generated_at", { ascending: false }).limit(1).maybeSingle();
    if (error || !archive) return reply({ error: "There is no active final album download for this event yet." }, 404, origin);
    const token = crypto.randomUUID();
    const { error: updateError } = await admin.from("event_final_albums")
      .update({ token_hash: await sha256(token) }).eq("id", archive.id);
    if (updateError) return reply({ error: "Could not refresh the download link." }, 500, origin);
    return reply({ download_url: `${url}/functions/v1/event-album-download?token=${encodeURIComponent(token)}`, expires_at: archive.expires_at }, 200, origin);
  }
  if (body.action === "final_album_start") {
    const eventId = String(body.event_id || "");
    if (!await eventAccess(eventId)) return reply({ error: "Event not found." }, 404, origin);
    const { data: event, error } = await admin.from("events").select("id").eq("id", eventId).maybeSingle();
    if (error || !event) return reply({ error: "Event not found." }, 404, origin);
    const { count: pendingCount } = await admin.from("memory_items").select("id", { count: "exact", head: true })
      .eq("event_id", eventId).eq("moderation_status", "pending");
    if ((pendingCount || 0) > 0) return reply({ error: "Finish moderating all submissions before generating the final album." }, 409, origin);
    const objectPath = `${eventId}/${crypto.randomUUID()}.zip`;
    const { data: signedUpload, error: signError } = await admin.storage.from("event-final-albums").createSignedUploadUrl(objectPath);
    if (signError || !signedUpload?.token) return reply({ error: "Could not prepare the secure final-album upload. Check archive storage configuration." }, 500, origin);
    return reply({ object_path: objectPath, upload_token: signedUpload.token, bucket: "event-final-albums" }, 200, origin);
  }
  if (body.action === "final_album_complete") {
    const eventId = String(body.event_id || "");
    const objectPath = String(body.object_path || "");
    const token = String(body.download_token || "");
    const assetCount = Number(body.asset_count || 0);
    if (!await eventAccess(eventId)) return reply({ error: "Event not found." }, 404, origin);
    if (!objectPath.startsWith(`${eventId}/`) || !objectPath.endsWith(".zip") || !/^[a-f0-9-]{36}$/i.test(token) ||
        !Number.isInteger(assetCount) || assetCount < 0) return reply({ error: "Invalid final-album details." }, 400, origin);
    const fileName = objectPath.split("/").pop()!;
    const { data: objects, error: objectError } = await admin.storage.from("event-final-albums").list(eventId, { search: fileName });
    const stored = (objects || []).find((item) => item.name === fileName);
    if (objectError || !stored) return reply({ error: "The ZIP upload could not be verified. Please retry the upload." }, 409, origin);
    const fileSize = Number(stored.metadata?.size || 0);
    if (!fileSize || fileSize > 50 * 1024 ** 3) return reply({ error: "The final ZIP is empty or exceeds the archive storage limit." }, 413, origin);
    const { count: approvedCount, error: approvedError } = await admin.from("memory_items")
      .select("id", { count: "exact", head: true }).eq("event_id", eventId)
      .eq("moderation_status", "approved").not("object_path", "is", null);
    const { count: pendingCount, error: pendingError } = await admin.from("memory_items")
      .select("id", { count: "exact", head: true }).eq("event_id", eventId).eq("moderation_status", "pending");
    if (approvedError || pendingError || (pendingCount || 0) > 0 || (approvedCount || 0) !== assetCount) {
      return reply({ error: "The approved media changed while the ZIP was being created. Review the event again and generate a fresh final album." }, 409, origin);
    }
    const tokenHash = await sha256(token);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await admin.from("event_final_albums").insert({
      event_id: eventId, object_path: objectPath, token_hash: tokenHash,
      asset_count: assetCount, file_size_bytes: fileSize, expires_at: expiresAt, generated_by: user.id,
    }).select("id, asset_count, file_size_bytes, generated_at, expires_at").single();
    if (error || !data) return reply({ error: "The ZIP was uploaded, but its 30-day download record could not be created." }, 500, origin);
    return reply({ success: true, album: data, download_url: `${url}/functions/v1/event-album-download?token=${encodeURIComponent(token)}` }, 201, origin);
  }

  if (body.action === "set_package") {
    if (!await isSummitAdmin()) return reply({ error: "Summit Leads administrator access required." }, 403, origin);
    const eventId = String(body.event_id || "").trim();
    const packageCode = String(body.package_code || "").trim();
    const packages: Record<string, { assets: number; photos: number; videos: number; bytes: number; days: number }> = {
      essential: { assets: 100, photos: 90, videos: 10, bytes: 2 * 1024 ** 3, days: 30 },
      celebration: { assets: 500, photos: 450, videos: 50, bytes: 10 * 1024 ** 3, days: 90 },
      premium: { assets: 1500, photos: 1400, videos: 100, bytes: 25 * 1024 ** 3, days: 180 },
    };
    let plan = packages[packageCode];
    if (packageCode === "schools_corporate") {
      const assets = Number(body.asset_limit);
      const photos = Number(body.photo_limit);
      const videos = Number(body.video_limit);
      const storageGb = Number(body.storage_gb);
      const days = Number(body.hosting_days);
      if (![assets, photos, videos, storageGb, days].every(Number.isInteger) ||
          assets < 3000 || photos < 0 || videos < 0 || photos + videos > assets || storageGb < 50 || days < 1) {
        return reply({ error: "Schools & Corporate starts at 3,000 assets, 50 GB and a custom hosting period. Enter valid photo, video, storage and hosting values." }, 400, origin);
      }
      plan = { assets, photos, videos, bytes: storageGb * 1024 ** 3, days };
    }
    if (!eventId || !plan) return reply({ error: "Choose a supported package." }, 400, origin);
    const { data: event, error: lookupError } = await admin.from("events")
      .select("id, uploaded_asset_count, uploaded_photo_count, uploaded_video_count, uploaded_bytes")
      .eq("id", eventId).maybeSingle();
    if (lookupError || !event) return reply({ error: "Event not found." }, 404, origin);
    if (event.uploaded_asset_count > plan.assets || event.uploaded_photo_count > plan.photos ||
        event.uploaded_video_count > plan.videos || event.uploaded_bytes > plan.bytes) {
      return reply({ error: "This package is smaller than the uploads already received. Choose a larger package or contact Summit Leads." }, 409, origin);
    }
    const { data, error } = await admin.from("events").update({
      package_code: packageCode, asset_limit: plan.assets, photo_limit: plan.photos,
      video_limit: plan.videos, storage_limit_bytes: plan.bytes, hosting_days: plan.days,
    }).eq("id", eventId).select("id, package_code, asset_limit, photo_limit, video_limit, storage_limit_bytes, hosting_days, page_expires_at").single();
    if (error || !data) return reply({ error: "Could not update the event package." }, 500, origin);
    return reply({ success: true, event: data }, 200, origin);
  }

  if (body.action === "assign_moderator") {
    if (!await isSummitAdmin()) return reply({ error: "Summit Leads administrator access required." }, 403, origin);
    const eventId = String(body.event_id || "").trim();
    const moderatorEmail = String(body.moderator_email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(moderatorEmail)) return reply({ error: "Enter a valid moderator email address." }, 400, origin);
    const { data: event } = await admin.from("events").select("id").eq("id", eventId).maybeSingle();
    if (!event) return reply({ error: "Choose a valid event." }, 400, origin);
    const { data, error } = await admin.from("event_moderator_assignments").upsert(
      { event_id: eventId, moderator_email: moderatorEmail, active: true, updated_at: new Date().toISOString() },
      { onConflict: "event_id,moderator_email" },
    ).select("id, event_id, moderator_email, active, created_at").single();
    if (error || !data) return reply({ error: "Could not assign this moderator." }, 500, origin);

    // Provision invited moderators through Auth Admin; public OTP signups remain disabled.
    const redirectTo = `${guestBaseUrl(origin)}/auth/callback?next=/event-book/dashboard`;
    const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(moderatorEmail, { redirectTo });
    const alreadyRegistered = !!inviteError && /already (been )?registered|user already exists|already in use/i.test(inviteError.message);
    if (inviteError && !alreadyRegistered) {
      console.error("Moderator invitation failed:", inviteError.message);
      return reply({ success: true, assignment: data, invitation_sent: false,
        error: "Moderator access is assigned, but the invitation email could not be sent. Check Supabase Auth email/template configuration and retry." }, 200, origin);
    }
    return reply({ success: true, assignment: data, invitation_sent: !alreadyRegistered,
      invitation_message: alreadyRegistered
        ? "This email already has an Auth account. Ask the moderator to use the sign-in form to request a magic link."
        : "Invitation email sent. The moderator should open it to activate access, then request a sign-in link if needed." }, 201, origin);
  }
  if (body.action === "revoke_moderator") {
    if (!await isSummitAdmin()) return reply({ error: "Summit Leads administrator access required." }, 403, origin);
    const assignmentId = String(body.assignment_id || "").trim();
    if (!assignmentId) return reply({ error: "Choose a moderator assignment to revoke." }, 400, origin);
    const { data, error } = await admin.from("event_moderator_assignments").update({ active: false, updated_at: new Date().toISOString() })
      .eq("id", assignmentId).select("id, event_id, moderator_email, active").single();
    if (error || !data) return reply({ error: "Could not revoke this moderator assignment." }, 500, origin);
    return reply({ success: true, assignment: data }, 200, origin);
  }

  if (body.action === "update") {
    const eventId = String(body.event_id || "");
    const { data: event } = await admin.from("events").select("id").eq("id", eventId).eq("owner_id", user.id).maybeSingle();
    if (!event) return reply({ error: "Event not found." }, 404, origin);
    const updates: Record<string, unknown> = {};
    for (const field of ["event_name", "event_type", "event_date", "venue", "welcome_message", "status", "guest_upload_enabled"]) {
      if (body[field] !== undefined) updates[field] = body[field];
    }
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

    const { error: deleteError } = await admin.from("events").delete()
      .eq("id", eventId).eq("owner_id", user.id);
    if (deleteError) return reply({ error: "Uploaded files were removed, but the event record could not be deleted. Please retry." }, 500, origin);

    return reply({ success: true, deleted_event_id: eventId }, 200, origin);
  }

  if (body.action === "create_album") {
    const eventId = String(body.event_id || "");
    const albumTitle = String(body.album_title || "").trim().slice(0, 100);
    if (!albumTitle) return reply({ error: "Enter a title for the new album." }, 400, origin);
    if (!await eventAccess(eventId)) return reply({ error: "Event not found." }, 404, origin);
    const { data: album, error } = await admin.from("contributor_albums").insert({
      event_id: eventId, browser_token_hash: null, first_name: "Event", last_name: "Organiser", album_title: albumTitle,
    }).select("id, album_title, first_name, last_name").single();
    if (error || !album) return reply({ error: "Could not create the album. Please try again." }, 500, origin);
    return reply({ success: true, album }, 201, origin);
  }

  if (body.action === "moderate" || body.action === "move_memory" || body.action === "restore") {
    const memoryId = String(body.memory_id || "");
    const moderationStatus = String(body.moderation_status || "");
    const targetAlbumId = String(body.album_id || "");
    if (body.action === "moderate" && !["approved", "rejected"].includes(moderationStatus)) return reply({ error: "Choose approve or reject." }, 400, origin);
    if (!targetAlbumId) return reply({ error: "Select the album this contribution should belong to." }, 400, origin);
    const { data: item } = await admin.from("memory_items").select("id, event_id, object_path")
      .eq("id", memoryId).maybeSingle();
    if (!item) return reply({ error: "Memory not found." }, 404, origin);
    if (!await eventAccess(item.event_id)) return reply({ error: "Memory not found." }, 404, origin);
    const { data: album } = await admin.from("contributor_albums").select("id")
      .eq("id", targetAlbumId).eq("event_id", item.event_id).maybeSingle();
    if (!album) return reply({ error: "That album does not belong to this event. Refresh and choose another album." }, 400, origin);
    const updates: Record<string, unknown> = { contributor_album_id: targetAlbumId };
    if (body.action === "moderate") updates.moderation_status = moderationStatus;
    if (body.action === "restore") updates.moderation_status = "pending";
    const { error } = await admin.from("memory_items").update(updates).eq("id", memoryId);
    if (error) return reply({ error: "Could not update this contribution." }, 500, origin);
    // A rejected file stays in storage so a mistake can be undone. Hidden items
    // are never shown to guests, and the file goes when the event is deleted.
    console.log(JSON.stringify({
      audit: "memory-moderation",
      actor: user.id,
      event_id: item.event_id,
      memory_id: memoryId,
      action: body.action,
      status: updates.moderation_status ?? "moved",
      at: new Date().toISOString(),
    }));
    return reply({ success: true, album_id: targetAlbumId, moderation_status: updates.moderation_status ?? undefined }, 200, origin);
  }

  return reply({ error: "Unknown action." }, 400, origin);
});
