import React, { useEffect, useState } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { Pin } from 'lucide-react';
import { useI18n } from '@metatext-editor/ui';

export interface DesktopWindowControlsProps {
  isDark: boolean;
  fg: string;
  border: string;
  alwaysOnTop: boolean;
  onToggleAlwaysOnTop: () => void;
}

type HoveredBtn = 'none' | 'pin' | 'min' | 'max' | 'close';

export const DesktopWindowControls: React.FC<DesktopWindowControlsProps> = ({
  isDark,
  fg,
  border,
  alwaysOnTop,
  onToggleAlwaysOnTop,
}) => {
  const { t } = useI18n();
  const [isMaximized, setIsMaximized] = useState(false);
  const [hovered, setHovered] = useState<HoveredBtn>('none');

  useEffect(() => {
    const win = getCurrentWindow();
    let disposed = false;
    let unlisten: (() => void) | null = null;

    const syncMaximized = () => {
      void win
        .isMaximized()
        .then((val) => {
          if (!disposed) setIsMaximized(val);
        })
        .catch(() => {});
    };

    syncMaximized();
    void win
      .onResized(() => {
        syncMaximized();
      })
      .then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      })
      .catch(() => {});

    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);

  const hoverBg = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(15, 23, 42, 0.07)';
  const pinActiveBg = isDark ? 'rgba(59, 130, 246, 0.24)' : 'rgba(37, 99, 235, 0.14)';
  const pinActiveColor = isDark ? '#60a5fa' : '#2563eb';

  const baseBtnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    padding: 0,
    border: 'none',
    background: 'transparent',
    color: fg,
    cursor: 'pointer',
    flexShrink: 0,
    transition: 'background 0.1s ease, color 0.1s ease',
  };

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'stretch',
        height: '100%',
        flexShrink: 0,
        userSelect: 'none',
      }}
    >
      {/* Always on Top (Pin) button directly to the left of Windows controls */}
      <button
        type="button"
        aria-label={alwaysOnTop ? t('desktop.unpinWindow') : t('desktop.pinWindow')}
        aria-pressed={alwaysOnTop}
        title={alwaysOnTop ? t('desktop.unpinWindow') : t('desktop.pinWindow')}
        onClick={onToggleAlwaysOnTop}
        onMouseEnter={() => setHovered('pin')}
        onMouseLeave={() => setHovered('none')}
        style={{
          ...baseBtnStyle,
          width: 38,
          background: alwaysOnTop
            ? pinActiveBg
            : hovered === 'pin'
              ? hoverBg
              : 'transparent',
          color: alwaysOnTop ? pinActiveColor : fg,
          opacity: alwaysOnTop || hovered === 'pin' ? 1 : 0.72,
        }}
      >
        <Pin
          size={14}
          fill={alwaysOnTop ? 'currentColor' : 'none'}
          style={{
            transform: alwaysOnTop ? 'rotate(0deg)' : 'rotate(45deg)',
            transition: 'transform 0.15s ease',
          }}
        />
      </button>

      {/* Subtle separator */}
      <div
        style={{
          width: 1,
          alignSelf: 'center',
          height: 16,
          background: border,
          opacity: 0.8,
          flexShrink: 0,
        }}
      />

      {/* Minimize */}
      <button
        type="button"
        aria-label={t('desktop.minimize')}
        title={t('desktop.minimize')}
        onClick={() => void getCurrentWindow().minimize()}
        onMouseEnter={() => setHovered('min')}
        onMouseLeave={() => setHovered('none')}
        style={{
          ...baseBtnStyle,
          width: 44,
          background: hovered === 'min' ? hoverBg : 'transparent',
        }}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          <line x1="0" y1="5" x2="10" y2="5" stroke="currentColor" strokeWidth="1.1" />
        </svg>
      </button>

      {/* Maximize / Restore */}
      <button
        type="button"
        aria-label={isMaximized ? t('desktop.restore') : t('desktop.maximize')}
        title={isMaximized ? t('desktop.restore') : t('desktop.maximize')}
        onClick={() => void getCurrentWindow().toggleMaximize()}
        onMouseEnter={() => setHovered('max')}
        onMouseLeave={() => setHovered('none')}
        style={{
          ...baseBtnStyle,
          width: 44,
          background: hovered === 'max' ? hoverBg : 'transparent',
        }}
      >
        {isMaximized ? (
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path
              d="M2.5 2.5V1h6.5v6.5H7.5M1 2.5h6.5V9H1V2.5z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.1"
            />
          </svg>
        ) : (
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <rect
              x="0.75"
              y="0.75"
              width="8.5"
              height="8.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.1"
            />
          </svg>
        )}
      </button>

      {/* Close */}
      <button
        type="button"
        aria-label={t('common.close')}
        title={t('common.close')}
        onClick={() => void getCurrentWindow().close()}
        onMouseEnter={() => setHovered('close')}
        onMouseLeave={() => setHovered('none')}
        style={{
          ...baseBtnStyle,
          width: 46,
          background: hovered === 'close' ? '#e81123' : 'transparent',
          color: hovered === 'close' ? '#ffffff' : fg,
        }}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          <path
            d="M1 1l8 8M9 1l-8 8"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
};
