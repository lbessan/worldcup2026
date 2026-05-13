import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { getLiveFixtures, mapStatus } from "@/lib/api-football/client";

/**
 * Cron de Fase 2: actualiza goles/status para partidos en vivo.
 * Por ahora deja la base sincronizada sin recalcular scores
 * (el cálculo de puntaje vive en Fase 2).
 *
 * Protección: header `x-cron-secret: $CRON_SECRET`.
 */
export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-cron-secret");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const live = await getLiveFixtures();

  const rows = live.response.map((f) => ({
    api_id: f.fixture.id,
    status: mapStatus(f.fixture.status.short),
    home_goals: f.goals.home,
    away_goals: f.goals.away,
    home_goals_ht: f.score.halftime.home,
    away_goals_ht: f.score.halftime.away,
  }));

  if (rows.length === 0) {
    return NextResponse.json({ ok: true, live: 0 });
  }

  // Upsert por api_id sin tocar el resto de las columnas.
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
