import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { joinLeague } from "../actions";

export const metadata = { title: "Unirme a una liga" };

export default function UnirseLigaPage() {
  return (
    <div className="max-w-md mx-auto space-y-4">
      <Link href="/ligas" className="inline-flex items-center gap-1 text-sm text-white/60 hover:text-wc-paper">
        <ChevronLeft size={16} /> Volver
      </Link>

      <div className="wc-card p-6 md:p-8">
        <h1 className="text-2xl font-black">Unirme a una liga</h1>
        <p className="text-sm text-white/50 mt-1 mb-6">
          Pedile el código de 8 caracteres a quien creó la liga.
        </p>

        <form action={joinLeague} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wide text-white/50 mb-1">Código</label>
            <input
              name="code"
              required
              minLength={8}
              maxLength={8}
              autoComplete="off"
              className="wc-input text-center text-2xl font-mono tracking-[0.4em] uppercase"
              placeholder="ABCD2345"
            />
          </div>
          <button type="submit" className="wc-btn-primary w-full justify-center py-3">
            Unirme
          </button>
        </form>
      </div>
    </div>
  );
}
