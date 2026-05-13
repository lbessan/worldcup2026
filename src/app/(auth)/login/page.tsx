import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { LoginButtons } from "./LoginButtons";

export const metadata = { title: "Iniciar sesión" };

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Logo className="text-4xl md:text-5xl" />
          <p className="mt-3 text-white/60 text-sm">
            Pronósticos del Mundial 2026 · para tu empresa
          </p>
        </div>

        <div className="wc-card p-6 md:p-8">
          <h1 className="text-xl font-bold mb-1">Ingresá con tu cuenta empresarial</h1>
          <p className="text-sm text-white/50 mb-6">
            Usamos Google Workspace o Microsoft 365. No aceptamos cuentas personales.
          </p>

          <Suspense fallback={<div className="text-white/50 text-sm">Cargando…</div>}>
            <LoginButtons searchParams={searchParams} />
          </Suspense>
        </div>

        <p className="mt-6 text-center text-xs text-white/40">
          Al ingresar aceptás que tu nombre y email sean visibles para tus compañeros de liga.
        </p>
      </div>
    </main>
  );
}
