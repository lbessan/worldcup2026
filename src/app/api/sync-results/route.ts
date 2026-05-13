import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { getLiveMatches, mapStatus } from "@/lib/football-data/client";

/**
 * Cron de Fase 2: actualiza goles/status para partidos en vivo.
 * Por ahora deja la base sincronizada sin recalcular scores.
 *
 * Protección: header `x-cron-secret: $CRON_SECRET`.
 */
export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-cron-secret");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const live = await getLiveMatches();

  const rows = live.matches.map((m) => ({
    api_id: m.id,
    status: mapStatus(m.status),
    home_goals: m.score.fullTime.home,
    away_goals: m.score.fullTime.away,
    home_goals_ht: m.score.halfTime.home,
    away_goals_ht: m.score.halfTime.away,
  }));

  if (rows.length === 0) {
    return NextResponse.json({ ok: true, live: 0 });
  }

  const { error } = await admin.from("matches").upsert(rows, { onConflict: "api_id" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    ok: true,
    live: rows.length,
    syncedAt: new Date().toISOString(),
  });
}

export async function GET(req: NextRequest) {
  return POST(req);
}
