/**
 * Logo "Prode 2026" — wordmark con la paleta oficial del Mundial.
 * No usa el logo oficial de FIFA (licencia restringida), sino una
 * representación tipográfica con la identidad visual del torneo.
 */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline gap-1 font-black tracking-tight ${className}`}>
      <span className="text-wc-paper">PRODE</span>
      <span className="bg-wc-gradient bg-clip-text text-transparent">2026</span>
    </span>
  );
}
