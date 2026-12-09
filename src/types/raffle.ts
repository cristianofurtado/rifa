export type TicketStatus = 'available' | 'reserved' | 'paid';

export type ReservationStatus = 'reserved' | 'paid' | 'cancelled';

export interface Participant {
  firstName: string;
  lastName: string;
  nick?: string;
  contact: string;
}

export interface Reservation {
  id: string;
  txid: string;
  numbers: number[];
  totalAmount: number;
  status: ReservationStatus;
  participant: Participant;
  /** Public identifier shown on the grid (nick or "FirstName L.") */
  publicLabel: string;
  pixPayload: string;
  createdAt: string;
  updatedAt: string;
}

export interface TicketCell {
  number: number;
  /** Zero-padded two-digit string ("00" .. "99") */
  formatted: string;
  status: TicketStatus;
  reservationId?: string;
  publicLabel?: string;
}

export interface PrizeItem {
  place: number;
  title: string;
  partner?: string;
}

export interface SponsorItem {
  name: string;
  url: string;
  logo: string;
  theme: 'dark' | 'light';
  aspect?: 'compact' | 'wide';
  headline: string;
  highlight: string;
  sublabel: string;
  ctaLabel: string;
  domainLabel: string;
}

export interface CreateReservationInput {
  numbers: number[];
  participant: Participant;
  totalAmount: number;
  txid: string;
  pixPayload: string;
}

export interface RaffleStats {
  totalNumbers: number;
  availableCount: number;
  reservedCount: number;
  paidCount: number;
  soldPercentage: number;
  reservedPercentage: number;
  confirmedRevenue: number;
  pendingRevenue: number;
}
