import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, ChevronRight, Menu, Star, X } from 'lucide-react';
import { markWebsiteBookDoor } from '@/lib/websiteBookingDoor';
import { trackBookStart } from '@/lib/googleAnalytics';
import {
  ADS_OFFER_CATEGORIES,
  ADS_OFFER_SERVICES,
  buildAdsBookUrl,
  formatAdsInr,
  type AdsOfferCategoryId,
  type AdsOfferService,
} from '@/lib/adsOfferCatalog';
import { cn } from '@/lib/utils';

const TONE_BG: Record<AdsOfferService['imageTone'], string> = {
  slate: 'from-slate-200 to-slate-100',
  sky: 'from-sky-100 to-slate-50',
  teal: 'from-teal-100 to-sky-50',
};

function ServiceThumb({ service }: { service: AdsOfferService }) {
  return (
    <div
      className={cn(
        'h-[88px] w-[88px] shrink-0 rounded-xl bg-gradient-to-br overflow-hidden relative border border-black/5',
        TONE_BG[service.imageTone]
      )}
      aria-hidden
    >
      <div className="absolute inset-3 rounded-lg bg-white/70 shadow-sm border border-slate-200/80 flex items-center justify-center">
        <div className="h-10 w-7 rounded-md bg-slate-700/90 relative">
          <div className="absolute inset-x-1 top-1 h-2 rounded-sm bg-sky-300/80" />
          <div className="absolute inset-x-1.5 bottom-1.5 space-y-0.5">
            <div className="h-0.5 rounded bg-slate-400/80" />
            <div className="h-0.5 rounded bg-slate-400/60" />
            <div className="h-0.5 rounded bg-slate-400/40" />
          </div>
        </div>
      </div>
    </div>
  );
}

