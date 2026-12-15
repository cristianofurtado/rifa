import type { CSSProperties } from 'react';
import { ArrowRight, Award, Calendar, ExternalLink, ShieldCheck, FileText } from 'lucide-react';
import { RAFFLE_CONFIG } from '../config/raffleConfig';
import type { RaffleStats, SponsorItem } from '../types/raffle';
import { formatCurrencyBRL } from '../utils/formatters';

interface HeaderHeroProps {
  stats: RaffleStats;
  onOpenRules: () => void;
}

interface VerticalSponsorCardProps {
  sponsor: SponsorItem;
  index: number;
  variant: 'tall' | 'stacked';
}

function VerticalSponsorCard({ sponsor, index, variant }: VerticalSponsorCardProps) {
  const isLight = sponsor.theme === 'light';
  const isTall = variant === 'tall';
  const cardStyle = {
    animationDelay: `${index * 100}ms`,
    '--sheen-delay': `${index * 0.9}s`,
  } as CSSProperties;

  return (
    <a
      href={sponsor.url}
      target="_blank"
      rel="noopener noreferrer"
      title={sponsor.name}
      aria-label={`Patrocinador ${sponsor.name} — ${sponsor.ctaLabel} (abre em nova aba)`}
      style={cardStyle}
      className={`sponsor-card-anim sponsor-sheen group relative flex flex-1 flex-col justify-between overflow-hidden rounded-2xl border transition-all duration-300 ease-out hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F09010] ${
        isTall ? 'p-4 2xl:p-5' : 'p-3.5 2xl:p-4'
      } ${
        isLight
          ? 'sponsor-sheen-light border-[#F09010]/45 bg-white text-[#121110] shadow-[0_14px_32px_-12px_rgba(0,0,0,0.75)] hover:border-[#F09010] hover:shadow-[0_18px_36px_-12px_rgba(240,144,16,0.45)]'
          : 'border-[#F09010]/30 bg-black text-[#FAF7F2] shadow-[0_14px_32px_-12px_rgba(0,0,0,0.85)] hover:border-[#F09010] hover:shadow-[0_18px_36px_-12px_rgba(240,144,16,0.45)]'
      }`}
    >
      {isTall && !isLight && (
        <span
          aria-hidden="true"
          className="sponsor-halftone-top pointer-events-none absolute inset-x-0 top-0 z-20 h-14"
        />
      )}
      <span
        aria-hidden="true"
        className={`sponsor-halftone-bottom pointer-events-none absolute inset-x-0 bottom-0 z-20 ${
          isTall ? 'h-16' : 'h-10'
        }`}
      />

      {/* Logo Stage */}
      <div
        className={`relative z-10 flex w-full items-center justify-center ${
          isTall ? 'pt-3 pb-2' : 'py-1'
        }`}
      >
        <span className="flex w-full items-center justify-center transition-transform duration-300 ease-out group-hover:scale-108 group-focus-visible:scale-108">
          <img
            src={sponsor.logo}
            alt={sponsor.name}
            loading="eager"
            style={{ animationDelay: `${index * 0.55}s` }}
            className={`sponsor-logo-anim w-auto object-contain select-none ${
              isTall
                ? 'h-24 max-w-[94%] 2xl:h-28'
                : 'h-7 max-w-[94%] 2xl:h-8'
            }`}
          />
        </span>
      </div>

      {/* Editorial Copy Block */}
      <div className={`relative z-10 ${isTall ? 'space-y-3' : 'space-y-2'}`}>
        <p
          className={`font-display font-bold leading-snug tracking-tight ${
            isTall ? 'text-[15px] 2xl:text-[17px]' : 'text-xs 2xl:text-[13px]'
          } ${isLight ? 'text-[#121110]' : 'text-[#FAF7F2]'}`}
        >
          {sponsor.headline}{' '}
          <span className={`block ${isLight ? 'text-[#B45309]' : 'text-[#FBBF24]'}`}>
            {sponsor.highlight}
          </span>
        </p>

        <span
          aria-hidden="true"
          className={`block h-0.5 rounded-full bg-[#F09010] ${isTall ? 'w-7' : 'w-5'}`}
        />

        <p
          className={`text-[11px] leading-snug ${
            isLight ? 'text-[#57534E]' : 'text-[#C7BFB8]'
          }`}
        >
          {sponsor.sublabel}
        </p>
      </div>

      {/* CTA & Partner Footer */}
      <div className={`relative z-30 ${isTall ? 'space-y-3 pt-2' : 'pt-1.5'}`}>
        <span
          className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 font-bold transition-all duration-200 ${
            isTall ? 'py-2 text-xs' : 'py-1.5 text-[11px]'
          } ${
            isLight
              ? 'bg-[#121110] text-[#FAF7F2] group-hover:bg-[#F09010] group-hover:text-[#121110]'
              : 'bg-[#F09010] text-[#121110] group-hover:bg-[#FBBF24]'
          }`}
        >
          <span>{sponsor.ctaLabel}</span>
          <ArrowRight
            className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>

        {isTall && (
          <p className="text-center text-[11px] font-medium text-[#C7BFB8]">
            {sponsor.domainLabel}
          </p>
        )}
      </div>

      {/* Subtle Edge Bezel */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-20 rounded-[15px] ${
          isLight
            ? 'shadow-[inset_0_0_22px_rgba(240,144,16,0.14)] ring-1 ring-inset ring-[#121110]/10'
            : 'shadow-[inset_0_0_24px_rgba(240,144,16,0.12)] ring-1 ring-inset ring-white/[0.08]'
        }`}
      />
    </a>
  );
}

