"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function savePrediction(
  matchId: string,
  home: number,
  away: number
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!Number.isInteger(home) || !Number.isInteger(away) || home < 0 || away < 0 || home > 20 || away > 20) {
    return { ok: false, error: "Marcador inválido" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "No autenticado" };

  // Validamos kickoff server-side (defensa en profundidad además del trigger)
  const { data: match } = await supabase
    .from("matches")
    .select("kickoff_at")
    .eq("id", matchId)
    .single();
  if (!match) return { ok: false, error: "Partido no encontrado" };
  if (new Date(match.kickoff_at) <= new Date()) {
    return { ok: false, error: "Las predicciones se cerraron al kickoff" };
  }

  const { error } = await supabase
    .from("predictions")
    .upsert(
      { user_id: user.id, match_id: matchId, home_goals: home, away_goals: away },
      { onConflict: "user_id,match_id" }
    );

  if (error) return { ok: false, error: error.message };

  revalidatePath("/fixture");
  revalidatePath("/dashboard");
  return { ok: true };
}
