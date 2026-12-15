import { useCallback, useEffect, useState } from 'react';
import { AdminModal } from './components/AdminModal';
import { CheckoutModal } from './components/CheckoutModal';
import { HeaderHero } from './components/HeaderHero';
import { NumberGrid } from './components/NumberGrid';
import { RulesModal } from './components/RulesModal';
import { SummaryBar } from './components/SummaryBar';
import { RAFFLE_CONFIG } from './config/raffleConfig';
import { createPublicReservation, fetchPublicState } from './services/raffleApi';
import { buildTicketGrid, computeRaffleStats } from './services/raffleRepository';
import type { CreateReservationInput, RaffleStats, TicketCell } from './types/raffle';

const INITIAL_CELLS = buildTicketGrid([], RAFFLE_CONFIG.raffle.totalNumbers);
const INITIAL_STATS = computeRaffleStats(
  [],
  RAFFLE_CONFIG.raffle.totalNumbers,
  RAFFLE_CONFIG.raffle.ticketPrice
);

function isDirectAdminUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const normalizedPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  return normalizedPath === '/admin' || window.location.hash.toLowerCase() === '#admin';
}

export function App() {
  const [cells, setCells] = useState<TicketCell[]>(INITIAL_CELLS);
  const [stats, setStats] = useState<RaffleStats>(INITIAL_STATS);
  const [apiError, setApiError] = useState<string | null>(null);
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState<boolean>(() => isDirectAdminUrl());

  useEffect(() => {
    const syncRoute = () => {
      setAdminOpen(isDirectAdminUrl());
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const handleCloseAdmin = useCallback(() => {
    setAdminOpen(false);
    if (isDirectAdminUrl()) {
      window.history.pushState({}, '', '/');
    }
  }, []);

  const loadPublicState = useCallback(async () => {
    try {
      const data = await fetchPublicState();
      setCells(data.cells);
      setStats(data.stats);
      setApiError(null);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar o estado atualizado da rifa.'
      );
    }
  }, []);

  useEffect(() => {
    loadPublicState();
    const interval = window.setInterval(loadPublicState, 10_000);
    const onFocus = () => {
      loadPublicState();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadPublicState]);

  // Prune any selected numbers that became occupied while the user was browsing
  useEffect(() => {
    const availableSet = new Set(
      cells.filter((c) => c.status === 'available').map((c) => c.number)
    );
    setSelectedNumbers((prev) => prev.filter((n) => availableSet.has(n)));
  }, [cells]);

  const handleToggleNumber = (num: number) => {
    setSelectedNumbers((prev) =>
      prev.includes(num) ? prev.filter((item) => item !== num) : [...prev, num]
    );
  };

  const handleQuickPick = (count: number) => {
    const selectedSet = new Set(selectedNumbers);
    const pool = cells
      .filter((c) => c.status === 'available' && !selectedSet.has(c.number))
      .map((c) => c.number);

    if (pool.length === 0) return;

    const picked: number[] = [];
    const target = Math.min(count, pool.length);
    for (let i = 0; i < target; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      picked.push(pool[idx]);
      pool.splice(idx, 1);
    }

    setSelectedNumbers((prev) => [...prev, ...picked]);
  };

  const handleCreateReservation = async (input: CreateReservationInput) => {
    const created = await createPublicReservation(input);
    await loadPublicState();
    return created;
  };

  return (
    <div className="min-h-screen bg-[#121110] text-[#FAF7F2]">
      <HeaderHero
        stats={stats}
        onOpenRules={() => setRulesOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 py-8 pb-28 sm:px-6 lg:pb-14">
        {apiError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-[#E03E1A]/50 bg-[#E03E1A]/15 px-4 py-3 text-xs text-[#FCA5A5]"
          >
            Servidor indisponível no momento: {apiError}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
          <NumberGrid
            cells={cells}
            selectedNumbers={selectedNumbers}
            onToggleNumber={handleToggleNumber}
            onQuickPick={handleQuickPick}
          />

          <SummaryBar
            selectedNumbers={selectedNumbers}
            onRemoveNumber={handleToggleNumber}
            onClearSelection={() => setSelectedNumbers([])}
            onProceedToCheckout={() => setCheckoutOpen(true)}
          />
        </div>
      </main>

      <footer className="border-t border-white/10 bg-[#161412] pb-24 pt-6 text-xs text-[#A8A29E] lg:pb-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <img
              src={RAFFLE_CONFIG.channel.mascotLogo}
              alt={RAFFLE_CONFIG.channel.name}
              className="h-7 w-7 rounded-full bg-white p-0.5 object-contain"
            />
            <span>
              <strong className="text-[#FAF7F2]">{RAFFLE_CONFIG.channel.name}</strong> ·{' '}
              {RAFFLE_CONFIG.channel.tagline}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <a
              href={RAFFLE_CONFIG.raffle.drawStreamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#F09010]"
            >
              Twitch ({RAFFLE_CONFIG.raffle.drawStreamLabel})
            </a>
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="hover:text-[#F09010]"
            >
              Regulamento
            </button>
          </div>
        </div>
      </footer>

      <CheckoutModal
        isOpen={checkoutOpen}
        selectedNumbers={selectedNumbers}
        onClose={() => setCheckoutOpen(false)}
        onCreateReservation={handleCreateReservation}
        onReservationSuccess={() => setSelectedNumbers([])}
      />

      <RulesModal isOpen={rulesOpen} onClose={() => setRulesOpen(false)} />

      <AdminModal
        isOpen={adminOpen}
        onClose={handleCloseAdmin}
        onStateChanged={loadPublicState}
      />
    </div>
  );
}

export default App;
