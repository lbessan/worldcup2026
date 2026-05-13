import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { CalendarDays, Trophy, Users, Sparkles } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export const metadata = { title: "Inicio" };

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Próximos partidos (5)
  const { data: upcoming } = await supabase
    .from("matches")
    .select(`
      id, kickoff_at, stage, group_code, status,
      home:home_team_id ( name, short_name, flag_url ),
      away:away_team_id ( name, short_name, flag_url )
    `)
    .gte("kickoff_at", new Date().toISOString())
    .order("kickoff_at", { ascending: true })
    .limit(5);

  // Mis ligas
  const { data: myLeagues } = await supabase
    .from("league_members")
    .select("league:league_id ( id, name, join_code, is_default )")
    .eq("user_id", user!.id)
    .limit(5);

  // Cantidad de predicciones cargadas
  const { count: predictionsCount } = await supabase
    .from("predictions")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user!.id);

  return (
    <div className="space-y-8">
      {/* Hero con banner oficial */}
      <section className="wc-card overflow-hidden relative isolate">
        <Image
          src="/wc2026/hero-banner.webp"
          alt=""
          width={1980}
          height={400}
          priority
          className="absolute inset-0 w-full h-full object-cover object-right opacity-90"
        />
        {/* Overlay para que el texto sea legible */}
        <div className="absolute inset-0 bg-gradient-to-r from-wc-ink/95 via-wc-ink/70 to-transparent" />

        <div className="relative p-6 md:p-10 min-h-[230px] md:min-h-[260px] flex flex-col justify-center">
          <h1 className="text-3xl md:text-4xl font-black tracking-tight">
            Hola
            <span className="bg-wc-gradient bg-clip-text text-transparent"> {user!.email?.split("@")[0]}</span>
          </h1>
          <p className="mt-2 text-white/85 max-w-xl">
            El Mundial 2026 arranca el <strong className="text-wc-paper">11 de junio</strong>.
            Cargá tus pronósticos antes del kickoff de cada partido y ganale a tus compañeros.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/fixture" className="wc-btn-primary"><CalendarDays size={16} /> Ver fixture</Link>
            <Link href="/ligas" className="wc-btn-ghost"><Trophy size={16} /> Mis ligas</Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <StatCard icon={CalendarDays} label="Predicciones cargadas" value={String(predictionsCount ?? 0)} />
        <StatCard icon={Users} label="Ligas" value={String(myLeagues?.length ?? 0)} />
        <StatCard icon={Sparkles} label="Días para el inicio" value={daysUntilWorldCup()} />
      </section>

      {/* Próximos partidos */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold">Próximos partidos</h2>
          <Link href="/fixture" className="text-sm text-wc-cyan hover:underline">Ver todos →</Link>
        </div>
        <div className="wc-card divide-y divide-white/5">
          {upcoming?.length ? (
            upcoming.map((m: any) => (
              <div key={m.id} className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`wc-chip ${m.stage === "group" ? "stage-group" : m.stage === "final" ? "stage-final" : "stage-knockout"}`}>
                    {m.stage === "group" ? `Grupo ${m.group_code}` : labelStage(m.stage)}
                  </span>
                  <span className="text-sm">
                    <strong>{m.home?.short_name ?? m.home?.name ?? "TBD"}</strong>
                    <span className="mx-2 text-white/40">vs</span>
                    <strong>{m.away?.short_name ?? m.away?.name ?? "TBD"}</strong>
                  </span>
                </div>
                <time className="text-xs text-white/50">
                  {format(new Date(m.kickoff_at), "EEE d MMM HH:mm", { locale: es })}
                </time>
              </div>
            ))
          ) : (
            <div className="p-6 text-sm text-white/50 text-center">
              El fixture todavía no se sincronizó. Pedile al admin que corra <code>npm run seed:fixture</code>.
            </div>
          )}
        </div>
      </section>

      {/* Ligas */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold">Mis ligas</h2>
          <Link href="/ligas" className="text-sm text-wc-cyan hover:underline">Administrar →</Link>
        </div>
        {myLeagues?.length ? (
          <div className="grid sm:grid-cols-2 gap-3">
            {myLeagues.map(({ league }: any) => league && (
              <Link key={league.id} href={`/ligas/${league.id}`} className="wc-card p-4 hover:border-wc-purple/40 transition">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold">{league.name}</div>
                  {league.is_default && <span className="wc-chip stage-final shrink-0">Default</span>}
                </div>
                <div className="text-xs text-white/40 mt-1">Código <span className="font-mono">{league.join_code}</span></div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="wc-card p-6 text-center">
            <p className="text-white/60 text-sm mb-3">Todavía no estás en ninguna liga.</p>
            <div className="flex justify-center gap-2">
              <Link href="/ligas/nueva" className="wc-btn-primary">Crear liga</Link>
              <Link href="/ligas/unirse" className="wc-btn-ghost">Unirme con código</Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="wc-card p-4">
      <div className="flex items-center gap-2 text-white/50 text-xs uppercase tracking-wide">
        <Icon size={14} /> {label}
      </div>
      <div className="mt-1 text-2xl font-black">{value}</div>
    </div>
  );
}

function daysUntilWorldCup() {
  const start = new Date("2026-06-11T20:00:00Z");
  const diff = Math.ceil((start.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? String(diff) : "Empezó";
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
