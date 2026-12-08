import type { RaffleStats, Reservation } from '../../src/types/raffle';
import { formatCurrencyBRL, formatTicketNumber } from '../../src/utils/formatters.js';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderPaidReportHtml(
  reservations: Reservation[],
  stats: RaffleStats,
  channelName: string
): string {
  const paidReservations = reservations
    .filter((r) => r.status === 'paid')
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));

  const peopleRowsHtml =
    paidReservations.length === 0
      ? `<tr><td colspan="7" class="empty">Nenhum participante com pagamento confirmado até o momento.</td></tr>`
      : paidReservations
          .map((res) => {
            const fullName = `${res.participant.firstName} ${res.participant.lastName}`.trim();
            const nick = res.participant.nick || '—';
            const numbersFormatted = [...res.numbers]
              .sort((a, b) => a - b)
              .map(formatTicketNumber)
              .join(', ');
            const confirmedAt = new Date(res.updatedAt).toLocaleString('pt-BR');
            return `
          <tr>
            <td><strong>${escapeHtml(fullName)}</strong></td>
            <td>${escapeHtml(nick)}</td>
            <td class="mono">${escapeHtml(res.participant.contact)}</td>
            <td class="num">${escapeHtml(numbersFormatted)}</td>
            <td><strong>${escapeHtml(formatCurrencyBRL(res.totalAmount))}</strong> (${res.numbers.length}x)</td>
            <td class="mono">${escapeHtml(res.txid)}</td>
            <td>${escapeHtml(confirmedAt)}</td>
          </tr>`;
          })
          .join('\n');

  const ticketRows = paidReservations
    .flatMap((res) =>
      [...res.numbers]
        .sort((a, b) => a - b)
        .map((num) => ({
          numero: formatTicketNumber(num),
          numeroInt: num,
          fullName: `${res.participant.firstName} ${res.participant.lastName}`.trim(),
          nick: res.participant.nick || '—',
          contact: res.participant.contact,
          txid: res.txid,
          totalReserva: formatCurrencyBRL(res.totalAmount),
          qtdReserva: res.numbers.length,
          confirmedAt: new Date(res.updatedAt).toLocaleString('pt-BR'),
        }))
    )
    .sort((a, b) => a.numeroInt - b.numeroInt);

  const rowsHtml =
    ticketRows.length === 0
      ? `<tr><td colspan="7" class="empty">Nenhuma cota confirmada como paga até o momento.</td></tr>`
      : ticketRows
          .map(
            (row) => `
          <tr>
            <td class="num">${escapeHtml(row.numero)}</td>
            <td><strong>${escapeHtml(row.fullName)}</strong></td>
            <td>${escapeHtml(row.nick)}</td>
            <td class="mono">${escapeHtml(row.contact)}</td>
            <td class="mono">${escapeHtml(row.txid)}</td>
            <td>${escapeHtml(row.totalReserva)} (${row.qtdReserva}x)</td>
            <td>${escapeHtml(row.confirmedAt)}</td>
          </tr>`
          )
          .join('\n');

  const generatedAt = new Date().toLocaleString('pt-BR');

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Relatório de Pagos — ${escapeHtml(channelName)}</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #121110;
      --card: #1c1917;
      --border: rgba(255,255,255,0.12);
      --amber: #f09010;
      --green: #34d399;
      --text: #faf7f2;
      --muted: #a8a29e;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
    }
    .wrap { max-width: 1100px; margin: 0 auto; }
    header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      border-bottom: 1px solid var(--border);
      padding-bottom: 16px;
      margin-bottom: 20px;
    }
    h1 { margin: 0; font-size: 1.4rem; }
    .sub { margin: 4px 0 0; color: var(--muted); font-size: 0.85rem; }
    .kpis {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 12px;
      margin-bottom: 20px;
    }
    .kpi {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px;
    }
    .kpi label { display: block; font-size: 0.75rem; color: var(--muted); }
    .kpi strong { display: block; margin-top: 4px; font-size: 1.25rem; color: var(--amber); }
    .kpi.green strong { color: var(--green); }
    table {
      width: 100%;
      border-collapse: collapse;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      font-size: 0.875rem;
    }
    th, td {
      padding: 10px 12px;
      text-align: left;
      border-bottom: 1px solid var(--border);
    }
    th {
      background: #26221f;
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
    }
    .num {
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-weight: 700;
      color: var(--amber);
      font-size: 0.95rem;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 0.8rem; }
    .empty { text-align: center; padding: 32px; color: var(--muted); }
    .btn {
      background: var(--amber);
      color: #121110;
      border: none;
      border-radius: 8px;
      padding: 8px 14px;
      font-weight: 700;
      cursor: pointer;
    }
    @media print {
      body { background: #fff; color: #111; padding: 0; }
      .btn { display: none; }
      .kpi, table { background: #fff; border-color: #ccc; }
      th { background: #f3f3f3; color: #333; }
      .num, .kpi strong { color: #111; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <h1>Relatório de Cotas Pagas — ${escapeHtml(channelName)}</h1>
        <p class="sub">Gerado em ${escapeHtml(generatedAt)} • Documento restrito do organizador</p>
      </div>
      <button class="btn" onclick="window.print()">Imprimir / Salvar PDF</button>
    </header>

    <section class="kpis">
      <div class="kpi green">
        <label>Total Arrecadado (Pago)</label>
        <strong>${escapeHtml(formatCurrencyBRL(stats.confirmedRevenue))}</strong>
      </div>
      <div class="kpi">
        <label>Pagadores Confirmados</label>
        <strong>${paidReservations.length} pessoas</strong>
      </div>
      <div class="kpi">
        <label>Cotas Pagas</label>
        <strong>${stats.paidCount} / ${stats.totalNumbers}</strong>
      </div>
      <div class="kpi">
        <label>Aguardando Pagamento</label>
        <strong>${stats.reservedCount} cotas</strong>
      </div>
      <div class="kpi">
        <label>Cotas Disponíveis</label>
        <strong>${stats.availableCount}</strong>
      </div>
    </section>

    <h2 style="font-size: 1.05rem; margin: 24px 0 10px;">Pessoas que Pagaram (${paidReservations.length})</h2>
    <table style="margin-bottom: 28px;">
      <thead>
        <tr>
          <th>Nome Completo</th>
          <th>Nick</th>
          <th>Contato</th>
          <th>Cotas Compradas</th>
          <th>Valor Pago</th>
          <th>TXID</th>
          <th>Confirmado em</th>
        </tr>
      </thead>
      <tbody>
        ${peopleRowsHtml}
      </tbody>
    </table>

    <h2 style="font-size: 1.05rem; margin: 24px 0 10px;">Cotas Pagas — Ordem Numérica para Sorteio (${ticketRows.length})</h2>
    <table>
      <thead>
        <tr>
          <th>Cota</th>
          <th>Nome Completo</th>
          <th>Nick</th>
          <th>Contato</th>
          <th>TXID</th>
          <th>Reserva</th>
          <th>Confirmado em</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>
  </div>
</body>
</html>`;
}
