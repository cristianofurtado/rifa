import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Lock,
  LogOut,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { RAFFLE_CONFIG } from '../config/raffleConfig';
import {
  fetchAdminReservations,
  fetchAdminSession,
  loginAdmin,
  logoutAdmin,
  patchAdminReservationStatus,
} from '../services/raffleApi';
import { computeRaffleStats } from '../services/raffleRepository';
import type { RaffleStats, Reservation, ReservationStatus } from '../types/raffle';
import { formatCurrencyBRL, formatTicketNumber } from '../utils/formatters';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStateChanged: () => Promise<void> | void;
}

const EMPTY_STATS: RaffleStats = computeRaffleStats(
  [],
  RAFFLE_CONFIG.raffle.totalNumbers,
  RAFFLE_CONFIG.raffle.ticketPrice
);

export function AdminModal({ isOpen, onClose, onStateChanged }: AdminModalProps) {
  const [checkingSession, setCheckingSession] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminUser, setAdminUser] = useState<string>('');

  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [stats, setStats] = useState<RaffleStats>(EMPTY_STATS);
  const [storageMode, setStorageMode] = useState<'d1' | 'json'>('json');
  const [loadingData, setLoadingData] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'paid' | 'reserved' | 'all' | 'cancelled'>('paid');
  const [search, setSearch] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    setLoadingData(true);
    setActionError(null);
    try {
      const data = await fetchAdminReservations();
      setReservations(data.reservations);
      setStats(data.stats);
      if (data.storageMode) {
        setStorageMode(data.storageMode);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar dados administrativos.';
      if (message.toLowerCase().includes('não autorizado') || message.includes('401')) {
        setAuthenticated(false);
        setReservations([]);
      } else {
        setActionError(message);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setCheckingSession(true);
    setLoginError(null);

    fetchAdminSession()
      .then((session) => {
        if (!active) return;
        setAuthenticated(session.authenticated);
        setAdminUser(session.username ?? '');
        if (session.authenticated) {
          loadAdminData();
        } else {
          setReservations([]);
        }
      })
      .catch((err) => {
        if (!active) return;
        setAuthenticated(false);
        setLoginError(err instanceof Error ? err.message : 'Servidor indisponível.');
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, loadAdminData]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const session = await loginAdmin(usernameInput.trim(), passwordInput);
      setAuthenticated(session.authenticated);
      setAdminUser(session.username ?? usernameInput.trim());
      setPasswordInput('');
      await loadAdminData();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Usuário ou senha inválidos.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutAdmin();
    } catch {
      // clear local state even if network fails
    }
    setAuthenticated(false);
    setAdminUser('');
    setReservations([]);
    setStats(EMPTY_STATS);
    setPasswordInput('');
  };

  const handleStatusChange = async (id: string, status: ReservationStatus) => {
    setActionError(null);
    setBusyId(id);
    try {
      await patchAdminReservationStatus(id, status);
      await Promise.all([loadAdminData(), Promise.resolve(onStateChanged())]);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao atualizar reserva.');
    } finally {
      setBusyId(null);
    }
  };

  const paidReservationsCount = reservations.filter((r) => r.status === 'paid').length;
  const reservedReservationsCount = reservations.filter((r) => r.status === 'reserved').length;
  const cancelledReservationsCount = reservations.filter((r) => r.status === 'cancelled').length;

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
                {authenticated
                  ? `Conectado como ${adminUser} • Dados completos dos pagadores e relatórios`
                  : 'Acesso restrito com usuário e senha do organizador'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {authenticated && (
              <>
                <button
                  type="button"
                  onClick={loadAdminData}
                  disabled={loadingData}
                  title="Atualizar dados"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-[#A8A29E] hover:text-[#FAF7F2] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">Atualizar</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-[#A8A29E] hover:text-[#FAF7F2]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sair</span>
                </button>
              </>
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

        {checkingSession ? (
          <div className="py-14 text-center text-xs text-[#A8A29E]">Verificando sessão...</div>
        ) : !authenticated ? (
          <form onSubmit={handleLogin} className="mx-auto my-8 max-w-xs space-y-4">
            <div>
              <label htmlFor="admin-username" className="block text-xs font-medium text-[#E7E5E4]">
                Usuário
              </label>
              <input
                id="admin-username"
                type="text"
                autoFocus
                required
                autoComplete="username"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="admin"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#26221F] px-3.5 py-2.5 text-sm text-[#FAF7F2] focus:border-[#F09010] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-[#E7E5E4]">
                Senha
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#26221F] px-3.5 py-2.5 font-mono text-sm text-[#FAF7F2] focus:border-[#F09010] focus:outline-none"
              />
            </div>

            {loginError && (
              <p role="alert" className="text-xs text-[#FCA5A5]">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-xl bg-[#F09010] px-4 py-2.5 text-sm font-bold text-[#121110] transition hover:brightness-110 disabled:opacity-50"
            >
              {loggingIn ? 'Autenticando...' : 'Entrar no Painel'}
            </button>

            <p className="text-center text-[11px] text-[#78716C]">
              Credenciais configuradas em <code className="text-[#A8A29E]">.env</code> (servidor)
            </p>
          </form>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Summary Metrics & Report Exports */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-white/10 bg-[#121110] p-3">
                <p className="text-[11px] text-[#A8A29E]">Arrecadado (Pago)</p>
                <p className="mt-0.5 font-display text-lg font-bold text-[#34D399]">
                  {formatCurrencyBRL(stats.confirmedRevenue)}
                </p>
                <p className="text-[11px] text-[#A8A29E]">
                  {paidReservationsCount} pagador(es) • {stats.paidCount} cotas
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#121110] p-3">
                <p className="text-[11px] text-[#A8A29E]">Aguardando Pix</p>
                <p className="mt-0.5 font-display text-lg font-bold text-[#FCD34D]">
                  {formatCurrencyBRL(stats.pendingRevenue)}
                </p>
                <p className="text-[11px] text-[#A8A29E]">
                  {reservedReservationsCount} reserva(s) • {stats.reservedCount} cotas
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#121110] p-3">
                <p className="text-[11px] text-[#A8A29E]">Disponíveis</p>
                <p className="mt-0.5 font-display text-lg font-bold text-[#FAF7F2]">
                  {stats.availableCount}
                </p>
                <p className="text-[11px] text-[#A8A29E]">de {stats.totalNumbers} cotas</p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#121110] p-3">
                <p className="text-[11px] text-[#A8A29E]">Visão / Arquivos de Pagos</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <a
                    href="/api/admin/report.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#F09010] px-2 py-1.5 text-xs font-bold text-[#121110] hover:brightness-110"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    HTML
                  </a>
                  <a
                    href="/api/admin/export.json"
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#26221F] px-2 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#F09010] hover:text-[#121110]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    JSON
                  </a>
                  <a
                    href="/api/admin/export.csv"
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#26221F] px-2 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#F09010] hover:text-[#121110]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV
                  </a>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[#A8A29E]">
              {storageMode === 'd1' ? (
                <>
                  Banco conectado: <strong className="text-[#34D399]">Cloudflare D1 (nuvem)</strong> —
                  use os botões <strong className="text-[#FAF7F2]">HTML</strong>,{' '}
                  <strong className="text-[#FAF7F2]">JSON</strong> e{' '}
                  <strong className="text-[#FAF7F2]">CSV</strong> acima para abrir ou baixar a visão
                  atualizada dos pagadores.
                </>
              ) : (
                <>
                  Modo local (fallback JSON): arquivos sincronizados em{' '}
                  <code className="text-[#D6D3D1]">data/relatorio-pagos.html</code>,{' '}
                  <code className="text-[#D6D3D1]">data/pagos.json</code> e{' '}
                  <code className="text-[#D6D3D1]">data/raffle-db.json</code>.
                </>
              )}
            </p>

            {/* Filter & Search */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: 'paid', label: `Pagos (${paidReservationsCount})` },
                    { key: 'reserved', label: `Aguardando Pix (${reservedReservationsCount})` },
                    { key: 'all', label: `Todas (${reservations.length})` },
                    { key: 'cancelled', label: `Canceladas (${cancelledReservationsCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      statusFilter === tab.key
                        ? 'bg-[#F09010] font-bold text-[#121110]'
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
                  aria-label="Buscar participante"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar nome, nick, contato, nº..."
                  className="w-full rounded-xl border border-white/15 bg-[#26221F] py-2 pl-8 pr-3 text-xs text-[#FAF7F2] placeholder-[#78716C] focus:border-[#F09010] focus:outline-none"
                />
              </div>
            </div>

            {actionError && (
              <div
                role="alert"
                className="rounded-xl border border-[#E03E1A]/50 bg-[#E03E1A]/15 p-3 text-xs text-[#FCA5A5]"
              >
                {actionError}
              </div>
            )}

            {/* Reservations List */}
            {filteredReservations.length === 0 ? (
              <div className="space-y-3 rounded-xl border border-dashed border-white/15 py-10 text-center text-xs text-[#A8A29E]">
                <p>
                  {statusFilter === 'paid'
                    ? 'Nenhuma pessoa com pagamento confirmado até o momento.'
                    : 'Nenhuma reserva encontrada com os filtros atuais.'}
                </p>
                {statusFilter === 'paid' && reservedReservationsCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setStatusFilter('reserved')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#F09010]/20 px-3 py-1.5 text-xs font-semibold text-[#FBBF24] hover:bg-[#F09010]/30"
                  >
                    Ver {reservedReservationsCount} reserva(s) aguardando confirmação de Pix
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredReservations.map((res) => {
                  const fullName = `${res.participant.firstName} ${res.participant.lastName}`.trim();
                  const isBusy = busyId === res.id;
                  const timestampLabel = new Date(res.updatedAt).toLocaleString('pt-BR');

                  return (
                    <div
                      key={res.id}
                      className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#121110] p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#FAF7F2]">{fullName}</span>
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
                              ? 'Aguardando Pix'
                              : 'Cancelada'}
                          </span>
                        </div>

                        <p className="text-xs text-[#D6D3D1]">
                          Contato: <strong className="text-[#FAF7F2]">{res.participant.contact}</strong>{' '}
                          · TXID: <span className="font-mono text-[#A8A29E]">{res.txid}</span> ·{' '}
                          <span className="text-[#A8A29E]">{timestampLabel}</span>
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

                        {res.status === 'cancelled' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(res.id, 'reserved')}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#26221F] px-3 py-1.5 text-xs font-medium text-[#D6D3D1] hover:text-[#FAF7F2] disabled:opacity-50"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reativar Reserva
                          </button>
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
