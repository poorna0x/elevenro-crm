// ALTCHA-gated job creation for public booking (service_role RPC only).
const {
  preflightOrReject,
  rateLimitBooking,
  verifyAltcha,
  getServiceClient,
  normalizePhoneDigits,
  isValidIndianMobile,
  jsonResponse,
  consumeLoginToken,
  getClientIdentifier,
} = require('./booking-guard');
const { sendBookingAdminNotification } = require('./booking-notify');
const { maybeSendOnlineBookingConfirmationWhatsApp } = require('./booking-confirmation-whatsapp-helper');
const { isOtpEnforced, verifyFirebasePhoneToken, warmFirebaseAdmin } = require('./otp-guard');
const { isProduction } = require('./cors-helper');
const { assertBookingRowInServiceHub } = require('./booking-service-hub-helper');
const { getTurnstileSecret } = require('./turnstile-secret');

const TURNSTILE_HOSTNAMES = new Set([
  'localhost',
  '127.0.0.1',
  'elevenro.com',
  'www.elevenro.com',
  'elevenro.netlify.app',
]);

async function verifyTurnstileToken(token, remoteIp) {
  const secret = await getTurnstileSecret();
  if (!secret) return false;
  const response = String(token || '').trim();
  if (!response || response.length > 4096) return false;
  try {
    const body = new URLSearchParams();
    body.set('secret', secret);
    body.set('response', response);
    if (remoteIp) body.set('remoteip', remoteIp);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    const data = await res.json().catch(() => null);
    if (!data || data.success !== true) return false;
    const host = String(data.hostname || '')
      .trim()
      .toLowerCase()
      .replace(/\.$/, '');
    return TURNSTILE_HOSTNAMES.has(host);
  } catch (err) {
    console.warn('[booking-job-create] turnstile verify failed', err && err.message);
    return false;
  }
}

// Trigger the owner notification as a Netlify background function so the booking
// response returns immediately — the (slow) SMTP send no longer blocks the
// customer's confirmation. Netlify returns 202 the instant the background
// invocation is accepted, well before the email actually sends.
//
// Falls back to an inline send only on a fast, definitive failure (e.g. the
// background function isn't available / secret mismatch), so the owner is always
// notified without ever meaningfully delaying the customer.
async function triggerOwnerNotification(event, client, row, phoneNorm, job) {
  const host = event.headers && (event.headers.host || event.headers.Host);
  const localHost = host && /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(String(host));
  const base = localHost
    ? `http://${host}`
    : process.env.URL ||
      process.env.DEPLOY_PRIME_URL ||
      process.env.DEPLOY_URL ||
      (host ? `https://${host}` : '');

  if (!base || typeof fetch !== 'function') {
    // No way to reach the background function — send inline as a fallback.
    await notifyOwnerOfBooking(client, row, phoneNorm, job);
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (process.env.BOOKING_NOTIFY_SECRET) {
      headers['X-Notify-Secret'] = process.env.BOOKING_NOTIFY_SECRET;
    }
    const res = await fetch(`${base}/.netlify/functions/booking-notify-background`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ row, phoneNorm, job }),
      signal: controller.signal,
    });
    // 202 = background invocation accepted (normal, fast path). Any other 2xx
    // means it ran inline and already sent. A 4xx/5xx is a real failure.
    if (!res.ok && res.status !== 202) {
      throw new Error(`background notify HTTP ${res.status}`);
    }
  } catch (err) {
    // AbortError means we hit the 2s cap waiting for the 202. The request was
    // already sent, so the background work is in flight — do NOT inline-send
    // (that would double-notify and re-add the delay we just removed).
    if (err && err.name === 'AbortError') {
      console.warn('[booking-job-create] owner notify trigger slow; left to run in background');
    } else {
      console.error(
        '[booking-job-create] owner notify trigger failed, sending inline:',
        err && err.message
      );
      try {
        await notifyOwnerOfBooking(client, row, phoneNorm, job);
      } catch (inlineErr) {
        console.error(
          '[booking-job-create] inline notify fallback failed:',
          inlineErr && inlineErr.message
        );
      }
    }
  } finally {
    clearTimeout(timer);
  }
}

