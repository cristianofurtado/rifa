import type {
  CreateReservationInput,
  RaffleStats,
  Reservation,
  ReservationStatus,
  TicketCell,
} from '../../src/types/raffle';

export interface RaffleStore {
  readonly mode: 'd1' | 'json';
  getPublicState(): Promise<{ cells: TicketCell[]; stats: RaffleStats }>;
  getAllReservations(): Promise<{
    reservations: Reservation[];
    stats: RaffleStats;
    storageMode: 'd1' | 'json';
  }>;
  createReservation(input: CreateReservationInput): Promise<Reservation>;
  updateReservationStatus(id: string, status: ReservationStatus): Promise<Reservation>;
  getReportHtml(): Promise<string>;
}
