import fs from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import type { ServerConfig } from './config.js';
import { JsonRaffleStore } from './db/jsonStore.js';

describe('Admin auth, PII isolation & HTML/JSON paid views', () => {
  let tmpDir: string;
  let server: Server;
  let baseUrl: string;
  let reportFile: string;
  let paidJsonFile: string;

  const testConfig = (dir: string): ServerConfig => ({
    port: 0,
    adminUser: 'test_admin',
    adminPassword: 'Test_Strong_Password_99!',
    sessionSecret: 'a'.repeat(64),
    dbFile: path.join(dir, 'raffle-db.json'),
    reportFile: path.join(dir, 'relatorio-pagos.html'),
    paidJsonFile: path.join(dir, 'pagos.json'),
    ticketPrice: 10,
    totalNumbers: 100,
    channelName: 'Bate Papo Nerd',
    isProduction: false,
    isVercel: false,
  });

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rifa-test-'));
    const cfg = testConfig(tmpDir);
    reportFile = cfg.reportFile;
    paidJsonFile = cfg.paidJsonFile;

    const store = new JsonRaffleStore({
      dbFile: cfg.dbFile,
      reportFile: cfg.reportFile,
      paidJsonFile: cfg.paidJsonFile,
      totalNumbers: cfg.totalNumbers,
      ticketPrice: cfg.ticketPrice,
      channelName: cfg.channelName,
    });

    const app = createApp(cfg, store);
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => resolve());
    });
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('blocks unauthenticated/cross-site admin requests and strips PII from public state', async () => {
    // Public reservation creation
    const createRes = await fetch(`${baseUrl}/api/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        numbers: [3, 42],
        participant: {
          firstName: 'Maria',
          lastName: 'Silva',
          contact: '71999991234',
        },
        totalAmount: 20,
        txid: 'BPNTST01',
        pixPayload: '00020101021126580014br.gov.bcb.pix',
      }),
    });
    expect(createRes.status).toBe(201);

    // Public state hides full lastName, contact and txid
    const pubRes = await fetch(`${baseUrl}/api/public/state`);
    const pubText = await pubRes.text();
    expect(pubText).toContain('Maria S.');
    expect(pubText).not.toContain('71999991234');
    expect(pubText).not.toContain('Silva');
    expect(pubText).not.toContain('BPNTST01');

    // Negative controls: unauthenticated access returns 401
    expect((await fetch(`${baseUrl}/api/admin/reservations`)).status).toBe(401);
    expect((await fetch(`${baseUrl}/api/admin/report.html`)).status).toBe(401);
    expect((await fetch(`${baseUrl}/api/admin/export.json`)).status).toBe(401);

    // Negative control: wrong password returns 401
    const badLogin = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'test_admin', password: 'wrong' }),
    });
    expect(badLogin.status).toBe(401);

    // Negative control: cross-site CSRF header returns 403
    const csrfAttempt = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Sec-Fetch-Site': 'cross-site',
      },
      body: JSON.stringify({ username: 'test_admin', password: 'Test_Strong_Password_99!' }),
    });
    expect(csrfAttempt.status).toBe(403);
  });

  it('authenticates admin, confirms paid reservation and syncs HTML + JSON files', async () => {
    const createRes = await fetch(`${baseUrl}/api/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        numbers: [7, 13],
        participant: {
          firstName: 'João',
          lastName: 'Pereira',
          nick: '@JoaoGamer',
          contact: 'joao@nerd.com',
        },
        totalAmount: 20,
        txid: 'BPNPAID77',
        pixPayload: '00020101021126580014br.gov.bcb.pix',
      }),
    });
    const { reservation } = (await createRes.json()) as { reservation: { id: string } };

    // Valid login sets HttpOnly cookie
    const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'test_admin',
        password: 'Test_Strong_Password_99!',
      }),
    });
    expect(loginRes.status).toBe(200);
    const setCookie = loginRes.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('bpn_admin_session=');
    expect(setCookie).toContain('HttpOnly');
    const cookieHeader = setCookie.split(';')[0];

    // Confirm payment
    const patchRes = await fetch(`${baseUrl}/api/admin/reservations/${reservation.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
      },
      body: JSON.stringify({ status: 'paid' }),
    });
    expect(patchRes.status).toBe(200);

    // Check admin list returns full participant PII
    const listRes = await fetch(`${baseUrl}/api/admin/reservations`, {
      headers: { Cookie: cookieHeader },
    });
    expect(listRes.status).toBe(200);
    expect(listRes.headers.get('cache-control')).toBe('no-store');
    const listData = (await listRes.json()) as {
      reservations: Array<{ status: string; participant: { contact: string } }>;
    };
    expect(listData.reservations[0].status).toBe('paid');
    expect(listData.reservations[0].participant.contact).toBe('joao@nerd.com');

    // Check disk files (relatorio-pagos.html & pagos.json) were automatically synced
    const htmlOnDisk = fs.readFileSync(reportFile, 'utf8');
    expect(htmlOnDisk).toContain('Pessoas que Pagaram (1)');
    expect(htmlOnDisk).toContain('João Pereira');
    expect(htmlOnDisk).toContain('@JoaoGamer');
    expect(htmlOnDisk).toContain('joao@nerd.com');
    expect(htmlOnDisk).toContain('07, 13');

    const jsonOnDisk = JSON.parse(fs.readFileSync(paidJsonFile, 'utf8'));
    expect(jsonOnDisk.totalPaidParticipants).toBe(1);
    expect(jsonOnDisk.totalPaidTickets).toBe(2);
    expect(jsonOnDisk.totalPaidAmount).toBe(20);
    expect(jsonOnDisk.participants[0]).toMatchObject({
      nomeCompleto: 'João Pereira',
      nick: '@JoaoGamer',
      contato: 'joao@nerd.com',
      numeros: ['07', '13'],
      valorPago: 20,
      txid: 'BPNPAID77',
    });

    // Check authenticated report endpoint
    const reportRes = await fetch(`${baseUrl}/api/admin/report.html`, {
      headers: { Cookie: cookieHeader },
    });
    expect(reportRes.status).toBe(200);
    expect(await reportRes.text()).toContain('João Pereira');
  });
});
