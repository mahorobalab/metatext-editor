import type { CellComment } from '@metatext-editor/schema';

export interface ParsedCellCommentKey {
  dataRow: number;
  colKey: string;
}

export interface NormalizedCellComment {
  /** Raw key stored in meta.comments (e.g. "2:price" or "2:4") */
  key: string;
  dataRow: number;
  colKey: string;
  text: string;
  updatedAt?: string;
}

/**
 * Format a canonical cell comment key: "<0-based dataRow>:<colKey>".
 */
export function formatCellCommentKey(dataRow: number, colKey: string): string {
  return `${dataRow}:${colKey}`;
}

/**
 * Parse a cell comment key "<dataRow>:<colKey>" (colKey may itself contain ":").
 */
export function parseCellCommentKey(key: string): ParsedCellCommentKey | null {
  const sepIdx = key.indexOf(':');
  if (sepIdx <= 0) return null;
  const rowStr = key.slice(0, sepIdx);
  if (!/^\d+$/.test(rowStr)) return null;
  const dataRow = Number(rowStr);
  if (!Number.isSafeInteger(dataRow) || dataRow < 0) return null;
  const colKey = key.slice(sepIdx + 1);
  if (colKey.length === 0) return null;
  return { dataRow, colKey };
}

/**
 * Normalize a CellComment (plain string or object) into { text, updatedAt }.
 */
export function normalizeCellComment(
  raw: CellComment | undefined,
): { text: string; updatedAt?: string } | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === 'string') {
    return { text: raw };
  }
  if (typeof raw === 'object' && typeof raw.text === 'string') {
    return {
      text: raw.text,
      updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt.length > 0 ? raw.updatedAt : undefined,
    };
  }
  return null;
}

/**
 * Resolve a cell comment for (dataRow, colKey), with fallback to numeric colIndex key
 * (matching the lookup convention used by meta.cells).
 */
export function resolveCellComment(
  comments: Record<string, CellComment> | undefined,
  dataRow: number,
  colKey: string,
  colIndex?: number,
): NormalizedCellComment | null {
  if (!comments) return null;
  const primaryKey = formatCellCommentKey(dataRow, colKey);
  const primary = normalizeCellComment(comments[primaryKey]);
  if (primary) {
    return {
      key: primaryKey,
      dataRow,
      colKey,
      text: primary.text,
      updatedAt: primary.updatedAt,
    };
  }
  if (colIndex !== undefined && colKey !== String(colIndex)) {
    const fallbackKey = formatCellCommentKey(dataRow, String(colIndex));
    const fallback = normalizeCellComment(comments[fallbackKey]);
    if (fallback) {
      return {
        key: fallbackKey,
        dataRow,
        colKey: String(colIndex),
        text: fallback.text,
        updatedAt: fallback.updatedAt,
      };
    }
  }
  return null;
}

/**
 * Return all valid cell comments as a normalized array sorted by dataRow ascending.
 */
export function listCellComments(
  comments: Record<string, CellComment> | undefined,
): NormalizedCellComment[] {
  if (!comments) return [];
  const result: NormalizedCellComment[] = [];
  for (const [key, raw] of Object.entries(comments)) {
    const parsed = parseCellCommentKey(key);
    const norm = normalizeCellComment(raw);
    if (!parsed || !norm) continue;
    result.push({
      key,
      dataRow: parsed.dataRow,
      colKey: parsed.colKey,
      text: norm.text,
      updatedAt: norm.updatedAt,
    });
  }
  result.sort((a, b) => a.dataRow - b.dataRow || a.colKey.localeCompare(b.colKey));
  return result;
}

/**
 * Remap comments when raw data rows are deleted.
 * Returns { nextComments, changed } where nextComments is undefined if empty.
 */
export function remapCommentsOnDeleteRows(
  comments: Record<string, CellComment> | undefined,
  removedDataRows: readonly number[],
): { nextComments: Record<string, CellComment> | undefined; changed: boolean } {
  if (!comments || removedDataRows.length === 0) {
    return { nextComments: comments, changed: false };
  }
  const removedSet = new Set(removedDataRows);
  const sortedRemoved = Array.from(removedSet).sort((a, b) => a - b);
  const next: Record<string, CellComment> = {};
  let changed = false;

  for (const [key, value] of Object.entries(comments)) {
    const parsed = parseCellCommentKey(key);
    if (!parsed) {
      next[key] = value;
      continue;
    }
    if (removedSet.has(parsed.dataRow)) {
      changed = true;
      continue;
    }
    let shift = 0;
    for (const dr of sortedRemoved) {
      if (dr < parsed.dataRow) shift++;
      else break;
    }
    if (shift > 0) {
      changed = true;
      next[formatCellCommentKey(parsed.dataRow - shift, parsed.colKey)] = value;
    } else {
      next[key] = value;
    }
  }

  return {
    nextComments: Object.keys(next).length > 0 ? next : undefined,
    changed,
  };
}

