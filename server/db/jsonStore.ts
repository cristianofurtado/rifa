import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  CreateReservationInput,
  RaffleStats,
  Reservation,
  ReservationStatus,
  TicketCell,
} from '../../src/types/raffle';
import {
  exportPaidTicketsToJson,
  formatPublicLabel,
  formatTicketNumber,
} from '../../src/utils/formatters.js';
import { AppProblemError } from '../errors.js';
import { renderPaidReportHtml } from '../utils/reportHtml.js';
import type { RaffleStore } from './types.js';

interface DbSchema {
  reservations: Reservation[];
  updatedAt: string;
}

export interface StoreOptions {
  dbFile: string;
  reportFile: string;
  paidJsonFile: string;
  totalNumbers: number;
  ticketPrice: number;
  channelName: string;
}

export function buildPublicCells(reservations: Reservation[], totalNumbers: number): TicketCell[] {
  const map = new Map<number, Reservation>();

  for (const res of reservations) {
    if (res.status === 'reserved' || res.status === 'paid') {
      for (const num of res.numbers) {
        map.set(num, res);
      }
    }
  }

  return Array.from({ length: totalNumbers }, (_, num) => {
    const active = map.get(num);
    if (!active) {
      return {
        number: num,
        formatted: formatTicketNumber(num),
        status: 'available',
      };
    }

    return {
      number: num,
      formatted: formatTicketNumber(num),
      status: active.status === 'paid' ? 'paid' : 'reserved',
      publicLabel: active.publicLabel,
    };
  });
}

