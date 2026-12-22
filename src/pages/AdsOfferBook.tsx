import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Droplets,
  Mail,
  Phone,
  ShieldCheck,
  ShoppingCart,
  Star,
  Zap,
  X,
} from 'lucide-react';
import { isTurnstileEnabled } from '@/components/TurnstileWidget';
import AdsOfferLegalContent, {
  OFFER_LEGAL_DOCS,
  type OfferLegalId,
} from '@/components/AdsOfferLegalContent';

import { trackBookStart } from '@/lib/googleAnalytics';
import {
  ADS_OFFER_BRANDS_SERVICED,
  ADS_OFFER_BRANDS_UNSUPPORTED,
  ADS_OFFER_CATEGORIES,
  ADS_OFFER_FAQS,
  ADS_OFFER_PROCESS,
  ADS_OFFER_SERVICES,
  formatAdsInr,
  type AdsOfferBrand,
  type AdsOfferCategoryId,
  type AdsOfferService,
} from '@/lib/adsOfferCatalog';
import {
  cartPhotoSrc,
  preloadOfferThumbs,
  rememberOfferPhoto,
} from '@/lib/adsOfferImages';
import { cn } from '@/lib/utils';

const AdsOfferCheckout = lazy(() => import('@/components/AdsOfferCheckout'));
const AltchaWidget = lazy(() => import('@/components/AltchaWidget'));
const TurnstileWidget = lazy(() => import('@/components/TurnstileWidget'));

/** Soft charcoal marketplace palette for /offer */
const ACCENT = '#3F3F46';
const ACCENT_SOFT = '#F4F4F5';
const INK = '#27272A';
const MUTED = '#52525B';
const LINE = '#E4E4E7';
const SURFACE = '#FAFAFA';
const PROMISE_GREEN = '#166534';
const PROMISE_GREEN_SOFT = '#E8F5EC';
const PROMISE_GREEN_MID = '#BBF7D0';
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

function useOfferCtaStyles() {
  useEffect(() => {
    const id = 'offer-cta-anim';
    if (document.getElementById(id)) return;
    const style = document.createElement('style');
    style.id = id;
    style.textContent = `
      @keyframes offer-cart-up {
        from { transform: translateY(110%); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
      }
      @keyframes offer-cta-pulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.04); }
      }
      .offer-cart-enter { animation: offer-cart-up 0.35s cubic-bezier(0.22,1,0.36,1) both; }
      .offer-cta-pulse { animation: offer-cta-pulse 0.9s ease-in-out 2; will-change: transform; }
      @media (prefers-reduced-motion: reduce) {
        .offer-cart-enter, .offer-cta-pulse { animation: none; }
      }
    `;
    document.head.appendChild(style);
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
        'relative shrink-0 overflow-hidden rounded-2xl bg-zinc-100',
        className
      )}
    >
      <img
        src={src}
        alt={title}
        className="h-full w-full object-cover"
        loading="eager"
        decoding="async"
        fetchpriority="high"
        onLoad={(e) => rememberOfferPhoto(src, e.currentTarget)}
      />
    </div>
  );
}

/** Keep decoded service photos in memory so sticky cart / checkout don't flash empty. */
const offerImageWarm = new Map<string, HTMLImageElement>();

function warmOfferImage(url: string): Promise<void> {
  const existing = offerImageWarm.get(url);
  if (existing?.complete && existing.naturalWidth > 0) {
    return existing.decode?.().catch(() => undefined) ?? Promise.resolve();
  }
  return new Promise((resolve) => {
    const img = new Image();
    offerImageWarm.set(url, img);
    const done = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => resolve()).catch(() => resolve());
      } else {
        resolve();
      }
    };
    img.onload = done;
    img.onerror = () => resolve();
    img.decoding = 'async';
    try {
      img.fetchPriority = 'high';
    } catch {
      /* older browsers */
    }
    img.src = url;
    if (img.complete && img.naturalWidth > 0) done();
  });
}

function usePreloadOfferImages() {
  useEffect(() => {
    // Tiny thumbs first — sticky cart / checkout must paint the moment Add is tapped.
    const thumbs = ADS_OFFER_SERVICES.map((s) => s.thumb);
    const cards = ADS_OFFER_SERVICES.map((s) => s.image);
    const rest = [
      ...ADS_OFFER_CATEGORIES.map((c) => c.image),
      ...ADS_OFFER_BRANDS_SERVICED.map((b) => b.image),
      ...ADS_OFFER_BRANDS_UNSUPPORTED.map((b) => b.image),
      '/offer/process-repair.jpg?v=1',
      '/offer/promise-tech.jpg?v=1',
      '/offer/promise-verified.jpg?v=1',
    ].filter((url): url is string => Boolean(url));

    preloadOfferThumbs(thumbs);
    thumbs.forEach((url) => {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.href = url;
      link.fetchPriority = 'high';
      document.head.appendChild(link);
    });

    cards.forEach((url) => {
      void warmOfferImage(url);
    });

    rest.forEach((url) => {
      void warmOfferImage(url);
    });
  }, []);
}

