import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createLeague } from "../actions";

export const metadata = { title: "Crear liga" };

const ERRORS: Record<string, string> = {
  missing_name: "Necesitamos un nombre para la liga.",
  no_profile: "No encontramos tu perfil. Refrescá y probá de nuevo.",
  create_failed: "No se pudo crear la liga. Probá con otro nombre.",
};

export default async function NuevaLigaPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <Link href="/ligas" className="inline-flex items-center gap-1 text-sm text-white/60 hover:text-wc-paper">
        <ChevronLeft size={16} /> Volver
      </Link>

      <div className="wc-card p-6 md:p-8">
        <h1 className="text-2xl font-black">Crear liga</h1>
        <p className="text-sm text-white/50 mt-1 mb-6">
          Solo personas de tu empresa van a poder verla y unirse con el código.
        </p>

        {error && (
          <div className="mb-4 rounded-lg border border-wc-magenta/30 bg-wc-magenta/10 text-wc-magenta text-sm px-3 py-2">
            {ERRORS[error] ?? "Error inesperado."}
          </div>
        )}

        <form action={createLeague} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wide text-white/50 mb-1">Nombre</label>
            <input name="name" required maxLength={64} className="wc-input" placeholder="Prode Marketing 2026" />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wide text-white/50 mb-1">Descripción (opcional)</label>
            <textarea name="description" maxLength={280} rows={3} className="wc-input resize-none" placeholder="La liga del equipo de marketing. Premio al ganador: una cerveza." />
          </div>
          <button type="submit" className="wc-btn-primary w-full justify-center py-3">
            Crear liga
          </button>
        </form>
      </div>
    </div>
  );
}
