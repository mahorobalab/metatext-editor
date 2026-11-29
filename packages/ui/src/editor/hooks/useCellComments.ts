import { useCallback, useMemo, useState } from 'react';
import {
  CompactSelection,
  type DataEditorRef,
  type GridMouseEventArgs,
  type GridSelection,
} from '@glideapps/glide-data-grid';
import type { MetaTextDocument } from '@metatext-editor/schema';
import {
  formatCellCommentKey,
  listCellComments,
  patchMetaJsonc,
  resolveCellComment,
  type NormalizedCellComment,
  type ParsedCsvData,
} from '@metatext-editor/core';
import type { MetaSaveOptions } from './useDocumentLoader';

export interface EditingCellCommentState {
  dataRow: number;
  actualCol: number;
  colKey: string;
  colLabel: string;
  existingKey: string | null;
  initialText: string;
  updatedAt?: string;
  x: number;
  y: number;
}

export interface HoveredCellCommentState {
  dataRow: number;
  colKey: string;
  colLabel: string;
  text: string;
  updatedAt?: string;
  x: number;
  y: number;
}

export interface UseCellCommentsParams {
  csvData: ParsedCsvData | null;
  meta: MetaTextDocument;
  metaTextRef: React.MutableRefObject<string | null>;
  visibleColIndices: number[];
  viewRowIndices: Int32Array;
  selection: GridSelection;
  setSelection: React.Dispatch<React.SetStateAction<GridSelection>>;
  gridRef: React.RefObject<DataEditorRef | null>;
  getDefaultColumnTitle: (actualCol: number) => string;
  patchMeta: (path: (string | number)[], value: unknown, options?: MetaSaveOptions) => void;
  scheduleMetaSave: (nextText: string, options?: MetaSaveOptions) => void;
  setStatusMsg: (msg: string) => void;
}

function computePopoverPosition(
  bounds: { x: number; y: number; width: number; height: number } | undefined,
  cardWidth: number,
  cardHeight: number,
): { x: number; y: number } {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  if (!bounds) {
    return {
      x: Math.max(12, Math.round((vw - cardWidth) / 2)),
      y: Math.max(12, Math.round((vh - cardHeight) / 3)),
    };
  }
  const preferRight = bounds.x + bounds.width + 6;
  const x =
    preferRight + cardWidth <= vw - 8
      ? preferRight
      : Math.max(8, bounds.x - cardWidth - 6);
  const y = Math.max(8, Math.min(bounds.y, vh - cardHeight - 8));
  return { x, y };
}

