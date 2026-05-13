"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function setDefaultLeague(
  leagueId: string,
  isDefault: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "No autenticado" };

  // Validar que es owner/admin (también lo cubre RLS, pero validamos antes
  // para dar un error claro al usuario en lugar de un fallo genérico).
  const { data: membership } = await supabase
    .from("league_members")
    .select("role")
    .eq("league_id", leagueId)
    .eq("user_id", user.id)
    .single();
  if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
    return { ok: false, error: "Solo el owner o un admin pueden cambiar esto" };
  }

  // Si la marcamos como default, primero des-marcamos cualquier otra default
  // de la misma org (para respetar el unique index).
  if (isDefault) {
    const { data: league } = await supabase
      .from("leagues")
      .select("organization_id")
      .eq("id", leagueId)
      .single();
    if (league) {
      await supabase
        .from("leagues")
        .update({ is_default: false })
        .eq("organization_id", league.organization_id)
        .neq("id", leagueId);
    }
  }

  const { error } = await supabase
    .from("leagues")
    .update({ is_default: isDefault })
    .eq("id", leagueId);

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/ligas/${leagueId}`);
  return { ok: true };
}
