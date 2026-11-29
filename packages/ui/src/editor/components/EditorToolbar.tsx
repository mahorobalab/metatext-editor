import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, FolderOpen, Menu, Palette } from 'lucide-react';
import type { GridSelection } from '@glideapps/glide-data-grid';
import type {
  CellStyle,
  ConditionalRule,
  MarkerColor,
  MetaTextDocument,
  MetaTextFormat,
  RowMarker,
} from '@metatext-editor/schema';
import type { ParsedCsvData, resolveCellStyle } from '@metatext-editor/core';
import type { EditorHostMode } from '../../SettingsAboutDialogs';
import type { ToolbarIconSize } from '../../dialogs/types';
import type { NewFileFormat } from '../../newFileTemplates';
import { useI18n } from '../../i18n';
import { MarkerControls } from '../../MarkerControls';
import { EditorSearchBox } from './EditorSearchBox';
import { EditorLineJumpBox } from './EditorLineJumpBox';
import { EditorToolbarRight } from './EditorToolbarRight';
import { FileMenuPopover } from './FileMenuPopover';
import { StylePopover } from './StylePopover';
import { ToolbarIconButton } from './ToolbarIconButton';

export interface EditorToolbarProps {
  toolbarRef: React.RefObject<HTMLDivElement>;
  hostMode: EditorHostMode;
  iconSize: ToolbarIconSize;
  themeMode: 'light' | 'dark';
  isDark: boolean;
  toolbarBg: string;
  toolbarBorder: string;
  toolbarFg: string;
  btnStyle: React.CSSProperties;
  menuItemStyle: React.CSSProperties;
  openMenu: 'none' | 'file' | 'edit' | 'unlock';
  setOpenMenu: React.Dispatch<React.SetStateAction<'none' | 'file' | 'edit' | 'unlock'>>;
  activeFormat: MetaTextFormat;
  isReadOnly: boolean;
  dirtyCsv: boolean;
  csvData: ParsedCsvData | null;
  meta: MetaTextDocument;
  rows: string[][];
  canUndo: boolean;
  canRedo: boolean;
  onNewFile?: (format?: NewFileFormat) => void;
  onOpenFile?: () => void;
  onSaveAs?: () => void;
  onOpenExportBundle?: () => void;
  onCloseFile?: () => void;
  onSaveCsv: () => void;
  onUndo: () => void;
  onRedo: () => void;
  fileMenuItems?: React.ReactNode;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  searchInputRef?: React.RefObject<HTMLInputElement>;
  matchCount: number;
  activeMatchIdx: number;
  onPrevMatch: () => void;
  onNextMatch: () => void;
  searchHistoryItems: string[];
  onPushSearchHistory: (q: string) => void;
  onRemoveSearchHistory: (q: string) => void;
  onClearSearchHistory: () => void;
  lineJumpValue: string;
  onLineJumpValueChange: (val: string) => void;
  onJumpToLine: (lineNumber: number, focusGrid?: boolean) => void;
  lineJumpHistoryItems: string[];
  onPushLineJumpHistory: (val: string) => void;
  onRemoveLineJumpHistory: (val: string) => void;
  onClearLineJumpHistory: () => void;
  lineJumpInputRef?: React.RefObject<HTMLInputElement>;
  markers: RowMarker[];
  visibleMarkerCount: number;
  visibleMarkerRowSet: Set<number>;
  selectedDataRow: number | undefined;
  selectedMarker: RowMarker | undefined;
  activeMarkerColor: MarkerColor;
  onActiveMarkerColorChange: (color: MarkerColor) => void;
  onlyMarked: boolean;
  onOnlyMarkedChange: (next: boolean) => void;
  usedMarkerColors: Set<MarkerColor>;
  activeFilterColors: Set<MarkerColor>;
  onToggleFilterMarkerColor: (color: MarkerColor) => void;
  onToggleSelectedMarker: () => void;
  onJumpPrevMarker: () => void;
  onJumpNextMarker: () => void;
  onJumpToDataRow: (dataRow: number) => void;
  onUpdateMarkerNote: (dataRow: number, note: string) => void;
  onCycleMarkerColor: (dataRow: number) => void;
  onRemoveMarker: (dataRow: number) => void;
  onClearAllMarkers: () => void;
  getRowPreview: (dataRow: number) => string;
  canTail: boolean;
  showTailPanel: boolean;
  zebraEnabled: boolean;
  showCellInspector: boolean;
  showHistoryPanel: boolean;
  showCommentsPanel: boolean;
  commentCount: number;
  savingSnapshot?: boolean;
  onLockReadOnly: () => void;
  onUnlockEditing: () => void;
  onToggleTailPanel: () => void;
  onToggleZebra: () => void;
  onToggleCellInspector: () => void;
  onToggleHistoryPanel: () => void;
  onToggleCommentsPanel: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
  isColumnSelectionMode: boolean;
  isRowSelectionMode: boolean;
  selection: GridSelection;
  selectedColumnKeys: string[];
  selectedRowDataIndices: number[];
  selectedCellWrap: boolean;
  visibleColIndices: number[];
  viewRowIndices: Int32Array;
  styleCtx: Parameters<typeof resolveCellStyle>[0] | null;
  defaultHighlightRules: ConditionalRule[];
  customNumFmt: string;
  onCustomNumFmtChange: (next: string) => void;
  onApplyStyle: (updater: (prev: CellStyle) => CellStyle, clearAll?: boolean) => void;
  onAutoFitRows: (
    targetRows: number[],
    forceWrapCols?: Set<number>,
    forceNoWrapCols?: Set<number>,
  ) => void;
  onOpenRulesModal: () => void;
  mobileToolsCollapsed?: boolean;
  onToggleMobileToolsCollapsed?: () => void;
  onCompactModeChange?: (isCompact: boolean) => void;
}

