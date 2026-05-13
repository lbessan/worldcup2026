"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * Server actions consumidos directamente por <form action={...}>.
 * Por contrato con React/Next, devuelven Promise<void>.
 * Los errores se comunican vía redirect con ?error=<código>.
 */

export async function createLeague(formData: FormData): Promise<void> {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  if (!name) redirect("/ligas/nueva?error=missing_name");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("organization_id")
    .eq("id", user.id)
    .single();
  if (!profile) redirect("/ligas/nueva?error=no_profile");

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

  if (error || !league) {
    redirect("/ligas/nueva?error=create_failed");
  }

  await supabase.from("league_members").insert({
    league_id: league.id,
    user_id: user.id,
    role: "owner",
  });

  revalidatePath("/ligas");
  redirect(`/ligas/${league.id}`);
}

export async function joinLeague(formData: FormData): Promise<void> {
  const codeRaw = String(formData.get("code") ?? "")
    .trim()
    .toUpperCase();
  if (!codeRaw) redirect("/ligas/unirse?error=missing_code");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: league } = await supabase
    .from("leagues")
    .select("id")
    .eq("join_code", codeRaw)
    .single();
  if (!league) redirect("/ligas/unirse?error=invalid_code");

  const { error } = await supabase.from("league_members").insert({
    league_id: league.id,
    user_id: user.id,
    role: "member",
  });
  if (error && !error.message.includes("duplicate")) {
    redirect("/ligas/unirse?error=join_failed");
  }

  revalidatePath("/ligas");
  redirect(`/ligas/${league.id}`);
}

function randomCode() {
  const alpha = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 8 }, () => alpha[Math.floor(Math.random() * alpha.length)]).join("");
}
