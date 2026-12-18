import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Search,
  ShoppingCart,
  X,
} from 'lucide-react';
import AdsOfferCheckout from '@/components/AdsOfferCheckout';
import { trackBookStart } from '@/lib/googleAnalytics';
import {
  ADS_OFFER_CATEGORIES,
  ADS_OFFER_FAQS,
  ADS_OFFER_SERVICES,
  formatAdsInr,
  type AdsOfferCategoryId,
  type AdsOfferService,
} from '@/lib/adsOfferCatalog';
import { cn } from '@/lib/utils';

/** CivyTown-style accent for this Ads landing only */
const ACCENT = '#6B46C1';
const ACCENT_SOFT = '#F3EEFF';
const INK = '#1D1D1F';
const MUTED = '#6E6E73';
const LINE = '#E5E5EA';
const OFFER_FONT =
  '"Plus Jakarta Sans", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

function useOfferFont() {
  useEffect(() => {
    const id = 'offer-plus-jakarta';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
    document.head.appendChild(link);
  }, []);
}

function ServicePhoto({ src, title }: { src: string; title: string }) {
  return (
    <div className="relative h-[7.5rem] w-[7.5rem] shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-[8.25rem] sm:w-[8.25rem]">
      <img src={src} alt={title} className="h-full w-full object-cover" loading="lazy" />
    </div>
  );
}

