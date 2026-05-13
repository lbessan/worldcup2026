"use client";

import { useState, useTransition } from "react";
import { Loader2, Check, Star } from "lucide-react";
import { setDefaultLeague } from "./actions";

export function DefaultLeagueToggle({
  leagueId,
  isDefault,
}: {
  leagueId: string;
  isDefault: boolean;
}) {
  const [enabled, setEnabled] = useState(isDefault);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function toggle() {
    const next = !enabled;
    setError(null);
    startTransition(async () => {
      const res = await setDefaultLeague(leagueId, next);
      if (res.ok) setEnabled(next);
      else setError(res.error ?? "No se pudo actualizar");
    });
  }

  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex-1">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Star size={16} className={enabled ? "text-wc-lime" : "text-white/40"} />
          Liga predeterminada de la empresa
        </div>
        <p className="text-xs text-white/50 mt-1">
          Los empleados nuevos que se loguean con un email del dominio de tu organización se unen
          automáticamente a esta liga. Solo puede haber una liga predeterminada por empresa.
        </p>
        {error && <p className="text-xs text-wc-magenta mt-1">{error}</p>}
      </div>
      <button
        onClick={toggle}
        disabled={pending}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition shrink-0 ${
          enabled ? "bg-wc-lime" : "bg-white/20"
        } disabled:opacity-50`}
        aria-pressed={enabled}
      >
        <span
          className={`inline-block size-4 rounded-full bg-wc-ink transition ${
            enabled ? "translate-x-6" : "translate-x-1"
          }`}
        />
        {pending && (
          <Loader2 className="absolute left-1/2 -translate-x-1/2 animate-spin text-wc-ink" size={12} />
        )}
        {!pending && enabled && (
          <Check className="absolute left-1.5 text-wc-ink" size={12} />
        )}
      </button>
    </div>
  );
}
