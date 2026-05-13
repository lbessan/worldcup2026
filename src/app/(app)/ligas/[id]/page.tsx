import Link from "next/link";
import { notFound } from "next/navigation";
import { Copy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DefaultLeagueToggle } from "./DefaultLeagueToggle";
import { LiveStandings } from "./LiveStandings";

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

  const { data: myMembership } = await supabase
    .from("league_members")
    .select("role")
    .eq("league_id", id)
    .eq("user_id", user!.id)
    .single();
  const canManage = myMembership?.role === "owner" || myMembership?.role === "admin";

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

      <LiveStandings
        leagueId={league.id}
        currentUserId={user!.id}
        initialRanked={ranked}
        initialNoScore={noScoreYet}
      />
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
