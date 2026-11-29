import { useCallback, useEffect, useRef, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { emitTo, listen } from '@tauri-apps/api/event';
import type {
  DetachedLiveTailAction,
  DetachedLiveTailSnapshot,
  DetachedPanelKind,
  DetachedRightPanelAction,
  DetachedRightPanelSnapshot,
  MetaTextEditorHandle,
} from '@metatext-editor/ui';

type DetachedActionPayload =
  | { panel: 'right'; action: DetachedRightPanelAction }
  | { panel: 'tail'; action: DetachedLiveTailAction };

export interface UseDetachedPanelsParams {
  activeTabId: string | null;
  editorRefs: React.MutableRefObject<Map<string, MetaTextEditorHandle>>;
}

export function useDetachedPanels({ activeTabId, editorRefs }: UseDetachedPanelsParams) {
  const [detachedPanels, setDetachedPanels] = useState<{ right: boolean; tail: boolean }>({
    right: false,
    tail: false,
  });

  const activeTabIdRef = useRef(activeTabId);
  activeTabIdRef.current = activeTabId;

  const latestRightStateRef = useRef<DetachedRightPanelSnapshot | null>(null);
  const latestTailStateRef = useRef<DetachedLiveTailSnapshot | null>(null);

  const handlePopOutPanel = useCallback((panel: DetachedPanelKind) => {
    setDetachedPanels((prev) => ({ ...prev, [panel]: true }));
    const title =
      panel === 'right'
        ? 'MetaText Editor — Side Panel'
        : 'MetaText Editor — Live Tail';
    const width = panel === 'right' ? 420 : 860;
    const height = panel === 'right' ? 680 : 380;

    void invoke('open_detached_panel', {
      panelId: panel,
      title,
      width,
      height,
    }).catch((err) => {
      console.error(`Failed to open detached ${panel} panel:`, err);
      setDetachedPanels((prev) => ({ ...prev, [panel]: false }));
    });
  }, []);

  const handleDetachedRightStateChange = useCallback((snapshot: DetachedRightPanelSnapshot) => {
    latestRightStateRef.current = snapshot;
    void emitTo('panel-right', 'detached-right-state', snapshot).catch(() => {});
  }, []);

  const handleDetachedTailStateChange = useCallback((snapshot: DetachedLiveTailSnapshot) => {
    latestTailStateRef.current = snapshot;
    void emitTo('panel-tail', 'detached-tail-state', snapshot).catch(() => {});
  }, []);

  useEffect(() => {
    let disposed = false;
    const unlisteners: Array<() => void> = [];

    const register = async () => {
      const uReady = await listen<DetachedPanelKind>('detached-panel-ready', (ev) => {
        if (disposed) return;
        if (ev.payload === 'right' && latestRightStateRef.current) {
          void emitTo('panel-right', 'detached-right-state', latestRightStateRef.current).catch(
            () => {},
          );
        } else if (ev.payload === 'tail' && latestTailStateRef.current) {
          void emitTo('panel-tail', 'detached-tail-state', latestTailStateRef.current).catch(
            () => {},
          );
        }
      });
      if (disposed) {
        uReady();
        return;
      }
      unlisteners.push(uReady);

      const uClosed = await listen<DetachedPanelKind>('detached-panel-closed', (ev) => {
        if (disposed) return;
        const panel = ev.payload;
        if (panel === 'right' || panel === 'tail') {
          setDetachedPanels((prev) => (prev[panel] ? { ...prev, [panel]: false } : prev));
        }
      });
      if (disposed) {
        uClosed();
        return;
      }
      unlisteners.push(uClosed);

      const uAction = await listen<DetachedActionPayload>('detached-panel-action', (ev) => {
        if (disposed) return;
        const tabId = activeTabIdRef.current;
        if (!tabId) return;
        const handle = editorRefs.current.get(tabId);
        if (!handle) return;
        if (ev.payload.panel === 'right') {
          handle.dispatchRightPanelAction?.(ev.payload.action);
        } else if (ev.payload.panel === 'tail') {
          handle.dispatchLiveTailAction?.(ev.payload.action);
        }
      });
      if (disposed) {
        uAction();
        return;
      }
      unlisteners.push(uAction);
    };

    void register();

    return () => {
      disposed = true;
      for (const fn of unlisteners) fn();
    };
  }, [editorRefs]);

  return {
    detachedPanels,
    handlePopOutPanel,
    handleDetachedRightStateChange,
    handleDetachedTailStateChange,
  };
}
