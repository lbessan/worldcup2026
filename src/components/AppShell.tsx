import Link from "next/link";
import Image from "next/image";
import { CalendarDays, Home, Trophy, User } from "lucide-react";
import { Logo } from "./Logo";

const NAV = [
  { href: "/dashboard", label: "Inicio",   icon: Home },
  { href: "/fixture",   label: "Fixture",  icon: CalendarDays },
  { href: "/ligas",     label: "Ligas",    icon: Trophy },
  { href: "/perfil",    label: "Perfil",   icon: User },
];

export function AppShell({
  user,
  children,
}: {
  user: { display_name: string | null; email: string; avatar_url: string | null };
  children: React.ReactNode;
}) {
  return (
    <div className="app-shell min-h-screen flex flex-col">
      {/* Header (desktop) */}
      <header className="hidden md:flex sticky top-0 z-30 backdrop-blur bg-wc-ink/70 border-b border-white/5">
        <div className="mx-auto w-full max-w-6xl px-6 h-16 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2">
            <Logo className="text-xl" />
          </Link>
          <nav className="flex items-center gap-1">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/70 hover:text-wc-paper hover:bg-white/5 transition"
              >
                <Icon size={16} />
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <div className="text-right text-xs">
              <div className="font-semibold">{user.display_name ?? user.email}</div>
              <div className="text-white/40">{user.email}</div>
            </div>
            {user.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.avatar_url} alt="" className="size-9 rounded-full border border-white/10" />
            ) : (
              <div className="size-9 rounded-full bg-wc-gradient" />
            )}
          </div>
        </div>
      </header>

      {/* Mobile top bar */}
      <header className="md:hidden sticky top-0 z-30 backdrop-blur bg-wc-ink/70 border-b border-white/5">
        <div className="px-4 h-14 flex items-center justify-between">
          <Logo className="text-lg" />
          {user.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.avatar_url} alt="" className="size-8 rounded-full border border-white/10" />
          ) : (
            <div className="size-8 rounded-full bg-wc-gradient" />
          )}
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 md:px-6 py-6 pb-24 md:pb-12">
        {children}
      </main>

      {/* Footer institucional con event-logo */}
      <footer className="hidden md:flex border-t border-white/5 mt-6">
        <div className="mx-auto w-full max-w-6xl px-6 py-6 flex items-center justify-between gap-4 text-xs text-white/40">
          <span>Prode 2026 · App interna para pronósticos</span>
          <Image
            src="/wc2026/event-logo.png"
            alt="FIFA World Cup 2026 — United States · Canada · Mexico"
            width={130}
            height={80}
            className="opacity-70 brightness-0 invert"
          />
        </div>
      </footer>

      {/* Bottom nav (mobile) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 backdrop-blur bg-wc-ink/85 border-t border-white/5">
        <div className="grid grid-cols-4">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center gap-1 py-3 text-[11px] text-white/60 active:text-wc-cyan"
            >
              <Icon size={20} />
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
