import { ArrowRight, Trash2, Ticket } from 'lucide-react';
import { RAFFLE_CONFIG } from '../config/raffleConfig';
import { formatCurrencyBRL, formatTicketNumber } from '../utils/formatters';

interface SummaryBarProps {
  selectedNumbers: number[];
  onRemoveNumber: (num: number) => void;
  onClearSelection: () => void;
  onProceedToCheckout: () => void;
}

export function SummaryBar({
  selectedNumbers,
  onRemoveNumber,
  onClearSelection,
  onProceedToCheckout,
}: SummaryBarProps) {
  const sorted = [...selectedNumbers].sort((a, b) => a - b);
  const total = sorted.length * RAFFLE_CONFIG.raffle.ticketPrice;
  const hasSelection = sorted.length > 0;

  return (
    <>
      {/* Desktop Sticky Sidebar Card */}
      <aside
        aria-label="Resumo da seleção"
        className="hidden lg:block lg:sticky lg:top-20"
      >
        <div className="rounded-2xl border border-white/10 bg-[#1C1917] p-5 shadow-xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Ticket className="h-5 w-5 text-[#F09010]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#FAF7F2]">
                Sua Seleção
              </h2>
            </div>
            {hasSelection && (
              <button
                type="button"
                onClick={onClearSelection}
                className="inline-flex items-center gap-1 text-xs text-[#A8A29E] transition hover:text-[#E03E1A]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Limpar
              </button>
            )}
          </div>

          {!hasSelection ? (
            <div className="py-8 text-center">
              <p className="text-sm text-[#A8A29E]">
                Clique em um ou mais números disponíveis na grade para participar.
              </p>
              <p className="mt-2 font-mono text-xs text-[#F09010]">
                {formatCurrencyBRL(RAFFLE_CONFIG.raffle.ticketPrice)} por número
              </p>
            </div>
          ) : (
            <>
              <div className="mt-4">
                <p className="mb-2 text-xs font-medium text-[#A8A29E]">
                  {sorted.length}{' '}
                  {sorted.length === 1 ? 'número escolhido' : 'números escolhidos'}:
                </p>
                <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pr-1">
                  {sorted.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => onRemoveNumber(num)}
                      title={`Remover número ${formatTicketNumber(num)}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#F09010]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#FBBF24] ring-1 ring-[#F09010]/40 transition hover:bg-[#E03E1A]/20 hover:text-[#FCA5A5] hover:ring-[#E03E1A]/50"
                    >
                      <span>{formatTicketNumber(num)}</span>
                      <span aria-hidden="true">×</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 space-y-1.5 border-t border-white/10 pt-4">
                <div className="flex items-center justify-between text-xs text-[#A8A29E]">
                  <span>
                    {sorted.length} × {formatCurrencyBRL(RAFFLE_CONFIG.raffle.ticketPrice)}
                  </span>
                  <span>Pix sem taxas</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-[#FAF7F2]">Total</span>
                  <span className="font-display text-2xl font-bold text-[#F09010]">
                    {formatCurrencyBRL(total)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onProceedToCheckout}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F09010] to-[#D95B00] px-4 py-3 text-sm font-bold text-[#121110] shadow-lg transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBBF24]"
              >
                <span>Reservar e Pagar via Pix</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </aside>

      {/* Mobile Fixed Bottom Bar */}
      <div
        aria-label="Barra de resumo da seleção"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-white/15 bg-[#121110]/95 px-4 py-3 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            {hasSelection ? (
              <>
                <p className="truncate font-mono text-xs text-[#FBBF24]">
                  {sorted.length} {sorted.length === 1 ? 'cota' : 'cotas'}:{' '}
                  {sorted.map(formatTicketNumber).join(', ')}
                </p>
                <p className="font-display text-lg font-bold text-[#FAF7F2]">
                  {formatCurrencyBRL(total)}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs text-[#A8A29E]">Nenhum número escolhido</p>
                <p className="font-display text-sm font-bold text-[#FAF7F2]">
                  {formatCurrencyBRL(RAFFLE_CONFIG.raffle.ticketPrice)} cada cota
                </p>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={!hasSelection}
            onClick={onProceedToCheckout}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F09010] to-[#D95B00] px-4 py-2.5 text-sm font-bold text-[#121110] shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Pagar Pix</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </>
  );
}
