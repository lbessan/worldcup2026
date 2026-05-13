import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  getWorldCupFixtures,
  getWorldCupTeams,
  mapStage,
  mapStatus,
} from "@/lib/api-football/client";

/**
 * Cron que popula `teams` y `matches` con datos de API-Football.
 *
 * Protección: header `x-cron-secret: $CRON_SECRET`.
 * Configurar como Vercel Cron diario (vercel.json).
 *
 * Idempotente: usa upsert por api_id.
 */
export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-cron-secret");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  // --- 1. Teams ---
  const teamsRes = await getWorldCupTeams();
  const teamRows = teamsRes.response.map((t) => ({
    api_id: t.team.id,
    name: t.team.name,
    short_name: t.team.code,
    flag_url: t.team.logo,
  }));
  if (teamRows.length > 0) {
    const { error } = await admin.from("teams").upsert(teamRows, { onConflict: "api_id" });
    if (error) return NextResponse.json({ stage: "teams", error: error.message }, { status: 500 });
  }

  // Construir lookup api_id → uuid
  const { data: allTeams } = await admin.from("teams").select("id, api_id");
  const teamIdByApi = new Map<number, string>(
    (allTeams ?? []).map((t) => [t.api_id, t.id])
  );

  // --- 2. Fixtures ---
  const fixturesRes = await getWorldCupFixtures();
  const matchRows = fixturesRes.response.map((f) => {
    const { stage, group_code, matchday } = mapStage(f.league.round);
    const status = mapStatus(f.fixture.status.short);
    return {
      api_id: f.fixture.id,
      stage,
      group_code,
      matchday,
      home_team_id: teamIdByApi.get(f.teams.home.id) ?? null,
      away_team_id: teamIdByApi.get(f.teams.away.id) ?? null,
      kickoff_at: f.fixture.date,
      venue: f.fixture.venue.name,
      city: f.fixture.venue.city,
      status,
      home_goals: f.goals.home,
      away_goals: f.goals.away,
      home_goals_ht: f.score.halftime.home,
      away_goals_ht: f.score.halftime.away,
    };
  });

  if (matchRows.length > 0) {
    const { error } = await admin.from("matches").upsert(matchRows, { onConflict: "api_id" });
    if (error) return NextResponse.json({ stage: "matches", error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    teams: teamRows.length,
    matches: matchRows.length,
    syncedAt: new Date().toISOString(),
  });
}

// Permitir GET para que crons simples (Vercel Cron usa GET por default)
// también lo disparen.
export async function GET(req: NextRequest) {
  return POST(req);
}
