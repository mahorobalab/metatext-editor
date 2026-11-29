import { describe, expect, it } from 'vitest';
import type { CellComment } from '@metatext-editor/schema';
import {
  formatCellCommentKey,
  listCellComments,
  normalizeCellComment,
  parseCellCommentKey,
  remapCommentsOnDeleteCols,
  remapCommentsOnDeleteRows,
  remapCommentsOnInsertCols,
  remapCommentsOnInsertRows,
  remapCommentsOnRenameCol,
  resolveCellComment,
} from '../comments';

describe('cell comments utilities', () => {
  it('formats and parses cell comment keys including colons in colKey', () => {
    expect(formatCellCommentKey(12, 'price')).toBe('12:price');
    expect(parseCellCommentKey('12:price')).toEqual({ dataRow: 12, colKey: 'price' });
    expect(parseCellCommentKey('0:ns:field')).toEqual({ dataRow: 0, colKey: 'ns:field' });
    expect(parseCellCommentKey('invalid')).toBeNull();
    expect(parseCellCommentKey('-1:price')).toBeNull();
    expect(parseCellCommentKey('3:')).toBeNull();
  });

  it('normalizes string and object comments', () => {
    expect(normalizeCellComment('plain note')).toEqual({ text: 'plain note' });
    expect(
      normalizeCellComment({ text: 'reviewed', updatedAt: '2026-11-29T09:00:00Z' }),
    ).toEqual({ text: 'reviewed', updatedAt: '2026-11-29T09:00:00Z' });
    expect(normalizeCellComment({ text: 'no date', updatedAt: '' })).toEqual({
      text: 'no date',
      updatedAt: undefined,
    });
    expect(normalizeCellComment(undefined)).toBeNull();
  });

  it('resolves by colKey first and falls back to numeric colIndex', () => {
    const comments: Record<string, CellComment> = {
      '1:name': 'by key',
      '2:0': { text: 'by index', updatedAt: '2026-11-29T01:00:00Z' },
    };
    expect(resolveCellComment(comments, 1, 'name', 0)).toEqual({
      key: '1:name',
      dataRow: 1,
      colKey: 'name',
      text: 'by key',
      updatedAt: undefined,
    });
    expect(resolveCellComment(comments, 2, 'name', 0)).toEqual({
      key: '2:0',
      dataRow: 2,
      colKey: '0',
      text: 'by index',
      updatedAt: '2026-11-29T01:00:00Z',
    });
    expect(resolveCellComment(comments, 5, 'name', 0)).toBeNull();
  });

  it('lists comments sorted by row ascending', () => {
    const comments: Record<string, CellComment> = {
      '10:b': 'ten',
      '2:a': { text: 'two', updatedAt: '2026-11-28T10:00:00Z' },
      badkey: 'ignored',
    };
    const list = listCellComments(comments);
    expect(list).toHaveLength(2);
    expect(list[0]).toMatchObject({ dataRow: 2, colKey: 'a', text: 'two' });
    expect(list[1]).toMatchObject({ dataRow: 10, colKey: 'b', text: 'ten' });
  });

  it('remaps comments on delete rows', () => {
    const comments: Record<string, CellComment> = {
      '0:a': 'keep 0',
      '2:a': 'delete 2',
      '5:b': { text: 'shift 5->3', updatedAt: '2026-11-29T00:00:00Z' },
    };
    const res = remapCommentsOnDeleteRows(comments, [1, 2]);
    expect(res.changed).toBe(true);
    expect(res.nextComments).toEqual({
      '0:a': 'keep 0',
      '3:b': { text: 'shift 5->3', updatedAt: '2026-11-29T00:00:00Z' },
    });

    const delAll = remapCommentsOnDeleteRows({ '1:a': 'only' }, [1]);
    expect(delAll.changed).toBe(true);
    expect(delAll.nextComments).toBeUndefined();
  });

  it('remaps comments on insert rows', () => {
    const comments: Record<string, CellComment> = {
      '1:a': 'stay',
      '2:a': 'move',
    };
    const res = remapCommentsOnInsertRows(comments, 2, 3);
    expect(res.changed).toBe(true);
    expect(res.nextComments).toEqual({
      '1:a': 'stay',
      '5:a': 'move',
    });
  });

  it('remaps comments on rename column', () => {
    const comments: Record<string, CellComment> = {
      '0:old': 'note 1',
      '3:other': 'note 2',
    };
    const res = remapCommentsOnRenameCol(comments, 'old', 'new');
    expect(res.changed).toBe(true);
    expect(res.nextComments).toEqual({
      '0:new': 'note 1',
      '3:other': 'note 2',
    });
  });

  it('remaps comments on delete columns (headered & headerless)', () => {
    const headered: Record<string, CellComment> = {
      '0:a': 'remove',
      '0:b': 'keep',
    };
    expect(remapCommentsOnDeleteCols(headered, [0], ['a'], true)).toEqual({
      changed: true,
      nextComments: { '0:b': 'keep' },
    });

    const headerless: Record<string, CellComment> = {
      '0:0': 'keep 0',
      '0:1': 'remove 1',
      '0:3': 'shift 3->2',
    };
    expect(remapCommentsOnDeleteCols(headerless, [1], ['1'], false)).toEqual({
      changed: true,
      nextComments: { '0:0': 'keep 0', '0:2': 'shift 3->2' },
    });
  });

  it('remaps comments on insert columns (headerless only)', () => {
    const headerless: Record<string, CellComment> = {
      '0:0': 'stay',
      '0:1': 'shift',
    };
    expect(remapCommentsOnInsertCols(headerless, 1, 2, false)).toEqual({
      changed: true,
      nextComments: { '0:0': 'stay', '0:3': 'shift' },
    });
    expect(remapCommentsOnInsertCols(headerless, 1, 2, true)).toEqual({
      changed: false,
      nextComments: headerless,
    });
  });
});
