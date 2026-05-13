"use client";

import { useState, useTransition } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Lock, Check, Loader2 } from "lucide-react";
import { savePrediction } from "./actions";

type Props = {
  match: {
    id: string;
    kickoff_at: string;
    stage: string;
    group_code: string | null;
    status: string;
    venue: string | null;
    city: string | null;
    home_goals: number | null;
    away_goals: number | null;
    home: { name: string; short_name: string | null; flag_url: string | null } | null;
    away: { name: string; short_name: string | null; flag_url: string | null } | null;
    predictions: { home_goals: number; away_goals: number; locked_at: string | null }[];
  };
};

export function MatchPredictionCard({ match }: Props) {
  const existing = match.predictions[0];
  const isLocked = new Date(match.kickoff_at) <= new Date() || !!existing?.locked_at;

  const [home, setHome] = useState<string>(existing ? String(existing.home_goals) : "");
  const [away, setAway] = useState<string>(existing ? String(existing.away_goals) : "");
  const [saved, setSaved] = useState(!!existing);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submit() {
    if (isLocked) return;
    const h = parseInt(home, 10);
    const a = parseInt(away, 10);
    if (isNaN(h) || isNaN(a) || h < 0 || a < 0) {
      setError("Cargá números válidos");
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await savePrediction(match.id, h, a);
      if (res.ok) setSaved(true);
      else setError(res.error ?? "No se pudo guardar");
    });
  }

  return (
    <div className="wc-card p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-4">
      {/* Meta */}
      <div className="flex items-center gap-2 md:w-44 shrink-0">
        <span
          className={`wc-chip ${
            match.stage === "group" ? "stage-group" : match.stage === "final" ? "stage-final" : "stage-knockout"
          }`}
        >
          {match.stage === "group" ? `Grupo ${match.group_code}` : labelStage(match.stage)}
        </span>
        <span
          className={`wc-chip ${
            match.status === "live"
              ? "status-live"
              : match.status === "finished"
              ? "status-finished"
              : "status-scheduled"
          }`}
        >
          {match.status === "live" ? "EN VIVO" : match.status === "finished" ? "FIN" : format(new Date(match.kickoff_at), "HH:mm")}
        </span>
      </div>

      {/* Equipos + marcador */}
      <div className="flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2 md:gap-4">
        <TeamSide team={match.home} align="right" />

        <div className="text-center px-2">
          {match.status === "scheduled" ? (
            <div className="text-white/30 font-bold text-lg">vs</div>
          ) : (
            <div className="text-2xl md:text-3xl font-black tabular-nums">
              {match.home_goals ?? 0}
              <span className="mx-1 text-white/30">–</span>
              {match.away_goals ?? 0}
            </div>
          )}
          {match.venue && (
            <div className="text-[10px] text-white/40 mt-1 hidden md:block">
              {match.city}
            </div>
          )}
        </div>

        <TeamSide team={match.away} align="left" />
      </div>

      {/* Predicción */}
      <div className="md:w-56 shrink-0">
        <div className="flex items-center justify-end gap-2">
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={20}
            value={home}
            onChange={(e) => setHome(e.target.value)}
            disabled={isLocked || pending}
            placeholder="–"
            aria-label="Predicción local"
            className="wc-input w-12 text-center px-0 py-1.5 text-base font-bold tabular-nums"
          />
          <span className="text-white/30">:</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={20}
            value={away}
            onChange={(e) => setAway(e.target.value)}
            disabled={isLocked || pending}
            placeholder="–"
            aria-label="Predicción visitante"
            className="wc-input w-12 text-center px-0 py-1.5 text-base font-bold tabular-nums"
          />
          <button
            onClick={submit}
            disabled={isLocked || pending}
            className="wc-btn-primary px-3 py-1.5 text-xs"
          >
            {pending ? (
              <Loader2 size={14} className="animate-spin" />
            ) : isLocked ? (
              <Lock size={14} />
            ) : saved ? (
              <Check size={14} />
            ) : (
              "Guardar"
            )}
          </button>
        </div>
        {error && <p className="text-[11px] text-wc-magenta mt-1 text-right">{error}</p>}
        {isLocked && !existing && (
          <p className="text-[11px] text-white/40 mt-1 text-right">Cerrado</p>
        )}
      </div>
    </div>
  );
}

function TeamSide({
  team,
  align,
}: {
  team: { name: string; short_name: string | null; flag_url: string | null } | null;
  align: "left" | "right";
}) {
  return (
    <div
      className={`flex items-center gap-2 ${
        align === "right" ? "justify-end text-right" : "justify-start text-left"
      }`}
    >
      {align === "left" && team?.flag_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={team.flag_url} alt="" className="size-6 rounded-sm" />
      )}
      <div>
        <div className="font-bold text-sm md:text-base leading-tight">
          {team?.short_name ?? team?.name ?? "TBD"}
        </div>
        <div className="text-[10px] text-white/40 leading-tight hidden md:block">
          {team?.name ?? ""}
        </div>
      </div>
      {align === "right" && team?.flag_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={team.flag_url} alt="" className="size-6 rounded-sm" />
      )}
    </div>
  );
}

function labelStage(s: string) {
  switch (s) {
    case "round_of_32":    return "32vos";
    case "round_of_16":    return "Octavos";
    case "quarter_final":  return "Cuartos";
    case "semi_final":     return "Semis";
    case "third_place":    return "3° puesto";
    case "final":          return "Final";
    default:               return s;
  }
}
