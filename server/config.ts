import fs from 'node:fs';
import path from 'node:path';
import { RAFFLE_CONFIG } from '../src/config/raffleConfig';

export interface ServerConfig {
  port: number;
  adminUser: string;
  adminPassword: string;
  sessionSecret: string;
  dbFile: string;
  reportFile: string;
  paidJsonFile: string;
  ticketPrice: number;
  totalNumbers: number;
  channelName: string;
  isProduction: boolean;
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
      'Variáveis ADMIN_USER, ADMIN_PASSWORD e SESSION_SECRET devem estar definidas no arquivo .env.'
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
    ticketPrice: RAFFLE_CONFIG.raffle.ticketPrice,
    totalNumbers: RAFFLE_CONFIG.raffle.totalNumbers,
    channelName: RAFFLE_CONFIG.channel.name,
    isProduction: process.env.NODE_ENV === 'production',
  };
}