function OfferImageWarmCache() {
  return (
    <div
      className="pointer-events-none fixed left-0 top-0 h-px w-px overflow-hidden opacity-0"
      aria-hidden
    >
      {ADS_OFFER_SERVICES.map((s) => (
        <img
          key={s.id}
          src={s.thumb}
          alt=""
          width={168}
          height={168}
          loading="eager"
          decoding="sync"
          fetchpriority="high"
        />
      ))}
    </div>
  );
}

function CartThumb({
  src,
  thumb,
  alt = '',
}: {
  src: string;
  thumb: string;
  alt?: string;
}) {
  const displaySrc = cartPhotoSrc(src, thumb);
  return (
    <div className="h-14 w-14 overflow-hidden rounded-xl bg-zinc-100 ring-1 ring-black/5">
      <img
        src={displaySrc}
        alt={alt}
        className="h-full w-full object-cover"
        loading="eager"
        decoding="sync"
        fetchpriority="high"
        width={56}
        height={56}
      />
    </div>
  );
}

function BrandLogoGrid({
  brands,
  showMore = false,
  columns = 3,
}: {
  brands: AdsOfferBrand[];
  showMore?: boolean;
  columns?: 3 | 4;
}) {
  const dense = columns === 4;
  return (
    <div className={dense ? 'grid grid-cols-4 gap-2 sm:gap-2.5' : 'grid grid-cols-3 gap-2.5 sm:gap-3'}>
      {brands.map((brand) => (
        <div
          key={brand.id}
          className={
            dense
              ? 'flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[#ECEEF2] px-1.5 py-2 sm:rounded-2xl sm:px-2.5 sm:py-2.5'
              : 'flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-[#ECEEF2] px-3 py-3 sm:aspect-[5/3] sm:px-4'
          }
          title={brand.id === 'rented-models' ? 'Any rented models — we do not service or install' : brand.name}
        >
          {brand.image ? (
            <img
              src={brand.image}
              alt={`${brand.name} logo`}
              className={dense ? 'max-h-[72%] max-w-full object-contain' : 'max-h-full max-w-full object-contain'}
              loading="eager"
              decoding="async"
            />
          ) : (
            <span
              className={
                dense
                  ? 'px-1 text-center text-[11px] font-semibold leading-tight tracking-[-0.01em] sm:text-[12px]'
                  : 'px-1 text-center text-[12px] font-semibold leading-tight tracking-[-0.01em] sm:text-[14px]'
              }
              style={{ color: INK }}
            >
              <span className="block">{brand.name}</span>
              {brand.id === 'rented-models' ? (
                <span className="mt-0.5 block text-[10px] font-medium sm:text-[11px]" style={{ color: MUTED }}>
                  No service or install
                </span>
              ) : null}
            </span>
          )}
        </div>
      ))}
      {showMore && (
        <div
          className={
            dense
              ? 'flex aspect-square items-center justify-center rounded-xl bg-[#ECEEF2] px-1.5 py-2 sm:rounded-2xl sm:px-2.5'
              : 'flex aspect-[4/3] items-center justify-center rounded-2xl bg-[#ECEEF2] px-3 py-3 sm:aspect-[5/3]'
          }
        >
          <span
            className={
              dense
                ? 'text-[11px] font-semibold tracking-[-0.01em] sm:text-[13px]'
                : 'text-[13px] font-semibold tracking-[-0.01em] sm:text-[15px]'
            }
            style={{ color: MUTED }}
          >
            & more…
          </span>
        </div>
      )}
    </div>
  );
}

