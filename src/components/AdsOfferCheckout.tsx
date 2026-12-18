import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Loader2, MapPin } from 'lucide-react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { toast } from 'sonner';
import AltchaWidget from '@/components/AltchaWidget';
import BookingLocationPicker, {
  type BookingLocationValue,
} from '@/components/BookingLocationPicker';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp';
import {
  createBookingCustomer,
  getBookingCustomerByPhone,
  updateBookingCustomer,
  type BookingAltchaContext,
} from '@/lib/bookingCustomer';
import { createBookingJob } from '@/lib/bookingJob';
import { generateJobNumber } from '@/lib/jobNumber';
import { googleMapsPinUrl, hasValidMapCoordinates } from '@/lib/maps';
import {
  DEFAULT_OUT_OF_AREA_MESSAGE,
  fetchBookingServiceHubs,
  formatOutOfServiceAreaMessage,
  matchPointToServiceHubs,
  type BookingServiceHub,
  type HubMatchResult,
} from '@/lib/bookingServiceHubs';
import { resolveBookingVisibleAddress } from '@/lib/bookingVisibleAddress';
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
  nextOpenBookingDate,
} from '@/lib/bookingLeaveDates';
import {
  markWebsiteBookingIntentBooked,
  pushWebsiteBookingIntent,
} from '@/lib/bookingIntent';
import {
  checkOtpRateLimit,
  FIREBASE_RECAPTCHA_CONTAINER_ID,
  OTP_ENABLED,
  prewarmBookingOtp,
  resetBookingOtpSession,
  sendBookingOtp,
  verifyBookingOtp,
} from '@/lib/otp';
import { emailService } from '@/lib/email';
import { cn } from '@/lib/utils';

const ACCENT = '#3F3F46';
const INK = '#27272A';
const MUTED = '#71717A';
const LINE = '#E4E4E7';
const OFFER_FONT =
  '"Plus Jakarta Sans", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

type Props = {
  services: AdsOfferService[];
  onBack: () => void;
  onCloseCart: () => void;
  onOpenLegal?: (id: 'privacy' | 'terms') => void;
};

type Step = 1 | 2 | 3 | 4;

function tomorrowDate(): string {
  const today = istTodayIso();
  const cursor = new Date(`${today}T12:00:00+05:30`);
  cursor.setDate(cursor.getDate() + 1);
  return cursor.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

function normalizePhone(phone: string): string {
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('91') && cleaned.length === 12) cleaned = cleaned.slice(2);
  else if (cleaned.startsWith('0') && cleaned.length === 11) cleaned = cleaned.slice(1);
  else if (cleaned.length > 10) cleaned = cleaned.slice(-10);
  return cleaned.length === 10 ? cleaned : phone;
}

function validPhone(phone: string): boolean {
  const n = normalizePhone(phone);
  return /^[6-9]\d{9}$/.test(n);
}

