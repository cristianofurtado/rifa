import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../server/app.js';
import { loadServerConfig } from '../server/config.js';
import { createRaffleStore } from '../server/db/createStore.js';

let cachedApp: ReturnType<typeof createApp> | null = null;

function getApp() {
  if (!cachedApp) {
    const config = loadServerConfig();
    const store = createRaffleStore(config);
    cachedApp = createApp(config, store);
  }
  return cachedApp;
}

export default function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const app = getApp();
    return app(req, res);
  } catch (err) {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/problem+json; charset=utf-8');
    res.end(
      JSON.stringify({
        type: 'about:blank',
        title: 'Configuração pendente no servidor',
        status: 503,
        detail:
          err instanceof Error
            ? err.message
            : 'Configure as variáveis de ambiente na Vercel.',
      })
    );
  }
}
