import { RAFFLE_CONFIG } from '../config/raffleConfig';
import type {
  CreateReservationInput,
  RaffleStats,
  Reservation,
  ReservationStatus,
  TicketCell,
} from '../types/raffle';
import { formatPublicLabel, formatTicketNumber } from '../utils/formatters';

export interface RaffleRepository {
  getReservations(): Promise<Reservation[]>;
  createReservation(input: CreateReservationInput): Promise<Reservation>;
  updateReservationStatus(id: string, status: ReservationStatus): Promise<Reservation>;
  subscribe(onChange: (reservations: Reservation[]) => void): () => void;
}

const CHANNEL_NAME = 'bpn_rifa_sync_channel';

/**
 * LocalStorage implementation with multi-tab synchronization (storage event + BroadcastChannel).
 * Serves as the initial standalone persistence layer before plugging in Supabase or Firebase.
 */
export class LocalStorageRaffleRepository implements RaffleRepository {
  private readonly storageKey: string;
  private readonly listeners = new Set<(reservations: Reservation[]) => void>();
  private channel: BroadcastChannel | null = null;

  constructor(storageKey: string = RAFFLE_CONFIG.storage.localStorageKey) {
    this.storageKey = storageKey;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = () => {
        this.notifyListeners();
      };
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.handleStorageEvent);
    }
  }

  private handleStorageEvent = (event: StorageEvent) => {
    if (event.key === this.storageKey) {
      this.notifyListeners();
    }
  };

  private readAll(): Reservation[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as Reservation[]) : [];
    } catch {
      return [];
    }
  }

  private writeAll(reservations: Reservation[]): void {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(this.storageKey, JSON.stringify(reservations));
    this.notifyListeners(reservations);
    this.channel?.postMessage({ updatedAt: Date.now() });
  }

  private notifyListeners(snapshot?: Reservation[]): void {
    const data = snapshot ?? this.readAll();
    for (const listener of this.listeners) {
      listener(data);
    }
  }

  async getReservations(): Promise<Reservation[]> {
    return this.readAll();
  }

  async createReservation(input: CreateReservationInput): Promise<Reservation> {
    const existing = this.readAll();
    const occupied = new Set<number>();

    for (const res of existing) {
      if (res.status === 'reserved' || res.status === 'paid') {
        for (const num of res.numbers) {
          occupied.add(num);
        }
      }
    }

    const uniqueNumbers = Array.from(new Set(input.numbers)).sort((a, b) => a - b);
    if (uniqueNumbers.length === 0) {
      throw new Error('Selecione pelo menos um número disponível.');
    }

    const conflicts = uniqueNumbers.filter((n) => occupied.has(n));
    if (conflicts.length > 0) {
      const labels = conflicts.map(formatTicketNumber).join(', ');
      throw new Error(
        `Os números ${labels} já foram reservados ou pagos por outra pessoa. Atualize sua seleção.`
      );
    }

    const now = new Date().toISOString();
    const newReservation: Reservation = {
      id:
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `res_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      txid: input.txid,
      numbers: uniqueNumbers,
      totalAmount: input.totalAmount,
      status: 'reserved',
      participant: {
        firstName: input.participant.firstName.trim(),
        lastName: input.participant.lastName.trim(),
        nick: input.participant.nick?.trim() || undefined,
        contact: input.participant.contact.trim(),
      },
      publicLabel: formatPublicLabel(input.participant),
      pixPayload: input.pixPayload,
      createdAt: now,
      updatedAt: now,
    };

    const next = [newReservation, ...existing];
    this.writeAll(next);
    return newReservation;
  }

  async updateReservationStatus(id: string, status: ReservationStatus): Promise<Reservation> {
    const existing = this.readAll();
    const targetIndex = existing.findIndex((r) => r.id === id);
    if (targetIndex === -1) {
      throw new Error('Reserva não encontrada.');
    }

    // If re-activating a cancelled reservation, ensure numbers are still free
    const target = existing[targetIndex];
    if (target.status === 'cancelled' && (status === 'reserved' || status === 'paid')) {
      const occupied = new Set<number>();
      for (const res of existing) {
        if (res.id !== id && (res.status === 'reserved' || res.status === 'paid')) {
          res.numbers.forEach((n) => occupied.add(n));
        }
      }
      const conflicts = target.numbers.filter((n) => occupied.has(n));
      if (conflicts.length > 0) {
        throw new Error(
          `Não foi possível reativar: números ${conflicts.map(formatTicketNumber).join(', ')} já ocupados.`
        );
      }
    }

    const updated: Reservation = {
      ...target,
      status,
      updatedAt: new Date().toISOString(),
    };

    const next = [...existing];
    next[targetIndex] = updated;
    this.writeAll(next);
    return updated;
  }

  subscribe(onChange: (reservations: Reservation[]) => void): () => void {
    this.listeners.add(onChange);
    return () => {
      this.listeners.delete(onChange);
    };
  }
}

/**
 * Factory for the active RaffleRepository.
 * To connect Supabase or Firebase Realtime/Firestore in production:
 * implement `RaffleRepository` (getReservations, createReservation, updateReservationStatus, subscribe)
 * and return it here when `RAFFLE_CONFIG.storage.provider !== 'localStorage'`.
 */
export function createRaffleRepository(): RaffleRepository {
  return new LocalStorageRaffleRepository(RAFFLE_CONFIG.storage.localStorageKey);
}

/**
 * Builds the 00..99 grid state from active reservations.
 */
export function buildTicketGrid(
  reservations: Reservation[],
  totalNumbers = RAFFLE_CONFIG.raffle.totalNumbers
): TicketCell[] {
  const map = new Map<number, Reservation>();

  for (const res of reservations) {
    if (res.status === 'reserved' || res.status === 'paid') {
      for (const num of res.numbers) {
        map.set(num, res);
      }
    }
  }

  return Array.from({ length: totalNumbers }, (_, num) => {
    const activeRes = map.get(num);
    if (!activeRes) {
      return {
        number: num,
        formatted: formatTicketNumber(num),
        status: 'available',
      };
    }

    return {
      number: num,
      formatted: formatTicketNumber(num),
      status: activeRes.status === 'paid' ? 'paid' : 'reserved',
      reservationId: activeRes.id,
      publicLabel: activeRes.publicLabel,
    };
  });
}

export function computeRaffleStats(
  reservations: Reservation[],
  totalNumbers = RAFFLE_CONFIG.raffle.totalNumbers,
  ticketPrice = RAFFLE_CONFIG.raffle.ticketPrice
): RaffleStats {
  let reservedCount = 0;
  let paidCount = 0;

  const grid = buildTicketGrid(reservations, totalNumbers);
  for (const cell of grid) {
    if (cell.status === 'reserved') reservedCount++;
    if (cell.status === 'paid') paidCount++;
  }

  const availableCount = totalNumbers - reservedCount - paidCount;
  return {
    totalNumbers,
    availableCount,
    reservedCount,
    paidCount,
    soldPercentage: Math.round((paidCount / totalNumbers) * 100),
    reservedPercentage: Math.round(((paidCount + reservedCount) / totalNumbers) * 100),
    confirmedRevenue: paidCount * ticketPrice,
    pendingRevenue: reservedCount * ticketPrice,
  };
}
