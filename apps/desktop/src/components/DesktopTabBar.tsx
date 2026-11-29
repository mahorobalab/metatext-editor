import React, { useEffect, useRef, useState } from 'react';
import { Copy, FileSpreadsheet, FolderOpen, Moon, Package, Plus, X } from 'lucide-react';
import { isMetaTextZipFileName } from '@metatext-editor/core';
import { NEW_FILE_FORMAT_OPTIONS, useI18n, type NewFileFormat } from '@metatext-editor/ui';
import type { DesktopTab } from '../hooks/useDesktopTabs';
import { formatBytesShort } from '../utils/pathUtils';
import { DesktopWindowControls } from './DesktopWindowControls';

export interface DesktopTabBarProps {
  tabs: DesktopTab[];
  activeTabId: string | null;
  isDark: boolean;
  tabBarBg: string;
  tabActiveBg: string;
  tabInactiveBg: string;
  barFg: string;
  border: string;
  alwaysOnTop: boolean;
  onToggleAlwaysOnTop: () => void;
  onActivateTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onNewTab: (format?: NewFileFormat) => void;
  onRevealInExplorer: (filePath: string) => void;
  onCopyFilePath: (filePath: string) => void;
}

export const DesktopTabBar: React.FC<DesktopTabBarProps> = ({
  tabs,
  activeTabId,
  isDark,
  tabBarBg,
  tabActiveBg,
  tabInactiveBg,
  barFg,
  border,
  alwaysOnTop,
  onToggleAlwaysOnTop,
  onActivateTab,
  onCloseTab,
  onNewTab,
  onRevealInExplorer,
  onCopyFilePath,
}) => {
  const { t } = useI18n();
  const [newMenuPos, setNewMenuPos] = useState<{ left: number; top: number } | null>(null);
  const [tabContextMenu, setTabContextMenu] = useState<{
    tab: DesktopTab;
    left: number;
    top: number;
  } | null>(null);
  const plusBtnRef = useRef<HTMLButtonElement | null>(null);
  const newMenuRef = useRef<HTMLDivElement | null>(null);
  const tabMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!tabContextMenu) return;
    const onDocDown = (e: MouseEvent) => {
      if (tabMenuRef.current && !tabMenuRef.current.contains(e.target as Node)) {
        setTabContextMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setTabContextMenu(null);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [tabContextMenu]);

  useEffect(() => {
    if (!newMenuPos) return;
    const onDocDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        newMenuRef.current &&
        !newMenuRef.current.contains(target) &&
        plusBtnRef.current &&
        !plusBtnRef.current.contains(target)
      ) {
        setNewMenuPos(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setNewMenuPos(null);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [newMenuPos]);

  const toggleNewMenu = () => {
    if (newMenuPos) {
      setNewMenuPos(null);
      return;
    }
    const rect = plusBtnRef.current?.getBoundingClientRect();
    if (!rect) {
      onNewTab('csv');
      return;
    }
    const left = Math.min(rect.left, Math.max(8, window.innerWidth - 188));
    setNewMenuPos({ left, top: rect.bottom + 2 });
  };

  return (
  <div
    style={{
      display: 'flex',
      alignItems: 'stretch',
      height: 34,
      background: tabBarBg,
      borderBottom: `1px solid ${border}`,
      flexShrink: 0,
      userSelect: 'none',
    }}
  >
  {/* Top-left app icon */}
  <div
    data-tauri-drag-region
    title="MetaText Editor"
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: 36,
      flexShrink: 0,
      borderRight: `1px solid ${border}`,
    }}
  >
    <img
      src="/icon.png"
      alt="MetaText Editor"
      width={18}
      height={18}
      draggable={false}
      style={{
        display: 'block',
        borderRadius: 3,
        pointerEvents: 'none',
      }}
    />
  </div>

  <div
    role="tablist"
    aria-label={t('desktop.openFilesAria')}
    style={{
      flex: 1,
      minWidth: 0,
      display: 'flex',
      alignItems: 'stretch',
      overflowX: 'auto',
      overflowY: 'hidden',
    }}
  >
    {tabs.map((tab) => {
      const isTabActive = tab.id === activeTabId;
      const isBundle = isMetaTextZipFileName(tab.fileName);
      const sizeLabel = formatBytesShort(tab.fileBytes);
      const tabTooltip = [
        tab.filePath ?? tab.fileName,
        sizeLabel ? `(${sizeLabel})` : '',
        tab.sleeping ? t('desktop.tabSleeping') : '',
      ]
        .filter(Boolean)
        .join(' ');
      return (
        <div
          key={tab.id}
          role="tab"
          aria-selected={isTabActive}
          title={tabTooltip}
          onClick={() => onActivateTab(tab.id)}
          onContextMenu={(e) => {
            e.preventDefault();
            setNewMenuPos(null);
            const menuW = 210;
            const left = Math.max(8, Math.min(e.clientX, window.innerWidth - menuW - 8));
            const top = Math.max(36, Math.min(e.clientY, window.innerHeight - 130));
            setTabContextMenu({ tab, left, top });
          }}
          onMouseDown={(e) => {
            if (e.button === 1) {
              e.preventDefault();
              onCloseTab(tab.id);
            }
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '0 8px 0 11px',
            maxWidth: 240,
            minWidth: 100,
            fontSize: 12,
            fontWeight: isTabActive ? 600 : 400,
            background: isBundle
              ? isDark
                ? isTabActive
                  ? 'rgba(249, 115, 22, 0.28)'
                  : 'rgba(249, 115, 22, 0.14)'
                : isTabActive
                  ? '#fed7aa'
                  : '#ffedd5'
              : isTabActive
                ? tabActiveBg
                : tabInactiveBg,
            color: barFg,
            opacity: isTabActive ? 1 : tab.sleeping ? 0.56 : 0.86,
            borderRight: `1px solid ${border}`,
            borderTop: isBundle
              ? isDark
                ? isTabActive
                  ? '2px solid #f97316'
                  : '2px solid rgba(249, 115, 22, 0.55)'
                : isTabActive
                  ? '2px solid #ea580c'
                  : '2px solid #fb923c'
              : isTabActive
                ? '2px solid #3b82f6'
                : '2px solid transparent',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          {tab.sleeping ? (
            <Moon size={11} style={{ opacity: 0.75, flexShrink: 0 }} />
          ) : isBundle ? (
            <Package size={12} style={{ color: isDark ? '#fb923c' : '#ea580c', flexShrink: 0 }} />
          ) : (
            <FileSpreadsheet size={12} style={{ opacity: 0.7, flexShrink: 0 }} />
          )}
          <span
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              flex: 1,
              fontStyle: tab.sleeping ? 'italic' : 'normal',
            }}
          >
            {tab.fileName}
          </span>
          {tab.dirty && (
            <span
              title={t('desktop.unsavedChanges')}
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: '#f59e0b',
                flexShrink: 0,
              }}
            />
          )}
          <button
            type="button"
            aria-label={`${t('common.close')} ${tab.fileName}`}
            title={t('desktop.closeTabTooltip')}
            onClick={(e) => {
              e.stopPropagation();
              onCloseTab(tab.id);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 18,
              height: 18,
              padding: 0,
              border: 'none',
              borderRadius: 4,
              background: 'transparent',
              color: barFg,
              opacity: isTabActive ? 0.75 : 0.45,
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={12} />
          </button>
        </div>
      );
    })}

    <button
      ref={plusBtnRef}
      type="button"
      aria-label={t('desktop.newTabAria')}
      title={t('desktop.newTabTooltip')}
      onClick={toggleNewMenu}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 30,
        padding: 0,
        border: 'none',
        background: 'transparent',
        color: barFg,
        opacity: newMenuPos ? 1 : 0.75,
        cursor: 'pointer',
        flexShrink: 0,
      }}
    >
      <Plus size={14} />
    </button>

    {/* Draggable title bar spacer */}
    <div
      data-tauri-drag-region
      style={{
        flex: 1,
        minWidth: 28,
        height: '100%',
      }}
    />
  </div>

  {/* Right-aligned Always-on-Top pin + Windows minimize/maximize/close controls */}
  <DesktopWindowControls
    isDark={isDark}
    fg={barFg}
    border={border}
    alwaysOnTop={alwaysOnTop}
    onToggleAlwaysOnTop={onToggleAlwaysOnTop}
  />

    {newMenuPos && (
      <div
        ref={newMenuRef}
        style={{
          position: 'fixed',
          left: newMenuPos.left,
          top: newMenuPos.top,
          zIndex: 120,
          width: 180,
          padding: 4,
          borderRadius: 6,
          background: tabActiveBg,
          color: barFg,
          border: `1px solid ${border}`,
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.28)',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        {NEW_FILE_FORMAT_OPTIONS.map((opt) => (
          <button
            key={opt.format}
            type="button"
            onClick={() => {
              setNewMenuPos(null);
              onNewTab(opt.format);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '5px 8px',
              borderRadius: 4,
              border: 'none',
              background: 'transparent',
              color: barFg,
              fontSize: 12,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <span style={{ fontWeight: 500 }}>{opt.label}</span>
            <span style={{ fontSize: 10.5, opacity: 0.6 }}>{opt.extension}</span>
          </button>
        ))}
      </div>
    )}

    {tabContextMenu && (
      <div
        ref={tabMenuRef}
        role="menu"
        style={{
          position: 'fixed',
          left: tabContextMenu.left,
          top: tabContextMenu.top,
          zIndex: 130,
          width: 210,
          padding: 4,
          borderRadius: 6,
          background: tabActiveBg,
          color: barFg,
          border: `1px solid ${border}`,
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <button
          type="button"
          disabled={!tabContextMenu.tab.filePath}
          onClick={() => {
            const p = tabContextMenu.tab.filePath;
            setTabContextMenu(null);
            if (p) onRevealInExplorer(p);
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '5px 8px',
            borderRadius: 4,
            border: 'none',
            background: 'transparent',
            color: barFg,
            fontSize: 12,
            opacity: tabContextMenu.tab.filePath ? 1 : 0.42,
            cursor: tabContextMenu.tab.filePath ? 'pointer' : 'default',
            textAlign: 'left',
          }}
        >
          <FolderOpen size={13} />
          <span>{t('desktop.revealInExplorer')}</span>
        </button>
        <button
          type="button"
          disabled={!tabContextMenu.tab.filePath}
          onClick={() => {
            const p = tabContextMenu.tab.filePath;
            setTabContextMenu(null);
            if (p) onCopyFilePath(p);
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '5px 8px',
            borderRadius: 4,
            border: 'none',
            background: 'transparent',
            color: barFg,
            fontSize: 12,
            opacity: tabContextMenu.tab.filePath ? 1 : 0.42,
            cursor: tabContextMenu.tab.filePath ? 'pointer' : 'default',
            textAlign: 'left',
          }}
        >
          <Copy size={13} />
          <span>{t('desktop.copyFilePath')}</span>
        </button>
        <div style={{ height: 1, background: border, margin: '2px 2px' }} />
        <button
          type="button"
          onClick={() => {
            const id = tabContextMenu.tab.id;
            setTabContextMenu(null);
            onCloseTab(id);
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '5px 8px',
            borderRadius: 4,
            border: 'none',
            background: 'transparent',
            color: barFg,
            fontSize: 12,
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <X size={13} />
          <span>{t('desktop.closeTab')}</span>
        </button>
      </div>
    )}
  </div>
  );
};
