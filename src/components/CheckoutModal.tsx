import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  MessageCircle,
  QrCode,
  Send,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import { RAFFLE_CONFIG } from '../config/raffleConfig';
import type { CreateReservationInput, Reservation } from '../types/raffle';
import {
  buildReceiptMessage,
  buildWhatsAppReceiptUrl,
  formatCurrencyBRL,
  formatPublicLabel,
  formatTicketNumber,
} from '../utils/formatters';
import { buildPixTxid, generateStaticPixPayload } from '../utils/pix';

interface CheckoutModalProps {
  isOpen: boolean;
  selectedNumbers: number[];
  onClose: () => void;
  onCreateReservation: (input: CreateReservationInput) => Promise<Reservation>;
  onReservationSuccess: () => void;
}

export function CheckoutModal({
  isOpen,
  selectedNumbers,
  onClose,
  onCreateReservation,
  onReservationSuccess,
}: CheckoutModalProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nick, setNick] = useState('');
  const [contact, setContact] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedPix, setCopiedPix] = useState(false);
  const [copiedDiscord, setCopiedDiscord] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setError(null);
      setCopiedPix(false);
      setCopiedDiscord(false);
      setReservation(null);
      setQrDataUrl('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!reservation?.pixPayload) return;
    let active = true;
    QRCode.toDataURL(reservation.pixPayload, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#121110', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [reservation]);

  if (!isOpen) return null;

  const sortedNumbers = [...selectedNumbers].sort((a, b) => a - b);
  const totalAmount = sortedNumbers.length * RAFFLE_CONFIG.raffle.ticketPrice;

  const publicPreview =
    firstName.trim() || nick.trim()
      ? formatPublicLabel({ firstName, lastName, nick })
      : 'SeuNick ou Nome S.';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!firstName.trim() || !lastName.trim() || !contact.trim()) {
      setError('Preencha Nome, Sobrenome e Contato para continuar.');
      return;
    }

    if (sortedNumbers.length === 0) {
      setError('Nenhum número selecionado.');
      return;
    }

    setSubmitting(true);
    try {
      const txid = buildPixTxid(RAFFLE_CONFIG.pix.txidPrefix);
      const pixPayload = generateStaticPixPayload({
        pixKey: RAFFLE_CONFIG.pix.key,
        merchantName: RAFFLE_CONFIG.pix.merchantName,
        merchantCity: RAFFLE_CONFIG.pix.merchantCity,
        amount: totalAmount,
        // Bancos (ex.: Inter) recusam Pix estático com txid próprio; '***' é o padrão aceito.
        // O TXID da reserva continua no sistema e na mensagem do comprovante.
        txid: '***',
      });

      const created = await onCreateReservation({
        numbers: sortedNumbers,
        participant: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          nick: nick.trim() || undefined,
          contact: contact.trim(),
        },
        totalAmount,
        txid,
        pixPayload,
      });

      setReservation(created);
      onReservationSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar reserva.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyPix = async () => {
    if (!reservation) return;
    try {
      await navigator.clipboard.writeText(reservation.pixPayload);
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 2500);
    } catch {
      setError('Não foi possível copiar automaticamente. Selecione e copie o código manualmente.');
    }
  };

  const handleDiscordReceipt = async () => {
    if (!reservation) return;
    const msg = buildReceiptMessage(reservation, RAFFLE_CONFIG.channel.name);
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedDiscord(true);
      setTimeout(() => setCopiedDiscord(false), 4000);
    } catch {
      // ignore clipboard error, still open Discord
    }
    window.open(RAFFLE_CONFIG.contact.discordUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-white/15 bg-[#1C1917] p-5 shadow-2xl sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F09010]/15 text-[#F09010]">
              {reservation ? <QrCode className="h-5 w-5" /> : <User className="h-5 w-5" />}
            </div>
            <div>
              <h2 id="checkout-modal-title" className="font-display text-lg font-bold text-[#FAF7F2]">
                {reservation ? 'Pagamento via Pix' : 'Identificação do Participante'}
              </h2>
              <p className="text-xs text-[#A8A29E]">
                {reservation
                  ? `Reserva ${reservation.txid} criada — conclua o Pix abaixo`
                  : 'Etapa 1 de 2 — Preencha seus dados para gerar o Pix'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="rounded-lg p-1.5 text-[#A8A29E] transition hover:bg-white/10 hover:text-[#FAF7F2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!reservation ? (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {/* Selected summary */}
            <div className="rounded-xl border border-white/10 bg-[#121110] p-3.5">
              <div className="flex items-center justify-between text-xs text-[#A8A29E]">
                <span>Números selecionados ({sortedNumbers.length})</span>
                <span className="font-display text-base font-bold text-[#F09010]">
                  {formatCurrencyBRL(totalAmount)}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {sortedNumbers.map((num) => (
                  <span
                    key={num}
                    className="rounded-md bg-[#F09010]/15 px-2 py-0.5 font-mono text-xs font-bold text-[#FBBF24]"
                  >
                    {formatTicketNumber(num)}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="rifa-firstName" className="block text-xs font-medium text-[#E7E5E4]">
                  Nome *
                </label>
                <input
                  id="rifa-firstName"
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Ex.: Maria"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#26221F] px-3 py-2.5 text-sm text-[#FAF7F2] placeholder-[#78716C] focus:border-[#F09010] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="rifa-lastName" className="block text-xs font-medium text-[#E7E5E4]">
                  Sobrenome *
                </label>
                <input
                  id="rifa-lastName"
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Ex.: Silva"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#26221F] px-3 py-2.5 text-sm text-[#FAF7F2] placeholder-[#78716C] focus:border-[#F09010] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="rifa-nick" className="block text-xs font-medium text-[#E7E5E4]">
                Nick / Usuário (opcional)
              </label>
              <input
                id="rifa-nick"
                type="text"
                value={nick}
                onChange={(e) => setNick(e.target.value)}
                placeholder="Ex.: @NerdPlayer"
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#26221F] px-3 py-2.5 text-sm text-[#FAF7F2] placeholder-[#78716C] focus:border-[#F09010] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-[#A8A29E]">
                Exibição pública na grade: <strong className="text-[#FBBF24]">{publicPreview}</strong>
              </p>
            </div>

            <div>
              <label htmlFor="rifa-contact" className="block text-xs font-medium text-[#E7E5E4]">
                Contato (WhatsApp, Discord ou E-mail) *
              </label>
              <input
                id="rifa-contact"
                type="text"
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Ex.: (11) 99999-9999 ou @seu_discord"
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#26221F] px-3 py-2.5 text-sm text-[#FAF7F2] placeholder-[#78716C] focus:border-[#F09010] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-[#A8A29E]">
                Privado: visível apenas para o administrador entrar em contato caso você ganhe.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#E03E1A]/50 bg-[#E03E1A]/15 p-3 text-xs text-[#FCA5A5]"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F09010] to-[#D95B00] px-4 py-3 text-sm font-bold text-[#121110] shadow-lg transition hover:brightness-110 disabled:opacity-50"
            >
              {submitting ? 'Reservando...' : 'Confirmar Reserva e Gerar Pix'}
            </button>
          </form>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Reserved tickets & total */}
            <div className="rounded-xl border border-[#F09010]/30 bg-[#121110] p-3.5 text-center">
              <p className="text-xs text-[#A8A29E]">Valor exato do Pix</p>
              <p className="font-display text-3xl font-bold text-[#F09010]">
                {formatCurrencyBRL(reservation.totalAmount)}
              </p>
              <p className="mt-1 font-mono text-xs text-[#D6D3D1]">
                Números: {reservation.numbers.map(formatTicketNumber).join(', ')} • TXID:{' '}
                {reservation.txid}
              </p>
            </div>

            {/* QR Code */}
            <div className="flex flex-col items-center">
              <div className="rounded-2xl bg-white p-3 shadow-lg">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR Code Pix para pagamento de ${formatCurrencyBRL(reservation.totalAmount)}`}
                    className="h-48 w-48 sm:h-52 sm:w-52"
                  />
                ) : (
                  <div className="flex h-48 w-48 items-center justify-center text-xs text-neutral-600">
                    Gerando QR Code...
                  </div>
                )}
              </div>
              <p className="mt-2 text-center text-xs text-[#A8A29E]">
                Recebedor: <strong className="text-[#FAF7F2]">{RAFFLE_CONFIG.pix.merchantName}</strong>{' '}
                ({RAFFLE_CONFIG.pix.merchantCity})
              </p>
            </div>

            {/* Pix Copia e Cola */}
            <div>
              <label htmlFor="pix-copia-cola" className="block text-xs font-medium text-[#E7E5E4]">
                Pix Copia e Cola (Padrão EMV / Banco Central)
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="pix-copia-cola"
                  type="text"
                  readOnly
                  value={reservation.pixPayload}
                  onFocus={(e) => e.target.select()}
                  className="w-full rounded-xl border border-white/15 bg-[#121110] px-3 py-2.5 font-mono text-xs text-[#D6D3D1] focus:border-[#F09010] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopyPix}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                    copiedPix
                      ? 'bg-[#10B981] text-[#121110]'
                      : 'bg-[#F09010] text-[#121110] hover:brightness-110'
                  }`}
                >
                  {copiedPix ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Send Receipt Actions */}
            <div className="space-y-2 border-t border-white/10 pt-4">
              <p className="text-xs font-medium text-[#E7E5E4]">
                Após pagar, envie o comprovante para confirmação na grade:
              </p>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <a
                  href={buildWhatsAppReceiptUrl(
                    RAFFLE_CONFIG.contact.whatsappNumber,
                    reservation,
                    RAFFLE_CONFIG.channel.name
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-3 text-xs font-bold text-[#121110] transition hover:brightness-110"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Enviar no WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleDiscordReceipt}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#26221F] px-4 py-3 text-xs font-bold text-[#FAF7F2] transition hover:border-[#F09010] hover:text-[#F09010]"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>{copiedDiscord ? 'Dados copiados! Abrir Discord' : 'Enviar no Discord'}</span>
                </button>
              </div>

              <p className="pt-1 text-[11px] leading-relaxed text-[#A8A29E]">
                Seus números já aparecem como <strong className="text-[#FCD34D]">Reservado</strong> na grade.
                Assim que o organizador conferir o Pix, eles passam para{' '}
                <strong className="text-[#34D399]">Pago</strong>.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
