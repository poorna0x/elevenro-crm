import { shouldIndexPath } from '@/lib/publicSiteSeo';

/** Conversion value for Ads/GA4 lead events (matches /offer visit floor). */
const BOOK_CONVERSION_VALUE_INR = 199;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let initializedId: string | null = null;
let resolvedMeasurementId: string | null = null;
let adsConfigReady = false;
let bookConversionSent = false;
const scriptPromises = new Map<string, Promise<void>>();

function parseMeasurementId(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/** Eleven RO Netlify site — dedicated env first, then generic fallback. */
export function getMeasurementIdCandidates(): string[] {
  const elevenro = parseMeasurementId(import.meta.env.VITE_GA_MEASUREMENT_ID_ELEVENRO);
  const general = parseMeasurementId(import.meta.env.VITE_GA_MEASUREMENT_ID);
  if (elevenro) return [elevenro];
  if (general) return [general];
  return [];
}

export function getGaMeasurementId(): string | null {
  return resolvedMeasurementId ?? getMeasurementIdCandidates()[0] ?? null;
}

/** Google Ads account ID, e.g. AW-123456789. */
export function getGoogleAdsId(): string | null {
  const id = parseMeasurementId(import.meta.env.VITE_GOOGLE_ADS_ID);
  if (!id) return null;
  return /^AW-\d+$/i.test(id) ? id : null;
}

/** Conversion label from Ads → Goals (send_to = AW-xxx/label). */
export function getGoogleAdsBookConversionLabel(): string | null {
  const label = parseMeasurementId(import.meta.env.VITE_GOOGLE_ADS_BOOK_CONVERSION_LABEL);
  return label || null;
}

export function shouldTrackGaPath(pathname: string): boolean {
  return shouldIndexPath(pathname);
}

/** Public marketing pages only — never load gtag on internal portal routes. */
export function shouldEnableGoogleAnalytics(pathname: string): boolean {
  const hasGa = getMeasurementIdCandidates().length > 0;
  const hasAds = Boolean(getGoogleAdsId());
  return (hasGa || hasAds) && shouldTrackGaPath(pathname);
}

async function isMeasurementIdValid(id: string): Promise<boolean> {
  try {
    const res = await fetch(
      `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`,
      { method: 'HEAD', cache: 'no-store' },
    );
    return res.ok;
  } catch {
    return false;
  }
}

async function resolveValidMeasurementId(): Promise<string | null> {
  for (const id of getMeasurementIdCandidates()) {
    if (await isMeasurementIdValid(id)) return id;
  }
  if (getMeasurementIdCandidates().length > 0) {
    console.error(
      '[GA4] Invalid measurement ID in Netlify env. Set VITE_GA_MEASUREMENT_ID_ELEVENRO to your Eleven RO stream (GA Admin → Data streams). Then redeploy.',
    );
  }
  return null;
}

function loadGtagScript(measurementId: string): Promise<void> {
  const existing = document.querySelector<HTMLScriptElement>(
    `script[src*="googletagmanager.com/gtag/js?id=${measurementId}"]`,
  );
  if (existing?.dataset.loaded === 'true') {
    return Promise.resolve();
  }

  const cached = scriptPromises.get(measurementId);
  if (cached) return cached;

  const promise = new Promise<void>((resolve, reject) => {
    const script = existing ?? document.createElement('script');
    if (!existing) {
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
      document.head.appendChild(script);
    }

    const finish = () => {
      script.dataset.loaded = 'true';
      resolve();
    };

    if (script.dataset.loaded === 'true') {
      finish();
      return;
    }

    script.addEventListener('load', finish, { once: true });
    script.addEventListener('error', () => {
      scriptPromises.delete(measurementId);
      reject(new Error('Failed to load gtag.js'));
    }, { once: true });
  });

  scriptPromises.set(measurementId, promise);
  return promise;
}

function ensureGtagStub(): void {
  window.dataLayer = window.dataLayer || [];
  if (window.gtag) return;
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
}

function gtagReady(): boolean {
  return typeof window.gtag === 'function' && (Boolean(initializedId) || adsConfigReady);
}

/** Load gtag.js once; configure GA4 and/or Google Ads when present. */
export async function initGoogleAnalytics(): Promise<boolean> {
  const measurementId = await resolveValidMeasurementId();
  const adsId = getGoogleAdsId();
  if (!measurementId && !adsId) return false;

  const scriptId = measurementId || adsId!;
  ensureGtagStub();

  if (
    measurementId &&
    initializedId === measurementId &&
    (!adsId || adsConfigReady) &&
    typeof window.gtag === 'function'
  ) {
    resolvedMeasurementId = measurementId;
    return true;
  }

  try {
    await loadGtagScript(scriptId);
    ensureGtagStub();
    window.gtag?.('js', new Date());

    if (measurementId) {
      resolvedMeasurementId = measurementId;
      window.gtag?.('config', measurementId, {
        send_page_view: false,
        ...(import.meta.env.DEV ? { debug_mode: true } : {}),
      });
      initializedId = measurementId;
    }

    if (adsId) {
      window.gtag?.('config', adsId);
      adsConfigReady = true;
      if (!initializedId) initializedId = adsId;
    }

    return true;
  } catch {
    return false;
  }
}

export function trackGaPageView(pathname: string, search = ''): void {
  if (!shouldTrackGaPath(pathname)) return;

  const measurementId = resolvedMeasurementId;
  if (!measurementId || initializedId !== measurementId || typeof window.gtag !== 'function') {
    return;
  }

  const pagePath = `${pathname}${search}` || '/';
  window.gtag('event', 'page_view', {
    page_path: pagePath,
    page_location: window.location.href,
    page_title: document.title,
  });
}

export function trackBookStart(service?: string): void {
  if (!gtagReady()) return;
  window.gtag?.('event', 'book_start', {
    ...(service ? { service_name: service } : {}),
  });
}

export function trackBookStep(step: number, service?: string): void {
  if (!gtagReady()) return;
  window.gtag?.('event', 'book_step', {
    step,
    ...(service ? { service_name: service } : {}),
  });
}

/** GA4 recommended event — mark as key event + import into Google Ads. */
export function trackGenerateLead(params?: {
  service?: string;
  serviceType?: string;
}): void {
  if (!gtagReady()) return;
  window.gtag?.('event', 'generate_lead', {
    currency: 'INR',
    value: BOOK_CONVERSION_VALUE_INR,
    ...(params?.service ? { service_name: params.service } : {}),
    ...(params?.serviceType ? { service_type: params.serviceType } : {}),
  });
}

/** Google Ads website conversion (requires AW- ID + conversion label env). */
export function trackGoogleAdsBookConversion(): void {
  const adsId = getGoogleAdsId();
  const label = getGoogleAdsBookConversionLabel();
  if (!adsId || !label || !gtagReady()) return;

  window.gtag?.('event', 'conversion', {
    send_to: `${adsId}/${label}`,
    currency: 'INR',
    value: BOOK_CONVERSION_VALUE_INR,
  });
}

/** Fire lead + Ads conversion once per successful website booking. */
export function trackBookConversionOnce(params?: {
  service?: string;
  serviceType?: string;
}): void {
  if (bookConversionSent) return;
  bookConversionSent = true;
  trackGenerateLead(params);
  trackGoogleAdsBookConversion();
}
