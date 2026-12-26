import { DurableObject } from 'cloudflare:workers';
import { MAX_ROOMS_PER_DEVICE_PER_HOUR } from '../../src/online/protocol.ts';
import { checkRoomCreationQuota } from './room-logic.ts';

/** Per-device SQLite Durable Object limiting how many rooms one device can create per hour. */
export class DeviceQuota extends DurableObject<Record<string, unknown>> {
  constructor(ctx: DurableObjectState, env: Record<string, unknown>) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS creations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          ts INTEGER NOT NULL
        )
      `);
    });
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== 'POST' || url.pathname !== '/check') {
      return new Response('Not found', { status: 404 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      limit?: number;
      windowMs?: number;
    };
    const limit =
      typeof body.limit === 'number' && Number.isFinite(body.limit) && body.limit > 0
        ? Math.floor(body.limit)
        : MAX_ROOMS_PER_DEVICE_PER_HOUR;
    const windowMs =
      typeof body.windowMs === 'number' && Number.isFinite(body.windowMs) && body.windowMs > 0
        ? Math.floor(body.windowMs)
        : 3_600_000;

    const now = Date.now();
    const rows = this.ctx.storage.sql
      .exec<{ ts: number }>('SELECT ts FROM creations ORDER BY ts ASC')
      .toArray();
    const result = checkRoomCreationQuota(
      rows.map((r) => r.ts),
      now,
      limit,
      windowMs,
    );

    // Prune expired entries first
    this.ctx.storage.sql.exec('DELETE FROM creations WHERE ts <= ?', now - windowMs);

    if (!result.allowed) {
      return Response.json(
        { allowed: false, remaining: 0, retryAfterSec: result.retryAfterSec },
        { status: 429 },
      );
    }

    this.ctx.storage.sql.exec('INSERT INTO creations (ts) VALUES (?)', now);
    return Response.json({
      allowed: true,
      remaining: Math.max(0, limit - result.kept.length),
      retryAfterSec: 0,
    });
  }
}
