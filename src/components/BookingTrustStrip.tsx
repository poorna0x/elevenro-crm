import { CheckCircle2, Clock3, ShieldCheck, Star } from 'lucide-react';

const ITEMS = [
  { icon: Clock3, label: 'Same-day service' },
  { icon: ShieldCheck, label: 'Certified technicians' },
  { icon: CheckCircle2, label: 'Transparent pricing' },
  { icon: Star, label: '3,000+ customers' },
] as const;

export default function BookingTrustStrip({ className = '' }: { className?: string }) {
  return (
    <div
      className={`grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 ${className}`}
    >
      {ITEMS.map(({ icon: Icon, label }) => (
        <div
          key={label}
          className="flex items-center gap-2 rounded-xl border border-border/70 bg-muted/40 px-2.5 py-2"
        >
          <Icon className="h-4 w-4 shrink-0 text-primary" />
          <span className="text-[11px] sm:text-xs font-medium text-foreground leading-tight">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}
