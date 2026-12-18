/** Shared public starting prices for Eleven RO marketing + /book (parts extra). */

export const PUBLIC_SERVICE_VISIT_START_INR = 199;
export const PUBLIC_INSTALL_START_INR = 499;
export const PUBLIC_SOFTENER_START_INR = 499;
export const PUBLIC_FILTER_START_INR = 1799;

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatStartsFrom(amount: number): string {
  return `Starts from ${formatInr(amount)}`;
}

export type BookServiceCardId =
  | 'ro_service'
  | 'ro_install'
  | 'ro_repair'
  | 'softener'
  | 'amc'
  | 'filter';

export type BookServiceCard = {
  id: BookServiceCardId;
  title: string;
  blurb: string;
  startsFromInr: number;
  serviceType: 'RO' | 'SOFTENER';
  service: string;
};

/** Urban Company–style picker cards on /book. */
export const BOOK_SERVICE_CARDS: BookServiceCard[] = [
  {
    id: 'ro_service',
    title: 'RO Service',
    blurb: 'Tune-up, cleaning & checkup',
    startsFromInr: PUBLIC_SERVICE_VISIT_START_INR,
    serviceType: 'RO',
    service: 'Service',
  },
  {
    id: 'ro_install',
    title: 'RO Installation',
    blurb: 'New setup or reinstall',
    startsFromInr: PUBLIC_INSTALL_START_INR,
    serviceType: 'RO',
    service: 'Installation',
  },
  {
    id: 'ro_repair',
    title: 'RO Repair',
    blurb: 'Leak, motor, no water & more',
    startsFromInr: PUBLIC_SERVICE_VISIT_START_INR,
    serviceType: 'RO',
    service: 'Repair',
  },
  {
    id: 'softener',
    title: 'Water Softener',
    blurb: 'Install, resin & salt service',
    startsFromInr: PUBLIC_SOFTENER_START_INR,
    serviceType: 'SOFTENER',
    service: 'General Service',
  },
  {
    id: 'amc',
    title: 'AMC Service',
    blurb: 'Contract visit & maintenance',
    startsFromInr: PUBLIC_SERVICE_VISIT_START_INR,
    serviceType: 'RO',
    service: 'AMC Service',
  },
  {
    id: 'filter',
    title: 'Filter Change',
    blurb: 'Genuine filters & membrane',
    startsFromInr: PUBLIC_FILTER_START_INR,
    serviceType: 'RO',
    service: 'Full Filter Change',
  },
];

export function findBookServiceCard(
  serviceType: string,
  service: string
): BookServiceCard | undefined {
  return BOOK_SERVICE_CARDS.find(
    (card) => card.serviceType === serviceType && card.service === service
  );
}

/** Marketing line used on landing / services. */
export const PUBLIC_PRICE_LINES = {
  installAndService: `Installation: ${formatInr(PUBLIC_INSTALL_START_INR)} | Service: ${formatInr(PUBLIC_SERVICE_VISIT_START_INR)}`,
  serviceFrom: `Service from ${formatInr(PUBLIC_SERVICE_VISIT_START_INR)}`,
  softenerFrom: formatStartsFrom(PUBLIC_SOFTENER_START_INR),
  amcVisitFrom: `From ${formatInr(PUBLIC_SERVICE_VISIT_START_INR)} per visit · AMC packages on quote`,
  filterFrom: formatStartsFrom(PUBLIC_FILTER_START_INR),
  repairVisit: `Service visit: ${formatInr(PUBLIC_SERVICE_VISIT_START_INR)}`,
  partsExtra: 'Visit/diagnosis fee only; filters and parts are charged separately.',
} as const;
