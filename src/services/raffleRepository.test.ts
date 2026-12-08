import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildTicketGrid,
  computeRaffleStats,
  LocalStorageRaffleRepository,
} from './raffleRepository';

function installMemoryStorage() {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
  };

  Object.defineProperty(globalThis, 'window', {
    value: {
      localStorage: mockLocalStorage,
      addEventListener: () => {},
      removeEventListener: () => {},
    },
    configurable: true,
  });
}

describe('LocalStorageRaffleRepository', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('creates reservations, prevents duplicate conflicts, and releases numbers on cancel', async () => {
    const repo = new LocalStorageRaffleRepository('test_rifa_key');

    const first = await repo.createReservation({
      numbers: [0, 99],
      participant: {
        firstName: 'Lucas',
        lastName: 'Mendes',
        contact: '@lucas_m',
      },
      totalAmount: 20,
      txid: 'BPN001',
      pixPayload: 'payload1',
    });

    expect(first.status).toBe('reserved');
    expect(first.publicLabel).toBe('Lucas M.');

    // Attempt to reserve overlapping number 99
    await expect(
      repo.createReservation({
        numbers: [50, 99],
        participant: {
          firstName: 'Pedro',
          lastName: 'Alves',
          nick: 'PedroGG',
          contact: '11999990000',
        },
        totalAmount: 20,
        txid: 'BPN002',
        pixPayload: 'payload2',
      })
    ).rejects.toThrow(/99/);

    // Confirm first as paid
    await repo.updateReservationStatus(first.id, 'paid');
    let all = await repo.getReservations();
    let stats = computeRaffleStats(all, 100, 10);
    expect(stats.paidCount).toBe(2);
    expect(stats.soldPercentage).toBe(2);
    expect(stats.confirmedRevenue).toBe(20);

    // Cancel reservation -> numbers become available again
    await repo.updateReservationStatus(first.id, 'cancelled');
    all = await repo.getReservations();
    const grid = buildTicketGrid(all, 100);
    expect(grid[0].status).toBe('available');
    expect(grid[99].status).toBe('available');

    // Now overlapping number 99 can be reserved again
    const retry = await repo.createReservation({
      numbers: [99],
      participant: {
        firstName: 'Pedro',
        lastName: 'Alves',
        nick: 'PedroGG',
        contact: '11999990000',
      },
      totalAmount: 10,
      txid: 'BPN003',
      pixPayload: 'payload3',
    });
    expect(retry.publicLabel).toBe('PedroGG');
  });
});
