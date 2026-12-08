import { useState } from 'react';
import { Check, Clock, Dices, Info, Lock } from 'lucide-react';
import type { TicketCell, TicketStatus } from '../types/raffle';

type FilterMode = 'all' | TicketStatus;

interface NumberGridProps {
  cells: TicketCell[];
  selectedNumbers: number[];
  onToggleNumber: (num: number) => void;
  onQuickPick: (count: number) => void;
}

export function NumberGrid({
  cells,
  selectedNumbers,
  onToggleNumber,
  onQuickPick,
}: NumberGridProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [inspectedNumber, setInspectedNumber] = useState<number | null>(null);

  const selectedSet = new Set(selectedNumbers);

  const inspectedCell =
    inspectedNumber !== null
      ? cells.find((c) => c.number === inspectedNumber && c.status !== 'available') ?? null
      : null;

  const counts = {
    all: cells.length,
    available: cells.filter((c) => c.status === 'available').length,
    reserved: cells.filter((c) => c.status === 'reserved').length,
    paid: cells.filter((c) => c.status === 'paid').length,
  };

  const visibleCells =
    filter === 'all' ? cells : cells.filter((c) => c.status === filter);

  const handleCellClick = (cell: TicketCell) => {
    if (cell.status === 'available') {
      setInspectedNumber(null);
      onToggleNumber(cell.number);
      return;
    }
    // Reserved or Paid: toggle inline info banner for touch & click users
    setInspectedNumber((prev) => (prev === cell.number ? null : cell.number));
  };

  return (
    <section
      aria-labelledby="grid-heading"
      className="rounded-2xl border border-white/10 bg-[#1C1917] p-4 sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="grid-heading" className="font-display text-xl font-bold text-[#FAF7F2]">
            Escolha seus números (00 a 99)
          </h2>
          <p className="mt-0.5 text-xs text-[#A8A29E] sm:text-sm">
            Toque nos números disponíveis para selecionar. Toque em um reservado ou pago para ver o participante.
          </p>
        </div>

        {/* Quick random selection */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-[#A8A29E]">
            <Dices className="h-3.5 w-3.5 text-[#F09010]" aria-hidden="true" />
            Surpresa:
          </span>
          {[1, 3, 5].map((qty) => (
            <button
              key={qty}
              type="button"
              disabled={counts.available < 1}
              onClick={() => onQuickPick(qty)}
              className="rounded-lg border border-[#F09010]/40 bg-[#26221F] px-2.5 py-1 text-xs font-semibold text-[#FBBF24] transition hover:bg-[#F09010] hover:text-[#121110] disabled:cursor-not-allowed disabled:opacity-40"
            >
              +{qty}
            </button>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div
        aria-label="Legenda de status dos números"
        className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#D6D3D1]"
      >
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-4 w-4 rounded border border-[#3F3934] bg-[#26221F]" />
          <span>Disponível ({Math.max(0, counts.available - selectedNumbers.length)})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#F09010] text-[#121110]">
            <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
          </span>
          <span>Selecionado ({selectedNumbers.length})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-dashed border-[#F59E0B] bg-[#78350F]/60 text-[#FCD34D]">
            <Clock className="h-2.5 w-2.5" aria-hidden="true" />
          </span>
          <span>Reservado ({counts.reserved})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-[#10B981]/60 bg-[#065F46]/60 text-[#34D399]">
            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
          </span>
          <span>Pago ({counts.paid})</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar números">
        {(
          [
            { key: 'all', label: `Todos (${counts.all})` },
            { key: 'available', label: `Disponíveis (${counts.available})` },
            { key: 'reserved', label: `Reservados (${counts.reserved})` },
            { key: 'paid', label: `Pagos (${counts.paid})` },
          ] as const
        ).map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? 'bg-[#F09010] text-[#121110] font-semibold'
                  : 'bg-[#26221F] text-[#A8A29E] hover:text-[#FAF7F2]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Inspected cell banner (especially helpful on mobile tap) */}
      {inspectedCell && (
        <div
          role="status"
          className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#F09010]/40 bg-[#121110] px-3.5 py-2.5 text-xs text-[#FAF7F2]"
        >
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-[#F09010]" aria-hidden="true" />
            <span>
              Número <strong className="font-mono text-[#F09010]">{inspectedCell.formatted}</strong>:{' '}
              {inspectedCell.status === 'paid' ? 'Pago' : 'Reservado (aguardando pagamento)'} por{' '}
              <strong>{inspectedCell.publicLabel}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setInspectedNumber(null)}
            className="text-[#A8A29E] hover:text-[#FAF7F2]"
          >
            Fechar
          </button>
        </div>
      )}

      {/* 00 - 99 Interactive Matrix */}
      {visibleCells.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-white/15 py-10 text-center text-sm text-[#A8A29E]">
          Nenhum número encontrado para este filtro.
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-10 sm:gap-2.5">
          {visibleCells.map((cell) => {
            const isSelected = selectedSet.has(cell.number);
            const isReserved = cell.status === 'reserved';
            const isPaid = cell.status === 'paid';
            const isAvailable = cell.status === 'available';

            let tileClasses =
              'border-[#3F3934] bg-[#26221F] text-[#FAF7F2] hover:border-[#F09010] hover:bg-[#2F2925] cursor-pointer';

            if (isSelected) {
              tileClasses =
                'border-[#FBBF24] bg-[#F09010] text-[#121110] ring-2 ring-[#FBBF24]/50 shadow-[0_0_16px_rgba(240,144,16,0.35)] cursor-pointer';
            } else if (isReserved) {
              tileClasses =
                'border-dashed border-[#F59E0B]/70 bg-[#78350F]/45 text-[#FCD34D] hover:bg-[#78350F]/65 cursor-pointer';
            } else if (isPaid) {
              tileClasses =
                'border-[#10B981]/50 bg-[#064E3B]/55 text-[#6EE7B7] hover:bg-[#064E3B]/75 cursor-pointer';
            }

            const statusLabel = isSelected
              ? 'Selecionado'
              : isReserved
              ? `Reservado por ${cell.publicLabel}`
              : isPaid
              ? `Pago por ${cell.publicLabel}`
              : 'Disponível';

            return (
              <div key={cell.number} className="group relative">
                <button
                  type="button"
                  onClick={() => handleCellClick(cell)}
                  aria-pressed={isAvailable ? isSelected : undefined}
                  aria-label={`Número ${cell.formatted} — ${statusLabel}`}
                  className={`relative flex h-12 w-full flex-col items-center justify-center rounded-xl border font-mono text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F09010] sm:h-12 ${tileClasses}`}
                >
                  <span>{cell.formatted}</span>

                  {isSelected && (
                    <Check
                      className="absolute right-1 top-1 h-3 w-3 stroke-[3] text-[#121110]"
                      aria-hidden="true"
                    />
                  )}
                  {isReserved && (
                    <Clock
                      className="absolute right-1 top-1 h-2.5 w-2.5 text-[#FCD34D]"
                      aria-hidden="true"
                    />
                  )}
                  {isPaid && (
                    <Lock
                      className="absolute right-1 top-1 h-2.5 w-2.5 text-[#34D399]"
                      aria-hidden="true"
                    />
                  )}
                </button>

                {/* Desktop hover tooltip for Reserved / Paid */}
                {(isReserved || isPaid) && cell.publicLabel && (
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute -top-9 left-1/2 z-20 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-white/15 bg-[#121110] px-2 py-1 text-[11px] font-medium text-[#FAF7F2] shadow-lg group-hover:block"
                  >
                    {isPaid ? 'Pago: ' : 'Reservado: '}
                    <span className="text-[#F09010]">{cell.publicLabel}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
