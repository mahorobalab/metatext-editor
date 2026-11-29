import React, { useEffect, useMemo, useRef, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { getCurrentWebview } from '@tauri-apps/api/webview';
import { save } from '@tauri-apps/plugin-dialog';
import { Check, ChevronDown, Code2, History, Info, Settings } from 'lucide-react';
import { defaultBundleFileName } from '@metatext-editor/core';
import {
  AboutModal,
  DialogSwitchRow,
  I18nProvider,
  MetaTextEditor,
  NEW_FILE_FORMAT_OPTIONS,
  SettingsModal,
  resolveLocale,
  resolveThemeMode,
  translate,
  useSystemTheme,
  type MessageKey,
  type NativeClipboardBridge,
  type RightSidePanelTab,
} from '@metatext-editor/ui';
import { useDesktopTabs } from './hooks/useDesktopTabs';
import { useDetachedPanels } from './hooks/useDetachedPanels';
import { DesktopTabBar } from './components/DesktopTabBar';
import { DesktopWindowControls } from './components/DesktopWindowControls';
import { RecentFilesCard, RecentFilesMenuSection } from './components/RecentFilesCard';

export const App: React.FC = () => {
  const {
    tabs,
    activeTabId,
    activeTab,
    themePref,
    recentFiles,
    appSettings,
    editorRefs,
    activateTab,
    closeTab,
    handleNewTab,
    handleOpenFile,
    openFilePathsInTabs,
    removeRecentFile,
    clearRecentFiles,
    revealInExplorer,
    copyFilePath,
    saveTabAs,
    saveTabAsStream,
    handleThemeChange,
    handleAppSettingsChange,
    handleTabMetaTextChange,
    handleTabStatusChange,
  } = useDesktopTabs();

  const [showEmptySettings, setShowEmptySettings] = useState(false);
  const [showEmptyAbout, setShowEmptyAbout] = useState(false);
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);
  const {
    detachedPanels,
    handlePopOutPanel,
    handleDetachedRightStateChange,
    handleDetachedTailStateChange,
  } = useDetachedPanels({ activeTabId, editorRefs });
  const [rightPanel, setRightPanel] = useState<RightSidePanelTab>('none');
  const showMetaPanel = rightPanel === 'meta';
  const showHistoryPanel = rightPanel === 'history';
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [showWelcomeNewMenu, setShowWelcomeNewMenu] = useState(false);
  const welcomeNewMenuRef = useRef<HTMLDivElement | null>(null);

  const handleToggleAlwaysOnTop = () => {
    const next = !alwaysOnTop;
    setAlwaysOnTop(next);
    void invoke('set_always_on_top', { enabled: next }).catch((err) => {
      console.error('Failed to toggle always-on-top:', err);
      setAlwaysOnTop(!next);
    });
  };

  useEffect(() => {
    if (!showWelcomeNewMenu) return;
    const onDocDown = (e: MouseEvent) => {
      if (welcomeNewMenuRef.current && !welcomeNewMenuRef.current.contains(e.target as Node)) {
        setShowWelcomeNewMenu(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowWelcomeNewMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [showWelcomeNewMenu]);

  useEffect(() => {
    let unlisten: (() => void) | null = null;
    let disposed = false;

    const preventDefault = (e: DragEvent) => {
      e.preventDefault();
    };
    window.addEventListener('dragover', preventDefault);
    window.addEventListener('drop', preventDefault);

    getCurrentWebview()
      .onDragDropEvent((event) => {
        if (disposed) return;
        const payload = event.payload;
        if (payload.type === 'enter' || payload.type === 'over') {
          setIsDraggingFile(true);
        } else if (payload.type === 'leave') {
          setIsDraggingFile(false);
        } else if (payload.type === 'drop') {
          setIsDraggingFile(false);
          const rawPaths = payload.paths ?? [];
          if (rawPaths.length === 0) return;
          const nonSidecar = rawPaths.filter((p) => !p.toLowerCase().endsWith('.metatext.jsonc'));
          const targets =
            nonSidecar.length > 0
              ? nonSidecar
              : rawPaths.map((p) => p.replace(/\.metatext\.jsonc$/i, ''));
          if (targets.length > 0) {
            openFilePathsInTabs(targets);
          }
        }
      })
      .then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      })
      .catch(() => {});

    return () => {
      disposed = true;
      window.removeEventListener('dragover', preventDefault);
      window.removeEventListener('drop', preventDefault);
      unlisten?.();
    };
  }, [openFilePathsInTabs]);

  useEffect(() => {
    const onLinkClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href') ?? '';
      if (href.startsWith('https://') || href.startsWith('http://')) {
        e.preventDefault();
        void invoke('open_external_url', { url: href }).catch((err) => {
          console.error('[MetaText Desktop] Failed to open external URL:', err);
        });
      }
    };
    document.addEventListener('click', onLinkClick);
    return () => document.removeEventListener('click', onLinkClick);
  }, []);

  const systemTheme = useSystemTheme();
  const resolvedTheme = resolveThemeMode(themePref, systemTheme);
  const resolvedLocale = resolveLocale(appSettings.language);
  const t = (key: MessageKey, params?: Record<string, string | number>) =>
    translate(resolvedLocale, key, params);

  const nativeClipboard = useMemo<NativeClipboardBridge>(
    () => ({
      readText: () => invoke<string>('read_clipboard_text'),
      writeText: (text: string) => invoke<void>('write_clipboard_text', { text }),
      writeHtml: (html: string, altText: string) =>
        invoke<void>('write_clipboard_html', { html, altText }),
    }),
    [],
  );

  const isDark = resolvedTheme === 'dark';
  const barFg = isDark ? '#f8fafc' : '#0f172a';
  const border = isDark ? '#333338' : '#cbd5e1';
  const tabBarBg = isDark ? '#18181b' : '#e2e8f0';
  const tabActiveBg = isDark ? '#252526' : '#f8fafc';
  const tabInactiveBg = isDark ? '#1f1f23' : '#edf2f7';

  const btnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '5px 10px',
    fontSize: 12,
    borderRadius: 5,
    border: `1px solid ${border}`,
    background: isDark ? '#27272a' : '#ffffff',
    color: barFg,
    cursor: 'pointer',
  };

  const menuRowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    width: '100%',
    padding: '6px 8px',
    borderRadius: 4,
    border: 'none',
    background: 'transparent',
    color: barFg,
    fontSize: 12,
    cursor: 'pointer',
    textAlign: 'left',
  };

  const fileMenuItems = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <button
        type="button"
        style={menuRowStyle}
        onClick={() => setRightPanel((p) => (p === 'meta' ? 'none' : 'meta'))}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <Code2 size={13} />
          <span>{showMetaPanel ? t('desktop.hideMetaPanel') : t('desktop.showMetaPanel')}</span>
        </span>
        {showMetaPanel && <Check size={13} />}
      </button>
      <button
        type="button"
        style={menuRowStyle}
        onClick={() => setRightPanel((p) => (p === 'history' ? 'none' : 'history'))}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <History size={13} />
          <span>{showHistoryPanel ? 'Hide History panel' : 'Show History panel'}</span>
        </span>
        {showHistoryPanel && <Check size={13} />}
      </button>
      <RecentFilesMenuSection
        recentFiles={recentFiles}
        isDark={isDark}
        border={border}
        fg={barFg}
        menuRowStyle={menuRowStyle}
        onOpenFile={(p) => openFilePathsInTabs([p])}
        onClearAll={clearRecentFiles}
      />
    </div>
  );

  const settingsExtraSection = (
    <DialogSwitchRow
      label={t('desktop.showLiveMetaPanel')}
      checked={showMetaPanel}
      onCheckedChange={(checked) => setRightPanel(checked ? 'meta' : 'none')}
    />
  );

  const dropOverlay = isDraggingFile ? (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        pointerEvents: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(239, 246, 255, 0.82)',
        border: '3px dashed #3b82f6',
      }}
    >
      <div
        style={{
          padding: '16px 28px',
          borderRadius: 10,
          background: isDark ? '#1e293b' : '#ffffff',
          color: barFg,
          fontSize: 15,
          fontWeight: 600,
          boxShadow: '0 8px 30px rgba(0,0,0,0.22)',
          border: `1px solid ${border}`,
        }}
      >
        {t('desktop.dropOverlay')}
      </div>
    </div>
  ) : null;

  if (tabs.length > 0) {
    return (
      <I18nProvider preference={appSettings.language}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100vw',
          height: '100vh',
          overflow: 'hidden',
          background: isDark ? '#1e1e1e' : '#ffffff',
          color: barFg,
        }}
      >
        {dropOverlay}
        <DesktopTabBar
          tabs={tabs}
          activeTabId={activeTabId}
          isDark={isDark}
          tabBarBg={tabBarBg}
          tabActiveBg={tabActiveBg}
          tabInactiveBg={tabInactiveBg}
          barFg={barFg}
          border={border}
          alwaysOnTop={alwaysOnTop}
          onToggleAlwaysOnTop={handleToggleAlwaysOnTop}
          onActivateTab={activateTab}
          onCloseTab={(id) => closeTab(id)}
          onNewTab={handleNewTab}
          onRevealInExplorer={revealInExplorer}
          onCopyFilePath={copyFilePath}
        />

        <div style={{ flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden' }}>
          <div style={{ flex: 1, minWidth: 0, minHeight: 0, position: 'relative' }}>
            {tabs.map((tab) => {
              if (tab.sleeping) return null;
              const isTabActive = tab.id === activeTabId;
              return (
                <div
                  key={tab.id}
                  style={{
                    display: isTabActive ? 'block' : 'none',
                    width: '100%',
                    height: '100%',
                  }}
                >
                  <MetaTextEditor
                    ref={(handle) => {
                      if (handle) editorRefs.current.set(tab.id, handle);
                      else editorRefs.current.delete(tab.id);
                    }}
                    adapter={tab.adapter}
                    hostMode="desktop"
                    isActive={isTabActive}
                    initialViewSnapshot={tab.viewSnapshot}
                    filePath={tab.filePath ?? undefined}
                    themeMode={resolvedTheme}
                    themePreference={themePref}
                    systemTheme={systemTheme}
                    onThemePreferenceChange={handleThemeChange}
                    appSettings={appSettings}
                    onAppSettingsChange={handleAppSettingsChange}
                    onNewFile={handleNewTab}
                    onOpenFile={() => void handleOpenFile()}
                    onSaveAs={(bytes, metaText) => saveTabAs(tab.id, bytes, metaText)}
                    onSaveAsStream={(chunks, metaText) => saveTabAsStream(tab.id, chunks, metaText)}
                    onCloseFile={() => closeTab(tab.id, true)}
                    fileMenuItems={fileMenuItems}
                    settingsExtraSection={settingsExtraSection}
                    nativeClipboard={nativeClipboard}
                    historyAdapter={tab.historyAdapter}
                    rightSidePanel={rightPanel}
                    onRightSidePanelChange={(next) => {
                      setRightPanel(next);
                      if (detachedPanels.right) {
                        if (next === 'none') {
                          void invoke('close_detached_panel', { panelId: 'right' }).catch(() => {});
                        } else {
                          handlePopOutPanel('right');
                        }
                      }
                    }}
                    detachedPanels={detachedPanels}
                    onPopOutPanel={handlePopOutPanel}
                    onDetachedRightStateChange={handleDetachedRightStateChange}
                    onDetachedTailStateChange={handleDetachedTailStateChange}
                    onExportBundle={
                      tab.filePath
                        ? async ({ includeHistory }) => {
                            const srcPath = tab.filePath!;
                            const defaultName = defaultBundleFileName(tab.fileName);
                            const lastSep = Math.max(
                              srcPath.lastIndexOf('\\'),
                              srcPath.lastIndexOf('/'),
                            );
                            const defaultPath =
                              lastSep >= 0
                                ? `${srcPath.slice(0, lastSep + 1)}${defaultName}`
                                : defaultName;
                            const destPath = await save({
                              defaultPath,
                              filters: [{ name: 'MetaText Bundle', extensions: ['zip'] }],
                            });
                            if (typeof destPath !== 'string' || destPath.length === 0) {
                              return false;
                            }
                            const res = await invoke<{
                              destPath: string;
                              zipBytes: number;
                              includesHistory: boolean;
                            }>('export_metatext_bundle', {
                              sourcePath: srcPath,
                              destPath,
                              includeHistory,
                              format: null,
                            });
                            const parts = res.destPath.split(/[\\/]/);
                            return parts[parts.length - 1] || defaultName;
                          }
                        : undefined
                    }
                    externalMetaText={tab.metaText}
                    onMetaTextChange={(nextMeta) => handleTabMetaTextChange(tab.id, nextMeta)}
                    onStatusChange={(info) => handleTabStatusChange(tab.id, info)}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
      </I18nProvider>
    );
  }

  return (
    <I18nProvider preference={appSettings.language}>
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100vw',
        height: '100vh',
        background: isDark ? '#1e1e1e' : '#ffffff',
        color: barFg,
      }}
    >
      {dropOverlay}
      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          justifyContent: 'space-between',
          height: 34,
          background: tabBarBg,
          borderBottom: `1px solid ${border}`,
          flexShrink: 0,
          userSelect: 'none',
        }}
      >
        <div
          data-tauri-drag-region
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            paddingLeft: 10,
            fontSize: 12,
            fontWeight: 600,
            color: barFg,
            opacity: 0.9,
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
          <span data-tauri-drag-region>MetaText Editor</span>
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, paddingRight: 6 }}>
          <button
            type="button"
            style={{ ...btnStyle, padding: '4px 7px' }}
            title={t('common.settings')}
            onClick={() => setShowEmptySettings(true)}
          >
            <Settings size={13} />
          </button>
          <button
            type="button"
            style={{ ...btnStyle, padding: '4px 7px' }}
            title={t('toolbar.aboutTitle')}
            onClick={() => setShowEmptyAbout(true)}
          >
            <Info size={13} />
          </button>
        </div>
        <DesktopWindowControls
          isDark={isDark}
          fg={barFg}
          border={border}
          alwaysOnTop={alwaysOnTop}
          onToggleAlwaysOnTop={handleToggleAlwaysOnTop}
        />
      </div>

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          opacity: 0.9,
        }}
      >
        <div style={{ fontSize: 20, fontWeight: 700 }}>MetaText Editor</div>
        <div style={{ fontSize: 13, opacity: 0.75 }}>
          {t('desktop.welcomeSubtitle')}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            style={{
              ...btnStyle,
              padding: '8px 20px',
              fontSize: 14,
              fontWeight: 600,
              background: '#2563eb',
              borderColor: '#3b82f6',
              color: '#ffffff',
            }}
            onClick={() => void handleOpenFile()}
          >
            {t('desktop.openFile')}
          </button>
          <div ref={welcomeNewMenuRef} style={{ position: 'relative', display: 'inline-flex' }}>
            <button
              type="button"
              style={{
                ...btnStyle,
                padding: '8px 16px',
                fontSize: 14,
                fontWeight: 600,
              }}
              onClick={() => setShowWelcomeNewMenu((v) => !v)}
            >
              <span>{t('desktop.newFile')}</span>
              <ChevronDown size={14} />
            </button>
            {showWelcomeNewMenu && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  zIndex: 80,
                  width: 210,
                  padding: 6,
                  borderRadius: 8,
                  background: isDark ? '#1f1f23' : '#ffffff',
                  color: barFg,
                  border: `1px solid ${border}`,
                  boxShadow: '0 10px 28px rgba(0, 0, 0, 0.28)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                }}
              >
                {NEW_FILE_FORMAT_OPTIONS.map((opt) => (
                  <button
                    key={opt.format}
                    type="button"
                    style={menuRowStyle}
                    onClick={() => {
                      setShowWelcomeNewMenu(false);
                      handleNewTab(opt.format);
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>{opt.label}</span>
                    <span style={{ fontSize: 11, opacity: 0.65 }}>{opt.extension}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <RecentFilesCard
          recentFiles={recentFiles}
          isDark={isDark}
          border={border}
          fg={barFg}
          onOpenFile={(p) => openFilePathsInTabs([p])}
          onRevealInExplorer={revealInExplorer}
          onRemoveRecent={removeRecentFile}
          onClearAll={clearRecentFiles}
        />
      </div>

      <SettingsModal
        open={showEmptySettings}
        onClose={() => setShowEmptySettings(false)}
        hostMode="desktop"
        themeMode={resolvedTheme}
        themePreference={themePref}
        systemTheme={systemTheme}
        onThemePreferenceChange={handleThemeChange}
        appSettings={appSettings}
        onAppSettingsChange={handleAppSettingsChange}
      />
      <AboutModal
        open={showEmptyAbout}
        onClose={() => setShowEmptyAbout(false)}
        themeMode={resolvedTheme}
        hostMode="desktop"
      />
    </div>
    </I18nProvider>
  );
};