export const EditorToolbar: React.FC<EditorToolbarProps> = (p) => {
  const { t } = useI18n();
  const isLarge = p.iconSize === 'large';
  const [toolbarWidth, setToolbarWidth] = useState<number>(1400);

  useEffect(() => {
    const el = p.toolbarRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => setToolbarWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [p.toolbarRef]);

  const wrapSearchRow = toolbarWidth > 0 && toolbarWidth < (isLarge ? 1260 : 1060);
  const isCompactWidth = toolbarWidth > 0 && toolbarWidth < (isLarge ? 820 : 680);
  const isUltraNarrow = toolbarWidth > 0 && toolbarWidth < (isLarge ? 560 : 480);
  const hideLowerControls = isCompactWidth && Boolean(p.mobileToolsCollapsed);

  useEffect(() => {
    p.onCompactModeChange?.(isCompactWidth);
  }, [isCompactWidth, p.onCompactModeChange]);

  const styleButton = (
    <button
      type="button"
      title={t('toolbar.cellStylesTitle')}
      aria-label={t('toolbar.cellStylesTitle')}
      style={{
        ...p.btnStyle,
        borderColor: p.openMenu === 'edit' ? '#3b82f6' : p.toolbarBorder,
      }}
      onClick={() => p.setOpenMenu((m) => (m === 'edit' ? 'none' : 'edit'))}
    >
      <Palette size={isLarge ? 17 : 13} />
      <span>{t('common.style')}</span>
    </button>
  );

  return (
    <div
      ref={p.toolbarRef}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: isLarge ? '6px 7px' : '5px 6px',
        padding: isLarge ? '6px 10px' : '5px 10px',
        background: p.toolbarBg,
        borderBottom: `1px solid ${p.toolbarBorder}`,
        color: p.toolbarFg,
        fontSize: isLarge ? 13.5 : 12,
        flexWrap: 'wrap',
        position: 'relative',
      }}
    >
      {/* Group 1: Menu, Open (+ mobile collapse toggle; Style on normal widths) */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          flexWrap: 'nowrap',
          gap: isLarge ? 7 : 6,
          order: 1,
        }}
      >
        {p.hostMode !== 'vscode' && (
          <>
            <ToolbarIconButton
              isDark={p.isDark}
              toolbarBorder={p.toolbarBorder}
              fgColor={p.toolbarFg}
              iconSize={p.iconSize}
              active={p.openMenu === 'file'}
              accent="blue"
              ariaLabel={t('toolbar.menu')}
              title={t('toolbar.fileAndEditMenu')}
              onClick={() => p.setOpenMenu((m) => (m === 'file' ? 'none' : 'file'))}
            >
              <Menu size={isLarge ? 21 : 15} />
            </ToolbarIconButton>
            {p.onOpenFile && (
              <ToolbarIconButton
                isDark={p.isDark}
                toolbarBorder={p.toolbarBorder}
                fgColor={p.toolbarFg}
                iconSize={p.iconSize}
                ariaLabel={t('toolbar.openFile')}
                title={t('toolbar.openFileEllipsis')}
                onClick={p.onOpenFile}
              >
                <FolderOpen size={isLarge ? 20 : 14} />
              </ToolbarIconButton>
            )}
          </>
        )}

        {isCompactWidth && p.onToggleMobileToolsCollapsed && (
          <ToolbarIconButton
            isDark={p.isDark}
            toolbarBorder={p.toolbarBorder}
            fgColor={p.toolbarFg}
            iconSize={p.iconSize}
            active={Boolean(p.mobileToolsCollapsed)}
            accent="blue"
            ariaLabel={
              p.mobileToolsCollapsed
                ? t('toolbar.expandControls')
                : t('toolbar.collapseControls')
            }
            title={
              p.mobileToolsCollapsed
                ? t('toolbar.expandControls')
                : t('toolbar.collapseControls')
            }
            onClick={p.onToggleMobileToolsCollapsed}
          >
            {p.mobileToolsCollapsed ? (
              <ChevronDown size={isLarge ? 20 : 15} />
            ) : (
              <ChevronUp size={isLarge ? 20 : 15} />
            )}
          </ToolbarIconButton>
        )}

        {!isUltraNarrow && !hideLowerControls && styleButton}

        {p.csvData && !isCompactWidth && <span style={{ opacity: 0.35 }}>|</span>}
      </div>

      {/* Group 2: Marker controls (+ wrapped Style button on ultra-narrow screens) */}
      {!hideLowerControls && (p.csvData || isUltraNarrow) && (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: isLarge ? 7 : 6,
            order: isCompactWidth ? 3 : 1,
            flexBasis: isCompactWidth ? '100%' : 'auto',
          }}
        >
          {isUltraNarrow && styleButton}
          {p.csvData && (
            <>
              <MarkerControls
                markers={p.markers}
                visibleMarkerCount={p.visibleMarkerCount}
                visibleMarkerRowSet={p.visibleMarkerRowSet}
                selectedDataRow={p.selectedDataRow}
                selectedMarker={p.selectedMarker}
                activeColor={p.activeMarkerColor}
                onActiveColorChange={p.onActiveMarkerColorChange}
                onlyMarked={p.onlyMarked}
                onOnlyMarkedChange={p.onOnlyMarkedChange}
                usedMarkerColors={p.usedMarkerColors}
                activeFilterColors={p.activeFilterColors}
                onToggleFilterColor={p.onToggleFilterMarkerColor}
                onToggleSelectedMarker={p.onToggleSelectedMarker}
                onJumpPrev={p.onJumpPrevMarker}
                onJumpNext={p.onJumpNextMarker}
                onJumpToRow={p.onJumpToDataRow}
                onUpdateMarkerNote={p.onUpdateMarkerNote}
                onCycleMarkerColor={p.onCycleMarkerColor}
                onRemoveMarker={p.onRemoveMarker}
                onClearAll={p.onClearAllMarkers}
                getRowPreview={p.getRowPreview}
                themeMode={p.themeMode}
                iconSize={p.iconSize}
              />
              {!wrapSearchRow && <span style={{ opacity: 0.35 }}>|</span>}
            </>
          )}
        </div>
      )}

      {/* Group 3: Search + Line Jump (inline on wide screens, single full-width row when narrow/mobile) */}
      {!hideLowerControls && (
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: isLarge ? 7 : 6,
          order: wrapSearchRow ? 4 : 2,
          flexBasis: wrapSearchRow ? '100%' : 'auto',
        }}
      >
        <EditorSearchBox
          isDark={p.isDark}
          toolbarBorder={p.toolbarBorder}
          toolbarFg={p.toolbarFg}
          btnStyle={p.btnStyle}
          iconSize={p.iconSize}
          searchQuery={p.searchQuery}
          onSearchQueryChange={p.onSearchQueryChange}
          matchCount={p.matchCount}
          activeMatchIdx={p.activeMatchIdx}
          onPrevMatch={p.onPrevMatch}
          onNextMatch={p.onNextMatch}
          historyItems={p.searchHistoryItems}
          onPushHistory={p.onPushSearchHistory}
          onRemoveHistory={p.onRemoveSearchHistory}
          onClearHistory={p.onClearSearchHistory}
          inputRef={p.searchInputRef}
        />

        {p.csvData && (
          <EditorLineJumpBox
            isDark={p.isDark}
            toolbarBorder={p.toolbarBorder}
            toolbarFg={p.toolbarFg}
            btnStyle={p.btnStyle}
            iconSize={p.iconSize}
            totalRows={p.viewRowIndices.length}
            value={p.lineJumpValue}
            onValueChange={p.onLineJumpValueChange}
            onJumpToLine={p.onJumpToLine}
            historyItems={p.lineJumpHistoryItems}
            onPushHistory={p.onPushLineJumpHistory}
            onRemoveHistory={p.onRemoveLineJumpHistory}
            onClearHistory={p.onClearLineJumpHistory}
            inputRef={p.lineJumpInputRef}
          />
        )}
      </div>
      )}

      {/* Group 4: Right icons (always stays top-right) */}
      <div style={{ marginLeft: 'auto', order: wrapSearchRow ? 2 : 3, display: 'inline-flex' }}>
        <EditorToolbarRight
          isDark={p.isDark}
          toolbarBorder={p.toolbarBorder}
          btnStyle={p.btnStyle}
          iconSize={p.iconSize}
          isReadOnly={p.isReadOnly}
          activeFormat={p.activeFormat}
          openMenu={p.openMenu}
          canTail={p.canTail}
          showTailPanel={p.showTailPanel}
          zebraEnabled={p.zebraEnabled}
          showCellInspector={p.showCellInspector}
          showHistoryPanel={p.showHistoryPanel}
          showCommentsPanel={p.showCommentsPanel}
          commentCount={p.commentCount}
          savingSnapshot={p.savingSnapshot}
          onToggleUnlockPopover={() => p.setOpenMenu((m) => (m === 'unlock' ? 'none' : 'unlock'))}
          onLockReadOnly={p.onLockReadOnly}
          onUnlockEditing={p.onUnlockEditing}
          onCloseMenu={() => p.setOpenMenu('none')}
          onToggleTailPanel={p.onToggleTailPanel}
          onToggleZebra={p.onToggleZebra}
          onToggleCellInspector={p.onToggleCellInspector}
          onToggleHistoryPanel={p.onToggleHistoryPanel}
          onToggleCommentsPanel={p.onToggleCommentsPanel}
          onOpenExportBundle={p.onOpenExportBundle}
          onOpenSettings={p.onOpenSettings}
          onOpenAbout={p.onOpenAbout}
        />
      </div>

      {p.openMenu === 'file' && p.hostMode !== 'vscode' && (
        <FileMenuPopover
          hostMode={p.hostMode}
          isDark={p.isDark}
          toolbarBorder={p.toolbarBorder}
          menuItemStyle={p.menuItemStyle}
          activeFormat={p.activeFormat}
          isReadOnly={p.isReadOnly}
          dirtyCsv={p.dirtyCsv}
          hasCsvData={Boolean(p.csvData)}
          canUndo={p.canUndo}
          canRedo={p.canRedo}
          onNewFile={p.onNewFile}
          onOpenFile={p.onOpenFile}
          onSaveAs={p.onSaveAs}
          onOpenExportBundle={p.onOpenExportBundle}
          onCloseFile={p.onCloseFile}
          onSaveCsv={p.onSaveCsv}
          onUndo={p.onUndo}
          onRedo={p.onRedo}
          onCloseMenu={() => p.setOpenMenu('none')}
          fileMenuItems={p.fileMenuItems}
        />
      )}

      {p.openMenu === 'edit' && (
        <StylePopover
          hostMode={p.hostMode}
          isDark={p.isDark}
          toolbarBorder={p.toolbarBorder}
          toolbarFg={p.toolbarFg}
          btnStyle={p.btnStyle}
          isColumnSelectionMode={p.isColumnSelectionMode}
          isRowSelectionMode={p.isRowSelectionMode}
          selection={p.selection}
          selectedColumnKeys={p.selectedColumnKeys}
          selectedRowDataIndices={p.selectedRowDataIndices}
          selectedCellWrap={p.selectedCellWrap}
          visibleColIndices={p.visibleColIndices}
          viewRowIndices={p.viewRowIndices}
          rows={p.rows}
          csvData={p.csvData}
          meta={p.meta}
          styleCtx={p.styleCtx}
          defaultHighlightRules={p.defaultHighlightRules}
          customNumFmt={p.customNumFmt}
          onCustomNumFmtChange={p.onCustomNumFmtChange}
          onApplyStyle={p.onApplyStyle}
          onAutoFitRows={p.onAutoFitRows}
          onOpenRulesModal={p.onOpenRulesModal}
        />
      )}
    </div>
  );
};
