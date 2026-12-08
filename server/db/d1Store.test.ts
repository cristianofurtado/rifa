import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { D1RaffleStore } from './d1Store.js';

function createMockD1Fetch() {
  const sqlite = new DatabaseSync(':memory:');

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    expect(url).toContain(
      '/client/v4/accounts/acc_123/d1/database/3a2c9475-dd3d-4040-bcfe-5ec3fad1c544/query'
    );
    expect((init?.headers as Record<string, string>)?.Authorization).toBe('Bearer tok_secret');

    const body = JSON.parse(String(init?.body)) as {
      sql: string;
      params?: Array<string | number | null>;
    };

    try {
      const stmt = sqlite.prepare(body.sql);
      const isSelect = /^\s*SELECT/i.test(body.sql);
      const params = body.params ?? [];
      const rows = isSelect ? stmt.all(...params) : (stmt.run(...params), []);

      return new Response(
        JSON.stringify({
          success: true,
          errors: [],
          messages: [],
          result: [{ success: true, results: rows }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      return new Response(
        JSON.stringify({
          success: false,
          errors: [{ code: 7500, message: err instanceof Error ? err.message : String(err) }],
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
  };

  return mockFetch;
}

describe('D1RaffleStore over Cloudflare D1 REST API', () => {
  it('enforces atomic ticket locks, updates soldPercentage on confirm and renders HTML report', async () => {
    const store = new D1RaffleStore({
      accountId: 'acc_123',
      databaseId: '3a2c9475-dd3d-4040-bcfe-5ec3fad1c544',
      apiToken: 'tok_secret',
      totalNumbers: 100,
      ticketPrice: 10,
      channelName: 'Bate Papo Nerd',
      fetchImpl: createMockD1Fetch(),
    });

    const created = await store.createReservation({
      numbers: [5, 88],
      participant: {
        firstName: 'Carla',
        lastName: 'Ramos',
        nick: '@CarlaNerd',
        contact: '71988881111',
      },
      totalAmount: 20,
      txid: 'BPND1001',
      pixPayload: '00020101021126580014br.gov.bcb.pix',
    });
    expect(created.status).toBe('reserved');

    // Overlapping number 88 fails atomically without locking number 10
    await expect(
      store.createReservation({
        numbers: [10, 88],
        participant: {
          firstName: 'Bruno',
          lastName: 'Dias',
          contact: 'bruno@email.com',
        },
        totalAmount: 20,
        txid: 'BPND1002',
        pixPayload: '00020101021126580014br.gov.bcb.pix',
      })
    ).rejects.toThrow(/88/);

    // Confirm number 10 remained free after the failed batch
    const second = await store.createReservation({
      numbers: [10],
      participant: {
        firstName: 'Bruno',
        lastName: 'Dias',
        contact: 'bruno@email.com',
      },
      totalAmount: 10,
      txid: 'BPND1003',
      pixPayload: '00020101021126580014br.gov.bcb.pix',
    });
    expect(second.numbers).toEqual([10]);

    // Admin confirms Carla's Pix -> soldPercentage becomes 2%
    await store.updateReservationStatus(created.id, 'paid');
    const pub = await store.getPublicState();
    expect(pub.stats.paidCount).toBe(2);
    expect(pub.stats.soldPercentage).toBe(2);
    expect(pub.stats.reservedCount).toBe(1);

    const html = await store.getReportHtml();
    expect(html).toContain('Carla Ramos');
    expect(html).toContain('71988881111');
    expect(html).toContain('05, 88');

    // Cancel Bruno -> number 10 is released
    await store.updateReservationStatus(second.id, 'cancelled');
    const afterCancel = await store.getPublicState();
    expect(afterCancel.cells[10].status).toBe('available');
  });
});