function CategoryIcon({ id, active }: { id: AdsOfferCategoryId; active: boolean }) {
  return (
    <div
      className={cn(
        'h-16 w-16 rounded-2xl border flex items-center justify-center transition-colors',
        active ? 'border-sky-400 bg-sky-50' : 'border-slate-200 bg-white'
      )}
    >
      {id === 'repair' ? (
        <div className="relative h-9 w-8">
          <div className="absolute inset-x-1 top-0 h-8 rounded-md bg-slate-600" />
          <div className="absolute -right-0.5 bottom-0 h-5 w-5 rounded-full bg-sky-500 flex items-center justify-center text-[10px] text-white font-bold">
            🔧
          </div>
        </div>
      ) : (
        <div className="relative h-9 w-8">
          <div className="absolute inset-x-1 top-0 h-8 rounded-md bg-slate-600" />
          <div className="absolute -right-0.5 bottom-0 h-5 w-5 rounded-full bg-sky-500 flex items-center justify-center text-[10px] text-white font-bold">
            ↻
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdsOfferBook() {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState<AdsOfferCategoryId>('repair');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const section = useMemo(
    () => ADS_OFFER_CATEGORIES.find((c) => c.id === activeCategory)!,
    [activeCategory]
  );

  const services = useMemo(
    () => ADS_OFFER_SERVICES.filter((s) => s.categoryId === activeCategory),
    [activeCategory]
  );

  const handleAdd = (service: AdsOfferService) => {
    markWebsiteBookDoor();
    trackBookStart(service.service);
    navigate(buildAdsBookUrl(service));
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <img
              src="/elevenrofulloogo.webp"
              alt="Eleven RO"
              className="h-8 w-auto max-w-[140px] object-contain"
            />
          </Link>
          <a
            href="tel:+919880693311"
            className="text-sm font-semibold text-sky-600 hover:text-sky-700"
          >
            Call
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 pb-28 pt-4">
        {/* Hero — Urban Company style */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-100 via-white to-sky-50 border border-slate-200/80 shadow-sm">
          <div className="absolute inset-0">
            <img
              src="/hero-water.jpg"
              alt=""
              className="h-full w-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-white/40" />
          </div>
          <div className="relative px-5 py-8 sm:py-10">
            <h1 className="text-3xl sm:text-[2.15rem] font-bold tracking-tight leading-tight">
              Back to{' '}
              <span className="text-sky-600">Clean Water</span>
            </h1>
            <p className="mt-3 flex items-center gap-2 text-sm text-slate-700">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-white">
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
              Professional Water Purifier Service
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Google offer pricing · parts extra if required
            </p>
          </div>
        </section>

        {/* Category tiles */}
        <section className="mt-5 flex gap-4 overflow-x-auto pb-1">
          {ADS_OFFER_CATEGORIES.map((cat) => {
            const active = cat.id === activeCategory;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.id);
                  setExpandedId(null);
                }}
                className="flex w-[7.5rem] shrink-0 flex-col items-center gap-2 text-center"
              >
                <CategoryIcon id={cat.id} active={active} />
                <span
                  className={cn(
                    'text-xs leading-snug',
                    active ? 'font-semibold text-slate-900' : 'text-slate-500'
                  )}
                >
                  {cat.label}
                </span>
              </button>
            );
          })}
        </section>

        {/* Service list */}
        <section className="mt-6" id={`ads-section-${activeCategory}`}>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 mb-3">
            {section.sectionTitle}
          </h2>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
            {services.map((service) => {
              const expanded = expandedId === service.id;
              const visibleBullets = expanded ? service.bullets : service.bullets.slice(0, 2);
              return (
                <article key={service.id} className="p-4 sm:p-5">
                  <div className="flex gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15px] sm:text-base font-bold text-slate-900 leading-snug">
                        {service.title}
                      </h3>
                      <p className="mt-1.5 flex items-center gap-1 text-sm text-slate-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        <span>
                          {service.rating.toFixed(1)} ({service.reviewCount.toLocaleString('en-IN')}{' '}
                          reviews)
                        </span>
                      </p>
                      <p className="mt-2 text-sm text-slate-800">
                        <span className="font-bold">{formatAdsInr(service.priceInr)}</span>
                        <span className="text-slate-400"> · </span>
                        <span className="text-slate-600">{service.durationMins} mins</span>
                      </p>
                    </div>
                    <ServiceThumb service={service} />
                  </div>

                  <div className="mt-3 border-t border-dashed border-slate-200 pt-3 flex gap-3">
                    <div className="min-w-0 flex-1">
                      <ul className="space-y-1.5 text-sm text-slate-600">
                        {visibleBullets.map((line) => (
                          <li key={line} className="flex gap-2">
                            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                      {service.bullets.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(expanded ? null : service.id)
                          }
                          className="mt-2 inline-flex items-center text-sm font-medium text-sky-600"
                        >
                          {expanded ? 'Show less' : 'Show more'}
                          <ChevronRight
                            className={cn(
                              'h-4 w-4 transition-transform',
                              expanded && 'rotate-90'
                            )}
                          />
                        </button>
                      )}
                    </div>
                    <ButtonAdd onClick={() => handleAdd(service)} />
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <p className="mt-4 text-center text-xs text-slate-500">
          Standard website pricing stays ₹399 / ₹499. This page is for Google Ads offers only.
        </p>
      </main>

      {/* Floating menu */}
      <div className="fixed inset-x-0 bottom-5 z-40 flex justify-center pointer-events-none">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-sky-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-600/30"
        >
          <Menu className="h-4 w-4" />
          Menu
        </button>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">Services</h3>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2">
              {ADS_OFFER_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.id);
                    setMenuOpen(false);
                    setExpandedId(null);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left hover:bg-slate-50"
                >
                  <span className="font-medium text-slate-900">{cat.label}</span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              ))}
              <Link
                to="/book"
                onClick={() => markWebsiteBookDoor()}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left hover:bg-slate-50"
              >
                <span className="font-medium text-slate-900">Full booking form</span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ButtonAdd({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-9 shrink-0 self-start rounded-lg border border-sky-500 bg-white px-4 text-sm font-semibold text-sky-600 shadow-sm hover:bg-sky-50"
    >
      Add
    </button>
  );
}