export default function AdsOfferBook() {
  useOfferFont();
  const [activeCategory, setActiveCategory] = useState<AdsOfferCategoryId>('repair');
  const [cart, setCart] = useState<AdsOfferService | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const visibleSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      return [
        {
          id: 'search' as const,
          sectionTitle: 'Search results',
          items: ADS_OFFER_SERVICES.filter(
            (s) =>
              s.title.toLowerCase().includes(q) ||
              s.summary.toLowerCase().includes(q)
          ),
        },
      ];
    }
    const all = ADS_OFFER_CATEGORIES.map((cat) => ({
      id: cat.id,
      sectionTitle: cat.sectionTitle,
      items: ADS_OFFER_SERVICES.filter((s) => s.categoryId === cat.id),
    }));
    const selected = all.filter((s) => s.id === activeCategory);
    const rest = all.filter((s) => s.id !== activeCategory);
    return [...selected, ...rest];
  }, [activeCategory, query]);

  const handleAdd = (service: AdsOfferService) => {
    setCart(service);
    trackBookStart(service.service);
  };

  const openCheckout = (service: AdsOfferService) => {
    setCart(service);
    setCheckoutOpen(true);
    trackBookStart(service.service);
  };

  const detailsService = detailsId
    ? ADS_OFFER_SERVICES.find((s) => s.id === detailsId) || null
    : null;

  return (
    <div
      className="min-h-screen bg-white antialiased"
      style={{ color: INK, fontFamily: OFFER_FONT }}
    >
      {/* Mobile header */}
      <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur lg:hidden" style={{ borderColor: LINE }}>
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link
            to="/"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border"
            style={{ borderColor: LINE }}
            aria-label="Go back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <img src="/elevenrofulloogo.webp" alt="Eleven RO" className="h-7 w-auto max-w-[130px] object-contain" />
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border"
            style={{ borderColor: LINE }}
            aria-label="Search"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>
        {searchOpen && (
          <div className="border-t px-4 py-3" style={{ borderColor: LINE }}>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for water purifier service"
              className="w-full rounded-full border px-4 py-2.5 text-sm outline-none focus:ring-2"
              style={{ borderColor: LINE, fontFamily: OFFER_FONT, ['--tw-ring-color' as string]: ACCENT }}
              autoFocus
            />
          </div>
        )}
      </header>

      {/* Desktop header */}
      <header className="sticky top-0 z-40 hidden border-b bg-white/95 backdrop-blur lg:block" style={{ borderColor: LINE }}>
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
          <Link to="/" className="shrink-0">
            <img src="/elevenrofulloogo.webp" alt="Eleven RO" className="h-8 w-auto object-contain" />
          </Link>
          <div className="relative mx-auto flex w-full max-w-xl items-center">
            <Search className="pointer-events-none absolute left-4 h-4 w-4" style={{ color: ACCENT }} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for water purifier service"
              className="w-full rounded-full border bg-white py-2.5 pl-11 pr-12 text-sm outline-none focus:ring-2"
              style={{ borderColor: LINE, ['--tw-ring-color' as string]: ACCENT }}
            />
            <button
              type="button"
              className="absolute right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full"
              style={{ backgroundColor: ACCENT_SOFT, color: ACCENT }}
              aria-label="Search"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <a href="tel:+919880693311" className="shrink-0 text-sm font-semibold" style={{ color: ACCENT }}>
            Call 9880693311
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-4 lg:px-6 lg:pb-16 lg:pt-8">
        <h1 className="mb-5 text-[20px] font-bold tracking-[-0.02em] leading-snug lg:hidden">
          Water Purifier Service &amp; Repair in Bangalore
        </h1>

        <div className="lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start lg:gap-8">
          <aside className="lg:sticky lg:top-24 lg:space-y-4">
            <section className="rounded-2xl border bg-white p-4 lg:p-5" style={{ borderColor: LINE }}>
              <h2 className="mb-3 text-base font-semibold">Choose a Service Type</h2>
              <div className="flex gap-4 overflow-x-auto pb-1 lg:grid lg:grid-cols-2 lg:gap-3 lg:overflow-visible">
                {ADS_OFFER_CATEGORIES.map((cat) => {
                  const active = cat.id === activeCategory && !query.trim();
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setActiveCategory(cat.id);
                        setQuery('');
                        document
                          .getElementById(`offer-section-${cat.id}`)
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="flex w-[7.25rem] shrink-0 flex-col items-center gap-2 text-center lg:w-auto"
                    >
                      <div
                        className={cn(
                          'h-[4.5rem] w-[4.5rem] overflow-hidden rounded-xl border-2 bg-white lg:h-24 lg:w-full',
                          active ? 'border-black' : 'border-transparent'
                        )}
                        style={{ boxShadow: active ? 'none' : `inset 0 0 0 1px ${LINE}` }}
                      >
                        <img
                          src={cat.image}
                          alt=""
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      </div>
                      <span
                        className={cn(
                          'text-[12px] leading-snug lg:text-[13px]',
                          active ? 'font-semibold' : 'font-medium'
                        )}
                      >
                        {cat.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="hidden rounded-2xl border bg-white p-5 lg:block" style={{ borderColor: LINE }}>
              <h2 className="mb-4 text-base font-semibold">Your Cart</h2>
              {!cart ? (
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                  <ShoppingCart className="h-6 w-6" />
                  <p className="text-sm" style={{ color: MUTED }}>
                    No items in your cart
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <img
                      src={cart.image}
                      alt=""
                      className="h-14 w-14 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{cart.title}</p>
                      <p className="mt-1 text-sm" style={{ color: MUTED }}>
                        {cart.priceLabel}{' '}
                        <span className="font-semibold" style={{ color: INK }}>
                          {formatAdsInr(cart.priceInr)}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCart(null)}
                      className="rounded-full p-1 hover:bg-slate-50"
                      aria-label="Remove"
                    >
                      <X className="h-4 w-4" style={{ color: MUTED }} />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCheckout(cart)}
                    className="w-full rounded-xl px-4 py-3 text-sm font-semibold text-white"
                    style={{ backgroundColor: ACCENT }}
                  >
                    Checkout
                  </button>
                </div>
              )}
            </section>
          </aside>

          <section className="mt-6 space-y-8 lg:mt-0">
            <h1 className="mb-3 hidden text-[28px] font-bold tracking-[-0.03em] leading-tight lg:block">
              Water Purifier Service &amp; Repair in Bangalore
            </h1>

            {visibleSections.map((sec) => (
              <div key={String(sec.id)} id={`offer-section-${sec.id}`} className="scroll-mt-28">
                <h2 className="mb-3 text-[22px] font-bold tracking-[-0.02em]">{sec.sectionTitle}</h2>
                <div
                  className="divide-y overflow-visible rounded-2xl border bg-white"
                  style={{ borderColor: LINE }}
                >
                  {sec.items.length === 0 ? (
                    <p className="p-5 text-sm" style={{ color: MUTED }}>
                      No services match your search.
                    </p>
                  ) : (
                    sec.items.map((service) => (
                      <article key={service.id} className="overflow-visible p-4 pb-7 sm:p-5 sm:pb-8">
                        <div className="flex gap-3 sm:gap-4">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-[15px] font-bold leading-snug tracking-[-0.01em] sm:text-[16px]">
                              {service.title}
                            </h3>
                            <p className="mt-2 text-[13px] font-medium" style={{ color: MUTED }}>
                              {service.priceLabel}{' '}
                              <span className="font-bold" style={{ color: INK }}>
                                {formatAdsInr(service.priceInr)}
                              </span>
                            </p>
                            <p className="mt-2 text-[13px] leading-relaxed" style={{ color: MUTED }}>
                              • {service.summary}
                            </p>
                            <button
                              type="button"
                              onClick={() => setDetailsId(service.id)}
                              className="mt-2.5 text-[13px] font-bold"
                              style={{ color: ACCENT }}
                            >
                              View details
                            </button>
                          </div>

                          <div className="relative shrink-0 pb-2">
                            <ServicePhoto src={service.image} title={service.title} />
                            <button
                              type="button"
                              onClick={() => handleAdd(service)}
                              className="absolute -bottom-1 left-1/2 z-10 -translate-x-1/2 rounded-lg border bg-white px-4 py-1.5 text-[13px] font-semibold shadow-[0_2px_6px_rgba(0,0,0,0.08)]"
                              style={{ borderColor: LINE, color: ACCENT }}
                              aria-label={`Add ${service.title}`}
                            >
                              {cart?.id === service.id ? 'Added' : 'Add'}
                            </button>
                          </div>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </div>
            ))}

            <section className="pt-2">
              <h2 className="mb-3 text-xl font-semibold">Frequently Asked Questions</h2>
              <div className="divide-y rounded-2xl border bg-white" style={{ borderColor: LINE }}>
                {ADS_OFFER_FAQS.map((faq, idx) => {
                  const open = openFaq === idx;
                  return (
                    <div key={faq.q}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(open ? null : idx)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left sm:px-5"
                      >
                        <span className="text-sm font-semibold sm:text-[15px]">{faq.q}</span>
                        <ChevronDown
                          className={cn('h-4 w-4 shrink-0 transition-transform', open && 'rotate-180')}
                          style={{ color: MUTED }}
                        />
                      </button>
                      {open && (
                        <p className="px-4 pb-4 text-sm leading-relaxed sm:px-5" style={{ color: MUTED }}>
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="mt-4 text-center text-xs" style={{ color: MUTED }}>
                Offer page pricing for Google Ads. Standard website rates stay ₹399 / ₹499.
              </p>
            </section>
          </section>
        </div>
      </main>

      {cart && !checkoutOpen && (
        <div
          className="fixed inset-x-0 bottom-0 z-40 border-t bg-white px-4 py-3 lg:hidden"
          style={{
            borderColor: LINE,
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          }}
        >
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <img src={cart.image} alt="" className="h-11 w-11 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{cart.title}</p>
              <p className="text-xs" style={{ color: MUTED }}>
                {cart.priceLabel} {formatAdsInr(cart.priceInr)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openCheckout(cart)}
              className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: ACCENT }}
            >
              Checkout
            </button>
          </div>
        </div>
      )}

      {detailsService && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Close details"
            onClick={() => setDetailsId(null)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
            <img
              src={detailsService.image}
              alt=""
              className="mb-4 h-40 w-full rounded-xl object-cover"
            />
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">{detailsService.title}</h3>
                <p className="mt-1 text-sm" style={{ color: MUTED }}>
                  {detailsService.priceLabel}{' '}
                  <span className="font-semibold" style={{ color: INK }}>
                    {formatAdsInr(detailsService.priceInr)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailsId(null)}
                className="rounded-full p-2 hover:bg-slate-50"
              >
                <X className="h-5 w-5" style={{ color: MUTED }} />
              </button>
            </div>
            <ul className="space-y-2 text-sm" style={{ color: MUTED }}>
              {detailsService.details.map((line) => (
                <li key={line} className="flex gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                handleAdd(detailsService);
                setDetailsId(null);
              }}
              className="mt-5 w-full rounded-xl px-4 py-3 text-sm font-semibold text-white"
              style={{ backgroundColor: ACCENT }}
            >
              Add to cart
            </button>
          </div>
        </div>
      )}

      {checkoutOpen && cart && (
        <AdsOfferCheckout
          service={cart}
          onBack={() => setCheckoutOpen(false)}
          onCloseCart={() => setCart(null)}
        />
      )}
    </div>
  );
}
