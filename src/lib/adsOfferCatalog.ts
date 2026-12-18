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
  /** Prefills the real /book form */
  serviceType: 'RO' | 'SOFTENER';
  service: string;
};

export type AdsOfferCategory = {
  id: AdsOfferCategoryId;
  label: string;
  sectionTitle: string;
};

export const ADS_OFFER_CATEGORIES: AdsOfferCategory[] = [
  { id: 'repair', label: 'Repair & Check-up', sectionTitle: 'Repair & Check-up' },
  {
    id: 'install',
    label: 'Installation & Uninstallation',
    sectionTitle: 'Installation & Uninstallation',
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
    serviceType: 'RO',
    service: 'Inspection',
  },
  {
    id: 'install-wall',
    categoryId: 'install',
    title: 'Water Purifier Installation (Wall Mounted)',
    priceLabel: 'Fixed price',
    priceInr: 399,
    summary:
      'Set up a compatible wall-mounted purifier at an existing water and power point.',
    details: [
      'Wall-mounted setup at an existing inlet and power point',
      'Leak check and basic user briefing after install',
      'Extra plumbing or wiring quoted separately',
    ],
    serviceType: 'RO',
    service: 'Installation',
  },
  {
    id: 'uninstall',
    categoryId: 'install',
    title: 'Water Purifier Uninstallation',
    priceLabel: 'Fixed price',
    priceInr: 199,
    summary:
      'Disconnect and remove one accessible purifier from its wall mount or cabinet.',
    details: [
      'Safe disconnect and removal of one accessible unit',
      'Caps and seals left secure after removal',
      'Reinstallation at another address is a separate booking',
    ],
    serviceType: 'RO',
    service: 'Un-Installation',
  },
];

export const ADS_OFFER_FAQS: { q: string; a: string }[] = [
  {
    q: 'How do I book water purifier service near me in Bangalore?',
    a: 'Choose a purifier check-up, wall-mounted installation or uninstallation. Review the offer price, then continue to book with your address in Bengaluru. Share brand, model and the issue so our technician can prepare. Availability depends on your exact location and schedule.',
  },
  {
    q: 'What does a water purifier check-up cover?',
    a: 'A technician inspects low flow, accessible leaks, unusual noise, warning indicators or a unit that is not operating. Further repairs or replacement parts need an estimate and your approval. A service visit does not certify drinking-water quality.',
  },
  {
    q: 'How much does water purifier service cost on this offer?',
    a: 'Check-up starts at ₹199. Wall-mounted installation is ₹399. Uninstallation is ₹199. These are listed visit prices for one purifier. Filters, membranes, extra plumbing or electrical work are quoted separately. Standard website prices remain ₹399 / ₹499 outside this offer page.',
  },
  {
    q: 'Are replacement filters and membranes included?',
    a: 'No. Filters, membranes and other parts are not included in the listed visit or installation prices. Review the estimate before approving extra work.',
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
