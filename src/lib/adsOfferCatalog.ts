/** Google Ads landing catalog only — does not change main-site ₹399/₹499 pricing. */

export const ADS_OFFER_PATH = '/offer';

export type AdsOfferCategoryId = 'repair' | 'install';

export type AdsOfferService = {
  id: string;
  categoryId: AdsOfferCategoryId;
  title: string;
  priceLabel: 'Starts at' | 'Fixed price';
  priceInr: number;
  summary: string;
  details: string[];
  image: string;
  /** Tiny cart/checkout preview — keeps the sticky bar photo instant. */
  thumb: string;
  /** Prefills / creates the booking */
  serviceType: 'RO' | 'SOFTENER';
  service: string;
};

export type AdsOfferCategory = {
  id: AdsOfferCategoryId;
  label: string;
  sectionTitle: string;
  image: string;
};

export const ADS_OFFER_CATEGORIES: AdsOfferCategory[] = [
  {
    id: 'repair',
    label: 'Repair & Check-up',
    sectionTitle: 'Repair & Check-up',
    image: '/offer/cat-repair.jpg?v=5',
  },
  {
    id: 'install',
    label: 'Installation & Uninstallation',
    sectionTitle: 'Installation & Uninstallation',
    image: '/offer/cat-install.jpg?v=5',
  },
];

export const ADS_OFFER_SERVICES: AdsOfferService[] = [
  {
    id: 'checkup',
    categoryId: 'repair',
    title: 'Water Purifier Check-up',
    priceLabel: 'Starts at',
    priceInr: 199,
    summary:
      'Have low flow, a leak, unusual noise or a warning indicator checked.',
    details: [
      'On-site inspection for RO / UV / UF purifiers',
      'Covers low flow, leaks, noise and warning lights',
      'Parts and further repairs quoted before work',
    ],
    image: '/offer/checkup.jpg?v=5',
    thumb: '/offer/checkup-thumb.jpg?v=1',
    serviceType: 'RO',
    service: 'Inspection',
  },
  {
    id: 'install-wall',
    categoryId: 'install',
    title: 'Water Purifier Installation (Wall Mounted)',
    priceLabel: 'Fixed price',
    priceInr: 499,
    summary:
      'Set up a compatible wall-mounted purifier at an existing water and power point.',
    details: [
      'Wall-mounted setup at an existing inlet and power point',
      'Leak check and basic user briefing after install',
      'Extra plumbing or wiring quoted separately',
    ],
    image: '/offer/install.jpg?v=5',
    thumb: '/offer/install-thumb.jpg?v=1',
    serviceType: 'RO',
    service: 'Installation',
  },
  {
    id: 'uninstall',
    categoryId: 'install',
    title: 'Water Purifier Uninstallation',
    priceLabel: 'Fixed price',
    priceInr: 399,
    summary:
      'Disconnect and remove one accessible purifier from its wall mount or cabinet.',
    details: [
      'Safe disconnect and removal of one accessible unit',
      'Caps and seals left secure after removal',
      'Reinstallation at another address is a separate booking',
    ],
    image: '/offer/uninstall.jpg?v=5',
    thumb: '/offer/uninstall-thumb.jpg?v=1',
    serviceType: 'RO',
    service: 'Un-Installation',
  },
];

export type AdsOfferBrand = { id: string; name: string; image?: string };

/** Brands ElevenRO services — logo tiles above FAQs (matches soft brand strip). */
export const ADS_OFFER_BRANDS_SERVICED: AdsOfferBrand[] = [
  { id: 'aquaguard', name: 'Aquaguard', image: '/offer/brands/aquaguard.svg?v=6' },
  { id: 'kent', name: 'Kent', image: '/offer/brands/kent.svg?v=4' },
  { id: 'pureit', name: 'Pureit', image: '/offer/brands/pureit.png?v=4' },
  { id: 'livpure', name: 'Livpure', image: '/offer/brands/livpure.png?v=4' },
  { id: 'havells', name: 'Havells', image: '/offer/brands/havells.svg?v=4' },
  { id: 'eureka-forbes', name: 'Eureka Forbes', image: '/offer/brands/eureka-forbes.svg?v=1' },
  { id: 'kinsco', name: 'Kinsco', image: '/offer/brands/kinsco.png?v=1' },
  { id: 'aqua-fresh', name: 'Aqua Fresh', image: '/offer/brands/aqua-fresh.png?v=1' },
  { id: 'purosis', name: 'Purosis', image: '/offer/brands/purosis.svg?v=1' },
  { id: 'blue-star', name: 'Blue Star', image: '/offer/brands/blue-star.png?v=1' },
  { id: 'lg', name: 'LG', image: '/offer/brands/lg.svg?v=1' },
  { id: 'ao-smith', name: 'AO Smith', image: '/offer/brands/ao-smith.png?v=1' },
  { id: 'v-guard', name: 'V-Guard', image: '/offer/brands/v-guard.png?v=1' },
  { id: 'native', name: 'Native', image: '/offer/brands/native.svg?v=1' },
  { id: 'urban-company', name: 'Urban Company', image: '/offer/brands/urban-company.svg?v=1' },
];

