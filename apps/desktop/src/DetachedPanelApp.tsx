import React, { useCallback, useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { emitTo, listen } from '@tauri-apps/api/event';
import { ExternalLink } from 'lucide-react';
import {
  I18nProvider,
  LiveTailPanel,
  RightSidePanel,
  resolveLocale,
  translate,
  type DetachedLiveTailAction,
  type DetachedLiveTailSnapshot,
  type DetachedPanelKind,
  type DetachedRightPanelAction,
  type DetachedRightPanelSnapshot,
  type MessageKey,
} from '@metatext-editor/ui';
import { DesktopWindowControls } from './components/DesktopWindowControls';

export interface DetachedPanelAppProps {
  panel: DetachedPanelKind;
}

export const DetachedPanelApp: React.FC<DetachedPanelAppProps> = ({ panel }) => {
  const [rightState, setRightState] = useState<DetachedRightPanelSnapshot | null>(null);
  const [tailState, setTailState] = useState<DetachedLiveTailSnapshot | null>(null);
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);
  const [dockHovered, setDockHovered] = useState(false);

  const handleToggleAlwaysOnTop = useCallback(() => {
    const next = !alwaysOnTop;
    setAlwaysOnTop(next);
    void invoke('set_always_on_top', { enabled: next }).catch((err) => {
      console.error('Failed to toggle detached panel always-on-top:', err);
      setAlwaysOnTop(!next);
    });
  }, [alwaysOnTop]);

  const handleDockBack = useCallback(() => {
    void invoke('close_detached_panel', { panelId: panel }).catch(() => {});
  }, [panel]);

  const sendRightAction = useCallback((action: DetachedRightPanelAction) => {
    void emitTo('main', 'detached-panel-action', { panel: 'right', action }).catch(() => {});
  }, []);

  const sendTailAction = useCallback((action: DetachedLiveTailAction) => {
    void emitTo('main', 'detached-panel-action', { panel: 'tail', action }).catch(() => {});
  }, []);

  useEffect(() => {
    let unlisten: (() => void) | null = null;
    let disposed = false;

    const eventName =
      panel === 'right' ? 'detached-right-state' : 'detached-tail-state';

    void listen<DetachedRightPanelSnapshot | DetachedLiveTailSnapshot>(eventName, (ev) => {
      if (disposed) return;
      if (panel === 'right') {
        setRightState(ev.payload as DetachedRightPanelSnapshot);
      } else {
        setTailState(ev.payload as DetachedLiveTailSnapshot);
      }
    }).then((fn) => {
      if (disposed) {
        fn();
      } else {
        unlisten = fn;
        void emitTo('main', 'detached-panel-ready', panel).catch(() => {});
      }
    });

    return () => {
      disposed = true;
      unlisten?.();
    };
  }, [panel]);

  const themeMode =
    (panel === 'right' ? rightState?.themeMode : tailState?.themeMode) ?? 'dark';
  const language =
    panel === 'right' ? rightState?.language : tailState?.language;
  const fileName =
    (panel === 'right' ? rightState?.fileName : tailState?.fileName) ?? '';

  const isDark = themeMode === 'dark';
  const tabBarBg = isDark ? '#18181b' : '#f1f5f9';
  const toolbarBg = isDark ? '#252526' : '#f8fafc';
  const toolbarBorder = isDark ? '#3c3c3c' : '#e2e8f0';
  const toolbarFg = isDark ? '#e2e8f0' : '#0f172a';

  const resolvedLocale = resolveLocale(language);
  const t = (key: MessageKey, params?: Record<string, string | number>) =>
    translate(resolvedLocale, key, params);

  const btnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: '3px 7px',
    height: 24,
    fontSize: 11.5,
    borderRadius: 4,
    border: `1px solid ${toolbarBorder}`,
    background: isDark ? '#333333' : '#ffffff',
    color: toolbarFg,
    cursor: 'pointer',
    boxSizing: 'border-box',
  };

  const titleLabel = panel === 'right' ? t('desktop.sidePanelTitle') : t('tail.title');

  return (
    <I18nProvider preference={language}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100vw',
          height: '100vh',
          overflow: 'hidden',
          background: isDark ? '#18181b' : '#f8fafc',
          color: toolbarFg,
        }}
      >
        {/* Detached window custom title bar with app icon, dock-back button, and per-window pin */}
        <div
          style={{
            display: 'flex',
            alignItems: 'stretch',
            justifyContent: 'space-between',
            height: 34,
            background: tabBarBg,
            borderBottom: `1px solid ${toolbarBorder}`,
            flexShrink: 0,
            userSelect: 'none',
          }}
        >
          <div
            data-tauri-drag-region
            style={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              paddingLeft: 10,
              paddingRight: 8,
              fontSize: 12,
              fontWeight: 600,
              overflow: 'hidden',
            }}
          >
            <img
              src="/icon.png"
              alt="MetaText Editor"
              width={16}
              height={16}
              draggable={false}
              style={{ display: 'block', borderRadius: 3, pointerEvents: 'none', flexShrink: 0 }}
            />
            <span data-tauri-drag-region style={{ flexShrink: 0 }}>
              {titleLabel}
            </span>
            {fileName && (
              <span
                data-tauri-drag-region
                style={{
                  fontWeight: 400,
                  opacity: 0.68,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                — {fileName}
              </span>
            )}
          </div>

          <button
            type="button"
            title={t('desktop.dockBackPanel')}
            aria-label={t('desktop.dockBackPanel')}
            onClick={handleDockBack}
            onMouseEnter={() => setDockHovered(true)}
            onMouseLeave={() => setDockHovered(false)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 36,
              height: '100%',
              padding: 0,
              border: 'none',
              background: dockHovered
                ? isDark
                  ? 'rgba(255, 255, 255, 0.09)'
                  : 'rgba(15, 23, 42, 0.07)'
                : 'transparent',
              color: toolbarFg,
              opacity: dockHovered ? 1 : 0.75,
              cursor: 'pointer',
              flexShrink: 0,
              transition: 'background 0.1s ease, opacity 0.1s ease',
            }}
          >
            <ExternalLink size={14} style={{ transform: 'rotate(180deg)' }} />
          </button>

          <DesktopWindowControls
            isDark={isDark}
            fg={toolbarFg}
            border={toolbarBorder}
            alwaysOnTop={alwaysOnTop}
            onToggleAlwaysOnTop={handleToggleAlwaysOnTop}
          />
        </div>

        {/* Panel Body */}
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          {panel === 'right' ? (
            rightState ? (
              <RightSidePanel
                standalone={true}
                activeTab={rightState.activeTab}
                onSelectTab={(tab) => sendRightAction({ type: 'selectTab', tab })}
                onClose={handleDockBack}
                isDark={isDark}
                toolbarBg={toolbarBg}
                toolbarBorder={toolbarBorder}
                toolbarFg={toolbarFg}
                fileName={rightState.fileName}
                metaText={rightState.metaText}
                onChangeMetaText={(nextText) =>
                  sendRightAction({ type: 'changeMetaText', nextText })
                }
                historyProps={{
                  actionEntries: rightState.actionEntries,
                  actionCursor: rightState.actionCursor,
                  onJumpToActionCursor: (cursor) =>
                    sendRightAction({ type: 'jumpToActionCursor', cursor }),
                  hasSnapshotBackend: rightState.hasSnapshotBackend,
                  historyRecordingEnabled: rightState.historyRecordingEnabled,
                  snapshots: rightState.snapshots,
                  loadingSnapshots: rightState.loadingSnapshots,
                  savingSnapshot: rightState.savingSnapshot,
                  activeSnapshotId: rightState.activeSnapshotId,
                  storageUsageBytes: rightState.storageUsageBytes,
                  diffBySnapshotId: rightState.diffBySnapshotId,
                  loadingDiffId: rightState.loadingDiffId,
                  onRefreshSnapshots: () => sendRightAction({ type: 'refreshSnapshots' }),
                  onRestoreSnapshot: (snapshot) =>
                    sendRightAction({ type: 'restoreSnapshot', snapshot }),
                  onToggleSnapshotDiff: (snapshot) =>
                    sendRightAction({ type: 'toggleSnapshotDiff', snapshot }),
                }}
                commentsProps={{
                  comments: rightState.comments,
                  resolveColumnLabel: (colKey) => rightState.columnLabelsByKey[colKey] ?? colKey,
                  onJumpToComment: (comment, openEditor) =>
                    sendRightAction({ type: 'jumpToComment', comment, openEditor }),
                  onDeleteComment: (key) => sendRightAction({ type: 'deleteComment', key }),
                }}
              />
            ) : (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 12,
                  opacity: 0.65,
                }}
              >
                {t('desktop.detachedWaiting')}
              </div>
            )
          ) : tailState ? (
            <LiveTailPanel
              standalone={true}
              isDark={isDark}
              toolbarBg={toolbarBg}
              toolbarBorder={toolbarBorder}
              toolbarFg={toolbarFg}
              btnStyle={btnStyle}
              columns={tailState.columns}
              showRowNums={tailState.showRowNums}
              rowMarkerWidth={tailState.rowMarkerWidth}
              scaledFontSize={tailState.scaledFontSize}
              scaledRowHeight={tailState.scaledRowHeight}
              scaledHeaderHeight={tailState.scaledHeaderHeight}
              lines={tailState.lines}
              maxLines={tailState.maxLines}
              paused={tailState.paused}
              tailFollowGrid={tailState.tailFollowGrid}
              onChangeMaxLines={(next) => sendTailAction({ type: 'changeMaxLines', next })}
              onTogglePaused={() => sendTailAction({ type: 'togglePaused' })}
              onToggleFollowGrid={() => sendTailAction({ type: 'toggleFollowGrid' })}
              onClear={() => sendTailAction({ type: 'clear' })}
              onClose={handleDockBack}
            />
          ) : (
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                opacity: 0.65,
              }}
            >
              {t('desktop.detachedWaiting')}
            </div>
          )}
        </div>
      </div>
    </I18nProvider>
  );
};
