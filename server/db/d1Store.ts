import crypto from 'node:crypto';
import type {
  CreateReservationInput,
  RaffleStats,
  Reservation,
  ReservationStatus,
  TicketCell,
} from '../../src/types/raffle';
import { formatPublicLabel, formatTicketNumber } from '../../src/utils/formatters.js';
import { AppProblemError } from '../errors.js';
import { renderPaidReportHtml } from '../utils/reportHtml.js';
import { buildPublicCells, computeStats } from './jsonStore.js';
import type { RaffleStore } from './types.js';

export interface D1StoreOptions {
  accountId: string;
  databaseId: string;
  apiToken: string;
  totalNumbers: number;
  ticketPrice: number;
  channelName: string;
  fetchImpl?: typeof fetch;
}

interface D1QueryEnvelope<T> {
  success: boolean;
  errors?: Array<{ code: number; message: string }>;
  result?: Array<{
    success: boolean;
    results?: T[];
  }>;
}

interface D1ReservationRow {
  id: string;
  txid: string;
  numbers_json: string;
  total_amount: number;
  status: ReservationStatus;
  first_name: string;
  last_name: string;
  nick: string | null;
  contact: string;
  public_label: string;
  pix_payload: string;
  created_at: string;
  updated_at: string;
}

const INIT_SCHEMA_SQL = [
  `CREATE TABLE IF NOT EXISTS raffle_reservations (
    id TEXT PRIMARY KEY,
    txid TEXT NOT NULL,
    numbers_json TEXT NOT NULL,
    total_amount REAL NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('reserved', 'paid', 'cancelled')),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    nick TEXT,
    contact TEXT NOT NULL,
    public_label TEXT NOT NULL,
    pix_payload TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_raffle_reservations_status ON raffle_reservations(status, updated_at)`,
  `CREATE TABLE IF NOT EXISTS raffle_occupied_numbers (
    ticket_number INTEGER PRIMARY KEY CHECK (ticket_number >= 0 AND ticket_number < 100),
    reservation_id TEXT NOT NULL
  )`,
];

