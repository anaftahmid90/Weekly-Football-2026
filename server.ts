import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const STORE_PATH = '/tmp/touchline-store.json';

interface StoredPayload {
  teams: unknown[];
  players: unknown[];
  matches: Array<{
    id: string;
    teamAId: string;
    teamBId: string;
    [key: string]: unknown;
  }>;
  darkMode?: boolean;
  updatedAt: number;
}

let memoryStore: StoredPayload | null = null;

function loadStore(): StoredPayload | null {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as StoredPayload;
      if (parsed && Array.isArray(parsed.matches) && Array.isArray(parsed.teams)) {
        memoryStore = parsed;
        return memoryStore;
      }
    }
  } catch {
    // Ignore corrupted cache file
  }
  return null;
}

function saveStore(payload: StoredPayload): void {
  memoryStore = payload;
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(payload), 'utf-8');
  } catch {
    // Ignore disk write errors in read-only environments
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '2mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  app.get('/api/state', (_req, res) => {
    const store = loadStore();
    if (!store) {
      res.status(404).json({error: 'No saved state yet'});
      return;
    }
    res.json(store);
  });

  app.put('/api/state', (req, res) => {
    const body = req.body as StoredPayload | undefined;
    if (
      !body ||
      !Array.isArray(body.teams) ||
      !Array.isArray(body.players) ||
      !Array.isArray(body.matches)
    ) {
      res.status(400).json({error: 'Invalid state payload'});
      return;
    }
    const existing = loadStore();
    const incomingUpdatedAt = typeof body.updatedAt === 'number' ? body.updatedAt : Date.now();
    if (existing && existing.updatedAt > incomingUpdatedAt && req.query.force !== 'true') {
      res.json(existing);
      return;
    }
    const nextStore: StoredPayload = {
      teams: body.teams,
      players: body.players,
      matches: body.matches,
      darkMode: body.darkMode,
      updatedAt: incomingUpdatedAt,
    };
    saveStore(nextStore);
    res.json(nextStore);
  });

  app.get('/api/live/:matchId', (req, res) => {
    const store = loadStore();
    if (!store) {
      res.status(404).json({error: 'Match not found'});
      return;
    }
    const match = store.matches.find((m) => m.id === req.params.matchId);
    if (!match) {
      res.status(404).json({error: 'Match not found'});
      return;
    }
    res.json({
      match,
      teams: store.teams,
      players: store.players,
      updatedAt: store.updatedAt,
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Touchline server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Touchline server:', err);
  process.exit(1);
});
