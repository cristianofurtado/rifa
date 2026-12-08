import { describe, expect, it } from 'vitest';
import { computeCrc16, generateStaticPixPayload, normalizePixText } from './pix';
import {
  buildWhatsAppReceiptUrl,
  exportPaidTicketsToCsv,
  exportPaidTicketsToJson,
  formatPublicLabel,
} from './formatters';
import type { Reservation } from '../types/raffle';

describe('Pix EMV / BR Code generator', () => {
  it('computes standard CRC-16/CCITT-FALSE checksum', () => {
    expect(computeCrc16('123456789')).toBe('29B1');
  });

  it('generates a valid static Pix EMV payload with exact amount, txid and matching CRC16', () => {
    const payload = generateStaticPixPayload({
      pixKey: 'c5e115ec-0ef4-4e46-8853-c261bc43d81d',
      merchantName: 'CRISTIANO F DOS SANTOS',
      merchantCity: 'LAURO DE FREI',
      amount: 30,
      txid: 'BPN12345',
    });

    expect(payload.startsWith('000201010211')).toBe(true);
    expect(payload).toContain('0014br.gov.bcb.pix');
    expect(payload).toContain('0136c5e115ec-0ef4-4e46-8853-c261bc43d81d');
    expect(payload).toContain('520400005303986');
    expect(payload).toContain('540530.00');
    expect(payload).toContain('5802BR');
    expect(payload).toContain('5922CRISTIANO F DOS SANTOS');
    expect(payload).toContain('6013LAURO DE FREI');
    expect(payload).toContain('62120508BPN12345');

    const body = payload.slice(0, -4);
    const crc = payload.slice(-4);
    expect(body.endsWith('6304')).toBe(true);
    expect(computeCrc16(body)).toBe(crc);
  });

  it('supports optional amount omission with *** txid matching bank static BR Code format', () => {
    const payload = generateStaticPixPayload({
      pixKey: 'c5e115ec-0ef4-4e46-8853-c261bc43d81d',
      merchantName: 'CRISTIANO F DOS SANTOS',
      merchantCity: 'LAURO DE FREI',
      txid: '***',
    });

    expect(payload.startsWith('00020101021126580014br.gov.bcb.pix0136c5e115ec-0ef4-4e46-8853-c261bc43d81d')).toBe(true);
    expect(payload).toContain('5204000053039865802BR5922CRISTIANO F DOS SANTOS6013LAURO DE FREI62070503***6304');
    expect(computeCrc16(payload.slice(0, -4))).toBe(payload.slice(-4));
  });

  it('normalizes accented merchant names and enforces max length', () => {
    expect(normalizePixText('Ação Entre Amigos Bate Papo Nerd', 25)).toBe(
      'Acao Entre Amigos Bate Pa'
    );
  });

  it('rejects empty key or non-positive amount', () => {
    expect(() =>
      generateStaticPixPayload({
        pixKey: '   ',
        merchantName: 'Bate Papo Nerd',
        merchantCity: 'Sao Paulo',
        amount: 10,
        txid: 'BPN1',
      })
    ).toThrow();

    expect(() =>
      generateStaticPixPayload({
        pixKey: '12345678901',
        merchantName: 'Bate Papo Nerd',
        merchantCity: 'Sao Paulo',
        amount: 0,
        txid: 'BPN1',
      })
    ).toThrow();
  });
});

describe('Privacy & Export Formatters', () => {
  it('uses nick when provided and falls back to FirstName + LastInitial', () => {
    expect(
      formatPublicLabel({ firstName: 'João', lastName: 'Silva', nick: '@NerdBR' })
    ).toBe('@NerdBR');

    expect(
      formatPublicLabel({ firstName: 'Maria Clara', lastName: 'Oliveira', nick: '   ' })
    ).toBe('Maria O.');
  });

  it('builds WhatsApp receipt link and exports only paid tickets in CSV/JSON', () => {
    const reservations: Reservation[] = [
      {
        id: '1',
        txid: 'BPNPAID',
        numbers: [7, 2],
        totalAmount: 20,
        status: 'paid',
        participant: {
          firstName: 'Ana',
          lastName: 'Souza',
          nick: 'AnaNerd',
          contact: '11988887777',
        },
        publicLabel: 'AnaNerd',
        pixPayload: '000201...',
        createdAt: '2026-12-07T18:00:00.000Z',
        updatedAt: '2026-12-07T18:05:00.000Z',
      },
      {
        id: '2',
        txid: 'BPNRES',
        numbers: [15],
        totalAmount: 10,
        status: 'reserved',
        participant: {
          firstName: 'Carlos',
          lastName: 'Lima',
          contact: 'carlos@example.com',
        },
        publicLabel: 'Carlos L.',
        pixPayload: '000201...',
        createdAt: '2026-12-07T18:10:00.000Z',
        updatedAt: '2026-12-07T18:10:00.000Z',
      },
    ];

    const waUrl = buildWhatsAppReceiptUrl('+55 (11) 99999-8888', reservations[0], 'Bate Papo Nerd');
    expect(waUrl.startsWith('https://wa.me/5511999998888?text=')).toBe(true);
    expect(decodeURIComponent(waUrl)).toContain('02, 07');
    expect(decodeURIComponent(waUrl)).toContain('BPNPAID');

    const csv = exportPaidTicketsToCsv(reservations);
    expect(csv).toContain('"02"');
    expect(csv).toContain('"07"');
    expect(csv).not.toContain('"15"');

    const parsedJson = JSON.parse(exportPaidTicketsToJson(reservations));
    expect(parsedJson.totalPaidTickets).toBe(2);
    expect(parsedJson.tickets.map((t: { numero: string }) => t.numero)).toEqual(['02', '07']);
  });
});
