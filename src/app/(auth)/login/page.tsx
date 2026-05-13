import Image from "next/image";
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
    <main className="min-h-screen flex items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Glow ambiental detrás del card */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none -z-10"
        style={{
          background:
            "radial-gradient(circle at 50% 30%, rgba(110,43,255,0.45), transparent 55%), radial-gradient(circle at 30% 90%, rgba(232,26,44,0.25), transparent 50%)",
        }}
      />

      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <Image
            src="/wc2026/trophy-26.png"
            alt="FIFA World Cup 2026"
            width={140}
            height={140}
            priority
            className="drop-shadow-[0_8px_32px_rgba(212,175,55,0.45)]"
          />
          <div className="mt-4">
            <Logo className="text-3xl md:text-4xl" />
          </div>
          <p className="mt-2 text-white/60 text-sm text-center">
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
