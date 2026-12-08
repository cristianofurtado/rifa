import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Lock,
  LogOut,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { RAFFLE_CONFIG } from '../config/raffleConfig';
import type { RaffleStats, Reservation, ReservationStatus } from '../types/raffle';
import {
  exportPaidTicketsToCsv,
  exportPaidTicketsToJson,
  formatCurrencyBRL,
  formatTicketNumber,
} from '../utils/formatters';

interface AdminModalProps {
  isOpen: boolean;
  reservations: Reservation[];
  stats: RaffleStats;
  onClose: () => void;
  onUpdateStatus: (id: string, status: ReservationStatus) => Promise<void>;
}

const ADMIN_SESSION_KEY = 'bpn_rifa_admin_unlocked';

export function AdminModal({
  isOpen,
  reservations,
  stats,
  onClose,
  onUpdateStatus,
}: AdminModalProps) {
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | ReservationStatus>('all');
  const [search, setSearch] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === RAFFLE_CONFIG.admin.pin) {
      setUnlocked(true);
      setPinError(null);
      setPinInput('');
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    } else {
      setPinError('Senha/PIN incorreto.');
    }
  };

  const handleLock = () => {
    setUnlocked(false);
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
  };

  const handleStatusChange = async (id: string, status: ReservationStatus) => {
    setActionError(null);
    setBusyId(id);
    try {
      await onUpdateStatus(id, status);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao atualizar reserva.');
    } finally {
      setBusyId(null);
    }
  };

  const triggerDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const csv = exportPaidTicketsToCsv(reservations);
    triggerDownload(csv, 'rifa-pagos-bate-papo-nerd.csv', 'text/csv;charset=utf-8;');
  };

  const handleExportJson = () => {
    const json = exportPaidTicketsToJson(reservations);
    triggerDownload(json, 'rifa-pagos-bate-papo-nerd.json', 'application/json;charset=utf-8;');
  };

  const query = search.trim().toLowerCase();
  const filteredReservations = reservations.filter((res) => {
    if (statusFilter !== 'all' && res.status !== statusFilter) return false;
    if (!query) return true;
    const fullName = `${res.participant.firstName} ${res.participant.lastName}`.toLowerCase();
    const nick = (res.participant.nick ?? '').toLowerCase();
    const contact = res.participant.contact.toLowerCase();
    const txid = res.txid.toLowerCase();
    const nums = res.numbers.map(formatTicketNumber).join(' ');
    return (
      fullName.includes(query) ||
      nick.includes(query) ||
      contact.includes(query) ||
      txid.includes(query) ||
      nums.includes(query)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-t-2xl border border-white/15 bg-[#1C1917] p-5 shadow-2xl sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F09010]/15 text-[#F09010]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 id="admin-modal-title" className="font-display text-lg font-bold text-[#FAF7F2]">
                Painel Administrativo
              </h2>
              <p className="text-xs text-[#A8A29E]">
                Conferência de comprovantes, baixa de Pix e exportação para o sorteio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {unlocked && (
              <button
                type="button"
                onClick={handleLock}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-[#A8A29E] hover:text-[#FAF7F2]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Bloquear</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar painel administrativo"
              className="rounded-lg p-1.5 text-[#A8A29E] transition hover:bg-white/10 hover:text-[#FAF7F2]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {!unlocked ? (
          <form onSubmit={handleUnlock} className="mx-auto my-8 max-w-xs space-y-4">
            <div>
              <label htmlFor="admin-pin" className="block text-xs font-medium text-[#E7E5E4]">
                Digite a senha / PIN do organizador
              </label>
              <input
                id="admin-pin"
                type="password"
                autoFocus
                required
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="••••"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#26221F] px-3.5 py-2.5 font-mono text-sm text-[#FAF7F2] focus:border-[#F09010] focus:outline-none"
              />
            </div>

            {pinError && <p className="text-xs text-[#FCA5A5]">{pinError}</p>}

            <button
              type="submit"
              className="w-full rounded-xl bg-[#F09010] px-4 py-2.5 text-sm font-bold text-[#121110] transition hover:brightness-110"
            >
              Entrar no Painel
            </button>

            <p className="text-center text-[11px] text-[#78716C]">
              Configurável em <code className="text-[#A8A29E]">src/config/raffleConfig.ts</code>
            </p>
          </form>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Summary Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-white/10 bg-[#121110] p-3">
                <p className="text-[11px] text-[#A8A29E]">Arrecadado (Pago)</p>
                <p className="mt-0.5 font-display text-lg font-bold text-[#34D399]">
                  {formatCurrencyBRL(stats.confirmedRevenue)}
                </p>
                <p className="text-[11px] text-[#A8A29E]">{stats.paidCount} cotas</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#121110] p-3">
                <p className="text-[11px] text-[#A8A29E]">Aguardando Pix</p>
                <p className="mt-0.5 font-display text-lg font-bold text-[#FCD34D]">
                  {formatCurrencyBRL(stats.pendingRevenue)}
                </p>
                <p className="text-[11px] text-[#A8A29E]">{stats.reservedCount} cotas</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#121110] p-3">
                <p className="text-[11px] text-[#A8A29E]">Disponíveis</p>
                <p className="mt-0.5 font-display text-lg font-bold text-[#FAF7F2]">
                  {stats.availableCount}
                </p>
                <p className="text-[11px] text-[#A8A29E]">de {stats.totalNumbers}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#121110] p-3">
                <p className="text-[11px] text-[#A8A29E]">Exportar Pagos</p>
                <div className="mt-1.5 flex gap-1.5">
                  <button
                    type="button"
                    disabled={stats.paidCount === 0}
                    onClick={handleExportCsv}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#26221F] px-2 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#F09010] hover:text-[#121110] disabled:opacity-40"
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV
                  </button>
                  <button
                    type="button"
                    disabled={stats.paidCount === 0}
                    onClick={handleExportJson}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#26221F] px-2 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#F09010] hover:text-[#121110] disabled:opacity-40"
                  >
                    <Download className="h-3.5 w-3.5" />
                    JSON
                  </button>
                </div>
              </div>
            </div>

            {/* Filter & Search */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: 'all', label: 'Todas' },
                    { key: 'reserved', label: 'Reservado' },
                    { key: 'paid', label: 'Pago' },
                    { key: 'cancelled', label: 'Cancelada' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      statusFilter === tab.key
                        ? 'bg-[#F09010] text-[#121110] font-bold'
                        : 'bg-[#26221F] text-[#A8A29E] hover:text-[#FAF7F2]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar nome, nick, contato, nº..."
                  className="w-full rounded-xl border border-white/15 bg-[#26221F] py-2 pl-8 pr-3 text-xs text-[#FAF7F2] placeholder-[#78716C] focus:border-[#F09010] focus:outline-none"
                />
              </div>
            </div>

            {actionError && (
              <div className="rounded-xl border border-[#E03E1A]/50 bg-[#E03E1A]/15 p-3 text-xs text-[#FCA5A5]">
                {actionError}
              </div>
            )}

            {/* Reservations List */}
            {filteredReservations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 py-10 text-center text-xs text-[#A8A29E]">
                Nenhuma reserva encontrada com os filtros atuais.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredReservations.map((res) => {
                  const fullName = `${res.participant.firstName} ${res.participant.lastName}`.trim();
                  const isBusy = busyId === res.id;

                  return (
                    <div
                      key={res.id}
                      className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#121110] p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-[#FAF7F2]">{fullName}</span>
                          {res.participant.nick && (
                            <span className="rounded bg-[#26221F] px-2 py-0.5 text-xs text-[#F09010]">
                              {res.participant.nick}
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              res.status === 'paid'
                                ? 'bg-[#065F46]/60 text-[#34D399]'
                                : res.status === 'reserved'
                                ? 'bg-[#78350F]/60 text-[#FCD34D]'
                                : 'bg-white/10 text-[#A8A29E]'
                            }`}
                          >
                            {res.status === 'paid'
                              ? 'Pago'
                              : res.status === 'reserved'
                              ? 'Reservado'
                              : 'Cancelada'}
                          </span>
                        </div>

                        <p className="text-xs text-[#D6D3D1]">
                          Contato: <strong className="text-[#FAF7F2]">{res.participant.contact}</strong>{' '}
                          · TXID: <span className="font-mono text-[#A8A29E]">{res.txid}</span>
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {res.numbers
                            .slice()
                            .sort((a, b) => a - b)
                            .map((num) => (
                              <span
                                key={num}
                                className="rounded bg-[#26221F] px-1.5 py-0.5 font-mono text-xs font-bold text-[#FBBF24]"
                              >
                                {formatTicketNumber(num)}
                              </span>
                            ))}
                          <span className="ml-1 font-mono text-xs font-semibold text-[#FAF7F2]">
                            ({formatCurrencyBRL(res.totalAmount)})
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        {res.status === 'reserved' && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(res.id, 'paid')}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-bold text-[#121110] transition hover:brightness-110 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Confirmar Pago
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(res.id, 'cancelled')}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E03E1A]/40 bg-[#E03E1A]/15 px-3 py-1.5 text-xs font-semibold text-[#FCA5A5] transition hover:bg-[#E03E1A]/30 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Cancelar e Liberar
                            </button>
                          </>
                        )}

                        {res.status === 'paid' && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(res.id, 'reserved')}
                              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#26221F] px-3 py-1.5 text-xs font-medium text-[#D6D3D1] hover:text-[#FAF7F2] disabled:opacity-50"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Voltar p/ Reservado
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(res.id, 'cancelled')}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E03E1A]/40 bg-[#E03E1A]/15 px-3 py-1.5 text-xs font-semibold text-[#FCA5A5] hover:bg-[#E03E1A]/30 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Cancelar
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
