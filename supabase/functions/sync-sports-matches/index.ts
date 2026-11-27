import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    const token = authHeader?.replace("Bearer ", "");
    if (!token) return new Response(JSON.stringify({ error: "Sign in required" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const userClient = createClient(url, anonKey, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: { user } } = await userClient.auth.getUser(token);
    if (!user) return new Response(JSON.stringify({ error: "Sign in required" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const adminClient = createClient(url, serviceKey);
    const { data: role } = await adminClient.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
    if (!role) return new Response(JSON.stringify({ error: "Admin access required" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const response = await fetch("https://www.thesportsdb.com/api/v1/json/3/eventsnextleague.php?id=4328");
    if (!response.ok) throw new Error("The fixture provider is unavailable");
    const body = await response.json() as { events?: Array<Record<string, string | null>> };
    const events = (body.events ?? []).filter((event) => event.idEvent && event.strHomeTeam && event.strAwayTeam && event.dateEvent);
    const rows = events.map((event) => ({
      external_id: `thesportsdb-${event.idEvent}`,
      sport: "Football",
      league: event.strLeague ?? "Premier League",
      home_team: event.strHomeTeam!,
      away_team: event.strAwayTeam!,
      starts_at: `${event.dateEvent}T${event.strTime ?? "12:00:00"}Z`,
      status: "scheduled",
      source: "thesportsdb",
      updated_at: new Date().toISOString(),
    }));
    if (rows.length) {
      const { error } = await adminClient.from("sports_matches").upsert(rows, { onConflict: "external_id", ignoreDuplicates: false });
      if (error) throw error;
    }
    return new Response(JSON.stringify({ synced: rows.length }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not sync fixtures";
    return new Response(JSON.stringify({ error: message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