// Best-effort internal "new booking" email to the business owner. Never allowed
// to throw or meaningfully delay the booking response.
async function notifyOwnerOfBooking(client, row, phoneNorm, job) {
  try {
    let customerName = '';
    const customerId =
      (job && (job.customer_id || job.customerId)) || row.customer_id || null;
    if (customerId) {
      try {
        const { data: cust } = await client.admin
          .from('customers')
          .select('full_name')
          .eq('id', customerId)
          .maybeSingle();
        customerName = (cust && cust.full_name) || '';
      } catch {
        // name is best-effort; fall through with empty
      }
    }

    const requirements = Array.isArray(row.requirements) ? row.requirements[0] : null;

    await sendBookingAdminNotification({
      customerName,
      phone: phoneNorm,
      brandSource: row.booking_source,
      bookingDomain: row.booking_domain,
      serviceType: row.service_type,
      serviceSubType: row.service_sub_type,
      scheduledDate: row.scheduled_date,
      scheduledTimeSlot: row.scheduled_time_slot,
      customTime: requirements ? requirements.custom_time : null,
      jobNumber: (job && (job.job_number || job.jobNumber)) || row.job_number,
    });

    await maybeSendOnlineBookingConfirmationWhatsApp(client.admin, {
      phone: phoneNorm,
      customerName,
      customerId,
      jobNumber: (job && (job.job_number || job.jobNumber)) || row.job_number,
      scheduledDate: row.scheduled_date,
      scheduledTimeSlot: row.scheduled_time_slot,
      customTime: requirements ? requirements.custom_time : null,
      bookingSource: row.booking_source,
      bookingDomain: row.booking_domain,
    });
  } catch (err) {
    console.error('[booking-job-create] owner notification failed:', err && err.message);
  }
}

function isWebsiteCustomTimeAllowed(value) {
  const raw = String(value || '').trim();
  if (!raw) return true;
  const m = raw.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return false;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return false;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return false;
  const mins = hours * 60 + minutes;
  return mins >= 9 * 60 && mins <= 18 * 60;
}