function rowToReservation(row: D1ReservationRow): Reservation {
  let parsedNumbers: number[] = [];
  try {
    const raw = JSON.parse(row.numbers_json);
    if (Array.isArray(raw)) {
      parsedNumbers = raw.map(Number).filter((n) => Number.isInteger(n));
    }
  } catch {
    parsedNumbers = [];
  }

  return {
    id: row.id,
    txid: row.txid,
    numbers: parsedNumbers,
    totalAmount: Number(row.total_amount),
    status: row.status,
    participant: {
      firstName: row.first_name,
      lastName: row.last_name,
      nick: row.nick ?? undefined,
      contact: row.contact,
    },
    publicLabel: row.public_label,
    pixPayload: row.pix_payload,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class D1RaffleStore implements RaffleStore {
  readonly mode = 'd1' as const;
  private readonly options: D1StoreOptions;
  private readonly fetchFn: typeof fetch;
  private schemaReadyPromise: Promise<void> | null = null;

  constructor(options: D1StoreOptions) {
    this.options = options;
    this.fetchFn = options.fetchImpl ?? fetch;
  }

  private get endpointUrl(): string {
    const acc = encodeURIComponent(this.options.accountId);
    const db = encodeURIComponent(this.options.databaseId);
    return `https://api.cloudflare.com/client/v4/accounts/${acc}/d1/database/${db}/query`;
  }

  private async queryRaw<T = Record<string, unknown>>(
    sql: string,
    params: Array<string | number | null> = []
  ): Promise<T[]> {
    const response = await this.fetchFn(this.endpointUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.options.apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ sql, params }),
    });

    let envelope: D1QueryEnvelope<T>;
    try {
      envelope = (await response.json()) as D1QueryEnvelope<T>;
    } catch {
      throw new Error(`Falha ao comunicar com Cloudflare D1 (HTTP ${response.status}).`);
    }

    if (!response.ok || !envelope.success) {
      const msg = envelope.errors?.[0]?.message || `Erro Cloudflare D1 (HTTP ${response.status})`;
      throw new Error(msg);
    }

    const firstResult = envelope.result?.[0];
    if (firstResult && firstResult.success === false) {
      throw new Error('A consulta SQL no Cloudflare D1 falhou.');
    }

    return firstResult?.results ?? [];
  }

  private ensureSchema(): Promise<void> {
    if (!this.schemaReadyPromise) {
      this.schemaReadyPromise = (async () => {
        for (const stmt of INIT_SCHEMA_SQL) {
          await this.queryRaw(stmt);
        }
      })().catch((err) => {
        this.schemaReadyPromise = null;
        throw err;
      });
    }
    return this.schemaReadyPromise;
  }

  private async query<T = Record<string, unknown>>(
    sql: string,
    params: Array<string | number | null> = []
  ): Promise<T[]> {
    await this.ensureSchema();
    return this.queryRaw<T>(sql, params);
  }

  private async readAllReservations(): Promise<Reservation[]> {
    const rows = await this.query<D1ReservationRow>(
      `SELECT id, txid, numbers_json, total_amount, status, first_name, last_name, nick, contact, public_label, pix_payload, created_at, updated_at
       FROM raffle_reservations
       ORDER BY created_at DESC`
    );
    return rows.map(rowToReservation);
  }

  async getPublicState(): Promise<{ cells: TicketCell[]; stats: RaffleStats }> {
    const reservations = await this.readAllReservations();
    const cells = buildPublicCells(reservations, this.options.totalNumbers);
    const stats = computeStats(cells, this.options.totalNumbers, this.options.ticketPrice);
    return { cells, stats };
  }

  async getAllReservations(): Promise<{
    reservations: Reservation[];
    stats: RaffleStats;
    storageMode: 'd1';
  }> {
    const reservations = await this.readAllReservations();
    const cells = buildPublicCells(reservations, this.options.totalNumbers);
    const stats = computeStats(cells, this.options.totalNumbers, this.options.ticketPrice);
    return { reservations, stats, storageMode: 'd1' };
  }

  private async claimNumbersAtomically(numbers: number[], reservationId: string): Promise<void> {
    const placeholders = numbers.map(() => '(?, ?)').join(', ');
    const params = numbers.flatMap((n) => [n, reservationId]);
    try {
      await this.query(
        `INSERT INTO raffle_occupied_numbers (ticket_number, reservation_id) VALUES ${placeholders}`,
        params
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toUpperCase().includes('UNIQUE') || msg.toUpperCase().includes('CONSTRAINT')) {
        const inPlaceholders = numbers.map(() => '?').join(', ');
        const takenRows = await this.query<{ ticket_number: number }>(
          `SELECT ticket_number FROM raffle_occupied_numbers WHERE ticket_number IN (${inPlaceholders})`,
          numbers
        );
        const conflictNums =
          takenRows.length > 0 ? takenRows.map((r) => Number(r.ticket_number)) : numbers;
        const labels = conflictNums
          .sort((a, b) => a - b)
          .map(formatTicketNumber)
          .join(', ');
        throw new AppProblemError(
          409,
          'Números indisponíveis',
          `Os números ${labels} já foram reservados ou pagos por outra pessoa.`
        );
      }
      throw err;
    }
  }

  async createReservation(input: CreateReservationInput): Promise<Reservation> {
    const uniqueNumbers = Array.from(new Set(input.numbers)).sort((a, b) => a - b);
    if (uniqueNumbers.length === 0) {
      throw new AppProblemError(400, 'Seleção inválida', 'Selecione pelo menos um número.');
    }

    const outOfBounds = uniqueNumbers.filter(
      (n) => !Number.isInteger(n) || n < 0 || n >= this.options.totalNumbers
    );
    if (outOfBounds.length > 0) {
      throw new AppProblemError(400, 'Número inválido', 'Os números devem estar entre 00 e 99.');
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const serverAmount = uniqueNumbers.length * this.options.ticketPrice;
    const participant = {
      firstName: input.participant.firstName.trim(),
      lastName: input.participant.lastName.trim(),
      nick: input.participant.nick?.trim() || undefined,
      contact: input.participant.contact.trim(),
    };
    const publicLabel = formatPublicLabel(participant);

    // 1. Atomic multi-row insert claims all chosen ticket numbers or fails as a single unit
    await this.claimNumbersAtomically(uniqueNumbers, id);

    // 2. Persist reservation row (compensate lock if network/insert fails)
    try {
      await this.query(
        `INSERT INTO raffle_reservations
          (id, txid, numbers_json, total_amount, status, first_name, last_name, nick, contact, public_label, pix_payload, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'reserved', ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          input.txid,
          JSON.stringify(uniqueNumbers),
          serverAmount,
          participant.firstName,
          participant.lastName,
          participant.nick ?? null,
          participant.contact,
          publicLabel,
          input.pixPayload,
          now,
          now,
        ]
      );
    } catch (err) {
      await this.query(`DELETE FROM raffle_occupied_numbers WHERE reservation_id = ?`, [id]).catch(
        () => undefined
      );
      throw err;
    }

    return {
      id,
      txid: input.txid,
      numbers: uniqueNumbers,
      totalAmount: serverAmount,
      status: 'reserved',
      participant,
      publicLabel,
      pixPayload: input.pixPayload,
      createdAt: now,
      updatedAt: now,
    };
  }

  async updateReservationStatus(id: string, status: ReservationStatus): Promise<Reservation> {
    const rows = await this.query<D1ReservationRow>(
      `SELECT id, txid, numbers_json, total_amount, status, first_name, last_name, nick, contact, public_label, pix_payload, created_at, updated_at
       FROM raffle_reservations
       WHERE id = ?`,
      [id]
    );
    if (rows.length === 0) {
      throw new AppProblemError(404, 'Não encontrado', 'Reserva não encontrada.');
    }

    const current = rowToReservation(rows[0]);
    const now = new Date().toISOString();

    if (current.status === 'cancelled' && (status === 'reserved' || status === 'paid')) {
      await this.claimNumbersAtomically(current.numbers, id);
    }

    await this.query(`UPDATE raffle_reservations SET status = ?, updated_at = ? WHERE id = ?`, [
      status,
      now,
      id,
    ]);

    if (status === 'cancelled') {
      await this.query(`DELETE FROM raffle_occupied_numbers WHERE reservation_id = ?`, [id]);
    }

    return {
      ...current,
      status,
      updatedAt: now,
    };
  }

  async getReportHtml(): Promise<string> {
    const reservations = await this.readAllReservations();
    const cells = buildPublicCells(reservations, this.options.totalNumbers);
    const stats = computeStats(cells, this.options.totalNumbers, this.options.ticketPrice);
    return renderPaidReportHtml(reservations, stats, this.options.channelName);
  }
}
