import Link from "next/link";
import { notFound } from "next/navigation";
import { Copy, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DefaultLeagueToggle } from "./DefaultLeagueToggle";

export const metadata = { title: "Tabla de la liga" };

export default async function LeagueDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: league } = await supabase
    .from("leagues")
    .select("id, name, description, join_code, organization_id, is_default")
    .eq("id", id)
    .single();

  if (!league) notFound();

  // ¿Es el usuario owner o admin de la liga?
  const { data: myMembership } = await supabase
    .from("league_members")
    .select("role")
    .eq("league_id", id)
    .eq("user_id", user!.id)
    .single();
  const canManage = myMembership?.role === "owner" || myMembership?.role === "admin";

  // Tabla de posiciones
  const { data: standings } = await supabase
    .from("scores")
    .select(`
      total_points, predictions_count, exact_count, scored_count,
      profile:user_id ( id, display_name, email, avatar_url )
    `)
    .eq("league_id", id)
    .order("total_points", { ascending: false })
    .order("exact_count", { ascending: false });

  const { data: members } = await supabase
    .from("league_members")
    .select("profile:user_id ( id, display_name, email, avatar_url )")
    .eq("league_id", id);

  const ranked = (standings ?? []) as any[];
  const allMembers = (members ?? []).map((m: any) => m.profile).filter(Boolean);
  const noScoreYet = allMembers.filter(
    (p: any) => !ranked.find((r: any) => r.profile?.id === p.id)
  );

  return (
    <div className="space-y-6">
      <header className="wc-card p-6 md:p-8 bg-wc-gradient-soft">
        <Link href="/ligas" className="text-xs text-white/60 hover:text-wc-paper">← Mis ligas</Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl md:text-3xl font-black">{league.name}</h1>
              {league.is_default && (
                <span className="wc-chip stage-final">Default de la empresa</span>
              )}
            </div>
            {league.description && <p className="mt-1 text-sm text-white/60">{league.description}</p>}
          </div>
          <CopyJoinCode code={league.join_code} />
        </div>

        {canManage && (
          <div className="mt-6 pt-4 border-t border-white/10">
            <DefaultLeagueToggle leagueId={league.id} isDefault={league.is_default ?? false} />
          </div>
        )}
      </header>

      <section>
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
          <Trophy size={18} className="text-wc-lime" /> Tabla de posiciones
        </h2>

        {ranked.length === 0 && noScoreYet.length === 0 ? (
          <div className="wc-card p-6 text-center text-white/50 text-sm">
            Sin miembros aún.
          </div>
        ) : (
          <div className="wc-card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-white/5 text-xs uppercase text-white/50">
                <tr>
                  <th className="text-left px-4 py-2 w-10">#</th>
                  <th className="text-left px-4 py-2">Jugador</th>
                  <th className="text-right px-3 py-2 hidden md:table-cell">Predicciones</th>
                  <th className="text-right px-3 py-2 hidden md:table-cell">Exactos</th>
                  <th className="text-right px-4 py-2">Puntos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {ranked.map((r: any, i: number) => (
                  <tr key={r.profile?.id} className={r.profile?.id === user!.id ? "bg-wc-cyan/5" : ""}>
                    <td className="px-4 py-3 font-bold text-white/40">{i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {r.profile?.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={r.profile.avatar_url} alt="" className="size-7 rounded-full" />
                        ) : (
                          <div className="size-7 rounded-full bg-wc-gradient" />
                        )}
                        <span className="font-semibold">{r.profile?.display_name ?? r.profile?.email}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums hidden md:table-cell text-white/60">{r.predictions_count}</td>
                    <td className="px-3 py-3 text-right tabular-nums hidden md:table-cell text-white/60">{r.exact_count}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-black text-wc-lime">{r.total_points}</td>
                  </tr>
                ))}
                {noScoreYet.map((p: any) => (
                  <tr key={p.id} className="opacity-60">
                    <td className="px-4 py-3 font-bold text-white/30">–</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {p.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.avatar_url} alt="" className="size-7 rounded-full" />
                        ) : (
                          <div className="size-7 rounded-full bg-white/10" />
                        )}
                        <span className="font-semibold">{p.display_name ?? p.email}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right hidden md:table-cell text-white/40">0</td>
                    <td className="px-3 py-3 text-right hidden md:table-cell text-white/40">0</td>
                    <td className="px-4 py-3 text-right font-black text-white/40">0</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function CopyJoinCode({ code }: { code: string }) {
  return (
    <div className="flex items-center gap-2 bg-white/10 rounded-xl px-3 py-2">
      <span className="text-xs text-white/50">Código</span>
      <span className="font-mono font-bold tracking-wider text-wc-cyan">{code}</span>
      <Copy size={14} className="text-white/40" />
    </div>
  );
}
