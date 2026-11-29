import React, { useMemo, useState } from 'react';
import { Clock, MessageSquare, Pencil, Search, Trash2 } from 'lucide-react';
import type { NormalizedCellComment } from '@metatext-editor/core';
import { useI18n } from '../../i18n';
import { formatCommentTimestamp } from './CellCommentPopover';
import { renderFormattedCommentText } from '../utils/commentFormat';

export interface CommentsSidePanelProps {
  isDark: boolean;
  toolbarBg: string;
  toolbarBorder: string;
  toolbarFg: string;
  comments: NormalizedCellComment[];
  resolveColumnLabel: (colKey: string) => string;
  onJumpToComment: (comment: NormalizedCellComment, openEditor?: boolean) => void;
  onDeleteComment: (key: string) => void;
}

export const CommentsSidePanel: React.FC<CommentsSidePanelProps> = ({
  isDark,
  toolbarBg,
  toolbarBorder,
  toolbarFg,
  comments,
  resolveColumnLabel,
  onJumpToComment,
  onDeleteComment,
}) => {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'row' | 'updated'>('row');

  const panelBg = isDark ? '#18181b' : '#f8fafc';
  const cardBg = isDark ? '#141416' : '#ffffff';
  const mutedFg = isDark ? '#a1a1aa' : '#64748b';
  const accent = isDark ? '#c084fc' : '#9333ea';
  const monoFont = "'Consolas', 'Courier New', monospace";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = comments.filter((c) => {
      if (!q) return true;
      const colLabel = resolveColumnLabel(c.colKey).toLowerCase();
      return (
        c.text.toLowerCase().includes(q) ||
        colLabel.includes(q) ||
        c.colKey.toLowerCase().includes(q) ||
        String(c.dataRow + 1).includes(q)
      );
    });

    if (sortBy === 'updated') {
      return [...list].sort((a, b) => {
        const ta = a.updatedAt ? Date.parse(a.updatedAt) : 0;
        const tb = b.updatedAt ? Date.parse(b.updatedAt) : 0;
        if (tb !== ta) return tb - ta;
        return a.dataRow - b.dataRow;
      });
    }
    return list;
  }, [comments, query, sortBy, resolveColumnLabel]);

  const sortBtnStyle = (active: boolean): React.CSSProperties => ({
    padding: '2px 7px',
    fontSize: 10.5,
    fontWeight: active ? 600 : 400,
    borderRadius: 4,
    border: `1px solid ${active ? accent : toolbarBorder}`,
    background: active
      ? isDark
        ? 'rgba(168, 85, 247, 0.2)'
        : 'rgba(147, 51, 234, 0.1)'
      : 'transparent',
    color: active ? accent : mutedFg,
    cursor: 'pointer',
  });

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        background: panelBg,
        color: toolbarFg,
      }}
    >
      {/* Search + Sort bar */}
      <div
        style={{
          padding: '7px 8px',
          borderBottom: `1px solid ${toolbarBorder}`,
          background: toolbarBg,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            padding: '3px 7px',
            borderRadius: 5,
            border: `1px solid ${toolbarBorder}`,
            background: cardBg,
          }}
        >
          <Search size={12} color={mutedFg} style={{ flexShrink: 0 }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('comment.searchPlaceholder')}
            style={{
              flex: 1,
              minWidth: 0,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              color: toolbarFg,
              fontSize: 11.5,
            }}
          />
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            fontSize: 10.5,
            color: mutedFg,
          }}
        >
          <span>{t('comment.countLabel', { count: filtered.length })}</span>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              style={sortBtnStyle(sortBy === 'row')}
              onClick={() => setSortBy('row')}
            >
              {t('comment.sortRow')}
            </button>
            <button
              type="button"
              style={sortBtnStyle(sortBy === 'updated')}
              onClick={() => setSortBy('updated')}
            >
              {t('comment.sortUpdated')}
            </button>
          </div>
        </div>
      </div>

      {/* Comment list */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: 8,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        {comments.length === 0 ? (
          <div
            style={{
              padding: '24px 12px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
              color: mutedFg,
              textAlign: 'center',
              fontSize: 11.5,
              lineHeight: 1.5,
            }}
          >
            <MessageSquare size={22} opacity={0.5} />
            <div>{t('comment.emptyTitle')}</div>
            <div style={{ fontSize: 11, opacity: 0.85 }}>{t('comment.emptyHint')}</div>
          </div>
        ) : filtered.length === 0 ? (
          <div
            style={{
              padding: '20px 10px',
              textAlign: 'center',
              fontSize: 11.5,
              color: mutedFg,
            }}
          >
            {t('comment.noMatches')}
          </div>
        ) : (
          filtered.map((item) => {
            const colLabel = resolveColumnLabel(item.colKey);
            const updatedLabel = formatCommentTimestamp(item.updatedAt);
            return (
              <div
                key={item.key}
                style={{
                  borderRadius: 6,
                  border: `1px solid ${toolbarBorder}`,
                  borderLeft: `3px solid ${accent}`,
                  background: cardBg,
                  padding: '7px 8px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
                }}
              >
                {/* Card top row: cell coordinate + actions */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onJumpToComment(item, false)}
                    title={t('comment.jumpTooltip')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      minWidth: 0,
                      padding: 0,
                      border: 'none',
                      background: 'transparent',
                      color: accent,
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      #{item.dataRow + 1} · {colLabel}
                    </span>
                  </button>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
                    <button
                      type="button"
                      title={t('comment.edit')}
                      aria-label={t('comment.edit')}
                      onClick={() => onJumpToComment(item, true)}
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
                      <Pencil size={12} />
                    </button>
                    <button
                      type="button"
                      title={t('comment.delete')}
                      aria-label={t('comment.delete')}
                      onClick={() => onDeleteComment(item.key)}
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
                        color: isDark ? '#f87171' : '#dc2626',
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>

                {/* Comment body (clickable to jump) */}
                <button
                  type="button"
                  onClick={() => onJumpToComment(item, false)}
                  style={{
                    padding: 0,
                    border: 'none',
                    background: 'transparent',
                    color: toolbarFg,
                    fontSize: 12,
                    lineHeight: 1.45,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  {renderFormattedCommentText(item.text)}
                </button>

                {/* Updated timestamp */}
                {updatedLabel && (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 10.5,
                      fontFamily: monoFont,
                      color: mutedFg,
                    }}
                  >
                    <Clock size={10} />
                    <span>{updatedLabel}</span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