export default function AdsOfferCheckout({
  services,
  onBack,
  onCloseCart,
  onOpenLegal,
}: Props) {
  const [step, setStep] = useState<Step>(1);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState<BookingLocationValue>({
    address: '',
    coordinates: { lat: 0, lng: 0 },
    googleMapsLink: '',
    houseFlat: '',
    landmark: '',
  });
  const [serviceDate, setServiceDate] = useState(tomorrowDate());
  const [preferredTime, setPreferredTime] = useState<'FIRST_HALF' | 'SECOND_HALF'>('FIRST_HALF');
  const [acceptLegal, setAcceptLegal] = useState(false);
  const [altchaLoginToken, setAltchaLoginToken] = useState('');
  const [altchaPayload, setAltchaPayload] = useState('');
  const [captchaOk, setCaptchaOk] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ jobNumbers: string[] } | null>(null);
  const [serviceHubs, setServiceHubs] = useState<BookingServiceHub[]>([]);
  const [hubMatch, setHubMatch] = useState<HubMatchResult>({ ok: true, enforced: false });
  const [outOfAreaMessage, setOutOfAreaMessage] = useState(DEFAULT_OUT_OF_AREA_MESSAGE);
  const [leaveDates, setLeaveDates] = useState<string[]>([]);
  const [locationMapOpen, setLocationMapOpen] = useState(false);
  const [locationEditing, setLocationEditing] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [otpResendAt, setOtpResendAt] = useState(0);
  const [otpNow, setOtpNow] = useState(Date.now());
  const phoneTokenRef = useRef('');
  const intentLastSentRef = useRef('');

  const cartTotal = useMemo(
    () => services.reduce((sum, item) => sum + item.priceInr, 0),
    [services]
  );

  useEffect(() => {
    markWebsiteBookDoor();
    void fetchBookingServiceHubs().then((res) => {
      setServiceHubs(res.hubs || []);
      if (res.outOfAreaMessage) setOutOfAreaMessage(res.outOfAreaMessage);
    });
    void fetchBookingLeaveDates().then((rows) => {
      setLeaveDates(rows);
      setServiceDate((current) => {
        const start = tomorrowDate();
        if (current && !isBookingLeaveDate(current, rows) && current >= start) return current;
        return nextOpenBookingDate(rows, start);
      });
    });
  }, []);

  useEffect(() => {
    preloadOfferThumbs(services.map((item) => item.thumb));
    services.forEach((item) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = item.image;
    });
  }, [services]);

  useEffect(() => {
    if (!hasValidMapCoordinates(location.coordinates)) {
      setHubMatch({ ok: true, enforced: false });
      return;
    }
    setHubMatch(
      matchPointToServiceHubs(
        location.coordinates.lat,
        location.coordinates.lng,
        serviceHubs
      )
    );
  }, [location.coordinates, serviceHubs]);

  const otpResendRemaining = Math.max(0, Math.ceil((otpResendAt - otpNow) / 1000));

  useEffect(() => {
    if (!otpSent || otpVerified || otpResendAt <= Date.now()) return;
    const id = setInterval(() => setOtpNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [otpSent, otpVerified, otpResendAt]);

  useEffect(() => {
    if (OTP_ENABLED && step === 4 && !otpSent && !otpVerified) {
      void prewarmBookingOtp();
    }
  }, [step, otpSent, otpVerified]);

  const resetOtpState = () => {
    setOtpSent(false);
    setOtpCode('');
    setOtpVerified(false);
    phoneTokenRef.current = '';
    setOtpSending(false);
    setOtpVerifying(false);
    setOtpError('');
    setOtpResendAt(0);
    resetBookingOtpSession();
  };

  useEffect(() => {
    if (!altchaLoginToken) return;
    if (fullName.trim().length < 2 || !validPhone(phone)) return;
    const pinOk = hasValidMapCoordinates(location.coordinates);
    const payloadKey = [
      fullName.trim(),
      normalizePhone(phone),
      String(step),
      pinOk ? location.address : '',
    ].join('|');
    if (intentLastSentRef.current === payloadKey) return;
    const timer = window.setTimeout(() => {
      void pushWebsiteBookingIntent(
        {
          full_name: fullName.trim(),
          phone: normalizePhone(phone),
          phone_normalized: normalizePhone(phone),
          current_step: step,
          site_key: 'elevenro',
          ...(pinOk
            ? {
                location_label: location.address,
                location_maps_url:
                  location.googleMapsLink ||
                  googleMapsPinUrl(location.coordinates.lat, location.coordinates.lng),
                location_lat: location.coordinates.lat,
                location_lng: location.coordinates.lng,
              }
            : {}),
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
  }, [
    altchaLoginToken,
    altchaPayload,
    fullName,
    phone,
    step,
    location.address,
    location.coordinates,
    location.googleMapsLink,
  ]);

  const stepLabel = useMemo(() => {
    if (step === 1) return 'Your details';
    if (step === 2) return 'Service location';
    if (step === 3) return 'Schedule';
    return OTP_ENABLED ? 'Verify & book' : 'Confirm & book';
  }, [step]);

  const canNext = () => {
    if (step === 1) {
      return fullName.trim().length >= 2 && validPhone(phone) && (!email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
    }
    if (step === 2) {
      return (
        hasValidMapCoordinates(location.coordinates) &&
        Boolean(location.address.trim()) &&
        Boolean(location.houseFlat.trim()) &&
        hubMatch.ok
      );
    }
    if (step === 3) {
      return Boolean(serviceDate && preferredTime && !isBookingLeaveDate(serviceDate, leaveDates));
    }
    return acceptLegal && captchaOk;
  };

  const composeStreet = () => {
    const detail = [location.houseFlat, location.landmark]
      .map((p) => p.trim())
      .filter(Boolean)
      .join(', ');
    const street = location.address.trim();
    if (!detail) return street;
    if (!street) return detail;
    return `${detail}, ${street}`;
  };

  const handleSendOtp = async () => {
    if (!acceptLegal) {
      toast.error('Please accept the terms before continuing.');
      return;
    }
    if (!validPhone(phone)) {
      toast.error('Enter a valid 10-digit mobile number.');
      return;
    }
    const rate = checkOtpRateLimit(phone);
    if (!rate.allowed) {
      const secs = Math.ceil((rate.waitMs || 0) / 1000);
      const wait =
        secs >= 3600
          ? `${Math.ceil(secs / 3600)} hour(s)`
          : secs >= 60
            ? `${Math.ceil(secs / 60)} minute(s)`
            : `${secs} second(s)`;
      const msg = `${rate.reason || 'Please wait before requesting another code.'} (try again in ${wait})`;
      setOtpError(msg);
      toast.error(msg);
      if (rate.waitMs && rate.waitMs < 5 * 60_000) {
        setOtpResendAt(Date.now() + rate.waitMs);
      }
      return;
    }
    setOtpSending(true);
    setOtpError('');
    const res = await sendBookingOtp(phone);
    setOtpSending(false);
    if (!res.ok) {
      setOtpError(res.error || 'Could not send verification code.');
      return;
    }
    setOtpSent(true);
    setOtpResendAt(Date.now() + 60_000);
    toast.success('Verification code sent to your phone.');
    try {
      const warmInit: RequestInit = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ warmup: true }),
        keepalive: true,
      };
      void fetch('/.netlify/functions/booking-job-create', warmInit).catch(() => {});
      void fetch('/.netlify/functions/booking-customer-mutate', warmInit).catch(() => {});
    } catch {
      /* ignore */
    }
  };

  const handleVerifyOtp = async () => {
    setOtpVerifying(true);
    setOtpError('');
    const res = await verifyBookingOtp(otpCode);
    if (!res.verified || !res.phoneToken) {
      setOtpVerifying(false);
      setOtpError(res.error || 'Invalid code. Please try again.');
      return;
    }
    setOtpVerified(true);
    phoneTokenRef.current = res.phoneToken;
    toast.success('Phone verified — confirming your booking…');
    await submit({ skipOtpCheck: true, phoneToken: res.phoneToken });
    setOtpVerifying(false);
  };

  const submit = async (opts?: { skipOtpCheck?: boolean; phoneToken?: string }) => {
    if (!canNext()) {
      toast.error('Please complete all required fields.');
      return;
    }
    if (!altchaLoginToken) {
      toast.error('Security check still running — wait a moment and try again.');
      return;
    }
    if (isBookingLeaveDate(serviceDate, leaveDates)) {
      toast.error(bookingLeaveMessage());
      return;
    }
    const phoneToken = opts?.phoneToken || phoneTokenRef.current;
    if (OTP_ENABLED && !opts?.skipOtpCheck && !otpVerified) {
      toast.error('Please verify your phone number before booking.');
      return;
    }
    if (OTP_ENABLED && !phoneToken) {
      toast.error('Please verify your phone number before booking.');
      return;
    }

    setSubmitting(true);
    try {
      const phoneNorm = normalizePhone(phone);
      const altchaCtx: BookingAltchaContext = {
        altchaLoginToken,
        altchaPayload: altchaPayload || undefined,
      };
      const fullStreet = composeStreet();
      const coverage = matchPointToServiceHubs(
        location.coordinates.lat,
        location.coordinates.lng,
        serviceHubs
      );
      if (!coverage.ok) {
        throw new Error(formatOutOfServiceAreaMessage(coverage, outOfAreaMessage));
      }

      const pinUrl =
        location.googleMapsLink ||
        googleMapsPinUrl(location.coordinates.lat, location.coordinates.lng);
      const shortLocation = await resolveBookingVisibleAddress({
        address: location.address,
        lat: location.coordinates.lat,
        lng: location.coordinates.lng,
      });
      const bookingServiceAddress = {
        street: fullStreet,
        area: 'Bangalore',
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: '560001',
        ...(location.landmark.trim() ? { landmark: location.landmark.trim() } : {}),
        ...(shortLocation ? { visible_address: shortLocation } : {}),
      };
      const bookingServiceLocation = {
        latitude: location.coordinates.lat,
        longitude: location.coordinates.lng,
        formattedAddress: fullStreet,
        googleLocation: pinUrl || null,
      };

      const lookup = await getBookingCustomerByPhone(phoneNorm, {
        ...altchaCtx,
        lat: location.coordinates.lat,
        lng: location.coordinates.lng,
      });
      let customer = lookup.data as { id?: string } | null;

      if (customer?.id) {
        const updated = await updateBookingCustomer(
          customer.id,
          phoneNorm,
          {
            full_name: fullName.trim(),
            email: email.trim() || '',
            preferred_time_slot: preferredTime === 'FIRST_HALF' ? 'MORNING' : 'AFTERNOON',
            address: bookingServiceAddress,
            location: bookingServiceLocation,
            ...(shortLocation ? { visible_address: shortLocation } : {}),
            updated_at: new Date().toISOString(),
          },
          altchaCtx
        );
        if (updated.error) throw new Error(updated.error.message);
        customer = updated.data as { id?: string };
      } else {
        const created = await createBookingCustomer(
          {
            full_name: fullName.trim(),
            phone: phoneNorm,
            email: email.trim() || '',
            address: bookingServiceAddress,
            location: bookingServiceLocation,
            preferred_time_slot: preferredTime === 'FIRST_HALF' ? 'MORNING' : 'AFTERNOON',
            ...(shortLocation ? { visible_address: shortLocation } : {}),
          },
          altchaCtx
        );
        if (created.error) throw new Error(created.error.message);
        customer = created.data as { id?: string };
      }

      if (!customer?.id) throw new Error('Could not save customer details.');
      if (services.length === 0) throw new Error('Your cart is empty.');

      const jobNumbers: string[] = [];
      for (let i = 0; i < services.length; i += 1) {
        const item = services[i];
        const jobData = {
          job_number: generateJobNumber(item.serviceType),
          customer_id: customer.id,
          service_type: item.serviceType,
          service: item.service,
          brand: 'Not specified',
          model: 'Not specified',
          description: `Offer checkout · ${item.title} · ${item.priceLabel} ${formatAdsInr(item.priceInr)}${
            services.length > 1 ? ` · cart ${i + 1}/${services.length}` : ''
          }`,
          service_address: bookingServiceAddress,
          service_location: bookingServiceLocation,
          scheduled_date: serviceDate,
          preferred_time_slot: preferredTime === 'FIRST_HALF' ? 'MORNING' : 'AFTERNOON',
          scheduled_time_slot: preferredTime === 'FIRST_HALF' ? 'MORNING' : 'AFTERNOON',
          status: 'pending',
          booking_source: 'website',
          booking_via: publicBookingVia(),
          booking_domain: typeof window !== 'undefined' ? window.location.hostname : '',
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
            phoneToken: phoneToken || undefined,
          }
        );
        if (jobError) throw new Error(jobError.message);
        const jobNumber = (job as { job_number?: string })?.job_number;
        if (jobNumber) jobNumbers.push(String(jobNumber));
      }

      const primary = services[0];
      trackBookConversionOnce({
        service: services.map((s) => s.service).join(' + '),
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
      if (email.trim()) {
        emailService
          .sendBookingConfirmation(
            {
              customerName: fullName.trim(),
              email: email.trim(),
              jobNumber: jobNumbers[0] || 'N/A',
              serviceType: primary.serviceType,
              serviceSubType: services.map((s) => s.title).join(' + '),
              brand: 'Not specified',
              model: 'Not specified',
              scheduledDate: serviceDate,
              scheduledTimeSlot: preferredTime,
              serviceAddress: fullStreet,
              phone: phoneNorm,
              documentBrand: 'elevenro',
            },
            altchaCtx,
            phoneNorm
          )
          .catch(() => {});
      }
      setDone({ jobNumbers });
      onCloseCart();
      toast.success(
        services.length > 1
          ? `${services.length} bookings confirmed!`
          : 'Booking confirmed!'
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div
        className="fixed inset-0 z-[60] overflow-y-auto bg-white antialiased"
        style={{ fontFamily: OFFER_FONT }}
      >
        <div className="mx-auto flex min-h-full max-w-lg flex-col px-4 py-8">
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <div
              className="mb-4 flex h-16 w-16 items-center justify-center rounded-full"
              style={{ backgroundColor: '#F4F4F5' }}
            >
              <Check className="h-8 w-8" style={{ color: ACCENT }} />
            </div>
            <h2 className="text-2xl font-bold tracking-[-0.02em]" style={{ color: INK }}>
              Booking confirmed
            </h2>
            <p className="mt-2 text-sm" style={{ color: MUTED }}>
              {services.length === 1
                ? services[0].title
                : `${services.length} services`}
              {done.jobNumbers.length > 0
                ? ` · #${done.jobNumbers.join(', #')}`
                : ''}
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed" style={{ color: MUTED }}>
              Our team will call {normalizePhone(phone)} to confirm your visit.
            </p>
            <Link
              to="/"
              className="mt-8 inline-flex rounded-xl px-6 py-3 text-sm font-semibold text-white"
              style={{ backgroundColor: ACCENT }}
            >
              Back to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[60] overflow-y-auto bg-[#F7F7F8] antialiased"
      style={{ fontFamily: OFFER_FONT }}
    >
      <div className="sticky top-0 z-10 border-b bg-white" style={{ borderColor: LINE }}>
        <div className="mx-auto flex h-14 max-w-lg items-center gap-3 px-4">
          <button
            type="button"
            onClick={() => (step === 1 ? onBack() : setStep((s) => (s - 1) as Step))}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border"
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
              Step {step} of 4 · {stepLabel}
            </p>
          </div>
        </div>
        <div className="mx-auto max-w-lg px-4 pb-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${(step / 4) * 100}%`, backgroundColor: ACCENT }}
            />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-lg px-4 py-5 pb-32">
        <div className="mb-5 space-y-3 rounded-2xl border bg-white p-3" style={{ borderColor: LINE }}>
          {services.map((item) => (
            <div key={item.id} className="flex gap-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                <img
                  src={cartPhotoSrc(item.image, item.thumb)}
                  alt=""
                  className="h-full w-full object-cover"
                  loading="eager"
                  decoding="sync"
                  fetchpriority="high"
                  width={56}
                  height={56}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold" style={{ color: INK }}>
                  {item.title}
                </p>
                <p className="mt-1 text-sm" style={{ color: MUTED }}>
                  {item.priceLabel}{' '}
                  <span className="font-semibold" style={{ color: INK }}>
                    {formatAdsInr(item.priceInr)}
                  </span>
                </p>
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

        {step === 1 && (
          <div className="space-y-4 rounded-2xl border bg-white p-4" style={{ borderColor: LINE }}>
            <div>
              <Label htmlFor="offer-name">Full name *</Label>
              <Input
                id="offer-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1"
                placeholder="Your name"
              />
            </div>
            <div>
              <Label htmlFor="offer-phone">Phone *</Label>
              <Input
                id="offer-phone"
                type="tel"
                value={phone}
                onChange={(e) => {
                  const next = normalizePhone(e.target.value);
                  if (next !== phone) resetOtpState();
                  setPhone(next);
                }}
                className="mt-1"
                placeholder="9876543210"
              />
            </div>
            <div>
              <Label htmlFor="offer-email">Email (optional)</Label>
              <Input
                id="offer-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value.trim().toLowerCase())}
                className="mt-1"
                placeholder="you@example.com"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3 rounded-2xl border bg-white p-4" style={{ borderColor: LINE }}>
            <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: INK }}>
              <MapPin className="h-4 w-4" style={{ color: ACCENT }} />
              Pin your service location
            </div>
            {hasValidMapCoordinates(location.coordinates) &&
            location.address.trim() &&
            !locationEditing ? (
              <div
                className="rounded-2xl border bg-white p-4 shadow-sm"
                style={{ borderColor: LINE }}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 flex-1 text-[15px] font-semibold leading-snug" style={{ color: INK }}>
                    {composeStreet()}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setLocationEditing(true);
                      setLocationMapOpen(false);
                    }}
                    className="mt-0.5 min-h-11 shrink-0 rounded-lg border px-3.5 py-1.5 text-sm font-medium"
                    style={{ borderColor: ACCENT, color: ACCENT }}
                  >
                    Change
                  </button>
                </div>
              </div>
            ) : null}
            <BookingLocationPicker
              open={locationMapOpen}
              onOpenChange={(open) => {
                setLocationMapOpen(open);
                if (!open) setLocationEditing(false);
              }}
              startOn="search"
              initial={location}
              inlineSearch={
                !hasValidMapCoordinates(location.coordinates) ||
                !location.address.trim() ||
                locationEditing
              }
              showCancel={Boolean(
                hasValidMapCoordinates(location.coordinates) &&
                  location.address.trim() &&
                  locationEditing
              )}
              onCancelSearch={() => setLocationEditing(false)}
              onRequestSearch={() => setLocationEditing(true)}
              onSave={(next) => {
                setLocation(next);
                setLocationMapOpen(false);
                setLocationEditing(false);
              }}
              onPinChange={(pin) =>
                setLocation((prev) => ({
                  ...prev,
                  coordinates: pin.coordinates,
                  googleMapsLink: pin.googleMapsLink,
                }))
              }
              coverageNotice={
                !hubMatch.ok
                  ? {
                      tone: 'block',
                      message: formatOutOfServiceAreaMessage(hubMatch, outOfAreaMessage),
                      callE164: '+919880693311',
                    }
                  : null
              }
            />
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 rounded-2xl border bg-white p-4" style={{ borderColor: LINE }}>
            <div>
              <Label htmlFor="offer-date">Preferred date *</Label>
              <Input
                id="offer-date"
                type="date"
                min={tomorrowDate()}
                value={serviceDate}
                onChange={(e) => {
                  const next = e.target.value;
                  if (isBookingLeaveDate(next, leaveDates)) {
                    toast.error(bookingLeaveMessage());
                    return;
                  }
                  setServiceDate(next);
                }}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Time slot *</Label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'FIRST_HALF', label: 'Morning', hint: '9 AM – 1 PM' },
                    { id: 'SECOND_HALF', label: 'Afternoon', hint: '1 PM – 6 PM' },
                  ] as const
                ).map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setPreferredTime(slot.id)}
                    className={cn(
                      'rounded-xl border px-3 py-3 text-left',
                      preferredTime === slot.id ? 'border-black' : ''
                    )}
                    style={{
                      borderColor: preferredTime === slot.id ? INK : LINE,
                      backgroundColor: preferredTime === slot.id ? '#F4F4F5' : 'white',
                    }}
                  >
                    <p className="text-sm font-semibold" style={{ color: INK }}>
                      {slot.label}
                    </p>
                    <p className="text-xs" style={{ color: MUTED }}>
                      {slot.hint}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4 rounded-2xl border bg-white p-4" style={{ borderColor: LINE }}>
            <div className="space-y-2 text-sm" style={{ color: MUTED }}>
              <p>
                <span className="font-semibold" style={{ color: INK }}>
                  Name:
                </span>{' '}
                {fullName}
              </p>
              <p>
                <span className="font-semibold" style={{ color: INK }}>
                  Phone:
                </span>{' '}
                {normalizePhone(phone)}
              </p>
              <p>
                <span className="font-semibold" style={{ color: INK }}>
                  Address:
                </span>{' '}
                {composeStreet()}
              </p>
              <p>
                <span className="font-semibold" style={{ color: INK }}>
                  When:
                </span>{' '}
                {serviceDate} · {preferredTime === 'FIRST_HALF' ? 'Morning' : 'Afternoon'}
              </p>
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

            {captchaOk ? (
              <p className="text-xs" style={{ color: MUTED }}>
                Security check complete.
              </p>
            ) : (
              <p className="text-xs" style={{ color: MUTED }}>
                Running a quick security check…
              </p>
            )}

            {OTP_ENABLED && (
              <div className="space-y-3 rounded-xl border p-3" style={{ borderColor: LINE }}>
                <div>
                  <p className="text-sm font-semibold" style={{ color: INK }}>
                    Phone verification
                  </p>
                  <p className="mt-1 text-xs leading-snug" style={{ color: MUTED }}>
                    We’ll send a 6-digit code to {normalizePhone(phone)}. Booking confirms after the code is entered.
                  </p>
                </div>
                <div id={FIREBASE_RECAPTCHA_CONTAINER_ID} className="sr-only" aria-hidden="true" />
                {otpVerified ? (
                  <p className="text-xs font-medium" style={{ color: '#166534' }}>
                    Phone verified.
                  </p>
                ) : otpSent ? (
                  <div className="space-y-3">
                    <Label htmlFor="offer-otp-code" className="text-sm">
                      Enter the 6-digit code
                    </Label>
                    <InputOTP
                      id="offer-otp-code"
                      maxLength={6}
                      value={otpCode}
                      disabled={otpVerifying || submitting}
                      inputMode="numeric"
                      pattern={REGEXP_ONLY_DIGITS}
                      autoComplete="one-time-code"
                      autoFocus
                      onChange={(v) => {
                        setOtpCode(v);
                        setOtpError('');
                      }}
                      onComplete={() => {
                        if (!otpVerifying && !submitting) void handleVerifyOtp();
                      }}
                      containerClassName="w-full"
                    >
                      <InputOTPGroup className="w-full justify-between gap-1.5">
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                          <InputOTPSlot
                            key={i}
                            index={i}
                            className="h-12 flex-1 rounded-md border-l bg-white text-lg font-semibold"
                          />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span style={{ color: MUTED }}>Didn’t get it?</span>
                      <button
                        type="button"
                        disabled={otpSending || otpResendRemaining > 0}
                        onClick={() => void handleSendOtp()}
                        className="font-medium underline-offset-2 hover:underline disabled:opacity-50 disabled:no-underline"
                        style={{ color: ACCENT }}
                      >
                        {otpResendRemaining > 0
                          ? `Resend in ${otpResendRemaining}s`
                          : otpSending
                            ? 'Sending…'
                            : 'Resend code'}
                      </button>
                    </div>
                  </div>
                ) : null}
                {otpError && (
                  <p className="text-sm" style={{ color: '#B91C1C' }} role="alert">
                    {otpError}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {!captchaOk && (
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

      <div
        className="fixed inset-x-0 bottom-0 border-t bg-white px-4 py-3"
        style={{
          borderColor: LINE,
          paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        }}
      >
        <div className="mx-auto max-w-lg">
          {step < 4 ? (
            <button
              type="button"
              disabled={!canNext()}
              onClick={() => setStep((s) => (s + 1) as Step)}
              className="w-full rounded-xl px-4 py-3 text-sm font-semibold text-white disabled:opacity-40"
              style={{ backgroundColor: ACCENT }}
            >
              Continue
            </button>
          ) : OTP_ENABLED && !otpVerified ? (
            <button
              type="button"
              disabled={
                !canNext() ||
                otpSending ||
                otpVerifying ||
                submitting ||
                (otpSent && otpCode.replace(/\D/g, '').length < 6)
              }
              onClick={() => void (otpSent ? handleVerifyOtp() : handleSendOtp())}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white disabled:opacity-40"
              style={{ backgroundColor: ACCENT }}
            >
              {otpSending || otpVerifying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {otpVerifying ? 'Verifying…' : 'Sending code…'}
                </>
              ) : otpSent ? (
                'Verify & book'
              ) : (
                `Send code · ${formatAdsInr(cartTotal)}`
              )}
            </button>
          ) : (
            <button
              type="button"
              disabled={!canNext() || submitting}
              onClick={() => void submit()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white disabled:opacity-40"
              style={{ backgroundColor: ACCENT }}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Booking…
                </>
              ) : (
                `Confirm · ${formatAdsInr(cartTotal)}`
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
