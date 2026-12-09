import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ownerPool, query, withTransaction } from '../db/db.js';
import { logger } from '../utils/logger.js';
import { readCsv, readJson, readXlsx, type RawRecord } from './readers.js';

/** Source file -> bronze table. Table names are only ever taken from this list, never from input. */
export const SOURCES = [
  { file: 'candidates.csv', table: 'candidates', read: readCsv },
  { file: 'applications.csv', table: 'applications', read: readCsv },
  { file: 'stage_events.csv', table: 'stage_events', read: readCsv },
  { file: 'requisitions.json', table: 'requisitions', read: readJson },
  { file: 'users.json', table: 'users', read: readJson },
  { file: 'interviews.json', table: 'interviews', read: readJson },
  { file: 'offers.xlsx', table: 'offers', read: readXlsx },
] as const satisfies readonly {
  file: string;
  table: string;
  read: (bytes: Buffer) => RawRecord[] | Promise<RawRecord[]>;
}[];

type Source = (typeof SOURCES)[number];

export interface FileLoadResult {
  file: string;
  table: string;
  batchId: string;
  rowsRead: number;
  rowsInserted: number;
}

/** Land every source file in its bronze table. Stops at the first file that fails. */
export async function loadBronze(dataDir: string): Promise<FileLoadResult[]> {
  const results: FileLoadResult[] = [];
  for (const source of SOURCES) results.push(await loadFile(dataDir, source));
  return results;
}

async function loadFile(dataDir: string, { file, table, read }: Source): Promise<FileLoadResult> {
  const startedMs = Date.now();
  let batchId: string | undefined;
  try {
    const bytes = await readFile(path.join(dataDir, file));
    const sha256 = createHash('sha256').update(bytes).digest('hex');

    // Committed on its own, before the data transaction, so a failed load still leaves a record.
    const [log] = await query<{ batch_id: string }>(
      `INSERT INTO bronze.load_log (source_file, file_sha256, status)
       VALUES ($1, $2, 'running') RETURNING batch_id`,
      [file, sha256],
      ownerPool,
    );
    batchId = log!.batch_id;
    const id = batchId;

    const rows = await read(bytes);
    const rowsInserted = await withTransaction(async (client) => {
      // _source_row = 1-based position among data rows (header excluded), from WITH ORDINALITY.
      const inserted = await client.query(
        `INSERT INTO bronze.${table} (raw, _source_file, _source_row, _file_sha256, _batch_id)
         SELECT r.value, $2, r.ord::int, $3, $4
         FROM jsonb_array_elements($1::jsonb) WITH ORDINALITY AS r(value, ord)
         ON CONFLICT (_source_file, _file_sha256, _source_row) DO NOTHING`,
        [JSON.stringify(rows), file, sha256, id],
      );
      const count = inserted.rowCount ?? 0;
      await client.query(
        `UPDATE bronze.load_log
         SET rows_read = $2, rows_inserted = $3, finished_at = now(), status = 'succeeded'
         WHERE batch_id = $1`,
        [id, rows.length, count],
      );
      return count;
    }, ownerPool);

    logger.info(
      { file, table, batchId, rowsRead: rows.length, rowsInserted, durationMs: Date.now() - startedMs },
      'Loaded bronze file',
    );
    return { file, table, batchId: id, rowsRead: rows.length, rowsInserted };
  } catch (err) {
    if (batchId) {
      await query(`UPDATE bronze.load_log SET finished_at = now(), status = 'failed' WHERE batch_id = $1`, [batchId], ownerPool);
    }
    // Name and code only: parser messages can quote source text, which may be candidate personal data.
    const { name, code } = err as { name?: string; code?: string };
    logger.error({ file, table, batchId, errorName: name, errorCode: code }, 'Bronze file load failed');
    throw err;
  }
}
