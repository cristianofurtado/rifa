import type { Participant, Reservation } from '../types/raffle';

export function formatTicketNumber(num: number): string {
  return String(num).padStart(2, '0');
}

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

/**
 * Formats the public identifier displayed on the raffle grid:
 * - If `nick` is provided, uses it directly (trimmed).
 * - Otherwise, displays only FirstName + LastName initial (e.g. "Maria S.") for privacy.
 */
export function formatPublicLabel(participant: Pick<Participant, 'firstName' | 'lastName' | 'nick'>): string {
  const trimmedNick = participant.nick?.trim();
  if (trimmedNick) {
    return trimmedNick;
  }
  const first = participant.firstName.trim().split(/\s+/)[0] || 'Participante';
  const lastInitial = participant.lastName.trim().charAt(0).toUpperCase();
  return lastInitial ? `${first} ${lastInitial}.` : first;
}

export function buildReceiptMessage(reservation: Reservation, channelName: string): string {
  const numbersList = reservation.numbers
    .slice()
    .sort((a, b) => a - b)
    .map(formatTicketNumber)
    .join(', ');

  const fullName = `${reservation.participant.firstName} ${reservation.participant.lastName}`.trim();
  const nickPart = reservation.participant.nick?.trim()
    ? ` (Nick: ${reservation.participant.nick.trim()})`
    : '';

  return [
    `Olá! Segue o comprovante da minha cota na Rifa Beneficente *${channelName}*:`,
    `• Participante: ${fullName}${nickPart}`,
    `• Números reservados: ${numbersList}`,
    `• Valor total: ${formatCurrencyBRL(reservation.totalAmount)}`,
    `• Código da reserva (TXID): ${reservation.txid}`,
  ].join('\n');
}

export function buildWhatsAppReceiptUrl(
  whatsappNumber: string,
  reservation: Reservation,
  channelName: string
): string {
  const digits = whatsappNumber.replace(/\D/g, '');
  const message = encodeURIComponent(buildReceiptMessage(reservation, channelName));
  return `https://wa.me/${digits}?text=${message}`;
}

export function exportPaidTicketsToCsv(reservations: Reservation[]): string {
  const paidReservations = reservations.filter((r) => r.status === 'paid');
  const header = [
    'Numero',
    'Exibicao_Publica',
    'Nome_Completo',
    'Nick',
    'Contato',
    'TXID',
    'Valor_Total_Reserva',
    'Data_Confirmacao',
  ].join(',');

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows: string[] = [];
  for (const res of paidReservations) {
    const fullName = `${res.participant.firstName} ${res.participant.lastName}`.trim();
    const sorted = [...res.numbers].sort((a, b) => a - b);
    for (const num of sorted) {
      rows.push(
        [
          escapeCsv(formatTicketNumber(num)),
          escapeCsv(res.publicLabel),
          escapeCsv(fullName),
          escapeCsv(res.participant.nick ?? ''),
          escapeCsv(res.participant.contact),
          escapeCsv(res.txid),
          escapeCsv(res.totalAmount.toFixed(2)),
          escapeCsv(res.updatedAt),
        ].join(',')
      );
    }
  }

  return [header, ...rows].join('\n');
}

export function exportPaidTicketsToJson(reservations: Reservation[]): string {
  const paidReservations = reservations
    .filter((r) => r.status === 'paid')
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));

  const participants = paidReservations.map((res) => ({
    id: res.id,
    nomeCompleto: `${res.participant.firstName} ${res.participant.lastName}`.trim(),
    nick: res.participant.nick || null,
    contato: res.participant.contact,
    numeros: [...res.numbers].sort((a, b) => a - b).map(formatTicketNumber),
    quantidadeCotas: res.numbers.length,
    valorPago: res.totalAmount,
    txid: res.txid,
    confirmadoEm: res.updatedAt,
  }));

  const paidEntries = paidReservations
    .flatMap((res) =>
      [...res.numbers]
        .sort((a, b) => a - b)
        .map((num) => ({
          numero: formatTicketNumber(num),
          numeroInt: num,
          exibicaoPublica: res.publicLabel,
          nomeCompleto: `${res.participant.firstName} ${res.participant.lastName}`.trim(),
          nick: res.participant.nick || null,
          contato: res.participant.contact,
          txid: res.txid,
          confirmadoEm: res.updatedAt,
        }))
    )
    .sort((a, b) => a.numeroInt - b.numeroInt);

  const totalPaidAmount = paidReservations.reduce((sum, r) => sum + r.totalAmount, 0);

  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      totalPaidParticipants: participants.length,
      totalPaidTickets: paidEntries.length,
      totalPaidAmount,
      participants,
      tickets: paidEntries,
    },
    null,
    2
  );
}
