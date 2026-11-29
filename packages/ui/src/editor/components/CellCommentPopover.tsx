import React, { useEffect, useRef, useState } from 'react';
import { Bold, Italic, MessageSquare, SendHorizontal, Trash2, X } from 'lucide-react';
import { useI18n } from '../../i18n';
import type { EditingCellCommentState, HoveredCellCommentState } from '../hooks/useCellComments';
import { renderFormattedCommentText, toggleInlineMarker } from '../utils/commentFormat';

export function formatCommentTimestamp(iso: string | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export interface CellCommentPopoverProps {
  comment: EditingCellCommentState;
  isDark: boolean;
  toolbarBorder: string;
  toolbarFg: string;
  onSave: (text: string) => void;
  onDelete: () => void;
  onClose: () => void;
}

export const CellCommentPopover: React.FC<CellCommentPopoverProps> = ({
  comment,
  isDark,
  toolbarBorder,
  toolbarFg,
  onSave,
  onDelete,
  onClose,
}) => {
  const { t } = useI18n();
  const [draft, setDraft] = useState(comment.initialText);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setDraft(comment.initialText);
  }, [comment.dataRow, comment.colKey, comment.initialText]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.focus();
    const len = el.value.length;
    el.setSelectionRange(len, len);
  }, [comment.dataRow, comment.colKey]);

  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, [onClose]);

  const accent = isDark ? '#a855f7' : '#9333ea';
  const mutedFg = isDark ? '#a1a1aa' : '#64748b';
  const cardBg = isDark ? '#1f1f23' : '#ffffff';
  const inputBg = isDark ? '#141416' : '#ffffff';
  const canSubmit = draft.trim().length > 0 || comment.existingKey !== null;
  const updatedLabel = formatCommentTimestamp(comment.updatedAt);

  const applyInlineFormat = (marker: '**' | '*') => {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : draft.length;
    const end = el ? el.selectionEnd : draft.length;
    const res = toggleInlineMarker(draft, start, end, marker);
    setDraft(res.nextText);
    window.requestAnimationFrame(() => {
      const target = textareaRef.current;
      if (!target) return;
      target.focus();
      target.setSelectionRange(res.selectionStart, res.selectionEnd);
    });
  };

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-label={t('comment.dialogAria')}
      style={{
        position: 'fixed',
        left: comment.x,
        top: comment.y,
        zIndex: 90,
        width: 300,
        borderRadius: 8,
        border: `1.5px solid ${accent}`,
        background: cardBg,
        color: toolbarFg,
        boxShadow: isDark
          ? '0 12px 32px rgba(0, 0, 0, 0.55)'
          : '0 10px 28px rgba(15, 23, 42, 0.18)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header (no user name, cell coordinate + updatedAt + close) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          padding: '7px 10px 4px 10px',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            minWidth: 0,
            fontSize: 11.5,
            fontWeight: 600,
          }}
        >
          <MessageSquare size={13} color={accent} style={{ flexShrink: 0 }} />
          <span
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={`#${comment.dataRow + 1} · ${comment.colLabel}`}
          >
            #{comment.dataRow + 1} · {comment.colLabel}
          </span>
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          {updatedLabel && (
            <span
              style={{
                fontSize: 10,
                color: mutedFg,
                fontFamily: "'Consolas', 'Courier New', monospace",
              }}
            >
              {updatedLabel}
            </span>
          )}
          <button
            type="button"
            aria-label={t('common.close')}
            title={t('common.close')}
            onClick={onClose}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 22,
              height: 22,
              padding: 0,
              border: 'none',
              borderRadius: 4,
              background: 'transparent',
              color: mutedFg,
              cursor: 'pointer',
            }}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Textarea */}
      <div style={{ padding: '4px 10px 8px 10px' }}>
        <textarea
          ref={textareaRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t('comment.placeholder')}
          rows={3}
          onKeyDown={(e) => {
            const mod = e.ctrlKey || e.metaKey;
            const key = e.key.toLowerCase();
            if (e.key === 'Escape') {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            } else if (e.key === 'Enter' && mod) {
              e.preventDefault();
              e.stopPropagation();
              if (canSubmit) onSave(draft);
            } else if (mod && !e.shiftKey && !e.altKey && key === 'b') {
              e.preventDefault();
              e.stopPropagation();
              applyInlineFormat('**');
            } else if (mod && !e.shiftKey && !e.altKey && key === 'i') {
              e.preventDefault();
              e.stopPropagation();
              applyInlineFormat('*');
            }
          }}
          style={{
            width: '100%',
            boxSizing: 'border-box',
            resize: 'vertical',
            minHeight: 64,
            maxHeight: 220,
            padding: '7px 9px',
            borderRadius: 5,
            border: `1px solid ${toolbarBorder}`,
            background: inputBg,
            color: toolbarFg,
            fontSize: 12.5,
            lineHeight: 1.45,
            fontFamily: 'inherit',
            outline: 'none',
          }}
        />
      </div>

      {/* Footer: Bold/Italic mini buttons + optional Delete + Ctrl+Enter hint + Send button */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          padding: '0 10px 8px 10px',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <button
            type="button"
            title={`${t('common.bold')} (Ctrl+B)`}
            aria-label={`${t('common.bold')} (Ctrl+B)`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyInlineFormat('**')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 24,
              height: 24,
              padding: 0,
              borderRadius: 4,
              border: `1px solid ${toolbarBorder}`,
              background: 'transparent',
              color: toolbarFg,
              cursor: 'pointer',
            }}
          >
            <Bold size={12} />
          </button>
          <button
            type="button"
            title={`${t('common.italic')} (Ctrl+I)`}
            aria-label={`${t('common.italic')} (Ctrl+I)`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyInlineFormat('*')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 24,
              height: 24,
              padding: 0,
              borderRadius: 4,
              border: `1px solid ${toolbarBorder}`,
              background: 'transparent',
              color: toolbarFg,
              cursor: 'pointer',
            }}
          >
            <Italic size={12} />
          </button>
          {comment.existingKey && (
            <button
              type="button"
              title={t('comment.delete')}
              onClick={onDelete}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '3px 7px',
                borderRadius: 4,
                border: `1px solid ${toolbarBorder}`,
                background: 'transparent',
                color: isDark ? '#f87171' : '#dc2626',
                fontSize: 11,
                cursor: 'pointer',
              }}
            >
              <Trash2 size={12} />
              <span>{t('comment.deleteShort')}</span>
            </button>
          )}
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 10.5, color: mutedFg }}>Ctrl+Enter</span>
          <button
            type="button"
            disabled={!canSubmit}
            title={t('comment.save')}
            aria-label={t('comment.save')}
            onClick={() => onSave(draft)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              minWidth: 34,
              height: 28,
              padding: '0 10px',
              borderRadius: 5,
              border: 'none',
              background: canSubmit ? accent : isDark ? '#27272a' : '#e2e8f0',
              color: canSubmit ? '#ffffff' : mutedFg,
              cursor: canSubmit ? 'pointer' : 'default',
              transition: 'background 0.12s ease',
            }}
          >
            <SendHorizontal size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};

