import { useEffect } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { RAFFLE_CONFIG } from '../config/raffleConfig';
import { formatCurrencyBRL } from '../utils/formatters';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RulesModal({ isOpen, onClose }: RulesModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const { channel, raffle, prizes } = RAFFLE_CONFIG;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rules-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-white/15 bg-[#1C1917] p-5 shadow-2xl sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F09010]/15 text-[#F09010]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 id="rules-modal-title" className="font-display text-lg font-bold text-[#FAF7F2]">
                Regulamento — Ação Entre Amigos
              </h2>
              <p className="text-xs text-[#A8A29E]">{channel.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar regulamento"
            className="rounded-lg p-1.5 text-[#A8A29E] transition hover:bg-white/10 hover:text-[#FAF7F2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#D6D3D1]">
          <section>
            <h3 className="font-display text-sm font-bold text-[#F09010]">1. Objetivo Beneficente</h3>
            <p className="mt-1 text-xs sm:text-sm">{channel.goalDescription}</p>
          </section>

          <section>
            <h3 className="font-display text-sm font-bold text-[#F09010]">2. Cotas e Pagamento</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-xs sm:text-sm">
              <li>
                São <strong>{raffle.totalNumbers} números</strong> disponíveis (00 a 99), no valor fixo
                de <strong>{formatCurrencyBRL(raffle.ticketPrice)}</strong> cada cota.
              </li>
              <li>
                O pagamento é realizado exclusivamente via Pix diretamente para o organizador, utilizando o
                QR Code ou Pix Copia e Cola gerado na reserva.
              </li>
              <li>
                Números com status <strong>Reservado</strong> aguardam envio e conferência do comprovante.
                Reservas não confirmadas em até <strong>{raffle.reservationHoldHours} horas</strong> podem
                ser liberadas pelo organizador para outros participantes.
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-display text-sm font-bold text-[#F09010]">3. Critério do Sorteio e Prêmios</h3>
            <p className="mt-1 text-xs sm:text-sm">
              <strong>Data e horário:</strong> {raffle.drawDateLabel}.
            </p>
            <p className="mt-1 text-xs sm:text-sm">
              {raffle.drawCriteria}{' '}
              <a
                href={raffle.drawStreamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#F09010] underline underline-offset-2 hover:text-[#FBBF24]"
              >
                {raffle.drawStreamLabel}
              </a>
              .
            </p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs text-[#FAF7F2] sm:text-sm">
              {prizes.map((p) => (
                <li key={p.place}>
                  <strong>{p.place}º lugar:</strong> {p.title}
                </li>
              ))}
            </ol>
            <ul className="mt-2.5 list-disc space-y-1 pl-5 text-xs text-[#FBBF24]">
              <li>
                <strong>Frete:</strong> o frete para envio dos prêmios físicos é pago pelo ganhador.
              </li>
              <li>
                <strong>Jogos da GGGSTORE:</strong> qualquer jogo à escolha, exceto franquia FIFA / EA FC (não contemplada).
              </li>
              <li>
                <strong>Formato dos jogos:</strong> todos os jogos são entregues em conta compartilhada.
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-display text-sm font-bold text-[#F09010]">4. Privacidade (LGPD)</h3>
            <p className="mt-1 text-xs sm:text-sm">
              Na grade pública exibimos apenas o seu Nick (se informado) ou o seu primeiro nome + inicial
              do sobrenome. O contato (WhatsApp, Discord ou E-mail) fica restrito ao organizador apenas
              para notificação e entrega dos prêmios.
            </p>
          </section>
        </div>

        <div className="mt-6 flex justify-end border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#F09010] px-5 py-2 text-xs font-bold text-[#121110] transition hover:brightness-110"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}
