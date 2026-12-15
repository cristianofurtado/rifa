import type { PrizeItem, SponsorItem } from '../types/raffle';

const viteEnv: Record<string, string | undefined> =
  (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {};

/**
 * ============================================================================
 * CONFIGURAÇÃO CENTRAL DA RIFA — EDITE AQUI OS DADOS DO ORGANIZADOR
 * ============================================================================
 * Centraliza chave Pix, dados do recebedor, contatos para comprovante,
 * premiação, regras do sorteio e senha/PIN do painel administrativo.
 * Você também pode sobrescrever via variáveis VITE_* no arquivo .env.
 */
export const RAFFLE_CONFIG = {
  channel: {
    name: 'Bate Papo Nerd',
    tagline: 'Ação Entre Amigos Beneficente',
    goalTitle: 'Rifa Beneficente — Apoie o Canal Bate Papo Nerd',
    goalDescription:
      'Toda a arrecadação desta ação entre amigos é destinada ao Canal Bate Papo Nerd. Transparência total em cada cota.',
    mascotLogo: '/assets/logo-mascot.png',
    wordmarkLogo: '/assets/logo-wordmark.png',
    bannerImage: '/assets/banner-circuit.jpg',
  },

  raffle: {
    totalNumbers: 100, // Números de 00 a 99
    ticketPrice: 10, // Valor fixo em Reais (R$ 10,00)
    drawDateLabel: 'Dia 23/12 às 20h — Ao vivo na Twitch',
    drawStreamUrl: 'https://www.twitch.tv/batepaponerdofc',
    drawStreamLabel: 'twitch.tv/batepaponerdofc',
    drawCriteria:
      'Sorteio transparente ao vivo no dia 23/12 às 20h na Twitch do canal Bate Papo Nerd (com conferência pública da lista de cotas pagas).',
    reservationHoldHours: 24,
  },

  prizes: [
    {
      place: 1,
      title: 'Mousepad Gamer (até 90×40 cm) + 1 jogo da GGGSTORE',
      partner: 'Bate Papo Nerd',
    },
    {
      place: 2,
      title: 'Camisa oficial do Bate Papo Nerd + 1 jogo da GGGSTORE',
      partner: 'Bate Papo Nerd',
    },
    {
      place: 3,
      title: 'Chaveiro do Bate Papo Nerd + 1 jogo da GGGSTORE',
      partner: 'Bate Papo Nerd & GGGSTORE',
    },
    {
      place: 4,
      title: '2 jogos do canal GGGSTORE',
      partner: 'GGGSTORE',
    },
    {
      place: 5,
      title: '1 jogo do canal GGGSTORE',
      partner: 'GGGSTORE',
    },
  ] satisfies PrizeItem[],

  sponsors: [
    {
      name: 'GGG Store',
      url: 'https://www.gggstore.com.br/',
      logo: '/assets/sponsors/sponsor-1-gggstore.png',
      theme: 'dark',
      aspect: 'compact',
      headline: 'Os jogos dos 5 prêmios desta rifa vêm daqui.',
      highlight: 'Turbine sua biblioteca.',
      sublabel: 'Parceira oficial Bate Papo Nerd',
      ctaLabel: 'Visitar loja',
      domainLabel: 'gggstore.com.br',
    },
    {
      name: 'Headglitch — Parceiro Bate Papo Nerd',
      url: 'https://headglitch.com.br/parceiros/bate-papo-nerd',
      logo: '/assets/sponsors/sponsor-2-headglitch-parceiros.jpg',
      theme: 'light',
      aspect: 'wide',
      headline: 'Espaço oficial da comunidade na loja.',
      highlight: 'Coleção Bate Papo Nerd.',
      sublabel: 'Página exclusiva de parceria',
      ctaLabel: 'Ver parceria',
      domainLabel: 'headglitch.com.br/parceiros',
    },
    {
      name: 'Headglitch',
      url: 'https://headglitch.com.br/',
      logo: '/assets/sponsors/sponsor-3-headglitch.jpg',
      theme: 'dark',
      aspect: 'wide',
      headline: 'Vestuário nerd e cultura gamer.',
      highlight: 'Conheça a loja completa.',
      sublabel: 'Apoio oficial à ação solidária',
      ctaLabel: 'Acessar site',
      domainLabel: 'headglitch.com.br',
    },
  ] satisfies SponsorItem[],

  pix: {
    /**
     * Chave Pix do recebedor (CPF/CNPJ apenas números, +55DDDNUMERO, e-mail ou chave aleatória EVP).
     */
    key: viteEnv.VITE_PIX_KEY ?? 'c5e115ec-0ef4-4e46-8853-c261bc43d81d',
    /** Nome do recebedor exibido no app do banco (máx. 25 caracteres sem acentos) */
    merchantName: viteEnv.VITE_PIX_MERCHANT_NAME ?? 'CRISTIANO F DOS SANTOS',
    /** Cidade do recebedor (máx. 15 caracteres sem acentos) */
    merchantCity: viteEnv.VITE_PIX_MERCHANT_CITY ?? 'LAURO DE FREI',
    /** Prefixo usado no identificador da transação (txid) */
    txidPrefix: 'BPN',
  },

  contact: {
    /** Número WhatsApp com DDI + DDD (somente dígitos) para envio de comprovantes */
    whatsappNumber: viteEnv.VITE_WHATSAPP_NUMBER ?? '5571987822230',
    /** Link de convite ou canal do Discord para envio de comprovantes */
    discordUrl: viteEnv.VITE_DISCORD_URL ?? 'https://discord.com/invite/ZtynVHjZpg',
    /** Usuário/canal exibido como referência para Discord */
    discordLabel: 'Discord Bate Papo Nerd',
  },

  storage: {
    /**
     * Provedor de dados local para utilitários/testes unitários.
     * Em execução web, o estado oficial e o painel Admin usam a API do servidor (/api/*).
     */
    provider: 'localStorage' as 'localStorage' | 'supabase' | 'firebase',
    localStorageKey: 'bpn_rifa_reservations_v1',
  },
} as const;
