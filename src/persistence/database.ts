import pg from 'pg';
import type { Logger } from '../infrastructure/logger.js';
import type { ContactNote } from '../domain/contact/types.js';

const { Pool } = pg;

/** Creates a PostgreSQL pool only when a database URL is configured. */
export function createDatabase(databaseUrl: string | undefined, ssl: boolean, logger: Logger) {
  if (!databaseUrl) return null;
  const pool = new Pool({ connectionString: databaseUrl, ...(ssl ? { ssl: { rejectUnauthorized: true } } : {}), max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000 });
  pool.on('error', (error: Error) => logger.error('Unexpected PostgreSQL pool error', { error: error.message }));
  return {
    /** Saves a contact note using a parameterized query. */
    async saveContactNote(note: ContactNote): Promise<void> {
      await pool.query('INSERT INTO contact_notes (contact_name, note, created_at) VALUES ($1, $2, $3)', [note.contactName, note.note, note.createdAt]);
    },
    /** Gracefully closes the PostgreSQL connection pool. */
    async close(): Promise<void> { await pool.end(); }
  };
}

export type Database = ReturnType<typeof createDatabase>;
