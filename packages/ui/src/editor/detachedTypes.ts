import type {
  HistoryEntrySummary,
  HistorySnapshotMeta,
  NormalizedCellComment,
  TableCellDiffResult,
} from '@metatext-editor/core';
import type { LanguagePreference } from '../i18n/types';
import type { LiveTailColumn } from './components/LiveTailPanel';
import type { TailLineEntry } from './hooks/useLiveTail';
import type { RightSidePanelOpenTab } from './components/RightSidePanel';

export type DetachedPanelKind = 'right' | 'tail';

export interface DetachedRightPanelSnapshot {
  themeMode: 'light' | 'dark';
  language?: LanguagePreference;
  fileName: string;
  activeTab: RightSidePanelOpenTab;
  metaText: string;
  actionEntries: HistoryEntrySummary[];
  actionCursor: number;
  hasSnapshotBackend: boolean;
  historyRecordingEnabled: boolean;
  snapshots: HistorySnapshotMeta[];
  loadingSnapshots: boolean;
  savingSnapshot: boolean;
  activeSnapshotId: string | null;
  storageUsageBytes: number | null;
  diffBySnapshotId: Record<string, TableCellDiffResult | null>;
  loadingDiffId: string | null;
  comments: NormalizedCellComment[];
  columnLabelsByKey: Record<string, string>;
}

export type DetachedRightPanelAction =
  | { type: 'selectTab'; tab: RightSidePanelOpenTab }
  | { type: 'changeMetaText'; nextText: string }
  | { type: 'jumpToActionCursor'; cursor: number }
  | { type: 'refreshSnapshots' }
  | { type: 'restoreSnapshot'; snapshot: HistorySnapshotMeta }
  | { type: 'toggleSnapshotDiff'; snapshot: HistorySnapshotMeta }
  | { type: 'jumpToComment'; comment: NormalizedCellComment; openEditor?: boolean }
  | { type: 'deleteComment'; key: string };

export interface DetachedLiveTailSnapshot {
  themeMode: 'light' | 'dark';
  language?: LanguagePreference;
  fileName: string;
  canTail: boolean;
  columns: LiveTailColumn[];
  showRowNums: boolean;
  rowMarkerWidth: number;
  scaledFontSize: number;
  scaledRowHeight: number;
  scaledHeaderHeight: number;
  lines: TailLineEntry[];
  maxLines: number | null;
  paused: boolean;
  tailFollowGrid: boolean;
}

export type DetachedLiveTailAction =
  | { type: 'changeMaxLines'; next: number | null }
  | { type: 'togglePaused' }
  | { type: 'toggleFollowGrid' }
  | { type: 'clear' };
