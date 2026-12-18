import type { LucideIcon } from 'lucide-react';
import {
  Droplets,
  Filter,
  HeartPulse,
  Settings,
  Shield,
  Wrench,
} from 'lucide-react';
import {
  BOOK_SERVICE_CARDS,
  formatStartsFrom,
  type BookServiceCard,
  type BookServiceCardId,
} from '@/lib/publicServicePricing';
import { cn } from '@/lib/utils';

const CARD_ICONS: Record<BookServiceCardId, LucideIcon> = {
  ro_service: Wrench,
  ro_install: Droplets,
  ro_repair: HeartPulse,
  softener: Droplets,
  amc: Shield,
  filter: Filter,
};

type Props = {
  selectedId?: BookServiceCardId | null;
  onSelect: (card: BookServiceCard) => void;
};

export default function BookingServicePicker({ selectedId, onSelect }: Props) {
  return (
    <div className="space-y-5">
      <div className="text-center space-y-2">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
          What do you need help with?
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          Same-day slots · Transparent pricing · Parts billed separately
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {BOOK_SERVICE_CARDS.map((card) => {
          const Icon = CARD_ICONS[card.id] ?? Settings;
          const selected = selectedId === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelect(card)}
              className={cn(
                'group relative flex flex-col items-start gap-3 rounded-2xl border p-3.5 sm:p-4 text-left transition-all',
                'bg-card hover:border-primary/40 hover:shadow-md',
                selected
                  ? 'border-primary ring-2 ring-primary/25 shadow-md'
                  : 'border-border/80'
              )}
            >
              <span
                className={cn(
                  'inline-flex h-10 w-10 items-center justify-center rounded-xl',
                  selected
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-primary/10 text-primary'
                )}
              >
                <Icon className="h-5 w-5" />
              </span>
              <div className="space-y-1 min-w-0">
                <p className="font-semibold text-sm sm:text-base text-foreground leading-snug">
                  {card.title}
                </p>
                <p className="text-xs text-muted-foreground line-clamp-2">{card.blurb}</p>
                <p className="text-sm font-semibold text-primary pt-1">
                  {formatStartsFrom(card.startsFromInr)}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Starting prices are visit / labour fees. Filters, membranes and parts are extra.
      </p>
    </div>
  );
}