export default function AdsOfferBook() {
  useOfferFont();
  useOfferCtaStyles();
  usePreloadOfferImages();
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('offer-mobile-noscrollbar', 'offer-page-root');
    return () => root.classList.remove('offer-mobile-noscrollbar', 'offer-page-root');
  }, []);
  const [activeCategory, setActiveCategory] = useState<AdsOfferCategoryId>('repair');
  const [cart, setCart] = useState<AdsOfferService[]>([]);
  const [checkoutServices, setCheckoutServices] = useState<AdsOfferService[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [legalId, setLegalId] = useState<OfferLegalId | null>(null);
  const [ctaPulse, setCtaPulse] = useState(false);
  const [preparedAltcha, setPreparedAltcha] = useState<{
    payload: string;
    loginToken: string;
  } | null>(null);
  const [preparedTurnstileToken, setPreparedTurnstileToken] = useState('');
  const [turnstileNonce, setTurnstileNonce] = useState(0);
  const [securityArmed, setSecurityArmed] = useState(false);
  const prevCartLen = useRef(0);

  useEffect(() => {
    if (!preparedTurnstileToken) return;
    const refresh = window.setTimeout(() => {
      setPreparedTurnstileToken('');
      setTurnstileNonce((n) => n + 1);
    }, 4 * 60 * 1000);
    return () => window.clearTimeout(refresh);
  }, [preparedTurnstileToken]);

  useEffect(() => {
    const arm = () => setSecurityArmed(true);
    window.addEventListener('pointerdown', arm, { once: true, passive: true });
    window.addEventListener('keydown', arm, { once: true });
    return () => {
      window.removeEventListener('pointerdown', arm);
      window.removeEventListener('keydown', arm);
    };
  }, []);

  useEffect(() => {
    if (!securityArmed && cart.length === 0 && !checkoutOpen) return;
    void import('@/components/AdsOfferCheckout');
    const warmInit: RequestInit = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ warmup: true }),
      keepalive: true,
    };
    void fetch('/.netlify/functions/booking-job-create', warmInit).catch(() => {});
    void fetch('/.netlify/functions/booking-customer-mutate', warmInit).catch(() => {});
  }, [securityArmed, cart.length, checkoutOpen]);

  useEffect(() => {
    if (cart.length > prevCartLen.current) {
      setCtaPulse(true);
      const t = window.setTimeout(() => setCtaPulse(false), 2000);
      prevCartLen.current = cart.length;
      return () => window.clearTimeout(t);
    }
    prevCartLen.current = cart.length;
  }, [cart.length]);

  // Keep cart / checkout thumbnails warm (and decoded) whenever cart changes
  useEffect(() => {
    cart.forEach((item) => {
      preloadOfferThumbs([item.thumb]);
      void warmOfferImage(item.image);
    });
  }, [cart]);

  const legalDoc = legalId
    ? OFFER_LEGAL_DOCS.find((d) => d.id === legalId) || null
    : null;

  const openLegal = (id: OfferLegalId) => setLegalId(id);

  const visibleSections = useMemo(
    () =>
      ADS_OFFER_CATEGORIES.map((cat) => ({
        id: cat.id,
        sectionTitle: cat.sectionTitle,
        items: ADS_OFFER_SERVICES.filter((s) => s.categoryId === cat.id),
      })),
    []
  );

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.priceInr, 0),
    [cart]
  );

  const cartIds = useMemo(() => new Set(cart.map((item) => item.id)), [cart]);
  const inCart = (id: string) => cartIds.has(id);

  const handleRemove = (serviceId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== serviceId));
  };

  const handleToggle = (service: AdsOfferService) => {
    const removing = cartIds.has(service.id);
    if (!removing) {
      // Card photo is already on screen — snapshot it so the sticky thumb is instant.
      const card = document.querySelector<HTMLImageElement>(
        `img[src="${service.image}"]`
      );
      if (card) rememberOfferPhoto(service.image, card);
      preloadOfferThumbs([service.thumb]);
      void warmOfferImage(service.image);
      trackBookStart(service.service);
    }
    setCart((prev) => {
      if (prev.some((item) => item.id === service.id)) {
        return prev.filter((item) => item.id !== service.id);
      }
      return [...prev, service];
    });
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
      className="offer-page min-h-screen antialiased"
      style={{ color: INK, fontFamily: OFFER_FONT, backgroundColor: SURFACE }}
    >
      <OfferImageWarmCache />
      {/* ——— Mobile header ——— */}
      <header
        className="offer-sticky-header sticky top-0 z-40 border-b lg:hidden"
        style={{ borderColor: LINE }}
      >
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4">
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
        className="offer-sticky-header sticky top-0 z-40 hidden border-b lg:block"
        style={{ borderColor: LINE }}
      >
        <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-8 px-6">
          <Link to="/" aria-label="ElevenRO home">
            <BrandMark size="lg" />
          </Link>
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

      <main
        className={cn(
          'mx-auto max-w-6xl px-4 pt-4 lg:px-6 lg:pb-16 lg:pt-8',
          cart.length > 0 ? 'pb-32' : 'pb-10'
        )}
      >
        <article className="offer-seo-bot" aria-hidden="true" inert="">
          <p>Eleven RO water purifier service in Bengaluru</p>
          <p>
            Eleven RO books water purifier check-up from ₹199, wall-mounted installation ₹499 and
            uninstallation ₹399 across Bangalore. Workshop: 170, 2nd Cross Rd, Anjanapura 5th Block,
            Anjanapura Township, Bengaluru 560108. Call {PHONE_DISPLAY} or 8792467611.
          </p>
        </article>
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
            Clear prices · No hike on the final booking page · Book in 10 seconds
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
              Install ₹499
            </span>
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{ backgroundColor: ACCENT_SOFT, color: INK }}
            >
              Uninstall ₹399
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
                  technicians, and checkout on this page — with no price hike on the
                  final booking page.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <TrustPill icon={Clock3} label="Same-day slots" />
                  <TrustPill icon={ShieldCheck} label="Parts quoted first" />
                  <TrustPill icon={BadgeCheck} label="Trained techs" />
                  <TrustPill icon={Star} label="5★ local service" />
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
                  Check-up · Install ₹499 · Uninstall ₹399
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
              className="rounded-2xl border bg-white p-3 lg:p-5"
              style={{ borderColor: LINE }}
            >
              <h2 className="mb-3 hidden text-[15px] font-bold lg:block">Choose service type</h2>

              {/* Mobile category strip */}
              <div className="-mx-0.5 flex gap-2 overflow-x-auto px-0.5 py-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden lg:hidden">
                {ADS_OFFER_CATEGORIES.map((cat) => {
                  const active = cat.id === activeCategory;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => scrollToCategory(cat.id)}
                      className="flex min-w-[9.25rem] shrink-0 items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left outline-none transition focus-visible:outline-none"
                      style={{
                        borderColor: active ? ACCENT : LINE,
                        backgroundColor: active ? ACCENT_SOFT : 'white',
                      }}
                    >
                      <img
                        src={cat.image}
                        alt=""
                        className="h-10 w-10 rounded-lg object-cover"
                        loading="lazy"
                      />
                      <span
                        className={cn(
                          'text-[12px] leading-snug',
                          active ? 'font-bold' : 'font-semibold'
                        )}
                        style={{ color: INK }}
                      >
                        {cat.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Desktop category list */}
              <div className="hidden gap-2.5 lg:grid lg:grid-cols-1">
                {ADS_OFFER_CATEGORIES.map((cat) => {
                  const active = cat.id === activeCategory;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => scrollToCategory(cat.id)}
                      className="flex items-center gap-3 rounded-xl border p-3 text-left outline-none transition hover:bg-zinc-50 focus-visible:outline-none"
                      style={{
                        borderColor: active ? ACCENT : LINE,
                        backgroundColor: active ? ACCENT_SOFT : 'white',
                      }}
                    >
                      <img
                        src={cat.image}
                        alt=""
                        className="h-14 w-14 rounded-lg object-cover"
                        loading="lazy"
                      />
                      <span
                        className={cn(
                          'text-[14px] leading-snug',
                          active ? 'font-bold' : 'font-semibold'
                        )}
                        style={{ color: INK }}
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
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                          <img
                            src={cartPhotoSrc(item.image, item.thumb)}
                            alt=""
                            className="h-full w-full object-cover"
                            loading="eager"
                            decoding="sync"
                          />
                        </div>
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

            {visibleSections.map((sec) => (
              <div
                key={String(sec.id)}
                id={`offer-section-${sec.id}`}
                className="scroll-mt-28"
              >
                <h2 className="mb-3 text-[18px] font-extrabold tracking-[-0.02em] lg:text-[22px]">
                  {sec.sectionTitle}
                </h2>

                {/* Service cards — Add / Remove with clear selected state */}
                <div className="space-y-3">
                  {sec.items.map((service) => {
                    const added = inCart(service.id);
                    return (
                      <article
                        key={service.id}
                        className="rounded-2xl border-2 bg-white p-4 sm:p-5"
                        style={{
                          borderColor: added ? ACCENT : LINE,
                          backgroundColor: added ? '#FAFAFA' : 'white',
                        }}
                      >
                        <div className="flex items-start gap-3 sm:gap-5">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-[15px] font-extrabold leading-snug tracking-[-0.015em] sm:text-[17px] sm:tracking-[-0.02em]">
                              {service.title}
                            </h3>
                            <p
                              className="mt-1.5 text-[13px] font-semibold sm:mt-2 sm:text-[14px]"
                              style={{ color: MUTED }}
                            >
                              {service.priceLabel}{' '}
                              <span
                                className="text-[17px] font-extrabold sm:text-[20px]"
                                style={{ color: INK }}
                              >
                                {formatAdsInr(service.priceInr)}
                              </span>
                            </p>
                            <p
                              className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed sm:mt-2 sm:line-clamp-none sm:text-[14px]"
                              style={{ color: MUTED }}
                            >
                              {service.summary}
                            </p>
                            <button
                              type="button"
                              onClick={() => setDetailsId(service.id)}
                              className="mt-2 text-[12.5px] font-bold sm:mt-2.5 sm:text-[13px]"
                              style={{ color: MUTED }}
                            >
                              View details
                            </button>
                          </div>
                          <div className="flex w-[6.75rem] shrink-0 flex-col items-center sm:w-[9rem]">
                            <div
                              className="w-full overflow-hidden rounded-2xl ring-2"
                              style={{
                                ['--tw-ring-color' as string]: added ? ACCENT : LINE,
                              }}
                            >
                              <ServicePhoto
                                src={service.image}
                                title={service.title}
                                className="h-[6.75rem] w-full rounded-none sm:h-[9rem]"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggle(service)}
                              className="relative z-10 -mt-3 flex h-8 w-[5.35rem] items-center justify-center gap-1 rounded-lg border text-[13px] font-bold shadow-[0_2px_8px_rgba(0,0,0,0.1)] transition-colors duration-150 ease-out active:opacity-80"
                              style={{
                                borderColor: ACCENT,
                                color: added ? 'white' : ACCENT,
                                backgroundColor: added ? ACCENT : 'white',
                              }}
                              aria-label={
                                added ? `Remove ${service.title}` : `Add ${service.title}`
                              }
                            >
                              {added ? (
                                <>
                                  <X className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
                                  Remove
                                </>
                              ) : (
                                'Add'
                              )}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Our Process */}
            <section className="pt-2">
              <h2 className="mb-6 text-[22px] font-extrabold tracking-[-0.03em] lg:text-[26px]">
                Our process
              </h2>
              <ol className="relative space-y-0">
                {ADS_OFFER_PROCESS.map((step, idx) => {
                  const n = idx + 1;
                  const last = idx === ADS_OFFER_PROCESS.length - 1;
                  return (
                    <li key={step.title} className="relative flex gap-4 pb-8 last:pb-0">
                      {!last && (
                        <span
                          className="absolute left-[15px] top-9 bottom-0 w-px"
                          style={{ backgroundColor: LINE }}
                          aria-hidden
                        />
                      )}
                      <span
                        className="relative z-[1] flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold"
                        style={{ backgroundColor: '#ECEEF2', color: INK }}
                      >
                        {n}
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <h3 className="text-[15px] font-extrabold tracking-[-0.015em] sm:text-[16px]">
                          {step.title}
                        </h3>
                        <p
                          className="mt-1.5 text-[13.5px] leading-relaxed sm:text-[14px]"
                          style={{ color: MUTED }}
                        >
                          {step.body}
                        </p>
                        {step.image && (
                          <div className="mt-4 overflow-hidden rounded-2xl bg-zinc-100">
                            <img
                              src={step.image}
                              alt=""
                              className="aspect-[16/10] w-full object-cover"
                              loading="eager"
                              decoding="async"
                            />
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>

            {/* ElevenRO promise */}
            <section className="pt-2">
              <div className="mb-5">
                <p
                  className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em]"
                  style={{ color: MUTED }}
                >
                  Why book with us
                </p>
                <h2 className="text-[22px] font-extrabold tracking-[-0.03em] lg:text-[26px]">
                  ElevenRO promise
                </h2>
              </div>

              <div className="space-y-3.5">
                {/* Hero promise */}
                <div
                  className="overflow-hidden rounded-[1.35rem] border bg-white shadow-[0_1px_2px_rgba(24,24,27,0.04),0_8px_24px_rgba(24,24,27,0.04)]"
                  style={{ borderColor: 'rgba(228,228,231,0.9)' }}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)]">
                    <div className="flex flex-col justify-center px-5 py-5 sm:px-6 sm:py-6">
                      <p className="text-[16px] font-extrabold leading-[1.25] tracking-[-0.025em] sm:text-[18px]">
                        On-time service by trained technicians
                      </p>
                      <ul className="mt-4 space-y-2.5">
                        {[
                          'Hands-on field training',
                          'Trained across major brands',
                        ].map((line) => (
                          <li
                            key={line}
                            className="flex items-center gap-2.5 text-[13.5px] font-medium sm:text-[14.5px]"
                            style={{ color: INK }}
                          >
                            <span
                              className="inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full"
                              style={{
                                backgroundColor: PROMISE_GREEN_SOFT,
                                color: PROMISE_GREEN,
                                boxShadow: `inset 0 0 0 1px ${PROMISE_GREEN_MID}`,
                              }}
                            >
                              <Check className="h-3 w-3" strokeWidth={3} />
                            </span>
                            {line}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="relative mx-4 mb-4 aspect-[5/4] overflow-hidden rounded-2xl bg-zinc-100 sm:mx-0 sm:mb-0 sm:aspect-auto sm:min-h-[11.5rem] sm:rounded-none">
                      <img
                        src="/offer/promise-tech.jpg?v=1"
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover object-[center_18%]"
                        loading="eager"
                        decoding="async"
                      />
                      <div
                        className="pointer-events-none absolute inset-y-0 left-0 hidden w-16 sm:block"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0) 100%)',
                        }}
                        aria-hidden
                      />
                    </div>
                  </div>
                </div>

                {/* Twin promises */}
                <div className="grid grid-cols-2 gap-3 sm:gap-3.5">
                  <div
                    className="flex flex-col overflow-hidden rounded-[1.25rem] border bg-white shadow-[0_1px_2px_rgba(24,24,27,0.04),0_8px_20px_rgba(24,24,27,0.035)]"
                    style={{ borderColor: 'rgba(228,228,231,0.9)' }}
                  >
                    <div className="px-3.5 pb-1 pt-4 sm:px-4 sm:pt-5">
                      <p className="text-[13.5px] font-extrabold leading-snug tracking-[-0.02em] sm:text-[15.5px]">
                        Genuine spares guarantee
                      </p>
                      <p
                        className="mt-1.5 text-[12px] leading-snug sm:text-[13px]"
                        style={{ color: MUTED }}
                      >
                        Parts quoted clearly before fitting
                      </p>
                    </div>
                    <div className="relative mx-3 mb-3 mt-3 overflow-hidden rounded-2xl bg-[#F4F4F5] sm:mx-3.5 sm:mb-3.5">
                      <img
                        src="/offer/promise-verified.jpg?v=1"
                        alt=""
                        className="aspect-[1/1.05] w-full object-cover object-center"
                        loading="eager"
                        decoding="async"
                      />
                    </div>
                  </div>

                  <div
                    className="flex flex-col overflow-hidden rounded-[1.25rem] border bg-white shadow-[0_1px_2px_rgba(24,24,27,0.04),0_8px_20px_rgba(24,24,27,0.035)]"
                    style={{ borderColor: 'rgba(228,228,231,0.9)' }}
                  >
                    <div className="px-3.5 pb-1 pt-4 sm:px-4 sm:pt-5">
                      <p className="text-[13.5px] font-extrabold leading-snug tracking-[-0.02em] sm:text-[15.5px]">
                        Same-day slots
                      </p>
                      <p
                        className="mt-1.5 text-[12px] leading-snug sm:text-[13px]"
                        style={{ color: MUTED }}
                      >
                        Assigned & completed the same day when available
                      </p>
                    </div>
                    <div
                      className="relative mx-3 mb-3 mt-3 flex aspect-[1/1.05] flex-col items-center justify-center overflow-hidden rounded-2xl sm:mx-3.5 sm:mb-3.5"
                      style={{
                        background:
                          'linear-gradient(160deg, #F0FDF4 0%, #ECFDF5 42%, #F4F4F5 100%)',
                      }}
                    >
                      <span
                        className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-60"
                        style={{ backgroundColor: PROMISE_GREEN_MID }}
                        aria-hidden
                      />
                      <span
                        className="absolute -bottom-8 -left-4 h-20 w-20 rounded-full opacity-40"
                        style={{ backgroundColor: PROMISE_GREEN_SOFT }}
                        aria-hidden
                      />
                      <span
                        className="relative inline-flex h-[4.25rem] w-[4.25rem] items-center justify-center rounded-[1.35rem] shadow-[0_10px_28px_rgba(22,101,52,0.18)] sm:h-[4.75rem] sm:w-[4.75rem]"
                        style={{
                          backgroundColor: 'white',
                          color: PROMISE_GREEN,
                          boxShadow:
                            '0 10px 28px rgba(22,101,52,0.16), inset 0 0 0 1px rgba(22,101,52,0.08)',
                        }}
                      >
                        <Zap className="h-8 w-8 sm:h-9 sm:w-9" strokeWidth={2.1} fill="currentColor" />
                      </span>
                      <span
                        className="relative mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] sm:text-[11px]"
                        style={{
                          backgroundColor: 'rgba(255,255,255,0.88)',
                          color: PROMISE_GREEN,
                          boxShadow: 'inset 0 0 0 1px rgba(22,101,52,0.12)',
                        }}
                      >
                        <Clock3 className="h-3 w-3" strokeWidth={2.5} />
                        Fast assign
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="space-y-8 pt-2">
              <div>
                <p
                  className="mb-3 text-[15px] font-semibold tracking-[-0.01em] sm:text-[16px]"
                  style={{ color: INK }}
                >
                  We service the following brands:
                </p>
                <BrandLogoGrid brands={ADS_OFFER_BRANDS_SERVICED} showMore columns={4} />
              </div>
              <div>
                <p
                  className="mb-3 text-[15px] font-semibold tracking-[-0.01em] sm:text-[16px]"
                  style={{ color: INK }}
                >
                  Brands we don’t service:
                </p>
                <BrandLogoGrid brands={ADS_OFFER_BRANDS_UNSUPPORTED} />
              </div>
              <p className="text-[11px] leading-relaxed sm:text-xs" style={{ color: MUTED }}>
                Brand names and logos are trademarks or registered trademarks of their respective owners.
                ElevenRO is an independent service provider and is not affiliated with, endorsed by, or a
                partner of Aquaguard, Eureka Forbes, Kent, Pureit, Livpure, Havells, Kinsco, Aqua Fresh,
                Purosis, Blue Star, LG, AO Smith, V-Guard, Native, Urban Company, Xiaomi, Cuckoo, Tata
                Swach, DrinkPrime, RentoMojo, or any other brand shown. Logos are used only to identify
                products we may or may not service. © respective trademark holders.
              </p>
            </section>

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
            </section>
          </section>
        </div>
      </main>

      <footer
        className={cn(
          'border-t bg-white lg:pb-0',
          cart.length > 0
            ? 'pb-[calc(5.75rem+env(safe-area-inset-bottom))]'
            : 'pb-8'
        )}
        style={{ borderColor: LINE }}
      >
        <div className="mx-auto max-w-6xl px-4 py-10 lg:px-6 lg:py-12">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-sm space-y-3">
              <BrandMark size="md" />
              <p className="text-[13px] font-semibold leading-snug" style={{ color: INK }}>
                Eleven RO
              </p>
              <p className="text-[13px] leading-relaxed" style={{ color: MUTED }}>
                Water purifier service, repair, installation and uninstallation across Bangalore.
              </p>
              <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-2">
                <a
                  href={PHONE_HREF}
                  className="inline-flex items-center gap-2 text-[14px] font-bold"
                  style={{ color: INK }}
                >
                  <Phone className="h-4 w-4 shrink-0" />
                  {PHONE_DISPLAY}
                </a>
                <a
                  href="tel:+918792467611"
                  className="inline-flex items-center gap-2 text-[14px] font-bold"
                  style={{ color: INK }}
                >
                  <Phone className="h-4 w-4 shrink-0" />
                  8792467611
                </a>
                <a
                  href="mailto:mail@elevenro.com"
                  className="inline-flex items-center gap-2 text-[14px] font-bold"
                  style={{ color: INK }}
                >
                  <Mail className="h-4 w-4 shrink-0" />
                  mail@elevenro.com
                </a>
              </div>
            </div>

            <nav
              className="grid grid-cols-2 gap-x-8 gap-y-2.5 text-[13px] font-semibold sm:flex sm:flex-wrap sm:gap-x-6 sm:gap-y-2"
              aria-label="Footer"
            >
              {OFFER_LEGAL_DOCS.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => openLegal(doc.id)}
                  className="text-left hover:underline"
                  style={{ color: INK }}
                >
                  {doc.title}
                </button>
              ))}
            </nav>
          </div>

          <div className="mt-8 border-t pt-6 text-[12px]" style={{ borderColor: LINE, color: MUTED }}>
            <p>© {new Date().getFullYear()} ElevenRO. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Mobile sticky checkout — floating, hard to miss */}
      {cart.length > 0 && !checkoutOpen && (
        <div
          className="offer-cart-enter pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 lg:hidden"
          style={{
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          }}
        >
          <div
            className="pointer-events-auto mx-auto max-w-3xl overflow-hidden rounded-2xl border bg-white shadow-[0_-4px_24px_rgba(0,0,0,0.14),0_12px_32px_rgba(0,0,0,0.12)]"
            style={{ borderColor: LINE }}
          >
            <div
              className="px-3.5 py-2 text-center text-[11px] font-bold uppercase tracking-[0.08em]"
              style={{ backgroundColor: ACCENT, color: 'white' }}
            >
              {cart.length === 1 ? '1 service ready' : `${cart.length} services ready`} · tap checkout
            </div>
            <div className="flex items-center gap-3 p-3.5">
              <div className="relative shrink-0">
                <CartThumb
                  src={cart[cart.length - 1].image}
                  thumb={cart[cart.length - 1].thumb}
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
                <p className="truncate text-[14px] font-extrabold tracking-[-0.02em]">
                  {cart.length === 1
                    ? cart[0].title
                    : `${cart.length} services in cart`}
                </p>
                <p className="mt-0.5 text-[13px]" style={{ color: MUTED }}>
                  Total{' '}
                  <span className="text-[15px] font-extrabold" style={{ color: INK }}>
                    {formatAdsInr(cartTotal)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCheckout()}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1 rounded-xl px-5 py-3.5 text-[14px] font-extrabold text-white',
                  ctaPulse && 'offer-cta-pulse'
                )}
                style={{
                  backgroundColor: ACCENT,
                  boxShadow: '0 8px 20px rgba(0,0,0,0.22)',
                }}
              >
                Checkout
                <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
              </button>
            </div>
          </div>
        </div>
      )}

      {detailsService && (
        <div className="offer-overlay fixed inset-0 z-50">
          <button
            type="button"
            className="absolute inset-0 bg-black/45"
            aria-label="Close details"
            onClick={() => setDetailsId(null)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-auto rounded-t-[1.75rem] bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl">
            <div className="mb-4 h-44 w-full overflow-hidden rounded-2xl bg-zinc-100">
              <img
                src={detailsService.image}
                alt=""
                className="h-full w-full object-cover"
                loading="eager"
                decoding="sync"
                fetchpriority="high"
                onLoad={(e) => rememberOfferPhoto(detailsService.image, e.currentTarget)}
              />
            </div>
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
            <button
              type="button"
              onClick={() => {
                handleToggle(detailsService);
                setDetailsId(null);
              }}
              className="mt-5 w-full rounded-xl py-3 text-sm font-extrabold text-white"
              style={{ backgroundColor: ACCENT }}
            >
              {inCart(detailsService.id) ? 'Remove from cart' : 'Add to cart'}
            </button>
          </div>
        </div>
      )}

      {isTurnstileEnabled() && (cart.length > 0 || checkoutOpen) && (
        <div
          className="pointer-events-none fixed bottom-0 right-0 h-[70px] w-[300px] overflow-hidden opacity-0"
          aria-hidden="true"
        >
          <Suspense fallback={null}>
            <TurnstileWidget
              key={turnstileNonce}
              action="booking"
              invisible
              onToken={setPreparedTurnstileToken}
            />
          </Suspense>
        </div>
      )}

      {(securityArmed || cart.length > 0 || checkoutOpen) && !preparedAltcha && (
        <Suspense fallback={null}>
          <AltchaWidget
            tokenPurpose="booking"
            hidden
            autoStart
            onVerify={(verified, payload, loginToken) => {
              if (verified && loginToken) {
                setPreparedAltcha({ payload: payload || '', loginToken });
              }
            }}
          />
        </Suspense>
      )}

      {checkoutOpen && checkoutServices.length > 0 && (
        <Suspense
          fallback={
            <div className="offer-overlay fixed inset-0 z-[60] bg-white" aria-busy="true" />
          }
        >
          <AdsOfferCheckout
            services={checkoutServices}
            preparedAltcha={preparedAltcha}
            preparedTurnstileToken={preparedTurnstileToken}
            onTurnstileInvalid={() => {
              setPreparedTurnstileToken('');
              setTurnstileNonce((n) => n + 1);
            }}
            onBack={() => {
              setCheckoutOpen(false);
              setCheckoutServices([]);
            }}
            onCloseCart={() => {
              setCart([]);
              setPreparedTurnstileToken('');
              setTurnstileNonce((n) => n + 1);
            }}
            onOpenLegal={openLegal}
          />
        </Suspense>
      )}

      {legalDoc && (
        <div className="offer-overlay fixed inset-0 z-[70] flex flex-col bg-white" style={{ fontFamily: OFFER_FONT }}>
          <div
            className="flex h-14 shrink-0 items-center gap-3 border-b px-4"
            style={{ borderColor: LINE }}
          >
            <button
              type="button"
              onClick={() => setLegalId(null)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border"
              style={{ borderColor: LINE }}
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="min-w-0 flex-1 truncate text-sm font-bold" style={{ color: INK }}>
              {legalDoc.title}
            </p>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
            <div className="mx-auto max-w-lg">
              <AdsOfferLegalContent id={legalDoc.id} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
