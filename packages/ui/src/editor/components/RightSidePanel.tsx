import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Code2, Copy, ExternalLink, History, MessageSquare, RefreshCw, X } from 'lucide-react';
import { HistorySidePanel, type HistorySidePanelProps } from './HistorySidePanel';
import { CommentsSidePanel, type CommentsSidePanelProps } from './CommentsSidePanel';
import { useI18n } from '../../i18n';

const PANEL_WIDTH_STORAGE_KEY = 'metatext:rightSidePanelWidth';
const DEFAULT_PANEL_WIDTH = 350;
const MIN_PANEL_WIDTH = 240;

function getMaxPanelWidth(): number {
  if (typeof window === 'undefined') return 760;
  return Math.max(MIN_PANEL_WIDTH, Math.min(760, Math.floor(window.innerWidth * 0.7)));
}

function clampPanelWidth(w: number): number {
  return Math.max(MIN_PANEL_WIDTH, Math.min(getMaxPanelWidth(), Math.round(w)));
}

function loadSavedPanelWidth(): number {
  try {
    const raw = window.localStorage.getItem(PANEL_WIDTH_STORAGE_KEY);
    if (!raw) return DEFAULT_PANEL_WIDTH;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return DEFAULT_PANEL_WIDTH;
    return clampPanelWidth(parsed);
  } catch {
    return DEFAULT_PANEL_WIDTH;
  }
}

export type RightSidePanelOpenTab = 'history' | 'comments' | 'meta';

export interface RightSidePanelProps {
  activeTab: RightSidePanelOpenTab;
  onSelectTab: (tab: RightSidePanelOpenTab) => void;
  onClose: () => void;
  isDark: boolean;
  toolbarBg: string;
  toolbarBorder: string;
  toolbarFg: string;
  fileName: string;
  metaText: string;
  onChangeMetaText: (nextText: string) => void;
  historyProps: Omit<
    HistorySidePanelProps,
    'isDark' | 'toolbarBg' | 'toolbarBorder' | 'toolbarFg' | 'onClose' | 'embedded'
  >;
  commentsProps: Omit<
    CommentsSidePanelProps,
    'isDark' | 'toolbarBg' | 'toolbarBorder' | 'toolbarFg'
  >;
  /** Optional pop-out handler (Desktop edition opens a native floating window) */
  onPopOut?: () => void;
  /** When rendered inside a standalone detached window, fill 100% and hide dock resize/close */
  standalone?: boolean;
}

