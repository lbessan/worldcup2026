"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createLeague(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  if (!name) return { ok: false as const, error: "Falta el nombre" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, error: "No autenticado" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("organization_id")
    .eq("id", user.id)
    .single();
  if (!profile) return { ok: false as const, error: "Perfil no encontrado" };

  // Generar join code vía RPC server-side
  const { data: codeRow } = await supabase.rpc("generate_join_code");
  const join_code = (codeRow as unknown as string) ?? randomCode();

  const { data: league, error } = await supabase
    .from("leagues")
    .insert({
      organization_id: profile.organization_id,
      name,
      description,
      join_code,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !league) return { ok: false as const, error: error?.message ?? "Error al crear" };

  await supabase.from("league_members").insert({
    league_id: league.id,
    user_id: user.id,
    role: "owner",
  });

  revalidatePath("/ligas");
  redirect(`/ligas/${league.id}`);
}

export async function joinLeague(formData: FormData) {
  const codeRaw = String(formData.get("code") ?? "").trim().toUpperCase();
  if (!codeRaw) return { ok: false as const, error: "Falta el código" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, error: "No autenticado" };

  const { data: league } = await supabase
    .from("leagues")
    .select("id")
    .eq("join_code", codeRaw)
    .single();
  if (!league) return { ok: false as const, error: "Código inválido" };

  const { error } = await supabase.from("league_members").insert({
    league_id: league.id,
    user_id: user.id,
    role: "member",
  });
  if (error && !error.message.includes("duplicate")) {
    return { ok: false as const, error: error.message };
  }

  revalidatePath("/ligas");
  redirect(`/ligas/${league.id}`);
}

function randomCode() {
  const alpha = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 8 }, () => alpha[Math.floor(Math.random() * alpha.length)]).join("");
}