export function computeStats(
  cells: TicketCell[],
  totalNumbers: number,
  ticketPrice: number
): RaffleStats {
  let reservedCount = 0;
  let paidCount = 0;

  for (const cell of cells) {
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

export class JsonRaffleStore implements RaffleStore {
  readonly mode = 'json' as const;
  private readonly options: StoreOptions;
  private lockQueue: Promise<unknown> = Promise.resolve();

  constructor(options: StoreOptions) {
    this.options = options;
    this.ensureInitialized();
  }

  private ensureInitialized(): void {
    const dir = path.dirname(this.options.dbFile);
    fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(this.options.dbFile)) {
      const initial: DbSchema = {
        reservations: [],
        updatedAt: new Date().toISOString(),
      };
      this.atomicWrite(this.options.dbFile, JSON.stringify(initial, null, 2));
      this.syncReports(initial.reservations);
      return;
    }

    if (!fs.existsSync(this.options.reportFile) || !fs.existsSync(this.options.paidJsonFile)) {
      const raw = fs.readFileSync(this.options.dbFile, 'utf8');
      const parsed = JSON.parse(raw) as DbSchema;
      this.syncReports(Array.isArray(parsed.reservations) ? parsed.reservations : []);
    }
  }

  private atomicWrite(filePath: string, content: string): void {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
    fs.writeFileSync(tmpPath, content, { encoding: 'utf8', mode: 0o600 });
    try {
      fs.renameSync(tmpPath, filePath);
    } catch {
      fs.copyFileSync(tmpPath, filePath);
      fs.unlinkSync(tmpPath);
    }
  }

  private readDb(): DbSchema {
    this.ensureInitialized();
    const raw = fs.readFileSync(this.options.dbFile, 'utf8');
    const parsed = JSON.parse(raw) as DbSchema;
    return {
      reservations: Array.isArray(parsed.reservations) ? parsed.reservations : [],
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  }

  private syncReports(reservations: Reservation[]): void {
    const cells = buildPublicCells(reservations, this.options.totalNumbers);
    const stats = computeStats(cells, this.options.totalNumbers, this.options.ticketPrice);
    const html = renderPaidReportHtml(reservations, stats, this.options.channelName);
    const json = exportPaidTicketsToJson(reservations);
    this.atomicWrite(this.options.reportFile, html);
    this.atomicWrite(this.options.paidJsonFile, json);
  }

  private writeDb(reservations: Reservation[]): void {
    const payload: DbSchema = {
      reservations,
      updatedAt: new Date().toISOString(),
    };
    this.atomicWrite(this.options.dbFile, JSON.stringify(payload, null, 2));
    this.syncReports(reservations);
  }

  private withLock<T>(task: () => Promise<T> | T): Promise<T> {
    const next = this.lockQueue.then(() => task());
    this.lockQueue = next.catch(() => undefined);
    return next;
  }

  async getPublicState(): Promise<{ cells: TicketCell[]; stats: RaffleStats }> {
    const { reservations } = this.readDb();
    const cells = buildPublicCells(reservations, this.options.totalNumbers);
    const stats = computeStats(cells, this.options.totalNumbers, this.options.ticketPrice);
    return { cells, stats };
  }

  async getAllReservations(): Promise<{
    reservations: Reservation[];
    stats: RaffleStats;
    storageMode: 'json';
  }> {
    const { reservations } = this.readDb();
    const cells = buildPublicCells(reservations, this.options.totalNumbers);
    const stats = computeStats(cells, this.options.totalNumbers, this.options.ticketPrice);
    return { reservations, stats, storageMode: 'json' };
  }

  async createReservation(input: CreateReservationInput): Promise<Reservation> {
    return this.withLock(() => {
      const { reservations } = this.readDb();
      const occupied = new Set<number>();

      for (const res of reservations) {
        if (res.status === 'reserved' || res.status === 'paid') {
          res.numbers.forEach((n) => occupied.add(n));
        }
      }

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

      const conflicts = uniqueNumbers.filter((n) => occupied.has(n));
      if (conflicts.length > 0) {
        const labels = conflicts.map(formatTicketNumber).join(', ');
        throw new AppProblemError(
          409,
          'Números indisponíveis',
          `Os números ${labels} já foram reservados ou pagos por outra pessoa.`
        );
      }

      const now = new Date().toISOString();
      const serverAmount = uniqueNumbers.length * this.options.ticketPrice;

      const reservation: Reservation = {
        id: crypto.randomUUID(),
        txid: input.txid,
        numbers: uniqueNumbers,
        totalAmount: serverAmount,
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

      const next = [reservation, ...reservations];
      this.writeDb(next);
      return reservation;
    });
  }

  async updateReservationStatus(id: string, status: ReservationStatus): Promise<Reservation> {
    return this.withLock(() => {
      const { reservations } = this.readDb();
      const idx = reservations.findIndex((r) => r.id === id);
      if (idx === -1) {
        throw new AppProblemError(404, 'Não encontrado', 'Reserva não encontrada.');
      }

      const target = reservations[idx];
      if (target.status === 'cancelled' && (status === 'reserved' || status === 'paid')) {
        const occupied = new Set<number>();
        for (const res of reservations) {
          if (res.id !== id && (res.status === 'reserved' || res.status === 'paid')) {
            res.numbers.forEach((n) => occupied.add(n));
          }
        }
        const conflicts = target.numbers.filter((n) => occupied.has(n));
        if (conflicts.length > 0) {
          throw new AppProblemError(
            409,
            'Conflito ao reativar',
            `Números ${conflicts.map(formatTicketNumber).join(', ')} já ocupados.`
          );
        }
      }

      const updated: Reservation = {
        ...target,
        status,
        updatedAt: new Date().toISOString(),
      };

      const next = [...reservations];
      next[idx] = updated;
      this.writeDb(next);
      return updated;
    });
  }

  async getReportHtml(): Promise<string> {
    const { reservations } = this.readDb();
    const cells = buildPublicCells(reservations, this.options.totalNumbers);
    const stats = computeStats(cells, this.options.totalNumbers, this.options.ticketPrice);
    return renderPaidReportHtml(reservations, stats, this.options.channelName);
  }
}
