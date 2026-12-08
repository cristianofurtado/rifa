import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApp } from './app';
import { loadServerConfig } from './config';
import { JsonRaffleStore } from './db/jsonStore';

const config = loadServerConfig();
const store = new JsonRaffleStore({
  dbFile: config.dbFile,
  reportFile: config.reportFile,
  paidJsonFile: config.paidJsonFile,
  totalNumbers: config.totalNumbers,
  ticketPrice: config.ticketPrice,
  channelName: config.channelName,
});

const app = createApp(config, store);

// Serve production Vite build when present
const distDir = path.resolve(process.cwd(), 'dist');
if (config.isProduction && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(config.port, '127.0.0.1', () => {
  console.log(
    JSON.stringify({
      event: 'server_started',
      url: `http://127.0.0.1:${config.port}`,
      dbFile: config.dbFile,
      reportFile: config.reportFile,
    })
  );
});
