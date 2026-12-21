import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
Deno.serve(async (req: Request) => {
  if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const token = new URL(req.url).searchParams.get("token") || "";
  if (!/^[a-f0-9-]{36}$/i.test(token)) return new Response("This download link is invalid or has expired.", { status: 404 });
  const tokenHash = await sha256(token);
  const { data, error } = await admin.from("event_final_albums")
    .select("object_path, expires_at").eq("token_hash", tokenHash).maybeSingle();
  if (error || !data || new Date(data.expires_at).getTime() <= Date.now()) {
    return new Response("This final album download link has expired. Contact Summit Leads for assistance.", { status: 410 });
  }
  const remaining = Math.max(1, Math.floor((new Date(data.expires_at).getTime() - Date.now()) / 1000));
  const { data: signed, error: signError } = await admin.storage.from("event-final-albums")
    .createSignedUrl(data.object_path, Math.min(300, remaining), { download: true });
  if (signError || !signed?.signedUrl) return new Response("The final album is temporarily unavailable. Contact Summit Leads.", { status: 503 });
  return new Response(null, { status: 302, headers: { Location: signed.signedUrl, "Cache-Control": "no-store" } });
});
