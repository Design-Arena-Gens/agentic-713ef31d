import type { ReservationContext } from "@/lib/types";

interface StatusCardProps {
  context: ReservationContext | undefined;
}

export function StatusCard({ context }: StatusCardProps) {
  if (!context || !context.summary) return null;
  return (
    <div className="rounded-2xl border border-amber-400/30 bg-slate-900/50 p-4 text-sm text-amber-100 shadow-xl backdrop-blur">
      <p className="font-semibold uppercase tracking-wide text-amber-300">
        Confirmed
      </p>
      <p className="mt-1 leading-relaxed text-amber-50">{context.summary}</p>
    </div>
  );
}
