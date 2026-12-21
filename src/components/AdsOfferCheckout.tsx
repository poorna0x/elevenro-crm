import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Loader2, Phone } from 'lucide-react';
import { toast } from 'sonner';
import AltchaWidget from '@/components/AltchaWidget';
import TurnstileWidget, {
  isTurnstileEnabled,
  type TurnstileWidgetHandle,
} from '@/components/TurnstileWidget';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  createBookingCustomer,
  getBookingCustomerByPhone,
  type BookingAltchaContext,
} from '@/lib/bookingCustomer';
import { createBookingJob } from '@/lib/bookingJob';
import { generateJobNumber } from '@/lib/jobNumber';
import { markWebsiteBookDoor, publicBookingVia } from '@/lib/websiteBookingDoor';
import { trackBookConversionOnce } from '@/lib/googleAnalytics';
import {
  formatAdsInr,
  type AdsOfferService,
} from '@/lib/adsOfferCatalog';
import { cartPhotoSrc, preloadOfferThumbs } from '@/lib/adsOfferImages';
import {
  bookingLeaveMessage,
  fetchBookingLeaveDates,
  isBookingLeaveDate,
  istTodayIso,
} from '@/lib/bookingLeaveDates';
import {
  markWebsiteBookingIntentBooked,
  pushWebsiteBookingIntent,
} from '@/lib/bookingIntent';
import { normalizeIndianMobileInput } from '@/lib/utils';

const ACCENT = '#3F3F46';
const INK = '#27272A';
const MUTED = '#52525B';
const LINE = '#E4E4E7';
const OFFER_FONT =
  '"Plus Jakarta Sans", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const CALL_TO_CONFIRM_ADDRESS = 'Address to be confirmed by phone';
const CALL_PHONE_DISPLAY = '9880693311';
const CALL_PHONE_HREF = 'tel:+919880693311';

type Props = {
  services: AdsOfferService[];
  preparedAltcha?: { payload: string; loginToken: string } | null;
  preparedTurnstileToken?: string;
  onTurnstileInvalid?: () => void;
  onBack: () => void;
  onCloseCart: () => void;
  onOpenLegal?: (id: 'privacy' | 'terms') => void;
};

function typedPhoneDigits(phone: string): string {
  return phone.replace(/\D/g, '').slice(0, 10);
}

function resolvePastedPhone(phone: string): string {
  return normalizeIndianMobileInput(phone);
}

function looksLikePastedPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return (
    /[+\s\-()]/.test(phone) ||
    digits.length > 10 ||
    (digits.startsWith('91') && digits.length >= 12) ||
    (digits.startsWith('0') && digits.length >= 11)
  );
}

function normalizePhone(phone: string): string {
  return looksLikePastedPhone(phone) ? resolvePastedPhone(phone) : typedPhoneDigits(phone);
}

function validPhone(phone: string): boolean {
  return /^[6-9]\d{9}$/.test(normalizePhone(phone));
}

function capitalizeNameWords(value: string): string {
  const trailingSpace = /\s$/.test(value) ? ' ' : '';
  const normalized = value.replace(/^\s+/, '').replace(/\s+/g, ' ');
  if (!normalized) return '';
  return (
    normalized
      .split(' ')
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ') + trailingSpace
  );
}