exports.handler = async (event) => {
  const pre = preflightOrReject(event);
  if (pre.handled) return pre.response;
  const corsHeaders = pre.corsHeaders;

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return jsonResponse(400, corsHeaders, { error: 'Invalid JSON' });
  }

  // Warmup ping (sent when the OTP is dispatched). Spins up the container and
  // preloads heavy deps (Supabase client + firebase-admin) so the real booking
  // hits a warm function. Does no DB/email work and exposes nothing.
  if (body && body.warmup === true) {
    try {
      getServiceClient();
    } catch {
      /* ignore */
    }
    warmFirebaseAdmin();
    return jsonResponse(200, corsHeaders, { warmed: true });
  }

  const phoneNorm = normalizePhoneDigits(body.phone);
  if (!isValidIndianMobile(phoneNorm)) {
    return jsonResponse(400, corsHeaders, { error: 'Invalid phone number' });
  }

  const limited = rateLimitBooking(event, corsHeaders, phoneNorm, 'booking-job-create');
  if (limited) return limited;

  const altcha = verifyAltcha(body, corsHeaders);
  if (!altcha.ok) return altcha.response;

  const offerDirectBook = body.offerDirectBook === true;
  if (offerDirectBook) {
    const source = String(
      (body.row && (body.row.booking_source || body.row.site_key)) || body.brand || ''
    )
      .trim()
      .toLowerCase();
    if (source !== 'elevenro') {
      return jsonResponse(403, corsHeaders, { error: 'Phone verification required' });
    }
    const turnstileSecret = await getTurnstileSecret();
    const turnstileToken = String(body.turnstileToken || '').trim();
    if (!turnstileToken) {
      return jsonResponse(403, corsHeaders, { error: 'Complete the security check and try again.' });
    }
    if (!turnstileSecret) {
      if (isProduction()) {
        return jsonResponse(503, corsHeaders, { error: 'Security check unavailable' });
      }
    } else {
      const turnstileOk = await verifyTurnstileToken(turnstileToken, getClientIdentifier(event));
      if (!turnstileOk) {
        return jsonResponse(403, corsHeaders, { error: 'Security check failed. Please try again.' });
      }
    }
  } else {
    const otpEnforced = await isOtpEnforced();
    // Fail-open detector: the client completed OTP (sent a token) but the server
    // is not configured to verify it. This means anyone could skip OTP. Surfaces
    // in Netlify function logs so the misconfig is caught quickly.
    if (body.phoneToken && !otpEnforced) {
      console.warn(
        '[booking-job-create] SECURITY: received an OTP phone token but server ' +
          'enforcement is OFF. Set OTP_ENFORCED=true and put firebase_service_account ' +
          'in app_secrets (not Netlify env) so the phone token is actually verified.'
      );
    }
    if (otpEnforced) {
      const phoneCheck = await verifyFirebasePhoneToken(body.phoneToken, phoneNorm);
      if (!phoneCheck.ok) {
        return jsonResponse(403, corsHeaders, {
          error: phoneCheck.error || 'Phone verification required',
        });
      }
    }
  }

  const row = body.row;
  if (!row || typeof row !== 'object') {
    return jsonResponse(400, corsHeaders, { error: 'Missing job data' });
  }

  if (offerDirectBook) {
    const bookedDay = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    row.scheduled_date = bookedDay;
    const sub = String(row.service_sub_type || row.service || '').trim();
    if (!row.service_sub_type) {
      row.service_sub_type = sub === 'Inspection' || !sub ? 'Service' : sub;
    }
    if (String(row.service_sub_type).trim() === 'Inspection') {
      row.service_sub_type = 'Service';
    }
    if (!row.scheduled_time_slot) row.scheduled_time_slot = 'MORNING';
  }

  const client = getServiceClient();
  if (client.error) {
    return jsonResponse(500, corsHeaders, { error: client.error });
  }

  try {
    const coverage = offerDirectBook && !row.service_location
      ? { ok: true }
      : await assertBookingRowInServiceHub(client.admin, row);
    if (!coverage.ok) {
      return jsonResponse(422, corsHeaders, {
        error: coverage.message || 'We do not currently serve this location.',
        code: coverage.needsPin ? 'BOOKING_PIN_REQUIRED' : 'OUT_OF_SERVICE_AREA',
      });
    }
  } catch (err) {
    console.warn(
      '[booking-job-create] hub check failed, allowing booking:',
      err && err.message
    );
  }

  const timeRequirements = Array.isArray(row.requirements) ? row.requirements[0] : null;
  const customTime = timeRequirements && timeRequirements.custom_time;
  if (customTime && !isWebsiteCustomTimeAllowed(customTime)) {
    return jsonResponse(422, corsHeaders, {
      error: 'Custom time must be between 9:00 AM and 6:00 PM.',
      code: 'BOOKING_TIME_WINDOW',
    });
  }

  const { data, error } = await client.admin.rpc('create_job_for_booking', {
    p_phone: phoneNorm,
    p_row: row,
  });

  if (error) {
    console.error('[booking-job-create]', error.message, { ip: getClientIdentifier(event) });
    return jsonResponse(500, corsHeaders, { error: 'Could not create booking' });
  }

  if (body.consumeToken !== false && altcha.tokenCheck?.consumeKey) {
    consumeLoginToken(altcha.tokenCheck.consumeKey, altcha.tokenCheck.exp);
  }

  const persistConsent = async () => {
    try {
      const { recordCustomerConsent, recordSecurityAudit, PRIVACY_NOTICE_VERSION } = require('./privacy-consent-helper');
      const customerId =
        (data && (data.customer_id || data.customerId)) || row.customer_id || null;
      const brandRaw =
        body.brand ||
        (row.booking_source === 'elevenro' || row.booking_source === 'hydrogenro'
          ? row.booking_source
          : null) ||
        process.env.VITE_WEBSITE_BOOKING_SITE_KEY ||
        'elevenro';
      const brand = brandRaw;
      const headers = event.headers || {};
      const ip = getClientIdentifier(event);
      const ua = headers['user-agent'] || headers['User-Agent'] || '';
      if (body.acceptLegal === true || body.accept_legal === true) {
        await recordCustomerConsent(client.admin, {
          customerId,
          phone: phoneNorm,
          brand,
          purpose: 'service_booking',
          channel: 'website',
          noticeVersion: body.noticeVersion || PRIVACY_NOTICE_VERSION,
          policyUrl: body.policyUrl || null,
          acceptLegal: true,
          source: 'booking-job-create',
          ip,
          userAgent: ua,
          evidence: { job_number: row.job_number || null },
        });
        await recordCustomerConsent(client.admin, {
          customerId,
          phone: phoneNorm,
          brand,
          purpose: 'service_comms',
          channel: 'website',
          noticeVersion: body.noticeVersion || PRIVACY_NOTICE_VERSION,
          acceptLegal: true,
          source: 'booking-job-create',
          ip,
          userAgent: ua,
          evidence: { job_number: row.job_number || null },
        });
      }
      await recordSecurityAudit(client.admin, {
        eventType: 'booking',
        action: 'job_create',
        result: 'ok',
        targetType: 'job',
        targetId: String((data && (data.id || data.job_number)) || row.job_number || ''),
        ip,
        userAgent: ua,
        meta: { phone_tail: phoneNorm.slice(-4), brand: String(brand).slice(0, 40) },
      });
    } catch (err) {
      console.warn('[booking-job-create] consent/audit soft-fail', err && err.message);
    }
  };

  const sendCustomerWhatsApp = async () => {
    try {
      let customerName = '';
      const customerId =
        (data && (data.customer_id || data.customerId)) || row.customer_id || null;
      if (customerId) {
        try {
          const { data: cust } = await client.admin
            .from('customers')
            .select('full_name')
            .eq('id', customerId)
            .maybeSingle();
          customerName = (cust && cust.full_name) || '';
        } catch {
          /* best-effort */
        }
      }
      const waRequirements = Array.isArray(row.requirements) ? row.requirements[0] : null;
      await maybeSendOnlineBookingConfirmationWhatsApp(client.admin, {
        phone: phoneNorm,
        customerName,
        customerId,
        jobNumber: (data && (data.job_number || data.jobNumber)) || row.job_number,
        scheduledDate: row.scheduled_date,
        scheduledTimeSlot: row.scheduled_time_slot,
        customTime: waRequirements ? waRequirements.custom_time : null,
        bookingSource: row.booking_source,
        bookingDomain: row.booking_domain,
      });
    } catch (err) {
      console.error('[booking-job-create] customer WA confirm failed:', err && err.message);
    }
  };

  if (offerDirectBook) {
    // Offer checkout should confirm as soon as the job exists. WhatsApp + owner
    // email already run in booking-notify-background; wait only long enough to
    // accept that background work, and persist consent in parallel.
    await Promise.all([
      triggerOwnerNotification(event, client, row, phoneNorm, data),
      persistConsent(),
    ]);
  } else {
    // Customer WhatsApp confirmation — soft-fail, independent of owner email /
    // background notify (so a 202 background path can never skip WA).
    await sendCustomerWhatsApp();
    await triggerOwnerNotification(event, client, row, phoneNorm, data);
    await persistConsent();
  }

  return jsonResponse(200, corsHeaders, { data });
};
