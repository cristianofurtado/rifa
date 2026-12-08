import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApp } from './app.js';
import { loadServerConfig } from './config.js';
import { createRaffleStore } from './db/createStore.js';

const config = loadServerConfig();
const store = createRaffleStore(config);
const app = createApp(config, store);

// Serve production Vite build when present
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      next();
      return;
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(config.port, '127.0.0.1', () => {
  console.log(
    JSON.stringify({
      event: 'server_started',
      url: `http://127.0.0.1:${config.port}`,
      storageMode: store.mode,
      ...(store.mode === 'json'
        ? {
            dbFile: config.dbFile,
            paidJsonFile: config.paidJsonFile,
            reportFile: config.reportFile,
          }
        : {
            d1DatabaseId: config.d1?.databaseId,
          }),
    })
  );
});
