import React from 'react';
import ReactDOM from 'react-dom/client';
import { getCurrentWindow } from '@tauri-apps/api/window';
import type { DetachedPanelKind } from '@metatext-editor/ui';
import { App } from './App';
import { DetachedPanelApp } from './DetachedPanelApp';

function detectDetachedPanel(): DetachedPanelKind | null {
  try {
    const label = getCurrentWindow().label;
    if (label === 'panel-right') return 'right';
    if (label === 'panel-tail') return 'tail';
  } catch {
    // Fallback for non-Tauri preview
  }
  const param = new URLSearchParams(window.location.search).get('detached');
  return param === 'right' || param === 'tail' ? param : null;
}

const detachedPanel = detectDetachedPanel();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {detachedPanel ? <DetachedPanelApp panel={detachedPanel} /> : <App />}
  </React.StrictMode>,
);
