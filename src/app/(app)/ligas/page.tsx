import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Plus, KeyRound, Users } from "lucide-react";

export const metadata = { title: "Ligas" };

export default async function LigasPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from("league_members")
    .select(`
      role,
      joined_at,
      league:league_id (
        id, name, description, join_code, created_at,
        members:league_members(count)
      )
    `)
    .eq("user_id", user!.id);

  const leagues = (data ?? []).flatMap((row: any) => (row.league ? [{ ...row.league, role: row.role }] : []));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-black">Ligas</h1>
          <p className="text-sm text-white/50 mt-1">
            Armá una liga interna en tu empresa o uníte con un código.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/ligas/nueva" className="wc-btn-primary"><Plus size={16} /> Crear liga</Link>
          <Link href="/ligas/unirse" className="wc-btn-ghost"><KeyRound size={16} /> Unirme</Link>
        </div>
      </header>

      {leagues.length === 0 ? (
        <div className="wc-card p-10 text-center">
          <Users size={40} className="mx-auto text-white/30 mb-3" />
          <p className="text-white/70">Todavía no estás en ninguna liga.</p>
          <p className="text-sm text-white/40 mt-1">Pedile el código a tu equipo o creá una nueva.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {leagues.map((l: any) => (
            <Link
              key={l.id}
              href={`/ligas/${l.id}`}
              className="wc-card p-5 hover:border-wc-cyan/30 transition group"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-lg group-hover:text-wc-cyan transition">{l.name}</h3>
                  {l.description && <p className="text-xs text-white/50 mt-1 line-clamp-2">{l.description}</p>}
                </div>
                {l.role !== "member" && (
                  <span className="wc-chip stage-final shrink-0">{l.role}</span>
                )}
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-white/40">
                <span>Código <span className="font-mono text-wc-cyan">{l.join_code}</span></span>
                <span>{l.members?.[0]?.count ?? 1} miembros</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
