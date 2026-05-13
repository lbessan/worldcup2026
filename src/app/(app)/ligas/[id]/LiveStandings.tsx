"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Trophy, Radio } from "lucide-react";

type Profile = {
  id: string;
  display_name: string | null;
  email: string;
  avatar_url: string | null;
};

type Row = {
  total_points: number;
  predictions_count: number;
  exact_count: number;
  scored_count: number;
  profile: Profile;
};

type Props = {
  leagueId: string;
  currentUserId: string;
  initialRanked: Row[];
  initialNoScore: Profile[];
};

export function LiveStandings({ leagueId, currentUserId, initialRanked, initialNoScore }: Props) {
  const [ranked, setRanked] = useState<Row[]>(initialRanked);
  const [noScore, setNoScore] = useState<Profile[]>(initialNoScore);
  const [pulse, setPulse] = useState(false);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    setLive(true);

    const channel = supabase
      .channel(`scores:${leagueId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "scores", filter: `league_id=eq.${leagueId}` },
        async () => {
          // Cuando llega cambio, refetcheamos la tabla completa. La mantenemos
          // simple: el set es chico (decenas de jugadores) y un re-render basta.
          const { data } = await supabase
            .from("scores")
            .select(`
              total_points, predictions_count, exact_count, scored_count,
              profile:user_id ( id, display_name, email, avatar_url )
            `)
            .eq("league_id", leagueId)
            .order("total_points", { ascending: false })
            .order("exact_count", { ascending: false });

          const ranked = (data ?? []) as unknown as Row[];

          setRanked(ranked);

          // Recalcular quiénes siguen sin score
          setNoScore((prev) => prev.filter((p) => !ranked.find((r) => r.profile?.id === p.id)));

          // Pulse visual breve
          setPulse(true);
          setTimeout(() => setPulse(false), 1200);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [leagueId]);

  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Trophy size={18} className="text-wc-lime" /> Tabla de posiciones
        </h2>
        {live && (
          <span
            className={`wc-chip ${pulse ? "status-live" : "stage-final"} transition`}
            title="Conectado a actualizaciones en tiempo real"
          >
            <Radio size={12} /> EN VIVO
          </span>
        )}
      </div>

      {ranked.length === 0 && noScore.length === 0 ? (
        <div className="wc-card p-6 text-center text-white/50 text-sm">
          Sin miembros aún.
        </div>
      ) : (
        <div className={`wc-card overflow-hidden transition ${pulse ? "ring-2 ring-wc-lime/40" : ""}`}>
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
              {ranked.map((r, i) => (
                <tr
                  key={r.profile?.id}
                  className={`${r.profile?.id === currentUserId ? "bg-wc-purple/10" : ""} transition`}
                >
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
              {noScore.map((p) => (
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
  );
}
