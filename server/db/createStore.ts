import type { ServerConfig } from '../config.js';
import { D1RaffleStore } from './d1Store.js';
import { JsonRaffleStore } from './jsonStore.js';
import type { RaffleStore } from './types.js';

export function createRaffleStore(config: ServerConfig): RaffleStore {
  if (config.d1) {
    return new D1RaffleStore({
      accountId: config.d1.accountId,
      databaseId: config.d1.databaseId,
      apiToken: config.d1.apiToken,
      totalNumbers: config.totalNumbers,
      ticketPrice: config.ticketPrice,
      channelName: config.channelName,
    });
  }

  return new JsonRaffleStore({
    dbFile: config.dbFile,
    reportFile: config.reportFile,
    paidJsonFile: config.paidJsonFile,
    totalNumbers: config.totalNumbers,
    ticketPrice: config.ticketPrice,
    channelName: config.channelName,
  });
}
