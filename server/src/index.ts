import { isValidRoomCode, normalizeRoomCode, type RoomMode } from '../../src/online/protocol.ts';
import { resolveIdentity } from './auth.ts';
import { DeviceQuota } from './quota-do.ts';
import { GameRoom, type Env } from './room-do.ts';
import { generateRoomCode } from './room-logic.ts';

export { GameRoom, DeviceQuota };

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Device-Token',
};

function withCors(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    headers.set(k, v);
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

async function resolveDeviceQuotaKey(request: Request): Promise<string> {
  const rawToken = request.headers.get('X-Device-Token');
  if (rawToken) {
    const resolved = await resolveIdentity(rawToken);
    if (resolved) return `tok:${resolved.playerId}`;
  }
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) return `ip:${ip}`;
  return 'ip:local';
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS' && url.pathname.startsWith('/api/')) {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // Create a new room with an unambiguous 5-char code (rate-limited per device)
    if (request.method === 'POST' && url.pathname === '/api/rooms') {
      const quotaKey = await resolveDeviceQuotaKey(request);
      const quotaStub = env.QUOTA.getByName(quotaKey);
      const quotaRes = await quotaStub.fetch('https://quota.internal/check', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      });
      if (quotaRes.status === 429) {
        const q = (await quotaRes.json().catch(() => ({}))) as { retryAfterSec?: number };
        return withCors(
          Response.json(
            {
              error: 'Too many rooms created from this device. Please wait before making another.',
              retryAfterSec: q.retryAfterSec ?? 60,
            },
            { status: 429 },
          ),
        );
      }

      const body = (await request.json().catch(() => ({}))) as {
        mode?: RoomMode;
        maxPlayers?: number;
        roster?: string[];
      };

      for (let attempt = 0; attempt < 8; attempt++) {
        const code = generateRoomCode();
        const stub = env.ROOMS.getByName(code);
        const initRes = await stub.fetch('https://room.internal/init', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            code,
            mode: body.mode === 'remote' ? 'remote' : 'table',
            maxPlayers: body.maxPlayers,
            roster: body.roster,
          }),
        });
        if (initRes.status === 409) continue;
        const data = (await initRes.json()) as {
          code: string;
          mode: RoomMode;
          maxPlayers: number;
          roster: string[];
        };
        return withCors(
          Response.json(
            {
              ...data,
              joinPath: `/?join=${data.code}`,
            },
            { status: initRes.status },
          ),
        );
      }

      return withCors(Response.json({ error: 'Could not allocate room code.' }, { status: 503 }));
    }

    // Public room lookup
    const infoMatch = url.pathname.match(/^\/api\/rooms\/([^/]+)$/);
    if (request.method === 'GET' && infoMatch) {
      const code = normalizeRoomCode(decodeURIComponent(infoMatch[1]));
      if (!isValidRoomCode(code)) {
        return withCors(Response.json({ error: 'Invalid room code.' }, { status: 400 }));
      }
      const stub = env.ROOMS.getByName(code);
      const res = await stub.fetch('https://room.internal/info');
      return withCors(res);
    }

    // WebSocket upgrade for a room
    const wsMatch = url.pathname.match(/^\/ws\/([^/]+)$/);
    if (wsMatch) {
      const code = normalizeRoomCode(decodeURIComponent(wsMatch[1]));
      if (!isValidRoomCode(code)) {
        return new Response('Invalid room code.', { status: 400 });
      }
      if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
        return new Response('Expected WebSocket upgrade.', { status: 426 });
      }
      const stub = env.ROOMS.getByName(code);
      return stub.fetch('https://room.internal/ws', request);
    }

    // Static test page assets
    return env.ASSETS.fetch(request);
  },
};