export interface CellCommentTooltipProps {
  hovered: HoveredCellCommentState;
  isDark: boolean;
  toolbarFg: string;
}

export const CellCommentTooltip: React.FC<CellCommentTooltipProps> = ({
  hovered,
  isDark,
  toolbarFg,
}) => {
  const accent = isDark ? '#a855f7' : '#9333ea';
  const mutedFg = isDark ? '#a1a1aa' : '#64748b';
  const updatedLabel = formatCommentTimestamp(hovered.updatedAt);

  return (
    <div
      style={{
        position: 'fixed',
        left: hovered.x,
        top: hovered.y,
        zIndex: 75,
        maxWidth: 280,
        minWidth: 150,
        padding: '7px 10px',
        borderRadius: 7,
        border: `1px solid ${accent}`,
        background: isDark ? 'rgba(31, 31, 35, 0.97)' : 'rgba(255, 255, 255, 0.98)',
        color: toolbarFg,
        boxShadow: isDark
          ? '0 8px 24px rgba(0, 0, 0, 0.5)'
          : '0 8px 20px rgba(15, 23, 42, 0.15)',
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          fontSize: 10.5,
          color: mutedFg,
        }}
      >
        <span style={{ fontWeight: 600, color: accent }}>
          #{hovered.dataRow + 1} · {hovered.colLabel}
        </span>
        {updatedLabel && (
          <span style={{ fontFamily: "'Consolas', 'Courier New', monospace", fontSize: 10 }}>
            {updatedLabel}
          </span>
        )}
      </div>
      <div
        style={{
          fontSize: 12,
          lineHeight: 1.45,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          maxHeight: 160,
          overflow: 'hidden',
        }}
      >
        {renderFormattedCommentText(hovered.text)}
      </div>
    </div>
  );
};
