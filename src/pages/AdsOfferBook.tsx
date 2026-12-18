import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  ChevronDown,
  Clock3,
  Droplets,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingCart,
  Star,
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

/** Minimal black marketplace palette for /offer */
const ACCENT = '#0A0A0A';
const ACCENT_SOFT = '#F4F4F5';
const INK = '#0A0A0A';
const MUTED = '#71717A';
const LINE = '#E4E4E7';
const SURFACE = '#FAFAFA';
const OFFER_FONT =
  '"Plus Jakarta Sans", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const PHONE_DISPLAY = '9880693311';
const PHONE_HREF = 'tel:+919880693311';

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

function BrandMark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const box =
    size === 'lg' ? 'h-10 w-10' : size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const drop =
    size === 'lg' ? 'h-5 w-5' : size === 'sm' ? 'h-4 w-4' : 'h-[1.15rem] w-[1.15rem]';
  const text =
    size === 'lg' ? 'text-[1.35rem]' : size === 'sm' ? 'text-[1.05rem]' : 'text-[1.2rem]';
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-xl',
          box
        )}
        style={{ backgroundColor: ACCENT }}
      >
        <Droplets className={cn(drop, 'text-white')} strokeWidth={2.25} />
      </span>
      <span
        className={cn('font-extrabold tracking-[-0.03em] leading-none', text)}
        style={{ color: INK }}
      >
        ElevenRO
      </span>
    </span>
  );
}

function TrustPill({
  icon: Icon,
  label,
}: {
  icon: typeof ShieldCheck;
  label: string;
}) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border bg-white px-3 py-1.5 text-[12px] font-semibold"
      style={{ borderColor: LINE, color: INK }}
    >
      <Icon className="h-3.5 w-3.5" style={{ color: ACCENT }} />
      {label}
    </span>
  );
}

function ServicePhoto({
  src,
  title,
  className,
}: {
  src: string;
  title: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden rounded-2xl bg-slate-100',
        className
      )}
    >
      <img src={src} alt={title} className="h-full w-full object-cover" loading="lazy" />
    </div>
  );
}

