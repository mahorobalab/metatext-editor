import { useCallback, useEffect, useMemo } from 'react';
import type { GridColumn } from '@glideapps/glide-data-grid';
import type {
  HistorySnapshotMeta,
  NormalizedCellComment,
  ParsedCsvData,
  TableCellDiffResult,
  UndoRedoHistory,
} from '@metatext-editor/core';
import type { MetaTextDocument } from '@metatext-editor/schema';
import type { LanguagePreference } from '../../i18n/types';
import type { LiveTailColumn } from '../components/LiveTailPanel';
import type { RightSidePanelOpenTab } from '../components/RightSidePanel';
import type {
  DetachedLiveTailAction,
  DetachedLiveTailSnapshot,
  DetachedRightPanelAction,
  DetachedRightPanelSnapshot,
} from '../detachedTypes';
import type { RightSidePanelTab } from '../types';
import type { TailLineEntry } from './useLiveTail';
import type { MetaSaveOptions } from './useDocumentLoader';

export interface UseDetachedPanelSyncParams {
  isActive: boolean;
  themeMode: 'light' | 'dark';
  language?: LanguagePreference;
  fileName: string;
  csvData: ParsedCsvData | null;
  meta: MetaTextDocument;
  metaText: string;
  dataVersion: number;
  activeRightPanel: RightSidePanelTab;
  setRightSidePanel: (next: RightSidePanelTab) => void;
  detachedPanels?: { right?: boolean; tail?: boolean };
  onDetachedRightStateChange?: (snapshot: DetachedRightPanelSnapshot) => void;
  onDetachedTailStateChange?: (snapshot: DetachedLiveTailSnapshot) => void;
  // History props
  historyRef: React.MutableRefObject<UndoRedoHistory>;
  hasSnapshotBackend: boolean;
  historyRecordingEnabled: boolean;
  snapshots: HistorySnapshotMeta[];
  loadingSnapshots: boolean;
  savingSnapshot: boolean;
  activeSnapshotId: string | null;
  storageUsageBytes: number | null;
  diffBySnapshotId: Record<string, TableCellDiffResult | null>;
  loadingDiffId: string | null;
  jumpToHistoryCursor: (cursor: number) => void;
  refreshSnapshots: () => Promise<void>;
  restoreSnapshotToView: (snap: HistorySnapshotMeta) => Promise<void>;
  computeSnapshotDiffWithCurrent: (snap: HistorySnapshotMeta) => Promise<void>;
  scheduleMetaSave: (nextText: string, options?: MetaSaveOptions) => void;
  // Comments props
  commentsList: NormalizedCellComment[];
  resolveColumnLabel: (colKey: string) => string;
  jumpToComment: (comment: NormalizedCellComment, openEditor?: boolean) => void;
  deleteCommentByKey: (key: string) => void;
  // Live Tail props
  canTail: boolean;
  visibleColIndices: number[];
  columns: GridColumn[];
  getDefaultColumnTitle: (actualCol: number) => string;
  showRowNums: boolean;
  rowMarkerWidth: number;
  scaledFontSize: number;
  scaledDefaultRowHeight: number;
  scaledHeaderHeight: number;
  tailLines: TailLineEntry[];
  tailMaxLines: number | null;
  tailPanelPaused: boolean;
  tailFollowGrid: boolean;
  setTailMaxLines: (next: number | null) => void;
  setTailPanelPaused: React.Dispatch<React.SetStateAction<boolean>>;
  toggleTailFollowGrid: () => void;
  clearTailLines: () => void;
}

