import { createClient } from "@/lib/supabase/server";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { MatchPredictionCard } from "./MatchPredictionCard";

export const metadata = { title: "Fixture" };
export const dynamic = "force-dynamic";

type MatchRow = {
  id: string;
  kickoff_at: string;
  stage: string;
  group_code: string | null;
  matchday: number | null;
  status: string;
  venue: string | null;
  city: string | null;
  home_goals: number | null;
  away_goals: number | null;
  home: { id: string; name: string; short_name: string | null; flag_url: string | null } | null;
  away: { id: string; name: string; short_name: string | null; flag_url: string | null } | null;
  predictions: { home_goals: number; away_goals: number; locked_at: string | null }[];
};

export default async function FixturePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Hacemos dos queries y mergeamos en JS — evitamos el inner-join implícito
  // de PostgREST cuando filtrás un embed.
  const [matchesRes, predictionsRes] = await Promise.all([
    supabase
      .from("matches")
      .select(`
        id, kickoff_at, stage, group_code, matchday, status, venue, city,
        home_goals, away_goals,
        home:home_team_id ( id, name, short_name, flag_url ),
        away:away_team_id ( id, name, short_name, flag_url )
      `)
      .order("kickoff_at", { ascending: true }),
    supabase
      .from("predictions")
      .select("match_id, home_goals, away_goals, locked_at")
      .eq("user_id", user!.id),
  ]);

  const predByMatch = new Map<string, { home_goals: number; away_goals: number; locked_at: string | null }>();
  for (const p of predictionsRes.data ?? []) {
    predByMatch.set((p as any).match_id, {
      home_goals: (p as any).home_goals,
      away_goals: (p as any).away_goals,
      locked_at: (p as any).locked_at,
    });
  }

  const rows: MatchRow[] = ((matchesRes.data ?? []) as any[]).map((m) => ({
    ...m,
    predictions: predByMatch.has(m.id) ? [predByMatch.get(m.id)!] : [],
  }));

  // Agrupar por fecha (día)
  const byDate = new Map<string, MatchRow[]>();
  for (const m of rows) {
    const key = format(new Date(m.kickoff_at), "yyyy-MM-dd");
    if (!byDate.has(key)) byDate.set(key, []);
    byDate.get(key)!.push(m);
  }

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-black">Fixture</h1>
          <p className="text-sm text-white/50 mt-1">
            Mundial 2026 · 104 partidos · 11 jun – 19 jul
          </p>
        </div>
      </header>

      {byDate.size === 0 ? (
        <div className="wc-card p-8 text-center text-white/60">
          El fixture todavía no se sincronizó. Corré{" "}
          <code className="text-wc-cyan">POST /api/sync-fixture</code> con el header{" "}
          <code className="text-wc-cyan">x-cron-secret</code>.
        </div>
      ) : (
        Array.from(byDate.entries()).map(([date, list]) => (
          <section key={date}>
            <h2 className="text-xs uppercase tracking-widest text-white/40 mb-2">
              {format(new Date(date), "EEEE d 'de' MMMM yyyy", { locale: es })}
            </h2>
            <div className="space-y-2">
              {list.map((m) => (
                <MatchPredictionCard key={m.id} match={m} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