export function useCellComments({
  csvData,
  meta,
  metaTextRef,
  visibleColIndices,
  viewRowIndices,
  selection,
  setSelection,
  gridRef,
  getDefaultColumnTitle,
  patchMeta,
  scheduleMetaSave,
  setStatusMsg,
}: UseCellCommentsParams) {
  const [editingComment, setEditingComment] = useState<EditingCellCommentState | null>(null);
  const [hoveredComment, setHoveredComment] = useState<HoveredCellCommentState | null>(null);

  const commentsList = useMemo(
    () => listCellComments(meta.comments),
    [meta.comments],
  );

  const getCommentForCell = useCallback(
    (dataRow: number, actualCol: number): NormalizedCellComment | null => {
      if (!csvData) return null;
      const colKey = csvData.columnKeys[actualCol] ?? String(actualCol);
      return resolveCellComment(meta.comments, dataRow, colKey, actualCol);
    },
    [csvData, meta.comments],
  );

  const getColumnLabel = useCallback(
    (actualCol: number, colKey: string): string => {
      return meta.columns?.[colKey]?.label ?? getDefaultColumnTitle(actualCol);
    },
    [meta.columns, getDefaultColumnTitle],
  );

  const openCommentEditorForCell = useCallback(
    (
      visCol: number,
      viewRow: number,
      anchorBounds?: { x: number; y: number; width: number; height: number },
    ) => {
      if (!csvData) return;
      const actualCol = visibleColIndices[visCol];
      const dataRow = viewRowIndices[viewRow];
      if (actualCol === undefined || dataRow === undefined) return;
      const colKey = csvData.columnKeys[actualCol] ?? String(actualCol);
      const colLabel = getColumnLabel(actualCol, colKey);
      const existing = resolveCellComment(meta.comments, dataRow, colKey, actualCol);
      const bounds = anchorBounds ?? gridRef.current?.getBounds(visCol, viewRow);
      const pos = computePopoverPosition(bounds, 300, 176);

      setHoveredComment(null);
      setEditingComment({
        dataRow,
        actualCol,
        colKey,
        colLabel,
        existingKey: existing?.key ?? null,
        initialText: existing?.text ?? '',
        updatedAt: existing?.updatedAt,
        x: pos.x,
        y: pos.y,
      });
    },
    [csvData, visibleColIndices, viewRowIndices, meta.comments, gridRef, getColumnLabel],
  );

  const openCommentEditorForSelection = useCallback(() => {
    const cur = selection.current;
    if (!cur) return;
    openCommentEditorForCell(cur.cell[0], cur.cell[1]);
  }, [selection.current, openCommentEditorForCell]);

  const deleteCommentByKey = useCallback(
    (key: string) => {
      const currentComments = meta.comments;
      if (!currentComments || !(key in currentComments)) return;
      const remainingKeys = Object.keys(currentComments).filter((k) => k !== key);
      if (remainingKeys.length === 0) {
        patchMeta(['comments'], undefined, { label: 'Delete cell comment' });
      } else {
        patchMeta(['comments', key], undefined, { label: 'Delete cell comment' });
      }
      setEditingComment((prev) => (prev && prev.existingKey === key ? null : prev));
      setHoveredComment(null);
      setStatusMsg('Deleted cell comment');
    },
    [meta.comments, patchMeta, setStatusMsg],
  );

  const deleteCommentForCell = useCallback(
    (visCol: number, viewRow: number) => {
      if (!csvData) return;
      const actualCol = visibleColIndices[visCol];
      const dataRow = viewRowIndices[viewRow];
      if (actualCol === undefined || dataRow === undefined) return;
      const colKey = csvData.columnKeys[actualCol] ?? String(actualCol);
      const existing = resolveCellComment(meta.comments, dataRow, colKey, actualCol);
      if (!existing) return;
      deleteCommentByKey(existing.key);
    },
    [csvData, visibleColIndices, viewRowIndices, meta.comments, deleteCommentByKey],
  );

  const saveEditingComment = useCallback(
    (rawText: string) => {
      if (!editingComment) return;
      const trimmed = rawText.trim();
      const canonicalKey = formatCellCommentKey(editingComment.dataRow, editingComment.colKey);

      if (trimmed.length === 0) {
        if (editingComment.existingKey) {
          deleteCommentByKey(editingComment.existingKey);
        }
        setEditingComment(null);
        return;
      }

      const payload = {
        text: rawText.replace(/\r\n/g, '\n'),
        updatedAt: new Date().toISOString(),
      };

      if (editingComment.existingKey && editingComment.existingKey !== canonicalKey) {
        let nextText = metaTextRef.current ?? '';
        nextText = patchMetaJsonc(nextText, ['comments', editingComment.existingKey], undefined);
        nextText = patchMetaJsonc(nextText, ['comments', canonicalKey], payload);
        scheduleMetaSave(nextText, { label: 'Update cell comment' });
      } else {
        patchMeta(['comments', canonicalKey], payload, {
          label: editingComment.existingKey ? 'Edit cell comment' : 'Add cell comment',
        });
      }

      setEditingComment(null);
      setStatusMsg(editingComment.existingKey ? 'Updated cell comment' : 'Added cell comment');
    },
    [editingComment, deleteCommentByKey, metaTextRef, scheduleMetaSave, patchMeta, setStatusMsg],
  );

  const jumpToComment = useCallback(
    (comment: NormalizedCellComment, openEditor = false) => {
      if (!csvData) return;
      const viewRow = viewRowIndices.indexOf(comment.dataRow);
      if (viewRow === -1) {
        setStatusMsg(`Row #${comment.dataRow + 1} is hidden by the active filter`);
        return;
      }
      let actualCol = csvData.columnKeys.indexOf(comment.colKey);
      if (actualCol === -1 && /^\d+$/.test(comment.colKey)) {
        const idx = Number(comment.colKey);
        if (idx >= 0 && idx < csvData.columnKeys.length) {
          actualCol = idx;
        }
      }
      if (actualCol === -1) {
        setStatusMsg(`Column "${comment.colKey}" not found`);
        return;
      }
      const visCol = visibleColIndices.indexOf(actualCol);
      if (visCol === -1) {
        setStatusMsg(`Column "${comment.colKey}" is hidden`);
        return;
      }

      setSelection({
        columns: CompactSelection.empty(),
        rows: CompactSelection.empty(),
        current: {
          cell: [visCol, viewRow],
          range: { x: visCol, y: viewRow, width: 1, height: 1 },
          rangeStack: [],
        },
      });
      gridRef.current?.scrollTo(visCol, viewRow, 'both', 0, 0, {
        hAlign: 'center',
        vAlign: 'center',
      });
      if (openEditor) {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            openCommentEditorForCell(visCol, viewRow);
          });
        });
      }
    },
    [
      csvData,
      viewRowIndices,
      visibleColIndices,
      setSelection,
      gridRef,
      setStatusMsg,
      openCommentEditorForCell,
    ],
  );

  const handleGridItemHovered = useCallback(
    (args: GridMouseEventArgs) => {
      if (editingComment || !csvData || !meta.comments) {
        setHoveredComment((prev) => (prev ? null : prev));
        return;
      }
      if (args.kind !== 'cell') {
        setHoveredComment((prev) => (prev ? null : prev));
        return;
      }
      const [visCol, viewRow] = args.location;
      const actualCol = visibleColIndices[visCol];
      const dataRow = viewRowIndices[viewRow];
      if (actualCol === undefined || dataRow === undefined) {
        setHoveredComment((prev) => (prev ? null : prev));
        return;
      }
      const colKey = csvData.columnKeys[actualCol] ?? String(actualCol);
      const found = resolveCellComment(meta.comments, dataRow, colKey, actualCol);
      if (!found) {
        setHoveredComment((prev) => (prev ? null : prev));
        return;
      }
      const colLabel = getColumnLabel(actualCol, colKey);
      const pos = computePopoverPosition(args.bounds, 280, 120);
      setHoveredComment((prev) => {
        if (
          prev &&
          prev.dataRow === dataRow &&
          prev.colKey === colKey &&
          prev.text === found.text &&
          prev.updatedAt === found.updatedAt
        ) {
          return prev;
        }
        return {
          dataRow,
          colKey,
          colLabel,
          text: found.text,
          updatedAt: found.updatedAt,
          x: pos.x,
          y: pos.y,
        };
      });
    },
    [editingComment, csvData, meta.comments, visibleColIndices, viewRowIndices, getColumnLabel],
  );

  const closeCommentEditor = useCallback(() => {
    setEditingComment(null);
  }, []);

  const clearHoveredComment = useCallback(() => {
    setHoveredComment(null);
  }, []);

  return {
    commentsList,
    editingComment,
    hoveredComment,
    getCommentForCell,
    openCommentEditorForCell,
    openCommentEditorForSelection,
    saveEditingComment,
    deleteCommentByKey,
    deleteCommentForCell,
    jumpToComment,
    handleGridItemHovered,
    closeCommentEditor,
    clearHoveredComment,
  };
}
