import { readdir, readFile } from 'node:fs/promises';
import { withTransaction, type DbClient } from '../db/db.js';
import { logger } from '../utils/logger.js';

const SQL_ROOT = new URL('./sql/', import.meta.url);

/** SQL layers built after Bronze, in order. Each layer's files run in file-name order (01_, 02_, ...). */
const LAYERS = ['silver', 'gold'] as const;

/** Rebuild every SQL layer in one transaction: if any file fails, nothing changes. */
export async function runTransforms(): Promise<void> {
  await withTransaction(async (client) => {
    for (const layer of LAYERS) await runLayer(client, layer);
  });
}

async function runLayer(client: DbClient, layer: string): Promise<void> {
  const dir = new URL(`${layer}/`, SQL_ROOT);
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();

  for (const file of files) {
    // The table name comes from our own file name (NN_<table>.sql), never from input.
    const table = /^\d+_([a-z_]+)\.sql$/.exec(file)?.[1];
    if (!table) throw new Error(`Unexpected SQL file name: ${layer}/${file}`);

    const startedMs = Date.now();
    try {
      await client.query(await readFile(new URL(file, dir), 'utf8'));
    } catch (err) {
      // pg's message and detail can quote row values (candidate personal data), so log only structural fields.
      const { name, code, constraint, table: errTable, column } = err as Record<string, string | undefined>;
      logger.error({ file: `${layer}/${file}`, errorName: name, errorCode: code, constraint, errTable, column }, 'SQL layer file failed');
      throw err;
    }
    const { rows } = await client.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${layer}.${table}`);
    logger.info(
      { file: `${layer}/${file}`, table: `${layer}.${table}`, rows: rows[0]!.n, durationMs: Date.now() - startedMs },
      'Built table',
    );
  }
}
