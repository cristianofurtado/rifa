import { Award, Calendar, ExternalLink, ShieldCheck, FileText } from 'lucide-react';
import { RAFFLE_CONFIG } from '../config/raffleConfig';
import type { RaffleStats } from '../types/raffle';
import { formatCurrencyBRL } from '../utils/formatters';

interface HeaderHeroProps {
  stats: RaffleStats;
  onOpenRules: () => void;
}

export function HeaderHero({ stats, onOpenRules }: HeaderHeroProps) {
  const { channel, raffle, prizes, sponsors } = RAFFLE_CONFIG;

  return (
    <header className="relative overflow-hidden border-b border-white/10">
      {/* Top Sticky Navigation */}
      <nav
        aria-label="Navegação principal"
        className="sticky top-0 z-40 border-b border-white/10 bg-[#121110]/90 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img
              src={channel.mascotLogo}
              alt={`Mascote ${channel.name}`}
              className="h-9 w-9 rounded-full bg-white p-0.5 object-contain shadow-sm"
            />
            <div className="leading-tight">
              <span className="font-display text-sm font-bold tracking-tight text-[#FAF7F2] sm:text-base">
                {channel.name}
              </span>
              <p className="text-xs text-[#F09010] font-medium">{channel.tagline}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenRules}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1C1917] px-3 py-1.5 text-xs font-medium text-[#FAF7F2] transition hover:border-[#F09010]/60 hover:text-[#F09010] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F09010] sm:text-sm"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Regulamento</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Hero with Brand Circuit Banner */}
      <div className="bg-circuit-overlay">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
          <div className="grid gap-8 lg:grid-cols-[1.2fr_0.95fr] lg:items-center">
            {/* Left: Brand Identity, Cause, Draw Info & Progress */}
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#F09010]/40 bg-[#121110]/80 px-3 py-1 text-xs font-medium text-[#FBBF24]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#F09010]" aria-hidden="true" />
                <span>Transparência total • Cota fixa {formatCurrencyBRL(raffle.ticketPrice)}</span>
              </div>

              <div className="max-w-md">
                <img
                  src={channel.wordmarkLogo}
                  alt={channel.name}
                  className="h-auto w-full max-w-[300px] drop-shadow-[0_4px_16px_rgba(0,0,0,0.65)] sm:max-w-[340px]"
                />
              </div>

              <div className="space-y-2">
                <h1 className="font-display text-2xl font-bold tracking-tight text-[#FAF7F2] sm:text-4xl">
                  {channel.goalTitle}
                </h1>
                <p className="max-w-xl text-sm leading-relaxed text-[#E7E5E4] sm:text-base">
                  {channel.goalDescription}
                </p>
              </div>

              {/* Draw Criteria */}
              <div className="rounded-xl border border-white/15 bg-[#121110]/85 p-3.5 backdrop-blur-sm">
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#F09010]" aria-hidden="true" />
                  <div className="text-xs leading-relaxed text-[#D6D3D1] sm:text-sm">
                    <p className="font-semibold text-[#FAF7F2]">
                      Sorteio: {raffle.drawDateLabel}
                    </p>
                    <p className="mt-0.5 text-[#A8A29E]">{raffle.drawCriteria}</p>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="rounded-xl border border-white/15 bg-[#121110]/90 p-4 backdrop-blur-sm">
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="font-display text-lg font-bold text-[#FAF7F2]">
                      {stats.soldPercentage}% vendidos
                    </span>
                    <span className="ml-2 text-xs text-[#A8A29E]">
                      ({stats.paidCount} pagos · {stats.reservedCount} reservados ·{' '}
                      {stats.availableCount} disponíveis)
                    </span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#F09010]">
                    {stats.paidCount + stats.reservedCount}/{stats.totalNumbers} cotas
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-valuenow={stats.soldPercentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${stats.soldPercentage}% dos números vendidos e pagos`}
                  className="relative h-3.5 w-full overflow-hidden rounded-full bg-[#26221F] ring-1 ring-white/10"
                >
                  {/* Reserved overlay bar */}
                  <div
                    className="absolute inset-y-0 left-0 bg-[#B45309]/65 transition-all duration-500"
                    style={{ width: `${stats.reservedPercentage}%` }}
                  />
                  {/* Confirmed Paid bar */}
                  <div
                    className="relative h-full bg-gradient-to-r from-[#D95B00] to-[#F09010] transition-all duration-500"
                    style={{ width: `${stats.soldPercentage}%` }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px] text-[#A8A29E]">
                  <span>Confirmado: {formatCurrencyBRL(stats.confirmedRevenue)}</span>
                  <button
                    type="button"
                    onClick={onOpenRules}
                    className="font-medium text-[#F09010] underline-offset-2 hover:underline"
                  >
                    Ver regulamento completo
                  </button>
                </div>
              </div>
            </div>

            {/* Right: 5 Prizes Showcase */}
            <aside
              aria-label="Premiação da rifa"
              className="rounded-2xl border border-[#F09010]/30 bg-[#1C1917]/95 p-5 shadow-2xl backdrop-blur-md"
            >
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F09010]/15 text-[#F09010]">
                    <Award className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-bold text-[#FAF7F2]">
                      5 Prêmios em Jogo
                    </h2>
                    <p className="text-xs text-[#A8A29E]">
                      1º ao 5º lugar no sorteio
                    </p>
                  </div>
                </div>
                <span className="rounded-md bg-[#F09010] px-2 py-0.5 font-mono text-xs font-bold text-[#121110]">
                  R$ 10/cota
                </span>
              </div>

              <ol className="space-y-2.5">
                {prizes.map((prize) => {
                  const isFirst = prize.place === 1;
                  return (
                    <li
                      key={prize.place}
                      className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                        isFirst
                          ? 'border-[#F09010]/60 bg-gradient-to-r from-[#F09010]/15 to-[#D95B00]/10'
                          : 'border-white/10 bg-[#26221F]/70'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-display text-xs font-bold ${
                          isFirst
                            ? 'bg-[#F09010] text-[#121110]'
                            : 'bg-[#121110] text-[#F09010] ring-1 ring-white/10'
                        }`}
                      >
                        {prize.place}º
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#FAF7F2]">
                          {prize.title}
                        </p>
                        {prize.partner && (
                          <p className="text-[11px] text-[#A8A29E]">
                            Apoio: {prize.partner}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-4 space-y-1.5 rounded-lg border border-[#F09010]/30 bg-[#F09010]/10 px-3 py-2 text-xs text-[#FBBF24]">
                <p>
                  <strong>Observação:</strong> o frete para envio do prêmio é pago pelo ganhador.
                </p>
                <p>
                  <strong>Jogos da GGGSTORE:</strong> qualquer jogo, exceto FIFA / EA FC (não
                  contemplados).
                </p>
                <p>
                  <strong>Todos os jogos são em conta compartilhada.</strong>
                </p>
              </div>
            </aside>
          </div>

          {/* Sponsors Bar */}
          <section
            aria-label="Patrocinadores"
            className="mt-8 rounded-2xl border border-white/15 bg-[#121110]/90 p-4 backdrop-blur-sm sm:p-5"
          >
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-[#FAF7F2] sm:text-base">
                Patrocinadores
              </h2>
              <span className="text-xs text-[#A8A29E]">
                Apoio oficial desta ação beneficente
              </span>
            </div>

            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {sponsors.map((sponsor) => {
                const isLight = sponsor.theme === 'light';
                return (
                  <li key={sponsor.url}>
                    <a
                      href={sponsor.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Visitar patrocinador ${sponsor.name} (abre em nova aba)`}
                      className={`group relative flex h-24 items-center justify-center rounded-xl border px-5 py-3 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F09010] sm:h-28 ${
                        isLight
                          ? 'border-white/25 bg-white hover:border-[#F09010]'
                          : 'border-white/15 bg-black hover:border-[#F09010]/80'
                      }`}
                    >
                      <img
                        src={sponsor.logo}
                        alt={sponsor.name}
                        loading="eager"
                        className="max-h-16 w-auto max-w-[85%] object-contain transition-transform duration-200 group-hover:scale-[1.03] sm:max-h-20"
                      />
                      <ExternalLink
                        aria-hidden="true"
                        className={`absolute right-2.5 top-2.5 h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 ${
                          isLight ? 'text-[#121110]/70' : 'text-[#FAF7F2]/75'
                        }`}
                      />
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </header>
  );
}
