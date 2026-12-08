import fs from 'node:fs';
import path from 'node:path';
import { RAFFLE_CONFIG } from '../src/config/raffleConfig.js';

export interface D1Credentials {
  accountId: string;
  databaseId: string;
  apiToken: string;
}

export interface ServerConfig {
  port: number;
  adminUser: string;
  adminPassword: string;
  sessionSecret: string;
  dbFile: string;
  reportFile: string;
  paidJsonFile: string;
  d1?: D1Credentials;
  ticketPrice: number;
  totalNumbers: number;
  channelName: string;
  isProduction: boolean;
  isVercel: boolean;
}

export function loadServerConfig(): ServerConfig {
  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envPath);
  }

  const adminUser = process.env.ADMIN_USER?.trim();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  const sessionSecret = process.env.SESSION_SECRET?.trim();

  if (!adminUser || !adminPassword || !sessionSecret) {
    throw new Error(
      'Variáveis ADMIN_USER, ADMIN_PASSWORD e SESSION_SECRET devem estar definidas nas variáveis de ambiente.'
    );
  }

  if (
    sessionSecret.length < 32 ||
    sessionSecret === 'gere-uma-chave-aleatoria-com-32-bytes-ou-mais'
  ) {
    throw new Error('SESSION_SECRET deve ter ao menos 32 caracteres aleatórios.');
  }

  const cfAccountId = process.env.D1_ACCOUNT_ID?.trim();
  const cfDatabaseId = process.env.D1_DATABASE_ID?.trim();
  const cfApiToken = process.env.D1_API_TOKEN?.trim();
  const isVercel = Boolean(process.env.VERCEL);

  let d1: D1Credentials | undefined;
  if (cfAccountId && cfDatabaseId && cfApiToken) {
    d1 = {
      accountId: cfAccountId,
      databaseId: cfDatabaseId,
      apiToken: cfApiToken,
    };
  } else if (isVercel) {
    throw new Error(
      'Na Vercel é obrigatório configurar D1_ACCOUNT_ID, D1_DATABASE_ID e D1_API_TOKEN.'
    );
  }

  const dbFile = path.resolve(process.cwd(), process.env.DB_FILE || 'data/raffle-db.json');
  const reportFile = path.resolve(
    process.cwd(),
    process.env.REPORT_FILE || 'data/relatorio-pagos.html'
  );
  const paidJsonFile = path.join(path.dirname(dbFile), 'pagos.json');

  return {
    port: Number(process.env.PORT || 3001),
    adminUser,
    adminPassword,
    sessionSecret,
    dbFile,
    reportFile,
    paidJsonFile,
    d1,
    ticketPrice: RAFFLE_CONFIG.raffle.ticketPrice,
    totalNumbers: RAFFLE_CONFIG.raffle.totalNumbers,
    channelName: RAFFLE_CONFIG.channel.name,
    isProduction: process.env.NODE_ENV === 'production' || isVercel,
    isVercel,
  };
}
