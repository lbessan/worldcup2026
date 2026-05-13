import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * Endpoint admin para fijar manualmente el resultado de un partido.
 * Útil para SIMULAR el Mundial localmente o en staging.
 *
 * El trigger SQL recalcula scores automáticamente cuando se actualiza
 * el partido, y Supabase Realtime empuja el cambio a los clientes
 * conectados a la página de la liga.
 *
 * Protección: header `x-cron-secret: $CRON_SECRET` (reusamos el secret).
 *
 * Body (JSON):
 * {
 *   "matchId": "uuid"           // opcional si pasás `apiId`
 *   "apiId":   123,             // opcional si pasás `matchId`
 *   "home":    2,
 *   "away":    1,
 *   "status":  "finished"       // "scheduled" | "live" | "finished"
 * }
 */
export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-cron-secret");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const { matchId, apiId, home, away, status } = body ?? {};

  if (!matchId && !apiId) {
    return NextResponse.json({ error: "matchId o apiId requerido" }, { status: 400 });
  }
  if (typeof home !== "number" || typeof away !== "number") {
    return NextResponse.json({ error: "home y away deben ser número" }, { status: 400 });
  }
  const allowedStatus = ["scheduled", "live", "finished"];
  const finalStatus = allowedStatus.includes(status) ? status : "finished";

  const admin = createAdminClient();

  // Construimos el query según el filtro
  const query = admin
    .from("matches")
    .update({
      home_goals: home,
      away_goals: away,
      status: finalStatus,
    });

  const { data, error } = matchId
    ? await query.eq("id", matchId).select("id, status, home_goals, away_goals").single()
    : await query.eq("api_id", apiId).select("id, status, home_goals, away_goals").single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    match: data,
    note: "Si status=finished, el trigger SQL recalculó scores. La tabla en vivo en /ligas/<id> debería haber recibido el push.",
  });
}