/**
 * Remap comments when `count` rows are inserted at raw data row index `insertIdx`.
 */
export function remapCommentsOnInsertRows(
  comments: Record<string, CellComment> | undefined,
  insertIdx: number,
  count: number,
): { nextComments: Record<string, CellComment> | undefined; changed: boolean } {
  if (!comments || count <= 0) {
    return { nextComments: comments, changed: false };
  }
  const next: Record<string, CellComment> = {};
  let changed = false;

  for (const [key, value] of Object.entries(comments)) {
    const parsed = parseCellCommentKey(key);
    if (!parsed) {
      next[key] = value;
      continue;
    }
    if (parsed.dataRow >= insertIdx) {
      changed = true;
      next[formatCellCommentKey(parsed.dataRow + count, parsed.colKey)] = value;
    } else {
      next[key] = value;
    }
  }

  return {
    nextComments: Object.keys(next).length > 0 ? next : undefined,
    changed,
  };
}

/**
 * Remap comments when a column key is renamed.
 */
export function remapCommentsOnRenameCol(
  comments: Record<string, CellComment> | undefined,
  beforeKey: string,
  afterKey: string,
): { nextComments: Record<string, CellComment> | undefined; changed: boolean } {
  if (!comments || beforeKey === afterKey) {
    return { nextComments: comments, changed: false };
  }
  const next: Record<string, CellComment> = {};
  let changed = false;

  for (const [key, value] of Object.entries(comments)) {
    const parsed = parseCellCommentKey(key);
    if (!parsed) {
      next[key] = value;
      continue;
    }
    if (parsed.colKey === beforeKey) {
      changed = true;
      next[formatCellCommentKey(parsed.dataRow, afterKey)] = value;
    } else {
      next[key] = value;
    }
  }

  return {
    nextComments: Object.keys(next).length > 0 ? next : undefined,
    changed,
  };
}

/**
 * Remap comments when columns are deleted.
 * - When `hasHeader` is true, deletes comments whose colKey is in `deletedColKeys`.
 * - When `hasHeader` is false (numeric keys "0", "1", ...), deletes and shifts remaining numeric keys.
 */
export function remapCommentsOnDeleteCols(
  comments: Record<string, CellComment> | undefined,
  deletedActualCols: readonly number[],
  deletedColKeys: readonly string[],
  hasHeader: boolean,
): { nextComments: Record<string, CellComment> | undefined; changed: boolean } {
  if (!comments || deletedActualCols.length === 0) {
    return { nextComments: comments, changed: false };
  }
  const deletedKeySet = new Set(deletedColKeys);
  const deletedColSet = new Set(deletedActualCols);
  const sortedDeletedCols = Array.from(deletedColSet).sort((a, b) => a - b);
  const next: Record<string, CellComment> = {};
  let changed = false;

  for (const [key, value] of Object.entries(comments)) {
    const parsed = parseCellCommentKey(key);
    if (!parsed) {
      next[key] = value;
      continue;
    }
    if (hasHeader) {
      if (deletedKeySet.has(parsed.colKey)) {
        changed = true;
        continue;
      }
      next[key] = value;
    } else {
      if (/^\d+$/.test(parsed.colKey)) {
        const colIdx = Number(parsed.colKey);
        if (deletedColSet.has(colIdx)) {
          changed = true;
          continue;
        }
        let shift = 0;
        for (const dc of sortedDeletedCols) {
          if (dc < colIdx) shift++;
          else break;
        }
        if (shift > 0) {
          changed = true;
          next[formatCellCommentKey(parsed.dataRow, String(colIdx - shift))] = value;
        } else {
          next[key] = value;
        }
      } else {
        next[key] = value;
      }
    }
  }

  return {
    nextComments: Object.keys(next).length > 0 ? next : undefined,
    changed,
  };
}

/**
 * Remap comments when `count` columns are inserted at `insertIdx` in a headerless table.
 * (Headered tables use stable named column keys so no remapping is needed.)
 */
export function remapCommentsOnInsertCols(
  comments: Record<string, CellComment> | undefined,
  insertIdx: number,
  count: number,
  hasHeader: boolean,
): { nextComments: Record<string, CellComment> | undefined; changed: boolean } {
  if (!comments || count <= 0 || hasHeader) {
    return { nextComments: comments, changed: false };
  }
  const next: Record<string, CellComment> = {};
  let changed = false;

  for (const [key, value] of Object.entries(comments)) {
    const parsed = parseCellCommentKey(key);
    if (!parsed || !/^\d+$/.test(parsed.colKey)) {
      next[key] = value;
      continue;
    }
    const colIdx = Number(parsed.colKey);
    if (colIdx >= insertIdx) {
      changed = true;
      next[formatCellCommentKey(parsed.dataRow, String(colIdx + count))] = value;
    } else {
      next[key] = value;
    }
  }

  return {
    nextComments: Object.keys(next).length > 0 ? next : undefined,
    changed,
  };
}
