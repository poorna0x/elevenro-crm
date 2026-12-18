/** Standalone legal copy for /offer overlay — no site Header / Home chrome. */

export type OfferLegalId =
  | 'privacy'
  | 'terms'
  | 'refund'
  | 'cookie'
  | 'disclaimer';

export const OFFER_LEGAL_DOCS: { id: OfferLegalId; title: string }[] = [
  { id: 'privacy', title: 'Privacy Policy' },
  { id: 'terms', title: 'Terms of Service' },
  { id: 'refund', title: 'Refund Policy' },
  { id: 'cookie', title: 'Cookie Policy' },
  { id: 'disclaimer', title: 'Disclaimer' },
];

type Section = { heading: string; paragraphs?: string[]; bullets?: string[] };

const DOCS: Record<OfferLegalId, { updated: string; sections: Section[] }> = {
  privacy: {
    updated: '14 August 2026',
    sections: [
      {
        heading: 'Introduction',
        paragraphs: [
          'At ElevenRO Water Purifier Services, we are committed to protecting your privacy. This Privacy Policy describes how we handle personal data when you use this booking page, elevenro.com, or interact with us by phone, SMS, or messaging apps.',
          'By using our services, you acknowledge this policy together with our Terms of Service, Cookie Policy, and Disclaimer.',
        ],
      },
      {
        heading: 'Who we are',
        paragraphs: [
          'ElevenRO operates water-purifier field services from Bengaluru, Karnataka, India. This notice covers personal data processed for those services and our public websites.',
          'We design this notice to reflect common expectations under India’s privacy framework, including the Digital Personal Data Protection Act, 2023 where it applies. It does not replace legal advice.',
        ],
      },
      {
        heading: 'Information we collect',
        bullets: [
          'Name, phone, email, and service address',
          'Service history, preferences, and booking details',
          'Location data needed to deliver service',
          'Payment information (processed securely by payment providers)',
          'Device, browser, IP, and usage analytics',
          'Communication records and feedback',
        ],
      },
      {
        heading: 'How we use your information',
        bullets: [
          'Provide and improve water purifier services',
          'Schedule appointments and dispatch technicians',
          'Process payments and manage bookings',
          'Send service reminders and updates',
          'Respond to inquiries and support requests',
          'Comply with legal obligations',
        ],
      },
      {
        heading: 'Sharing and processors',
        paragraphs: [
          'We use trusted providers only as needed to run the business (cloud database, email/notifications, maps, media hosting, anti-abuse checks, payment processors, and field staff). We do not sell or rent your personal data to data brokers.',
        ],
      },
      {
        heading: 'Data security and retention',
        paragraphs: [
          'We use encryption in transit, access controls, and related safeguards. We retain personal information as long as needed to provide services, meet legal obligations, resolve disputes, and enforce agreements. Service records are typically kept for about 7 years.',
        ],
      },
      {
        heading: 'Your choices and rights',
        paragraphs: [
          'Depending on applicable law, you may request access, correction, deletion, or withdrawal of consent for consent-based processing. Contact support@elevenro.com or call +91-9880693311. We may need to verify your identity and may retain data where the law requires.',
        ],
      },
      {
        heading: 'Contact',
        paragraphs: [
          'Privacy questions: support@elevenro.com · +91-9880693311 · Bengaluru, Karnataka, India.',
        ],
      },
    ],
  },
  terms: {
    updated: '14 August 2026',
    sections: [
      {
        heading: 'Introduction',
        paragraphs: [
          'These Terms of Service govern your use of ElevenRO’s website and services, including bookings made on this page. By booking or using our services, you agree to these Terms.',
        ],
      },
      {
        heading: 'Our services',
        bullets: [
          'Water purifier check-up, repair, and maintenance',
          'Wall-mounted installation and uninstallation',
          'Filter replacement and related support',
          'Service across covered Bengaluru areas, subject to technician availability',
        ],
      },
      {
        heading: 'Booking and scheduling',
        bullets: [
          'Bookings are subject to technician availability',
          'We confirm appointments by phone when needed',
          'Same-day slots may be available depending on area and load',
          'Reschedule or cancel by calling +91-9880693311 with as much notice as possible',
          'No-show appointments may incur a fee',
        ],
      },
      {
        heading: 'Pricing and payment',
        bullets: [
          'Prices shown on this page are in Indian Rupees (INR)',
          'Parts, membranes, extra plumbing, or electrical work are quoted separately',
          'Payment is typically due after the visit (cash, UPI, or card as guided)',
          'Additional charges may apply for emergency or out-of-scope work you approve',
        ],
      },
      {
        heading: 'Customer responsibilities',
        bullets: [
          'Provide accurate contact and address details',
          'Ensure safe access to the purifier and a working power point where needed',
          'Share brand, model, and issue details when known',
          'Treat technicians with respect',
        ],
      },
      {
        heading: 'Limitation of liability',
        paragraphs: [
          'ElevenRO is not liable for indirect, incidental, special, or consequential damages arising from use of our services. Our total liability for a visit shall not exceed the amount paid for that specific service.',
        ],
      },
      {
        heading: 'Changes',
        paragraphs: [
          'We may update these Terms by posting changes here. Continued use of our services after changes means you accept the updated Terms.',
        ],
      },
      {
        heading: 'Contact',
        paragraphs: [
          'ElevenRO · +91-9880693311 · support@elevenro.com · Bengaluru, Karnataka · Mon–Sun 8:00 AM – 8:00 PM.',
        ],
      },
    ],
  },
  refund: {
    updated: '14 August 2026',
    sections: [
      {
        heading: 'Introduction',
        paragraphs: [
          'This Refund Policy explains when refunds apply for ElevenRO water purifier services booked through this page or otherwise.',
        ],
      },
      {
        heading: 'Full refund eligible',
        bullets: [
          'Service not performed due to technician unavailability on our side',
          'We cancel with less than 24 hours notice',
          'Service performed incorrectly due to our error',
          'Equipment damage caused by our negligence',
          'Service not completed as agreed',
        ],
      },
      {
        heading: 'Partial refund eligible',
        bullets: [
          'You cancel with 24+ hours notice (typically 90% refund of prepaid amounts, if any)',
          'Service only partially completed due to unforeseen circumstances (proportional)',
          'Quality concerns reviewed case by case',
        ],
      },
      {
        heading: 'No refund',
        bullets: [
          'Cancellation with less than 24 hours notice (for prepaid amounts, if any)',
          'Customer no-show at the scheduled time',
          'Service completed successfully as agreed',
          'Damage from customer misuse or negligence',
          'Change of mind after successful completion',
        ],
      },
      {
        heading: 'How to request a refund',
        bullets: [
          'Contact us within 48 hours of the visit: +91-9880693311 or support@elevenro.com',
          'Share your booking/job reference and reason',
          'We review within about 2 business days',
          'Approved refunds are usually processed in 5–7 business days to the original method',
        ],
      },
      {
        heading: 'Cancellation timing',
        bullets: [
          '24+ hours notice: free cancellation where no visit has started',
          'Shorter notice or no-show may incur fees as listed above',
          'Once a technician is on site and work has started, cancellation may not be possible',
        ],
      },
    ],
  },
  cookie: {
    updated: '14 August 2026',
    sections: [
      {
        heading: 'What are cookies?',
        paragraphs: [
          'Cookies are small text files stored on your device when you use this site. They help the page work, remember preferences, and understand usage. This Cookie Policy explains how ElevenRO uses cookies and similar technologies.',
        ],
      },
      {
        heading: 'Essential cookies',
        paragraphs: [
          'Required for the site to function (session security, booking forms, anti-abuse checks). These cannot be turned off if you want to book.',
        ],
      },
      {
        heading: 'Analytics and functional cookies',
        paragraphs: [
          'Analytics cookies (for example Google Analytics) may run only after you accept analytics where a consent banner is shown. Functional cookies remember preferences such as theme or form helpers.',
        ],
      },
      {
        heading: 'Third-party cookies',
        bullets: [
          'Google Analytics — optional traffic analytics',
          'Maps — location and map embeds for service address',
          'Payment processors — when digital payment is used',
        ],
      },
      {
        heading: 'Managing cookies',
        paragraphs: [
          'You can block or delete cookies in your browser settings. Blocking essential cookies may prevent booking from completing. For privacy questions, contact support@elevenro.com or +91-9880693311.',
        ],
      },
    ],
  },
  disclaimer: {
    updated: '18 March 2026',
    sections: [
      {
        heading: 'General',
        paragraphs: [
          'ElevenRO provides repair, maintenance, installation, and related support for water purifiers. Information on this page is for general guidance and may change without notice.',
        ],
      },
      {
        heading: 'Service outcomes',
        paragraphs: [
          'Results can vary with unit condition, water quality, spare-part availability, and usage. Some issues may need extra visits or parts. Parts and further repairs are quoted before work where practical.',
        ],
      },
      {
        heading: 'Third-party links and communication',
        paragraphs: [
          'This page may use third-party tools such as maps. We are not responsible for their content, availability, or privacy practices.',
          'By sharing your contact details, you consent to us contacting you to arrange and perform the requested service, including calls, SMS, or WhatsApp where you provided those details.',
        ],
      },
    ],
  },
};

const MUTED = '#71717A';
const INK = '#27272A';

export default function AdsOfferLegalContent({ id }: { id: OfferLegalId }) {
  const doc = DOCS[id];
  return (
    <div className="space-y-6 pb-8">
      <p className="text-[12px]" style={{ color: MUTED }}>
        Last updated: {doc.updated}
      </p>
      {doc.sections.map((section) => (
        <section key={section.heading} className="space-y-2.5">
          <h2 className="text-[15px] font-extrabold tracking-[-0.02em]" style={{ color: INK }}>
            {section.heading}
          </h2>
          {section.paragraphs?.map((p) => (
            <p key={p.slice(0, 48)} className="text-[13.5px] leading-relaxed" style={{ color: MUTED }}>
              {p}
            </p>
          ))}
          {section.bullets && (
            <ul className="list-disc space-y-1.5 pl-5 text-[13.5px] leading-relaxed" style={{ color: MUTED }}>
              {section.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