export function useDetachedPanelSync({
  isActive,
  themeMode,
  language,
  fileName,
  csvData,
  meta,
  metaText,
  dataVersion,
  activeRightPanel,
  setRightSidePanel,
  detachedPanels,
  onDetachedRightStateChange,
  onDetachedTailStateChange,
  historyRef,
  hasSnapshotBackend,
  historyRecordingEnabled,
  snapshots,
  loadingSnapshots,
  savingSnapshot,
  activeSnapshotId,
  storageUsageBytes,
  diffBySnapshotId,
  loadingDiffId,
  jumpToHistoryCursor,
  refreshSnapshots,
  restoreSnapshotToView,
  computeSnapshotDiffWithCurrent,
  scheduleMetaSave,
  commentsList,
  resolveColumnLabel,
  jumpToComment,
  deleteCommentByKey,
  canTail,
  visibleColIndices,
  columns,
  getDefaultColumnTitle,
  showRowNums,
  rowMarkerWidth,
  scaledFontSize,
  scaledDefaultRowHeight,
  scaledHeaderHeight,
  tailLines,
  tailMaxLines,
  tailPanelPaused,
  tailFollowGrid,
  setTailMaxLines,
  setTailPanelPaused,
  toggleTailFollowGrid,
  clearTailLines,
}: UseDetachedPanelSyncParams) {
  const columnLabelsByKey = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of commentsList) {
      if (!(c.colKey in map)) {
        map[c.colKey] = resolveColumnLabel(c.colKey);
      }
    }
    return map;
  }, [commentsList, resolveColumnLabel]);

  const tailColumns: LiveTailColumn[] = useMemo(
    () =>
      visibleColIndices.map((actualCol, visIdx) => {
        const col = columns[visIdx];
        const width = col && 'width' in col && typeof col.width === 'number' ? col.width : 140;
        return {
          actualCol,
          title: col?.title ?? getDefaultColumnTitle(actualCol),
          width,
        };
      }),
    [visibleColIndices, columns, getDefaultColumnTitle],
  );

  useEffect(() => {
    if (!isActive || !detachedPanels?.right || !onDetachedRightStateChange) return;
    const openTab: RightSidePanelOpenTab =
      activeRightPanel === 'none' ? 'history' : activeRightPanel;
    onDetachedRightStateChange({
      themeMode,
      language,
      fileName: fileName || 'untitled.csv',
      activeTab: openTab,
      metaText,
      actionEntries: historyRef.current.getEntries(),
      actionCursor: historyRef.current.getCursor(),
      hasSnapshotBackend,
      historyRecordingEnabled,
      snapshots,
      loadingSnapshots,
      savingSnapshot,
      activeSnapshotId,
      storageUsageBytes,
      diffBySnapshotId,
      loadingDiffId,
      comments: commentsList,
      columnLabelsByKey,
    });
  }, [
    isActive,
    detachedPanels?.right,
    onDetachedRightStateChange,
    themeMode,
    language,
    fileName,
    activeRightPanel,
    metaText,
    dataVersion,
    meta,
    csvData,
    historyRef,
    hasSnapshotBackend,
    historyRecordingEnabled,
    snapshots,
    loadingSnapshots,
    savingSnapshot,
    activeSnapshotId,
    storageUsageBytes,
    diffBySnapshotId,
    loadingDiffId,
    commentsList,
    columnLabelsByKey,
  ]);

  useEffect(() => {
    if (!isActive || !detachedPanels?.tail || !onDetachedTailStateChange) return;
    onDetachedTailStateChange({
      themeMode,
      language,
      fileName: fileName || 'untitled.csv',
      canTail,
      columns: tailColumns,
      showRowNums,
      rowMarkerWidth,
      scaledFontSize,
      scaledRowHeight: scaledDefaultRowHeight,
      scaledHeaderHeight,
      lines: tailLines,
      maxLines: tailMaxLines,
      paused: tailPanelPaused,
      tailFollowGrid,
    });
  }, [
    isActive,
    detachedPanels?.tail,
    onDetachedTailStateChange,
    themeMode,
    language,
    fileName,
    canTail,
    tailColumns,
    showRowNums,
    rowMarkerWidth,
    scaledFontSize,
    scaledDefaultRowHeight,
    scaledHeaderHeight,
    tailLines,
    tailMaxLines,
    tailPanelPaused,
    tailFollowGrid,
  ]);

  const dispatchRightPanelAction = useCallback(
    (action: DetachedRightPanelAction) => {
      switch (action.type) {
        case 'selectTab':
          setRightSidePanel(action.tab);
          break;
        case 'changeMetaText':
          scheduleMetaSave(action.nextText, {
            skipHistory: false,
            label: 'Edit .metatext.jsonc',
          });
          break;
        case 'jumpToActionCursor':
          jumpToHistoryCursor(action.cursor);
          break;
        case 'refreshSnapshots':
          void refreshSnapshots();
          break;
        case 'restoreSnapshot':
          void restoreSnapshotToView(action.snapshot);
          break;
        case 'toggleSnapshotDiff':
          void computeSnapshotDiffWithCurrent(action.snapshot);
          break;
        case 'jumpToComment':
          jumpToComment(action.comment, action.openEditor);
          break;
        case 'deleteComment':
          deleteCommentByKey(action.key);
          break;
      }
    },
    [
      setRightSidePanel,
      scheduleMetaSave,
      jumpToHistoryCursor,
      refreshSnapshots,
      restoreSnapshotToView,
      computeSnapshotDiffWithCurrent,
      jumpToComment,
      deleteCommentByKey,
    ],
  );

  const dispatchLiveTailAction = useCallback(
    (action: DetachedLiveTailAction) => {
      switch (action.type) {
        case 'changeMaxLines':
          setTailMaxLines(action.next);
          break;
        case 'togglePaused':
          setTailPanelPaused((p) => !p);
          break;
        case 'toggleFollowGrid':
          toggleTailFollowGrid();
          break;
        case 'clear':
          clearTailLines();
          break;
      }
    },
    [setTailMaxLines, setTailPanelPaused, toggleTailFollowGrid, clearTailLines],
  );

  return {
    tailColumns,
    dispatchRightPanelAction,
    dispatchLiveTailAction,
  };
}
