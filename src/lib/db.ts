import postgres from 'postgres';

const g = globalThis as unknown as { __sql?: postgres.Sql };

/** Shared connection pool (one per server process), created on first use. */
export function db(): postgres.Sql {
  if (!g.__sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set');
    // Neon's pooled URL (host contains "-pooler") runs PgBouncer in transaction mode, so no
    // named prepared statements; on Vercel each function instance keeps only a few connections.
    const pooled = /-pooler\./.test(url);
    g.__sql = postgres(url, {
      max: process.env.VERCEL ? 3 : 10,
      idle_timeout: process.env.VERCEL ? 10 : 30,
      prepare: !pooled,
    });
  }
  return g.__sql;
}

/**
 * Run writes inside a transaction tagged with the staff member and a reason,
 * so the audit_log trigger records who changed what and why.
 */
export async function withActor<T>(
  actorId: string | null,
  reason: string,
  fn: (tx: postgres.TransactionSql) => Promise<T>,
): Promise<T> {
  return db().begin(async (tx) => {
    await tx`select set_config('app.actor_id', ${actorId ?? ''}, true),
                    set_config('app.reason', ${reason}, true)`;
    return fn(tx);
  }) as Promise<T>;
}