export const RightSidePanel: React.FC<RightSidePanelProps> = ({
  activeTab,
  onSelectTab,
  onClose,
  isDark,
  toolbarBg,
  toolbarBorder,
  toolbarFg,
  fileName,
  metaText,
  onChangeMetaText,
  historyProps,
  commentsProps,
  onPopOut,
  standalone = false,
}) => {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const [draftMeta, setDraftMeta] = useState(metaText);
  const [panelWidth, setPanelWidth] = useState<number>(() => loadSavedPanelWidth());
  const [isResizing, setIsResizing] = useState(false);
  const [isHandleHover, setIsHandleHover] = useState(false);
  const widthRef = useRef(panelWidth);
  widthRef.current = panelWidth;

  useEffect(() => {
    setDraftMeta(metaText);
  }, [metaText]);

  useEffect(() => {
    const onWinResize = () => {
      setPanelWidth((prev) => clampPanelWidth(prev));
    };
    window.addEventListener('resize', onWinResize);
    return () => window.removeEventListener('resize', onWinResize);
  }, []);

  const startResize = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = widthRef.current;
    setIsResizing(true);
    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMouseMove = (ev: MouseEvent) => {
      const delta = startX - ev.clientX;
      setPanelWidth(clampPanelWidth(startWidth + delta));
    };

    const onMouseUp = () => {
      setIsResizing(false);
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      try {
        window.localStorage.setItem(PANEL_WIDTH_STORAGE_KEY, String(widthRef.current));
      } catch {
        // Ignore storage error
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, []);

  const resetPanelWidth = useCallback(() => {
    const next = clampPanelWidth(DEFAULT_PANEL_WIDTH);
    setPanelWidth(next);
    try {
      window.localStorage.setItem(PANEL_WIDTH_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage error
    }
  }, []);

  const panelBg = isDark ? '#18181b' : '#f8fafc';
  const mutedFg = isDark ? '#a1a1aa' : '#64748b';

  const topTabStyle = (selected: boolean): React.CSSProperties => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: '6px 8px',
    fontSize: 11.5,
    fontWeight: selected ? 600 : 500,
    border: 'none',
    borderBottom: selected ? '2px solid #3b82f6' : '2px solid transparent',
    background: 'transparent',
    color: selected ? toolbarFg : mutedFg,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  });

  const handleCopyMeta = async () => {
    try {
      await navigator.clipboard.writeText(metaText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <aside
      style={
        standalone
          ? {
              flex: 1,
              minHeight: 0,
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              background: panelBg,
              color: toolbarFg,
            }
          : {
              position: 'relative',
              width: panelWidth,
              display: 'flex',
              flexDirection: 'column',
              borderLeft: `1px solid ${toolbarBorder}`,
              background: panelBg,
              color: toolbarFg,
              flexShrink: 0,
            }
      }
    >
      {/* Drag resize handle along left border (double-click to reset width) */}
      {!standalone && (
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize side panel"
        onMouseDown={startResize}
        onDoubleClick={resetPanelWidth}
        onMouseEnter={() => setIsHandleHover(true)}
        onMouseLeave={() => setIsHandleHover(false)}
        style={{
          position: 'absolute',
          left: -4,
          top: 0,
          bottom: 0,
          width: 8,
          cursor: 'col-resize',
          zIndex: 20,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: 2,
            height: '100%',
            background: isResizing || isHandleHover ? '#3b82f6' : 'transparent',
            transition: 'background 0.12s ease',
          }}
        />
      </div>
      )}

      {/* Unified Panel Tab Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          paddingRight: 8,
          borderBottom: `1px solid ${toolbarBorder}`,
          background: toolbarBg,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'stretch' }}>
          <button
            type="button"
            style={topTabStyle(activeTab === 'history')}
            onClick={() => onSelectTab('history')}
          >
            <History size={13} />
            <span>History</span>
            {historyProps.savingSnapshot && (
              <span style={{ fontSize: 10, fontWeight: 400, color: '#f59e0b' }}>saving...</span>
            )}
          </button>
          <button
            type="button"
            style={topTabStyle(activeTab === 'comments')}
            onClick={() => onSelectTab('comments')}
          >
            <MessageSquare size={13} />
            <span>
              {t('comment.tabTitle')}
              {commentsProps.comments.length > 0 ? ` (${commentsProps.comments.length})` : ''}
            </span>
          </button>
          <button
            type="button"
            style={topTabStyle(activeTab === 'meta')}
            onClick={() => onSelectTab('meta')}
          >
            <Code2 size={13} />
            <span>Metadata</span>
          </button>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          {activeTab === 'history' && historyProps.hasSnapshotBackend && (
            <button
              type="button"
              title="Refresh snapshots"
              onClick={historyProps.onRefreshSnapshots}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 22,
                height: 22,
                border: 'none',
                borderRadius: 4,
                background: 'transparent',
                color: toolbarFg,
                opacity: 0.75,
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={12} />
            </button>
          )}
          {activeTab === 'meta' && (
            <button
              type="button"
              title={t('common.copy')}
              onClick={() => void handleCopyMeta()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '2px 7px',
                fontSize: 11,
                borderRadius: 4,
                border: `1px solid ${toolbarBorder}`,
                background: isDark ? '#27272a' : '#ffffff',
                color: toolbarFg,
                cursor: 'pointer',
              }}
            >
              {copied ? <Check size={11} /> : <Copy size={11} />}
              <span>{copied ? t('common.copied') : t('common.copy')}</span>
            </button>
          )}
          {!standalone && onPopOut && (
            <button
              type="button"
              title={t('desktop.popOutPanel')}
              aria-label={t('desktop.popOutPanel')}
              onClick={onPopOut}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 22,
                height: 22,
                border: 'none',
                borderRadius: 4,
                background: 'transparent',
                color: toolbarFg,
                opacity: 0.78,
                cursor: 'pointer',
              }}
            >
              <ExternalLink size={12} />
            </button>
          )}
          {!standalone && (
            <button
              type="button"
              title={t('common.close')}
              onClick={onClose}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 22,
                height: 22,
                border: 'none',
                borderRadius: 4,
                background: 'transparent',
                color: toolbarFg,
                opacity: 0.75,
                cursor: 'pointer',
              }}
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'history' ? (
        <HistorySidePanel
          {...historyProps}
          isDark={isDark}
          toolbarBg={toolbarBg}
          toolbarBorder={toolbarBorder}
          toolbarFg={toolbarFg}
          onClose={onClose}
          embedded={true}
        />
      ) : activeTab === 'comments' ? (
        <CommentsSidePanel
          {...commentsProps}
          isDark={isDark}
          toolbarBg={toolbarBg}
          toolbarBorder={toolbarBorder}
          toolbarFg={toolbarFg}
        />
      ) : (
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              padding: '5px 10px',
              fontSize: 11,
              color: mutedFg,
              borderBottom: `1px solid ${toolbarBorder}`,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={`${fileName}.metatext.jsonc`}
          >
            {fileName}.metatext.jsonc
          </div>
          <textarea
            value={draftMeta}
            onChange={(e) => {
              const next = e.target.value;
              setDraftMeta(next);
              onChangeMetaText(next);
            }}
            spellCheck={false}
            style={{
              flex: 1,
              resize: 'none',
              border: 'none',
              outline: 'none',
              padding: 10,
              fontFamily: "'Consolas', 'Courier New', monospace",
              fontSize: 12,
              lineHeight: 1.5,
              background: isDark ? '#141416' : '#ffffff',
              color: isDark ? '#d4d4d8' : '#1e293b',
            }}
          />
        </div>
      )}
    </aside>
  );
};
