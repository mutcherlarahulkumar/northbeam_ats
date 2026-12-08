import { parse } from 'csv-parse/sync';
import ExcelJS from 'exceljs';

/** One source row as landed: header/key names unchanged, values not trimmed or cast. */
export type RawRecord = Record<string, unknown>;

/** CSV: header row becomes the keys; every value stays the exact string from the file. */
export function readCsv(bytes: Buffer): RawRecord[] {
  // bom: strips a byte-order mark (encoding, not data) so it doesn't end up in the first header name.
  // No trim, no cast. A row with the wrong column count throws instead of landing silently.
  return parse(bytes, { columns: true, bom: true }) as RawRecord[];
}

/** JSON: must be an array of objects; values stay as parsed (numbers stay numbers, null stays null). */
export function readJson(bytes: Buffer): RawRecord[] {
  const data: unknown = JSON.parse(bytes.toString('utf8'));
  if (!Array.isArray(data) || !data.every((r) => typeof r === 'object' && r !== null && !Array.isArray(r))) {
    throw new Error('JSON source must be an array of objects');
  }
  return data as RawRecord[];
}

/**
 * xlsx: first sheet, row 1 is the header. Text cells as-is, number cells as String(n), empty cells null.
 * Any other cell type (date, formula, rich text, ...) throws, so nothing is converted without us noticing.
 */
export async function readXlsx(bytes: Buffer): Promise<RawRecord[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(bytes as unknown as ArrayBuffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error('xlsx has no worksheet');

  const header = new Map<number, string>();
  sheet.getRow(1).eachCell((cell, col) => {
    const name = cellValue(cell);
    if (name === null) throw new Error(`Empty header cell at ${cell.address}`);
    header.set(col, name);
  });

  const rows: RawRecord[] = [];
  for (let r = 2; r <= sheet.rowCount; r++) {
    const row = sheet.getRow(r);
    const record: RawRecord = {};
    for (const [col, name] of header) record[name] = cellValue(row.getCell(col));
    rows.push(record);
  }
  return rows;
}

function cellValue(cell: ExcelJS.Cell): string | null {
  switch (cell.type) {
    case ExcelJS.ValueType.Null:
      return null;
    case ExcelJS.ValueType.String:
      return cell.value as string;
    case ExcelJS.ValueType.Number:
      return String(cell.value);
    default:
      throw new Error(`Unsupported xlsx cell type ${cell.type} at ${cell.address}`);
  }
}
