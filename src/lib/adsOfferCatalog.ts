/** Google Ads landing catalog only — does not change main-site ₹399/₹499 pricing. */

export const ADS_OFFER_PATH = '/offer';

export type AdsOfferCategoryId = 'repair' | 'install';

export type AdsOfferService = {
  id: string;
  categoryId: AdsOfferCategoryId;
  title: string;
  rating: number;
  reviewCount: number;
  priceInr: number;
  durationMins: number;
  bullets: string[];
  /** Prefills the real /book form */
  serviceType: 'RO' | 'SOFTENER';
  service: string;
  imageTone: 'slate' | 'sky' | 'teal';
};

export type AdsOfferCategory = {
  id: AdsOfferCategoryId;
  label: string;
  sectionTitle: string;
};

export const ADS_OFFER_CATEGORIES: AdsOfferCategory[] = [
  { id: 'repair', label: 'Repair', sectionTitle: 'Repair' },
  {
    id: 'install',
    label: 'Installation/ Uninstallation',
    sectionTitle: 'Installation/ Uninstallation',
  },
];

export const ADS_OFFER_SERVICES: AdsOfferService[] = [
  {
    id: 'checkup',
    categoryId: 'repair',
    title: 'Water Purifier Check-up',
    rating: 4.8,
    reviewCount: 3994,
    priceInr: 199,
    durationMins: 60,
    bullets: [
      'On-site check to assess purifier performance and issues',
      'Covers RO, UV, UF, and other water purifiers',
      'Visit fee only — filters and parts billed separately if needed',
    ],
    serviceType: 'RO',
    service: 'Inspection',
    imageTone: 'slate',
  },
  {
    id: 'repair',
    categoryId: 'repair',
    title: 'RO Water Purifier Repair',
    rating: 4.8,
    reviewCount: 3120,
    priceInr: 199,
    durationMins: 60,
    bullets: [
      'Diagnosis for leaks, low flow, motor, and TDS issues',
      'Same-day slots across Bengaluru',
      'Genuine parts available on approval',
    ],
    serviceType: 'RO',
    service: 'Repair',
    imageTone: 'sky',
  },
  {
    id: 'service',
    categoryId: 'repair',
    title: 'RO General Service',
    rating: 4.9,
    reviewCount: 2850,
    priceInr: 199,
    durationMins: 60,
    bullets: [
      'Cleaning, sanitization, and performance check',
      'All major brands supported',
      'Transparent quote before any parts work',
    ],
    serviceType: 'RO',
    service: 'Service',
    imageTone: 'teal',
  },
  {
    id: 'install-wall',
    categoryId: 'install',
    title: 'Water Purifier Installation (Wall Mounted)',
    rating: 4.9,
    reviewCount: 4095,
    priceInr: 399,
    durationMins: 60,
    bullets: [
      'Safe, secure water purifier setup for wall-mounted units',
      'Plumbing and electrical connections included as quoted',
      'Backed by a 30-day service warranty on labour',
    ],
    serviceType: 'RO',
    service: 'Installation',
    imageTone: 'slate',
  },
  {
    id: 'reinstall',
    categoryId: 'install',
    title: 'Water Purifier Reinstallation',
    rating: 4.8,
    reviewCount: 1680,
    priceInr: 399,
    durationMins: 60,
    bullets: [
      'Relocate and reinstall your existing purifier',
      'Leak check and flow test after setup',
      'Ideal for home shifts and kitchen renovations',
    ],
    serviceType: 'RO',
    service: 'Reinstallation',
    imageTone: 'sky',
  },
  {
    id: 'uninstall',
    categoryId: 'install',
    title: 'Water Purifier Uninstallation',
    rating: 4.7,
    reviewCount: 940,
    priceInr: 199,
    durationMins: 45,
    bullets: [
      'Clean removal of wall-mounted or table-top units',
      'Caps and seals left safe after disconnect',
      'Optional reinstall booking available',
    ],
    serviceType: 'RO',
    service: 'Un-Installation',
    imageTone: 'teal',
  },
];

export function formatAdsInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function buildAdsBookUrl(service: AdsOfferService): string {
  const params = new URLSearchParams({
    serviceType: service.serviceType,
    service: service.service,
    from: 'offer',
  });
  return `/book?${params.toString()}`;
}