/** Brands we do not service — shown for clarity only. */
export const ADS_OFFER_BRANDS_UNSUPPORTED: AdsOfferBrand[] = [
  { id: 'xiaomi', name: 'Xiaomi', image: '/offer/brands/xiaomi.svg?v=4' },
  { id: 'cuckoo', name: 'Cuckoo', image: '/offer/brands/cuckoo.svg?v=4' },
  { id: 'tata-swach', name: 'Tata Swach', image: '/offer/brands/tata-swach.png?v=4' },
  { id: 'drink-prime', name: 'DrinkPrime', image: '/offer/brands/drink-prime.svg?v=5' },
  { id: 'rento-mojo', name: 'RentoMojo', image: '/offer/brands/rento-mojo.svg?v=5' },
  { id: 'rented-models', name: 'Any rented models' },
];

/** @deprecated use ADS_OFFER_BRANDS_SERVICED */
export const ADS_OFFER_BRANDS = ADS_OFFER_BRANDS_SERVICED;

export const ADS_OFFER_PROCESS: {
  title: string;
  body: string;
  image?: string;
}[] = [
  {
    title: 'Pre-service checks',
    body: 'The technician performs a detailed diagnosis to identify what needs repair or replacement.',
  },
  {
    title: 'Upfront estimate & approval',
    body: 'The technician shares a clear price. Work begins only after you approve the quote.',
  },
  {
    title: 'Expert repair & replacement',
    body: 'Technician completes the work. Required parts are quoted at standard rates before fitting.',
    image: '/offer/process-repair.jpg?v=1',
  },
  {
    title: 'Post-repair quality check',
    body: 'After service, the technician checks the unit so flow, seals and basic performance look right.',
  },
];

export const ADS_OFFER_FAQS: { q: string; a: string }[] = [
  {
    q: 'How do I book water purifier service near me in Bangalore?',
    a: 'Choose a purifier check-up, wall-mounted installation or uninstallation. Add one or more services to your cart, then checkout with your Bengaluru address. Share brand, model and the issue so our technician can prepare.',
  },
  {
    q: 'What does a water purifier check-up cover?',
    a: 'A technician inspects low flow, accessible leaks, unusual noise, warning indicators or a unit that is not operating. Further repairs or replacement parts need an estimate and your approval.',
  },
  {
    q: 'How much does water purifier service cost?',
    a: 'Check-up starts at ₹199. Wall-mounted installation is ₹499. Uninstallation is ₹399. Filters, membranes, extra plumbing or electrical work are quoted separately before any extra work begins.',
  },
  {
    q: 'Are replacement filters and membranes included?',
    a: 'No. Filters, membranes and other parts are not included in the listed visit or installation prices. Review the estimate before approving extra work.',
  },
  {
    q: 'Which water purifier brands do you service?',
    a: 'We service common RO, UV and UF units including Aquaguard, Kent, Pureit, Livpure, Havells, Eureka Forbes, Kinsco, Aqua Fresh, Purosis, Blue Star, LG, AO Smith, V-Guard, Native, Urban Company and similar wall-mounted or under-sink purifiers. We do not currently service Xiaomi, Cuckoo, Tata Swach, DrinkPrime or RentoMojo units. We also do not service or install any rented models. Share your brand and model at booking so we can prepare.',
  },
  {
    q: 'Do you offer same-day service in Bangalore?',
    a: 'Same-day slots are often available depending on area and technician load. Pick your preferred date and morning or afternoon slot at checkout — we will confirm by phone.',
  },
  {
    q: 'What should I keep ready before the technician arrives?',
    a: 'Keep clear access to the purifier, a working power point nearby, and note any recent issues (low flow, leak, taste, TDS, error light). Knowing your brand and model helps the visit go faster.',
  },
  {
    q: 'How long does a typical visit take?',
    a: 'A check-up usually takes about 30–60 minutes. Installation or uninstallation time depends on access, plumbing and the unit. Extra repair or filter change time is explained before work starts.',
  },
  {
    q: 'What if I need both check-up and installation?',
    a: 'Add both services to the same cart and checkout once. We create a booking for each service at your address so the team can plan the visit clearly.',
  },
  {
    q: 'How do I pay for the service?',
    a: 'Pay after the visit as guided by our team — typically UPI or cash. Any parts or extra work are only charged after you approve the estimate.',
  },
  {
    q: 'Can I reschedule or cancel my booking?',
    a: 'Yes. Call 9880693311 and we will help you reschedule or cancel. Please give as much notice as you can so we can free the slot for another customer.',
  },
  {
    q: 'Do you cover all areas in Bangalore?',
    a: 'We cover most Bengaluru service areas through our hubs. Enter your pin location at checkout — if your address is outside our current coverage, we will tell you right away and you can call us for options.',
  },
];

export function formatAdsInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}
