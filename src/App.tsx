import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminModal } from './components/AdminModal';
import { CheckoutModal } from './components/CheckoutModal';
import { HeaderHero } from './components/HeaderHero';
import { NumberGrid } from './components/NumberGrid';
import { RulesModal } from './components/RulesModal';
import { SummaryBar } from './components/SummaryBar';
import { RAFFLE_CONFIG } from './config/raffleConfig';
import {
  buildTicketGrid,
  computeRaffleStats,
  createRaffleRepository,
} from './services/raffleRepository';
import type { CreateReservationInput, Reservation, ReservationStatus } from './types/raffle';

const repository = createRaffleRepository();

export function App() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  const loadReservations = useCallback(async () => {
    const data = await repository.getReservations();
    setReservations(data);
  }, []);

  useEffect(() => {
    loadReservations();
    const unsubscribe = repository.subscribe((next) => {
      setReservations(next);
    });
    return unsubscribe;
  }, [loadReservations]);

  const cells = useMemo(
    () => buildTicketGrid(reservations, RAFFLE_CONFIG.raffle.totalNumbers),
    [reservations]
  );

  const stats = useMemo(
    () =>
      computeRaffleStats(
        reservations,
        RAFFLE_CONFIG.raffle.totalNumbers,
        RAFFLE_CONFIG.raffle.ticketPrice
      ),
    [reservations]
  );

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
    const created = await repository.createReservation(input);
    await loadReservations();
    return created;
  };

  const handleUpdateReservationStatus = async (id: string, status: ReservationStatus) => {
    await repository.updateReservationStatus(id, status);
    await loadReservations();
  };

  return (
    <div className="min-h-screen bg-[#121110] text-[#FAF7F2]">
      <HeaderHero
        stats={stats}
        onOpenRules={() => setRulesOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 py-8 pb-28 sm:px-6 lg:pb-14">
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
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="hover:text-[#F09010]"
            >
              Regulamento
            </button>
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="hover:text-[#F09010]"
            >
              Área do Organizador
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
        reservations={reservations}
        stats={stats}
        onClose={() => setAdminOpen(false)}
        onUpdateStatus={handleUpdateReservationStatus}
      />
    </div>
  );
}

export default App;