export function HeaderHero({ stats, onOpenRules }: HeaderHeroProps) {
  const { channel, raffle, prizes, sponsors } = RAFFLE_CONFIG;
  const [leftSponsor, ...rightSponsors] = sponsors;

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
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9 xl:max-w-[1720px] xl:px-6 2xl:px-10">
          <div className="xl:grid xl:grid-cols-[176px_minmax(0,1fr)_176px] xl:items-stretch xl:gap-6 2xl:grid-cols-[214px_minmax(0,72rem)_214px] 2xl:justify-between 2xl:gap-8">
            {/* Desktop Left Lateral Skyscraper (#1 GGG Store) */}
            {leftSponsor && (
              <aside
                aria-label={`Patrocinador ${leftSponsor.name}`}
                className="hidden xl:flex xl:flex-col"
              >
                <VerticalSponsorCard sponsor={leftSponsor} index={0} variant="tall" />
              </aside>
            )}

            {/* Center Hero Content */}
            <div className="min-w-0">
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
                  <div className="min-w-0 flex-1 text-xs leading-relaxed text-[#D6D3D1] sm:text-sm">
                    <p className="font-semibold text-[#FAF7F2]">
                      Sorteio: {raffle.drawDateLabel}
                    </p>
                    <p className="mt-0.5 text-[#A8A29E]">{raffle.drawCriteria}</p>
                    <a
                      href={raffle.drawStreamUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#F09010]/40 bg-[#F09010]/10 px-2.5 py-1 text-xs font-semibold text-[#FBBF24] transition hover:border-[#F09010] hover:bg-[#F09010]/20 hover:text-[#FAF7F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F09010]"
                    >
                      <span>Assistir na Twitch ({raffle.drawStreamLabel})</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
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

              {/* Mobile & Tablet Horizontal Sponsors Strip (hidden on xl+ where vertical lateral rails appear) */}
              <section
                aria-label="Patrocinadores"
                className="mt-5 border-t border-white/10 pt-4 sm:mt-6 sm:pt-5 xl:hidden"
              >
                <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
                  <div className="flex items-baseline justify-between gap-3 lg:shrink-0 lg:flex-col lg:items-start lg:gap-0.5">
                    <h2 className="font-display text-sm font-bold tracking-tight text-[#FAF7F2]">
                      Patrocinadores
                    </h2>
                    <p className="text-xs text-[#C7BFB8]">
                      Apoio oficial desta ação beneficente
                    </p>
                  </div>

                  <ul className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:max-w-[780px]">
                    {sponsors.map((sponsor, idx) => {
                      const isLight = sponsor.theme === 'light';
                      const isCompact = sponsor.aspect === 'compact';
                      const cardStyle = {
                        animationDelay: `${idx * 90}ms`,
                        '--sheen-delay': `${idx * 0.85}s`,
                      } as CSSProperties;

                      return (
                        <li
                          key={sponsor.url}
                          style={cardStyle}
                          className="sponsor-card-anim"
                        >
                          <a
                            href={sponsor.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={sponsor.name}
                            aria-label={`Visitar patrocinador ${sponsor.name} (abre em nova aba)`}
                            style={cardStyle}
                            className={`sponsor-sheen group relative flex h-[52px] items-center justify-center overflow-hidden rounded-xl border px-4 transition-all duration-300 ease-out hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F09010] sm:h-[56px] ${
                              isLight
                                ? 'sponsor-sheen-light border-[#F09010]/40 bg-white shadow-[0_6px_18px_-8px_rgba(0,0,0,0.75)] hover:border-[#F09010] hover:shadow-[0_12px_26px_-10px_rgba(240,144,16,0.5)]'
                                : 'border-[#F09010]/30 bg-black shadow-[0_6px_18px_-8px_rgba(0,0,0,0.85)] hover:border-[#F09010] hover:shadow-[0_12px_26px_-10px_rgba(240,144,16,0.5)]'
                            }`}
                          >
                            <span className="relative z-10 flex w-full items-center justify-center transition-transform duration-300 ease-out group-hover:scale-110 group-focus-visible:scale-110">
                              <img
                                src={sponsor.logo}
                                alt={sponsor.name}
                                loading="eager"
                                style={{ animationDelay: `${idx * 0.55}s` }}
                                className={`sponsor-logo-anim w-auto object-contain select-none ${
                                  isCompact
                                    ? 'h-10 max-w-[80%] sm:h-11'
                                    : 'h-7 max-w-[84%] sm:h-8'
                                }`}
                              />
                            </span>

                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-0 z-20 rounded-[11px] transition-opacity duration-300 ${
                                isLight
                                  ? 'shadow-[inset_0_0_20px_rgba(240,144,16,0.14)] ring-1 ring-inset ring-[#121110]/10'
                                  : 'shadow-[inset_0_0_20px_rgba(240,144,16,0.12)] ring-1 ring-inset ring-white/[0.07]'
                              }`}
                            />

                            <ExternalLink
                              aria-hidden="true"
                              className={`absolute right-2.5 top-2 z-30 h-3 w-3 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 group-focus-visible:opacity-100 ${
                                isLight ? 'text-[#121110]/75' : 'text-[#F09010]'
                              }`}
                            />
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </section>
            </div>

            {/* Desktop Right Lateral Skyscrapers (#2 Headglitch Parceiro & #3 Headglitch Loja) */}
            {rightSponsors.length > 0 && (
              <aside
                aria-label="Patrocinadores Headglitch"
                className="hidden xl:flex xl:flex-col xl:gap-3.5"
              >
                {rightSponsors.map((sponsor, idx) => (
                  <VerticalSponsorCard
                    key={sponsor.url}
                    sponsor={sponsor}
                    index={idx + 1}
                    variant="stacked"
                  />
                ))}
              </aside>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
