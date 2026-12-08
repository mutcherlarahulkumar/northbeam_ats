import { readdir, readFile } from 'node:fs/promises';
import { ownerPool, withTransaction, type DbClient } from '../db/db.js';
import { logger } from '../utils/logger.js';

const SQL_ROOT = new URL('./sql/', import.meta.url);

/** SQL layers built after Bronze, in order. Each layer's files run in file-name order (01_, 02_, ...). */
const LAYERS = ['silver', 'gold'] as const;

/** The metric layer: one file, re-applied after Gold on every run. */
const METRICS_FILE = 'metrics.sql';

/** Rebuild every SQL layer and re-apply the metrics in one transaction: if any file fails, nothing changes. */
export async function runTransforms(): Promise<void> {
  await withTransaction(async (client) => {
    for (const layer of LAYERS) await runLayer(client, layer);
    await applyMetrics(client);
  }, ownerPool);
}

async function runLayer(client: DbClient, layer: string): Promise<void> {
  const dir = new URL(`${layer}/`, SQL_ROOT);
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();

  for (const file of files) {
    // The table name comes from our own file name (NN_<table>.sql), never from input.
    const table = /^\d+_([a-z_]+)\.sql$/.exec(file)?.[1];
    if (!table) throw new Error(`Unexpected SQL file name: ${layer}/${file}`);

    const startedMs = Date.now();
    await runFile(client, new URL(file, dir), `${layer}/${file}`);
    const { rows } = await client.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${layer}.${table}`);
    logger.info(
      { file: `${layer}/${file}`, table: `${layer}.${table}`, rows: rows[0]!.n, durationMs: Date.now() - startedMs },
      'Built table',
    );
  }
}

async function applyMetrics(client: DbClient): Promise<void> {
  const startedMs = Date.now();
  await runFile(client, new URL(METRICS_FILE, SQL_ROOT), METRICS_FILE);
  const { rows } = await client.query<{ n: number }>('SELECT count(*)::int AS n FROM metrics.catalog');
  logger.info({ file: METRICS_FILE, catalogRows: rows[0]!.n, durationMs: Date.now() - startedMs }, 'Applied metrics');
}

async function runFile(client: DbClient, url: URL, label: string): Promise<void> {
  try {
    await client.query(await readFile(url, 'utf8'));
  } catch (err) {
    // pg's message and detail can quote row values (candidate personal data), so log only structural fields.
    const { name, code, constraint, table, column } = err as Record<string, string | undefined>;
    logger.error({ file: label, errorName: name, errorCode: code, constraint, table, column }, 'SQL file failed');
    throw err;
  }
}
