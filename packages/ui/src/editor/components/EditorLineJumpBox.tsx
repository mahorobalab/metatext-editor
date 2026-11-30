import React, { useMemo, useState } from 'react';
import { Hash, X } from 'lucide-react';
import type { ToolbarIconSize } from '../../dialogs/types';
import { useI18n } from '../../i18n';

export interface EditorLineJumpBoxProps {
  isDark: boolean;
  toolbarBorder: string;
  toolbarFg: string;
  btnStyle: React.CSSProperties;
  iconSize?: ToolbarIconSize;
  totalRows: number;
  value: string;
  onValueChange: (next: string) => void;
  onJumpToLine: (lineNumber: number, focusGrid?: boolean) => void;
  historyItems: string[];
  onPushHistory: (lineStr: string) => void;
  onRemoveHistory: (lineStr: string) => void;
  onClearHistory: () => void;
  inputRef?: React.RefObject<HTMLInputElement>;
}

export const EditorLineJumpBox: React.FC<EditorLineJumpBoxProps> = ({
  isDark,
  toolbarBorder,
  toolbarFg,
  btnStyle,
  iconSize = 'small',
  totalRows,
  value,
  onValueChange,
  onJumpToLine,
  historyItems,
  onPushHistory,
  onRemoveHistory,
  onClearHistory,
  inputRef,
}) => {
  const { t } = useI18n();
  const isLarge = iconSize === 'large';
  const [showHistory, setShowHistory] = useState(false);

  // Line jump is numeric navigation: always show the full history
  // (filtering by the current input would hide everything but the current value).
  const filteredHistory = useMemo(() => historyItems, [historyItems]);

  const triggerJump = (raw: string, focusGrid = false) => {
    const num = Number(raw.trim());
    if (Number.isInteger(num) && num >= 1 && totalRows > 0) {
      onJumpToLine(num, focusGrid);
    }
  };

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <Hash
        size={isLarge ? 15 : 12}
        style={{
          position: 'absolute',
          left: isLarge ? 8 : 6,
          opacity: 0.55,
          pointerEvents: 'none',
        }}
      />
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        value={value}
        disabled={totalRows === 0}
        title={t('lineJump.tooltip', { max: totalRows.toLocaleString() })}
        aria-label={t('lineJump.placeholder')}
        placeholder={t('lineJump.placeholder')}
        onFocus={() => {
          if (historyItems.length > 0) setShowHistory(true);
        }}
        onBlur={() => setShowHistory(false)}
        onChange={(e) => {
          const digits = e.target.value.replace(/[^\d]/g, '');
          onValueChange(digits);
          if (digits.length > 0) {
            triggerJump(digits, false);
          }
          if (historyItems.length > 0) setShowHistory(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setShowHistory(false);
          } else if (e.key === 'Enter') {
            const trimmed = value.trim();
            if (trimmed.length > 0) {
              const num = Number(trimmed);
              if (Number.isInteger(num) && num >= 1 && totalRows > 0) {
                const clamped = Math.min(totalRows, num);
                const normalized = String(clamped);
                if (normalized !== trimmed) {
                  onValueChange(normalized);
                }
                onPushHistory(normalized);
                setShowHistory(false);
                onJumpToLine(clamped, true);
              }
            }
          }
        }}
        style={{
          padding: isLarge
            ? `4px ${value.length > 0 && historyItems.length > 0 ? 40 : value.length > 0 || historyItems.length > 0 ? 24 : 10}px 4px 26px`
            : `3px ${value.length > 0 && historyItems.length > 0 ? 34 : value.length > 0 || historyItems.length > 0 ? 20 : 8}px 3px 21px`,
          height: isLarge ? 32 : 26,
          fontSize: isLarge ? 13 : 12,
          borderRadius: 4,
          border: `1px solid ${toolbarBorder}`,
          background: isDark ? '#1e1e1e' : '#ffffff',
          color: toolbarFg,
          width: isLarge ? 140 : 116,
          boxSizing: 'border-box',
          opacity: totalRows === 0 ? 0.5 : 1,
        }}
      />

      {value.length > 0 && (
        <button
          type="button"
          title={t('lineJump.clearAria')}
          aria-label={t('lineJump.clearAria')}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onValueChange('')}
          style={{
            position: 'absolute',
            right: historyItems.length > 0 ? 22 : 4,
            border: 'none',
            background: 'transparent',
            color: toolbarFg,
            opacity: 0.6,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            padding: 2,
          }}
        >
          <X size={12} />
        </button>
      )}

      {historyItems.length > 0 && (
        <button
          type="button"
          title={t('lineJump.historyTitle', {
            filtered: filteredHistory.length,
            total: historyItems.length,
          })}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setShowHistory((v) => !v)}
          style={{
            position: 'absolute',
            right: 4,
            border: 'none',
            background: 'transparent',
            color: toolbarFg,
            opacity: showHistory ? 1 : 0.6,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            padding: 2,
            fontSize: 10,
          }}
        >
          ▾
        </button>
      )}

      {showHistory && (
        <div
          onMouseDown={(e) => e.preventDefault()}
          style={{
            position: 'absolute',
            top: 'calc(100% + 2px)',
            left: 0,
            width: 190,
            zIndex: 55,
            maxHeight: 220,
            overflowY: 'auto',
            padding: 8,
            borderRadius: 6,
            background: isDark ? '#1f1f23' : '#ffffff',
            border: `1px solid ${toolbarBorder}`,
            boxShadow: '0 8px 24px rgba(0,0,0,0.32)',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 2,
            }}
          >
            <strong style={{ fontSize: 11 }}>
              {t('lineJump.historyTitle', {
                filtered: filteredHistory.length,
                total: historyItems.length,
              })}
            </strong>
            {historyItems.length > 0 && (
              <button
                type="button"
                style={{ ...btnStyle, height: 20, padding: '1px 6px', fontSize: 11 }}
                onClick={onClearHistory}
              >
                {t('search.clearHistory')}
              </button>
            )}
          </div>
          {filteredHistory.length === 0 ? (
            <div style={{ fontSize: 11, opacity: 0.65 }}>{t('lineJump.noHistory')}</div>
          ) : (
            filteredHistory.map((item) => (
              <div
                key={item}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '3px 6px',
                  borderRadius: 4,
                  background: isDark ? '#27272a' : '#f8fafc',
                }}
              >
                <span
                  style={{
                    flex: 1,
                    cursor: 'pointer',
                    fontSize: 11.5,
                    fontFamily: "'Consolas', 'Courier New', monospace",
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={`#${item}`}
                  onClick={() => {
                    onValueChange(item);
                    setShowHistory(false);
                    triggerJump(item, true);
                  }}
                >
                  #{item}
                </span>
                <button
                  type="button"
                  title={t('common.remove')}
                  onClick={() => onRemoveHistory(item)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: toolbarFg,
                    opacity: 0.55,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    padding: 2,
                  }}
                >
                  <X size={12} />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