export default function AdsOfferCheckout({
  services,
  preparedAltcha,
  preparedTurnstileToken,
  onTurnstileInvalid,
  onBack,
  onCloseCart,
  onOpenLegal,
}: Props) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [acceptLegal, setAcceptLegal] = useState(false);
  const [altchaLoginToken, setAltchaLoginToken] = useState(preparedAltcha?.loginToken || '');
  const [altchaPayload, setAltchaPayload] = useState(preparedAltcha?.payload || '');
  const [captchaOk, setCaptchaOk] = useState(Boolean(preparedAltcha?.loginToken));
  const [turnstileToken, setTurnstileToken] = useState(preparedTurnstileToken || '');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ jobNumbers: string[]; serviceLabel: string } | null>(null);
  const [leaveDates, setLeaveDates] = useState<string[]>([]);
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);
  const intentLastSentRef = useRef('');
  const customerLookupRef = useRef<{
    phone: string;
    id: string | null;
    promise: Promise<string | null>;
  } | null>(null);
  const captchaOkRef = useRef(captchaOk);
  const altchaLoginTokenRef = useRef(altchaLoginToken);
  const altchaPayloadRef = useRef(altchaPayload);
  const turnstileTokenRef = useRef(turnstileToken);
  captchaOkRef.current = captchaOk;
  altchaLoginTokenRef.current = altchaLoginToken;
  altchaPayloadRef.current = altchaPayload;
  turnstileTokenRef.current = turnstileToken;
  const turnstileRequired = isTurnstileEnabled();

  const cartTotal = useMemo(
    () => services.reduce((sum, item) => sum + item.priceInr, 0),
    [services]
  );
  const bookedDay = istTodayIso();
  const formReady =
    fullName.trim().length >= 2 && validPhone(phone) && acceptLegal;

  useEffect(() => {
    markWebsiteBookDoor();
    void fetchBookingLeaveDates().then(setLeaveDates);
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const scrollY = window.scrollY;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyWidth = body.style.width;
    html.classList.add('offer-checkout-lock');
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.width = '100%';
    return () => {
      html.classList.remove('offer-checkout-lock');
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.width = prevBodyWidth;
      window.scrollTo(0, scrollY);
    };
  }, []);

  useEffect(() => {
    if (preparedTurnstileToken) setTurnstileToken(preparedTurnstileToken);
  }, [preparedTurnstileToken]);

  useEffect(() => {
    if (!preparedAltcha?.loginToken) return;
    setAltchaLoginToken(preparedAltcha.loginToken);
    setAltchaPayload(preparedAltcha.payload || '');
    setCaptchaOk(true);
  }, [preparedAltcha]);

  useEffect(() => {
    if (!altchaLoginToken || !validPhone(phone)) return;
    const phoneNorm = normalizePhone(phone);
    if (customerLookupRef.current?.phone === phoneNorm) return;
    let cancelled = false;
    const promise = getBookingCustomerByPhone(phoneNorm, {
      altchaLoginToken,
      altchaPayload: altchaPayload || undefined,
    }).then((lookup) => {
      const id = (lookup.data as { id?: string } | null)?.id || null;
      if (!cancelled && customerLookupRef.current?.phone === phoneNorm) {
        customerLookupRef.current = { phone: phoneNorm, id, promise };
      }
      return id;
    });
    customerLookupRef.current = { phone: phoneNorm, id: null, promise };
    return () => {
      cancelled = true;
    };
  }, [altchaLoginToken, altchaPayload, phone]);

  useEffect(() => {
    preloadOfferThumbs(services.map((item) => item.thumb));
    services.forEach((item) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = item.image;
    });
  }, [services]);

  useEffect(() => {
    if (!altchaLoginToken) return;
    if (fullName.trim().length < 2 || !validPhone(phone)) return;
    const payloadKey = [fullName.trim(), normalizePhone(phone)].join('|');
    if (intentLastSentRef.current === payloadKey) return;
    const timer = window.setTimeout(() => {
      void pushWebsiteBookingIntent(
        {
          full_name: fullName.trim(),
          phone: normalizePhone(phone),
          phone_normalized: normalizePhone(phone),
          current_step: 1,
          site_key: 'elevenro',
        },
        {
          altchaLoginToken,
          altchaPayload: altchaPayload || undefined,
        }
      ).then(({ error }) => {
        if (!error) intentLastSentRef.current = payloadKey;
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [altchaLoginToken, altchaPayload, fullName, phone]);

  const canBook = () =>
    fullName.trim().length >= 2 && validPhone(phone) && acceptLegal;

  const waitForBackgroundSecurity = async () => {
    const started = Date.now();
    while (Date.now() - started < 8000) {
      const captchaReady = captchaOkRef.current && Boolean(altchaLoginTokenRef.current);
      if (turnstileRequired && !turnstileTokenRef.current) {
        const existing = window.turnstile?.getResponse?.() || '';
        if (existing) {
          turnstileTokenRef.current = existing;
          setTurnstileToken(existing);
        }
      }
      const turnstileReady = !turnstileRequired || Boolean(turnstileTokenRef.current);
      if (captchaReady && turnstileReady) return true;
      await new Promise((resolve) => window.setTimeout(resolve, 150));
    }
    return false;
  };

  const submit = async () => {
    if (!canBook()) {
      toast.error('Please complete all required fields.');
      return;
    }
    setSubmitting(true);
    const securityReady = await waitForBackgroundSecurity();
    if (!securityReady) {
      setSubmitting(false);
      toast.error('Please try booking again in a moment.');
      return;
    }
    if (isBookingLeaveDate(bookedDay, leaveDates)) {
      setSubmitting(false);
      toast.error(bookingLeaveMessage());
      return;
    }

    try {
      const phoneNorm = normalizePhone(phone);
      const altchaCtx: BookingAltchaContext = {
        altchaLoginToken: altchaLoginTokenRef.current,
        altchaPayload: altchaPayloadRef.current || undefined,
      };
      const bookingServiceAddress = {
        street: CALL_TO_CONFIRM_ADDRESS,
        area: 'Bangalore',
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: '560001',
      };

      const cached = customerLookupRef.current;
      let cachedId = cached?.phone === phoneNorm ? cached.id : null;
      if (cached?.phone === phoneNorm && cached.promise) {
        cachedId = await cached.promise;
      }
      const lookup =
        cached?.phone === phoneNorm
          ? { data: cachedId ? { id: cachedId } : null, error: null }
          : await getBookingCustomerByPhone(phoneNorm, altchaCtx);
      let customer = lookup.data as { id?: string } | null;

      // Existing customers keep their saved name. This checkout has no OTP.
      if (!customer?.id) {
        const created = await createBookingCustomer(
          {
            full_name: fullName.trim(),
            phone: phoneNorm,
            email: '',
            address: bookingServiceAddress,
            visible_address: CALL_TO_CONFIRM_ADDRESS,
            service_type: services[0]?.serviceType || 'RO',
            brand: 'Not specified',
            model: 'Not specified',
            status: 'ACTIVE',
            customer_since: new Date().toISOString(),
          },
          altchaCtx
        );
        if (created.error) {
          const again = await getBookingCustomerByPhone(phoneNorm, altchaCtx);
          customer = again.data as { id?: string } | null;
          if (!customer?.id) throw new Error(created.error.message);
        } else {
          customer = created.data as { id?: string };
        }
      }

      if (!customer?.id) throw new Error('Could not save customer details.');
      customerLookupRef.current = {
        phone: phoneNorm,
        id: customer.id,
        promise: Promise.resolve(customer.id),
      };
      if (services.length === 0) throw new Error('Your cart is empty.');

      const jobNumbers: string[] = [];
      for (let i = 0; i < services.length; i += 1) {
        const item = services[i];
        const serviceSubType = item.id === 'checkup' ? 'Service' : item.service;
        const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
        const jobData = {
          job_number: generateJobNumber(item.serviceType),
          customer_id: customer.id,
          service_type: item.serviceType,
          service_sub_type: serviceSubType,
          service: serviceSubType,
          brand: 'Not specified',
          model: 'Not specified',
          status: 'PENDING',
          priority: 'MEDIUM',
          description: `Offer checkout · ${item.title} · ${item.priceLabel} ${formatAdsInr(item.priceInr)}${
            services.length > 1 ? ` · cart ${i + 1}/${services.length}` : ''
          }`,
          scheduled_date: bookedDay,
          scheduled_time_slot: 'MORNING',
          estimated_duration: 120,
          service_address: bookingServiceAddress,
          requirements: [
            {
              lead_source: 'Website (Eleven RO)',
              booking_via: publicBookingVia(),
            },
          ],
          estimated_cost: 0,
          payment_status: 'PENDING',
          booking_source: 'elevenro',
          booking_via: publicBookingVia(),
          booking_domain: hostname,
          site_key: 'elevenro',
        };

        const { data: job, error: jobError } = await createBookingJob(
          phoneNorm,
          jobData as Record<string, unknown>,
          altchaCtx,
          {
            consumeToken: i === services.length - 1,
            acceptLegal: true,
            brand: 'elevenro',
            offerDirectBook: true,
            turnstileToken: turnstileTokenRef.current || undefined,
          }
        );
        if (jobError) throw new Error(jobError.message);
        const jobNumber = (job as { job_number?: string })?.job_number;
        if (jobNumber) jobNumbers.push(String(jobNumber));
      }

      const primary = services[0];
      trackBookConversionOnce({
        service: services
          .map((s) => (s.id === 'checkup' ? 'Service' : s.service))
          .join(' + '),
        serviceType: primary.serviceType,
      });
      if (jobNumbers[0]) {
        void markWebsiteBookingIntentBooked(
          {
            phone_normalized: phoneNorm,
            site_key: 'elevenro',
            job_number: jobNumbers[0],
            phone: phoneNorm,
          },
          altchaCtx
        );
      }
      toast.dismiss();
      setDone({
        jobNumbers,
        serviceLabel:
          services.length === 1 ? services[0].title : `${services.length} services`,
      });
      onCloseCart();
    } catch (err) {
      setTurnstileToken('');
      onTurnstileInvalid?.();
      turnstileRef.current?.reset();
      toast.error(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    const phoneLabel = normalizePhone(phone);
    const serviceLabel = done.serviceLabel;
    return (
      <div
        className="offer-checkout-shell fixed inset-0 z-[60] overflow-y-auto overscroll-none bg-[#FAFAFA] antialiased"
        style={{ fontFamily: OFFER_FONT }}
      >
        <div className="mx-auto flex min-h-full max-w-lg flex-col px-4 py-10">
          <div className="offer-confirm-stage flex flex-1 flex-col items-center justify-center text-center">
            <div className="offer-confirm-badge" aria-hidden="true">
              <span className="offer-confirm-ring" />
              <svg className="offer-confirm-tick" viewBox="0 0 52 52" fill="none">
                <circle className="offer-confirm-tick-circle" cx="26" cy="26" r="23" />
                <path
                  className="offer-confirm-tick-mark"
                  d="M15.5 27.2 22.4 34l14.2-16"
                />
              </svg>
            </div>
            <p className="offer-confirm-copy mt-6 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
              Eleven RO
            </p>
            <h2 className="offer-confirm-copy mt-2 text-[1.85rem] font-extrabold tracking-[-0.04em]" style={{ color: INK }}>
              Booking confirmed
            </h2>
            <div
              className="offer-confirm-card mt-6 w-full rounded-3xl border bg-white px-5 py-5 text-left shadow-[0_18px_40px_rgba(39,39,42,0.06)]"
              style={{ borderColor: LINE }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: MUTED }}>
                Your visit
              </p>
              <p className="mt-1.5 text-[16px] font-extrabold tracking-[-0.02em]" style={{ color: INK }}>
                {serviceLabel}
              </p>
              {done.jobNumbers.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {done.jobNumbers.map((jobNumber) => (
                    <span
                      key={jobNumber}
                      className="rounded-full px-2.5 py-1 text-[12px] font-bold"
                      style={{ backgroundColor: '#F4F4F5', color: INK }}
                    >
                      #{jobNumber}
                    </span>
                  ))}
                </div>
              ) : null}
              <p className="mt-4 text-[14px] leading-relaxed" style={{ color: MUTED }}>
                Our team will call <span className="font-bold" style={{ color: INK }}>{phoneLabel}</span> to confirm your visit.
              </p>
            </div>
            <button
              type="button"
              onClick={onBack}
              className="offer-confirm-cta mt-8 inline-flex min-h-12 w-full max-w-xs items-center justify-center rounded-2xl px-6 py-3 text-sm font-extrabold text-white"
              style={{ backgroundColor: ACCENT }}
            >
              Back to home
            </button>
            <a
              href={CALL_PHONE_HREF}
              className="offer-confirm-call mt-3 inline-flex min-h-12 w-full max-w-xs items-center justify-center gap-2 rounded-2xl border bg-white px-6 py-3 text-sm font-extrabold"
              style={{ borderColor: LINE, color: INK }}
            >
              <Phone className="h-4 w-4" />
              Call support · {CALL_PHONE_DISPLAY}
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="offer-checkout-shell fixed inset-0 z-[60] overflow-y-auto overscroll-none bg-[#F7F7F8] antialiased"
      style={{ fontFamily: OFFER_FONT }}
    >
      <div className="sticky top-0 z-10 border-b bg-white" style={{ borderColor: LINE }}>
        <div className="mx-auto flex h-14 max-w-lg items-center gap-3 px-4">
          <button
            type="button"
            onClick={onBack}
            disabled={submitting}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border disabled:opacity-40"
            style={{ borderColor: LINE }}
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" style={{ color: INK }} />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold tracking-[-0.01em]" style={{ color: INK }}>
              Checkout
            </p>
            <p className="truncate text-xs font-medium" style={{ color: MUTED }}>
              Phone, name, then book
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-lg px-4 py-5 pb-8">
        <div className="mb-5 space-y-3 rounded-2xl border bg-white p-3" style={{ borderColor: LINE }}>
          {services.map((item) => (
            <div key={item.id} className="flex gap-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                <img
                  src={cartPhotoSrc(item.image, item.thumb)}
                  alt=""
                  className="h-full w-full object-cover"
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  width={56}
                  height={56}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold" style={{ color: INK }}>
                  {item.title}
                </p>
                <p className="mt-1 text-sm font-semibold" style={{ color: INK }}>
                  {formatAdsInr(item.priceInr)}
                </p>
                {item.priceLabel === 'Starts at' ? (
                  <p className="mt-0.5 text-xs" style={{ color: MUTED }}>
                    Visit fee. Extra parts are quoted before work.
                  </p>
                ) : null}
              </div>
            </div>
          ))}
          {services.length > 1 && (
            <div
              className="flex items-center justify-between border-t pt-3 text-sm"
              style={{ borderColor: LINE }}
            >
              <span className="font-semibold" style={{ color: MUTED }}>
                Total · {services.length} services
              </span>
              <span className="font-extrabold" style={{ color: INK }}>
                {formatAdsInr(cartTotal)}
              </span>
            </div>
          )}
          <p
            className="border-t pt-3 text-[12px] font-medium leading-snug"
            style={{ borderColor: LINE, color: MUTED }}
          >
            No price hike on the final booking page — what you see here is what you pay for these services.
          </p>
        </div>

        <div className="space-y-4 rounded-2xl border bg-white p-4" style={{ borderColor: LINE }}>
          <div>
            <Label htmlFor="offer-phone">Phone *</Label>
            <Input
              id="offer-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              value={phone}
              onChange={(e) => {
                const raw = e.target.value;
                setPhone(looksLikePastedPhone(raw) ? resolvePastedPhone(raw) : typedPhoneDigits(raw));
              }}
              onPaste={(e) => {
                e.preventDefault();
                setPhone(resolvePastedPhone(e.clipboardData.getData('text')));
              }}
              className="mt-1"
              placeholder="9876543210"
            />
            {phone.length >= 10 && !validPhone(phone) ? (
              <p className="mt-1.5 text-xs font-medium" style={{ color: '#B91C1C' }}>
                Enter a valid 10-digit mobile number.
              </p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="offer-name">Full name *</Label>
            <Input
              id="offer-name"
              value={fullName}
              onChange={(e) => setFullName(capitalizeNameWords(e.target.value))}
              className="mt-1"
              placeholder="Your name"
              autoComplete="name"
              autoCapitalize="words"
            />
          </div>

          <div className="flex items-start gap-3 rounded-xl border p-3" style={{ borderColor: LINE }}>
            <Checkbox
              id="offer-legal"
              checked={acceptLegal}
              onCheckedChange={(c) => setAcceptLegal(c === true)}
              className="mt-0.5"
            />
            <label htmlFor="offer-legal" className="cursor-pointer text-sm leading-snug" style={{ color: MUTED }}>
              I agree to the{' '}
              <button
                type="button"
                className="underline"
                style={{ color: ACCENT }}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenLegal?.('terms');
                }}
              >
                Terms
              </button>{' '}
              and{' '}
              <button
                type="button"
                className="underline"
                style={{ color: ACCENT }}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenLegal?.('privacy');
                }}
              >
                Privacy Policy
              </button>
              .
            </label>
          </div>

          {turnstileRequired && !turnstileToken && !preparedTurnstileToken ? (
            <div
              className="pointer-events-none fixed bottom-0 right-0 h-[70px] w-[300px] overflow-hidden opacity-0"
              aria-hidden="true"
            >
              <TurnstileWidget
                ref={turnstileRef}
                action="booking"
                invisible
                onToken={setTurnstileToken}
              />
            </div>
          ) : null}

          <button
            type="button"
            disabled={!formReady || submitting}
            onClick={() => void submit()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white disabled:opacity-40"
            style={{ backgroundColor: ACCENT }}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Confirming…
              </>
            ) : (
              `Book · ${formatAdsInr(cartTotal)}`
            )}
          </button>
        </div>
      </div>

      {submitting ? (
        <div
          className="offer-book-wait fixed inset-0 z-[80] flex items-center justify-center bg-white/92 px-6"
          role="alertdialog"
          aria-live="assertive"
          aria-busy="true"
          aria-label="Confirming your booking"
        >
          <div className="flex max-w-xs flex-col items-center text-center">
            <Loader2 className="h-8 w-8 animate-spin" style={{ color: ACCENT }} />
            <p className="mt-4 text-[17px] font-extrabold tracking-[-0.02em]" style={{ color: INK }}>
              Confirming your booking
            </p>
            <p className="mt-1.5 text-[13px] leading-relaxed" style={{ color: MUTED }}>
              Please keep this page open until it finishes.
            </p>
          </div>
        </div>
      ) : null}

      {!captchaOk && !preparedAltcha?.loginToken && (
        <AltchaWidget
          tokenPurpose="booking"
          onVerify={(verified, payload, loginToken) => {
            setCaptchaOk(verified);
            if (payload) setAltchaPayload(payload);
            if (loginToken) setAltchaLoginToken(loginToken);
          }}
          autoStart
          hidden
        />
      )}

    </div>
  );
}