export default function AdsOfferBook() {
  useOfferFont();
  const [activeCategory, setActiveCategory] = useState<AdsOfferCategoryId>('repair');
  const [cart, setCart] = useState<AdsOfferService[]>([]);
  const [checkoutServices, setCheckoutServices] = useState<AdsOfferService[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const visibleSections = useMemo(() => {
    const all = ADS_OFFER_CATEGORIES.map((cat) => ({
      id: cat.id,
      sectionTitle: cat.sectionTitle,
      items: ADS_OFFER_SERVICES.filter((s) => s.categoryId === cat.id),
    }));
    const selected = all.filter((s) => s.id === activeCategory);
    const rest = all.filter((s) => s.id !== activeCategory);
    return [...selected, ...rest];
  }, [activeCategory]);

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.priceInr, 0),
    [cart]
  );

  const inCart = (id: string) => cart.some((item) => item.id === id);

  const handleAdd = (service: AdsOfferService) => {
    setCart((prev) => {
      if (prev.some((item) => item.id === service.id)) return prev;
      return [...prev, service];
    });
    trackBookStart(service.service);
  };

  const handleRemove = (serviceId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== serviceId));
  };

  const handleToggle = (service: AdsOfferService) => {
    if (inCart(service.id)) handleRemove(service.id);
    else handleAdd(service);
  };

  /** Ensure service is in cart, then open checkout with the full cart. */
  const openCheckout = (service?: AdsOfferService) => {
    let next = cart;
    if (service && !cart.some((item) => item.id === service.id)) {
      next = [...cart, service];
      setCart(next);
      trackBookStart(service.service);
    }
    if (next.length === 0) return;
    setCheckoutServices(next);
    setCheckoutOpen(true);
  };

  const detailsService = detailsId
    ? ADS_OFFER_SERVICES.find((s) => s.id === detailsId) || null
    : null;

  const scrollToCategory = (id: AdsOfferCategoryId) => {
    setActiveCategory(id);
    document
      .getElementById(`offer-section-${id}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      className="min-h-screen antialiased"
      style={{ color: INK, fontFamily: OFFER_FONT, backgroundColor: SURFACE }}
    >
      {/* ——— Mobile header ——— */}
      <header
        className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur lg:hidden"
        style={{ borderColor: LINE }}
      >
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4">
          <Link
            to="/"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border bg-white"
            style={{ borderColor: LINE }}
            aria-label="Back to home"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Link to="/" aria-label="ElevenRO home">
            <BrandMark size="sm" />
          </Link>
          <a
            href={PHONE_HREF}
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-bold text-white shadow-sm"
            style={{ backgroundColor: ACCENT }}
          >
            <Phone className="h-3.5 w-3.5" />
            Call
          </a>
        </div>
      </header>

      {/* ——— Desktop header ——— */}
      <header
        className="sticky top-0 z-40 hidden border-b bg-white/95 backdrop-blur lg:block"
        style={{ borderColor: LINE }}
      >
        <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-8 px-6">
          <Link to="/" aria-label="ElevenRO home">
            <BrandMark size="lg" />
          </Link>
          <div className="flex items-center gap-2 text-[13px] font-semibold" style={{ color: MUTED }}>
            <MapPin className="h-4 w-4" style={{ color: ACCENT }} />
            Bangalore · Same-day slots
          </div>
          <div className="flex items-center gap-3">
            <a
              href={PHONE_HREF}
              className="inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-bold transition hover:bg-slate-50"
              style={{ borderColor: LINE, color: INK }}
            >
              <Phone className="h-4 w-4" style={{ color: ACCENT }} />
              {PHONE_DISPLAY}
            </a>
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById('offer-services')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="rounded-full px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95"
              style={{ backgroundColor: ACCENT }}
            >
              Book from ₹199
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-32 pt-4 lg:px-6 lg:pb-16 lg:pt-8">
        {/* Mobile hero — minimal */}
        <section
          className="mb-5 rounded-3xl border bg-white p-4 lg:hidden"
          style={{ borderColor: LINE }}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: MUTED }}>
            Bangalore
          </p>
          <h1 className="mt-1.5 text-[22px] font-extrabold leading-tight tracking-[-0.03em]">
            Water purifier service from ₹199
          </h1>
          <p className="mt-1.5 text-[13px] leading-snug" style={{ color: MUTED }}>
            Trained technicians · Parts quoted before work · Book in 2 minutes
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{ backgroundColor: ACCENT_SOFT, color: INK }}
            >
              Check-up ₹199
            </span>
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{ backgroundColor: ACCENT_SOFT, color: INK }}
            >
              Install ₹399
            </span>
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{ backgroundColor: ACCENT_SOFT, color: INK }}
            >
              Uninstall ₹199
            </span>
          </div>
        </section>

        {/* Desktop hero — black + white */}
        <section className="mb-8 hidden lg:block">
          <div
            className="overflow-hidden rounded-[1.75rem] border bg-white p-8"
            style={{ borderColor: LINE }}
          >
            <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] items-center gap-10">
              <div>
                <h1 className="max-w-xl text-[2.15rem] font-extrabold leading-[1.15] tracking-[-0.035em]">
                  Water purifier service &amp; repair in Bangalore
                </h1>
                <p className="mt-3 max-w-lg text-[15px] leading-relaxed" style={{ color: MUTED }}>
                  Pick a check-up, wall install or uninstall. Clear prices, trained
                  technicians, and checkout on this page.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <TrustPill icon={Clock3} label="Same-day slots" />
                  <TrustPill icon={ShieldCheck} label="Parts quoted first" />
                  <TrustPill icon={BadgeCheck} label="Trained techs" />
                  <TrustPill icon={Star} label="4.8★ local service" />
                </div>
              </div>
              <div
                className="rounded-3xl p-6 text-white"
                style={{ backgroundColor: ACCENT }}
              >
                <p className="text-[13px] font-medium text-white/70">Starts from</p>
                <p className="mt-1 text-[3.25rem] font-extrabold leading-none tracking-[-0.04em]">
                  ₹199
                </p>
                <p className="mt-2 text-[14px] text-white/75">
                  Check-up · Install ₹399 · Uninstall ₹199
                </p>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById('offer-services')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="mt-5 w-full rounded-2xl bg-white py-3.5 text-[15px] font-extrabold transition hover:bg-zinc-100"
                  style={{ color: ACCENT }}
                >
                  Choose a service
                </button>
              </div>
            </div>
          </div>
        </section>

        <div
          id="offer-services"
          className="scroll-mt-24 lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-8"
        >
          <aside className="lg:sticky lg:top-28 lg:space-y-4">
            {/* Categories — mobile: horizontal chips; desktop: vertical cards */}
            <section
              className="rounded-2xl border bg-white p-3.5 lg:p-5"
              style={{ borderColor: LINE }}
            >
              <h2 className="mb-3 hidden text-[15px] font-bold lg:block">Choose service type</h2>

              {/* Mobile category strip */}
              <div className="flex gap-2.5 overflow-x-auto pb-0.5 lg:hidden">
                {ADS_OFFER_CATEGORIES.map((cat) => {
                  const active = cat.id === activeCategory;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => scrollToCategory(cat.id)}
                      className={cn(
                        'flex min-w-[9.5rem] shrink-0 items-center gap-2.5 rounded-2xl border-2 px-2.5 py-2 text-left transition',
                        active ? 'bg-white' : 'bg-slate-50'
                      )}
                      style={{
                        borderColor: active ? ACCENT : 'transparent',
                        boxShadow: active ? `0 0 0 1px ${ACCENT}` : `inset 0 0 0 1px ${LINE}`,
                      }}
                    >
                      <img
                        src={cat.image}
                        alt=""
                        className="h-11 w-11 rounded-xl object-cover"
                        loading="lazy"
                      />
                      <span
                        className={cn(
                          'text-[12px] leading-snug',
                          active ? 'font-bold' : 'font-semibold'
                        )}
                      >
                        {cat.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Desktop category grid */}
              <div className="hidden gap-3 lg:grid lg:grid-cols-1">
                {ADS_OFFER_CATEGORIES.map((cat) => {
                  const active = cat.id === activeCategory;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => scrollToCategory(cat.id)}
                      className={cn(
                        'flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition hover:bg-slate-50',
                        active ? 'bg-white' : 'bg-slate-50/60'
                      )}
                      style={{
                        borderColor: active ? ACCENT : LINE,
                        backgroundColor: active ? ACCENT_SOFT : undefined,
                      }}
                    >
                      <img
                        src={cat.image}
                        alt=""
                        className="h-16 w-16 rounded-xl object-cover"
                        loading="lazy"
                      />
                      <span
                        className={cn(
                          'text-[14px] leading-snug',
                          active ? 'font-bold' : 'font-semibold'
                        )}
                      >
                        {cat.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Desktop cart */}
            <section
              className="hidden rounded-2xl border bg-white p-5 lg:block"
              style={{ borderColor: LINE }}
            >
              <h2 className="mb-4 flex items-center justify-between text-[15px] font-bold">
                <span>Your cart</span>
                {cart.length > 0 && (
                  <span className="text-[12px] font-semibold" style={{ color: MUTED }}>
                    {cart.length} item{cart.length === 1 ? '' : 's'}
                  </span>
                )}
              </h2>
              {cart.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                  <div
                    className="inline-flex h-12 w-12 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: ACCENT_SOFT, color: ACCENT }}
                  >
                    <ShoppingCart className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-medium" style={{ color: MUTED }}>
                    Add one or more services
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <ul className="space-y-3">
                    {cart.map((item) => (
                      <li key={item.id} className="flex items-start gap-3">
                        <img
                          src={item.image}
                          alt=""
                          className="h-12 w-12 rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold leading-snug">{item.title}</p>
                          <p className="mt-1 text-sm" style={{ color: MUTED }}>
                            <span className="font-extrabold" style={{ color: INK }}>
                              {formatAdsInr(item.priceInr)}
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemove(item.id)}
                          className="rounded-full p-1.5 hover:bg-slate-50"
                          aria-label={`Remove ${item.title}`}
                        >
                          <X className="h-4 w-4" style={{ color: MUTED }} />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div
                    className="flex items-center justify-between border-t pt-3 text-sm"
                    style={{ borderColor: LINE }}
                  >
                    <span className="font-semibold" style={{ color: MUTED }}>
                      Total
                    </span>
                    <span className="font-extrabold">{formatAdsInr(cartTotal)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCheckout()}
                    className="w-full rounded-2xl px-4 py-3.5 text-[15px] font-extrabold text-white shadow-sm transition hover:opacity-95"
                    style={{ backgroundColor: ACCENT }}
                  >
                    Checkout · {formatAdsInr(cartTotal)}
                  </button>
                </div>
              )}
            </section>
          </aside>

          <section className="mt-5 space-y-7 lg:mt-0 lg:space-y-9">
            <h2 className="hidden text-[1.65rem] font-extrabold tracking-[-0.03em] lg:block">
              Pick your service
            </h2>

            {/* Mobile trust row under categories */}
            <div className="flex gap-2 overflow-x-auto pb-0.5 lg:hidden">
              <TrustPill icon={Clock3} label="Same-day" />
              <TrustPill icon={ShieldCheck} label="Parts quoted first" />
              <TrustPill icon={BadgeCheck} label="Trained techs" />
            </div>

            {visibleSections.map((sec) => (
              <div
                key={String(sec.id)}
                id={`offer-section-${sec.id}`}
                className="scroll-mt-28"
              >
                <h2 className="mb-3 text-[18px] font-extrabold tracking-[-0.02em] lg:text-[22px]">
                  {sec.sectionTitle}
                </h2>

                {/* Mobile: stacked cards */}
                <div className="space-y-3 lg:hidden">
                  {sec.items.map((service) => {
                    const added = inCart(service.id);
                    return (
                      <article
                        key={service.id}
                        className="overflow-hidden rounded-2xl border bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                        style={{ borderColor: LINE }}
                      >
                        <div className="flex gap-3 p-3.5">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-[15px] font-extrabold leading-snug tracking-[-0.015em]">
                              {service.title}
                            </h3>
                            <p className="mt-1.5 text-[13px] font-semibold" style={{ color: MUTED }}>
                              {service.priceLabel}{' '}
                              <span className="text-[17px] font-extrabold" style={{ color: INK }}>
                                {formatAdsInr(service.priceInr)}
                              </span>
                            </p>
                            <p
                              className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed"
                              style={{ color: MUTED }}
                            >
                              {service.summary}
                            </p>
                            <button
                              type="button"
                              onClick={() => setDetailsId(service.id)}
                              className="mt-2 text-[12.5px] font-bold"
                              style={{ color: ACCENT }}
                            >
                              View details
                            </button>
                          </div>
                          <ServicePhoto
                            src={service.image}
                            title={service.title}
                            className="h-[6.75rem] w-[6.75rem]"
                          />
                        </div>
                        <div className="flex gap-2 border-t px-3.5 py-3" style={{ borderColor: LINE }}>
                          <button
                            type="button"
                            onClick={() => handleToggle(service)}
                            className={cn(
                              'flex-1 rounded-xl border py-2.5 text-[13px] font-bold transition',
                              added && 'bg-zinc-50'
                            )}
                            style={{
                              borderColor: added ? ACCENT : LINE,
                              color: ACCENT,
                            }}
                          >
                            {added ? 'Added' : 'Add'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openCheckout(service)}
                            className="flex-[1.35] rounded-xl py-2.5 text-[13px] font-extrabold text-white shadow-sm"
                            style={{ backgroundColor: ACCENT }}
                          >
                            Book now
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Desktop: marketplace list with strong Add */}
                <div
                  className="hidden divide-y overflow-hidden rounded-2xl border bg-white lg:block"
                  style={{ borderColor: LINE }}
                >
                  {sec.items.map((service) => {
                    const added = inCart(service.id);
                    return (
                      <article key={service.id} className="p-5">
                        <div className="flex items-start gap-5">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-[17px] font-extrabold tracking-[-0.02em]">
                              {service.title}
                            </h3>
                            <p className="mt-2 text-[14px] font-semibold" style={{ color: MUTED }}>
                              {service.priceLabel}{' '}
                              <span className="text-[20px] font-extrabold" style={{ color: INK }}>
                                {formatAdsInr(service.priceInr)}
                              </span>
                            </p>
                            <p
                              className="mt-2 max-w-xl text-[14px] leading-relaxed"
                              style={{ color: MUTED }}
                            >
                              {service.summary}
                            </p>
                            <div className="mt-4 flex flex-wrap items-center gap-3">
                              <button
                                type="button"
                                onClick={() => openCheckout(service)}
                                className="rounded-xl px-5 py-2.5 text-[14px] font-extrabold text-white shadow-sm transition hover:opacity-95"
                                style={{ backgroundColor: ACCENT }}
                              >
                                Book now
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggle(service)}
                                className="rounded-xl border px-4 py-2.5 text-[14px] font-bold transition hover:bg-zinc-50"
                                style={{
                                  borderColor: added ? ACCENT : LINE,
                                  color: ACCENT,
                                  backgroundColor: added ? ACCENT_SOFT : 'white',
                                }}
                              >
                                {added ? 'Added to cart' : 'Add to cart'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDetailsId(service.id)}
                                className="text-[13px] font-bold"
                                style={{ color: MUTED }}
                              >
                                View details
                              </button>
                            </div>
                          </div>
                          <ServicePhoto
                            src={service.image}
                            title={service.title}
                            className="h-[9.5rem] w-[9.5rem]"
                          />
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}

            <section className="pt-1">
              <h2 className="mb-3 text-[18px] font-extrabold tracking-[-0.02em] lg:text-[22px]">
                Frequently asked questions
              </h2>
              <div
                className="divide-y overflow-hidden rounded-2xl border bg-white"
                style={{ borderColor: LINE }}
              >
                {ADS_OFFER_FAQS.map((faq, idx) => {
                  const open = openFaq === idx;
                  return (
                    <div key={faq.q}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(open ? null : idx)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left sm:px-5"
                      >
                        <span className="text-[13.5px] font-bold sm:text-[15px]">{faq.q}</span>
                        <ChevronDown
                          className={cn(
                            'h-4 w-4 shrink-0 transition-transform',
                            open && 'rotate-180'
                          )}
                          style={{ color: MUTED }}
                        />
                      </button>
                      {open && (
                        <p
                          className="px-4 pb-4 text-[13px] leading-relaxed sm:px-5 sm:text-sm"
                          style={{ color: MUTED }}
                        >
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="mt-4 text-center text-[11px] lg:text-xs" style={{ color: MUTED }}>
                Offer pricing on this page. Standard website rates stay ₹399 / ₹499.
              </p>
            </section>
          </section>
        </div>
      </main>

      {/* Mobile sticky CTA */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 px-4 py-3 backdrop-blur lg:hidden"
        style={{
          borderColor: LINE,
          paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        }}
      >
        {cart.length > 0 && !checkoutOpen ? (
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <div className="relative shrink-0">
              <img
                src={cart[cart.length - 1].image}
                alt=""
                className="h-12 w-12 rounded-xl object-cover"
              />
              {cart.length > 1 && (
                <span
                  className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-extrabold text-white"
                  style={{ backgroundColor: ACCENT }}
                >
                  {cart.length}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-bold">
                {cart.length === 1
                  ? cart[0].title
                  : `${cart.length} services in cart`}
              </p>
              <p className="text-[12px]" style={{ color: MUTED }}>
                Total{' '}
                <span className="font-extrabold" style={{ color: INK }}>
                  {formatAdsInr(cartTotal)}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => openCheckout()}
              className="rounded-xl px-5 py-3 text-[13px] font-extrabold text-white shadow-sm"
              style={{ backgroundColor: ACCENT }}
            >
              Checkout
            </button>
          </div>
        ) : !checkoutOpen ? (
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold" style={{ color: MUTED }}>
                Water purifier service
              </p>
              <p className="text-[15px] font-extrabold tracking-[-0.02em]">
                From {formatAdsInr(199)} · Bangalore
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById('offer-services')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="rounded-xl px-5 py-3 text-[13px] font-extrabold text-white shadow-sm"
              style={{ backgroundColor: ACCENT }}
            >
              View services
            </button>
          </div>
        ) : null}
      </div>

      {detailsService && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            className="absolute inset-0 bg-black/45"
            aria-label="Close details"
            onClick={() => setDetailsId(null)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-auto rounded-t-[1.75rem] bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl">
            <img
              src={detailsService.image}
              alt=""
              className="mb-4 h-44 w-full rounded-2xl object-cover"
            />
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold tracking-[-0.02em]">
                  {detailsService.title}
                </h3>
                <p className="mt-1 text-sm" style={{ color: MUTED }}>
                  {detailsService.priceLabel}{' '}
                  <span className="font-extrabold" style={{ color: INK }}>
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
            <ul className="space-y-2.5 text-sm" style={{ color: MUTED }}>
              {detailsService.details.map((line) => (
                <li key={line} className="flex gap-2.5">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: ACCENT }}
                  />
                  <span className="leading-relaxed">{line}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  handleToggle(detailsService);
                  setDetailsId(null);
                }}
                className="rounded-xl border py-3 text-sm font-bold"
                style={{ borderColor: LINE, color: ACCENT }}
              >
                {inCart(detailsService.id) ? 'Remove' : 'Add to cart'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDetailsId(null);
                  openCheckout(detailsService);
                }}
                className="rounded-xl py-3 text-sm font-extrabold text-white"
                style={{ backgroundColor: ACCENT }}
              >
                Book now
              </button>
            </div>
          </div>
        </div>
      )}

      {checkoutOpen && checkoutServices.length > 0 && (
        <AdsOfferCheckout
          services={checkoutServices}
          onBack={() => setCheckoutOpen(false)}
          onCloseCart={() => setCart([])}
        />
      )}
    </div>
  );
}
