import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Clock, FileSpreadsheet, FolderOpen, Package, Trash2, X } from 'lucide-react';
import { isMetaTextZipFileName } from '@metatext-editor/core';
import { useI18n } from '@metatext-editor/ui';
import { extractFileName, getParentDirectory } from '../utils/pathUtils';

export interface RecentFilesCardProps {
  recentFiles: string[];
  isDark: boolean;
  border: string;
  fg: string;
  onOpenFile: (path: string) => void;
  onRevealInExplorer: (path: string) => void;
  onRemoveRecent: (path: string) => void;
  onClearAll: () => void;
}

export const RecentFilesCard: React.FC<RecentFilesCardProps> = ({
  recentFiles,
  isDark,
  border,
  fg,
  onOpenFile,
  onRevealInExplorer,
  onRemoveRecent,
  onClearAll,
}) => {
  const { t } = useI18n();
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);

  if (recentFiles.length === 0) return null;

  const mutedFg = isDark ? '#a1a1aa' : '#64748b';
  const cardBg = isDark ? '#18181b' : '#f8fafc';
  const rowHoverBg = isDark ? '#27272a' : '#e2e8f0';

  return (
    <div
      style={{
        marginTop: 18,
        width: 'min(520px, 88vw)',
        maxHeight: 280,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 8,
        border: `1px solid ${border}`,
        background: cardBg,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          borderBottom: `1px solid ${border}`,
          fontSize: 12,
          fontWeight: 600,
          color: fg,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Clock size={13} opacity={0.75} />
          <span>{t('desktop.recentFiles')}</span>
        </span>
        <button
          type="button"
          onClick={onClearAll}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '2px 6px',
            borderRadius: 4,
            border: 'none',
            background: 'transparent',
            color: mutedFg,
            fontSize: 11,
            cursor: 'pointer',
          }}
        >
          <Trash2 size={11} />
          <span>{t('desktop.clearRecent')}</span>
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 4, display: 'flex', flexDirection: 'column', gap: 1 }}>
        {recentFiles.map((filePath) => {
          const name = extractFileName(filePath);
          const dir = getParentDirectory(filePath) ?? '';
          const isBundle = isMetaTextZipFileName(name);
          const isHovered = hoveredPath === filePath;
          return (
            <div
              key={filePath}
              onMouseEnter={() => setHoveredPath(filePath)}
              onMouseLeave={() => setHoveredPath((cur) => (cur === filePath ? null : cur))}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 8px',
                borderRadius: 5,
                background: isHovered ? rowHoverBg : 'transparent',
                transition: 'background 0.1s ease',
              }}
            >
              <button
                type="button"
                onClick={() => onOpenFile(filePath)}
                title={filePath}
                style={{
                  flex: 1,
                  minWidth: 0,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: 0,
                  border: 'none',
                  background: 'transparent',
                  color: fg,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                {isBundle ? (
                  <Package size={14} style={{ color: isDark ? '#fb923c' : '#ea580c', flexShrink: 0 }} />
                ) : (
                  <FileSpreadsheet size={14} style={{ opacity: 0.72, flexShrink: 0 }} />
                )}
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <span
                    style={{
                      fontSize: 12.5,
                      fontWeight: 500,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {name}
                  </span>
                  {dir && (
                    <span
                      style={{
                        fontSize: 10.5,
                        color: mutedFg,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {dir}
                    </span>
                  )}
                </div>
              </button>

              {isHovered && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
                  <button
                    type="button"
                    title={t('desktop.revealInExplorer')}
                    aria-label={t('desktop.revealInExplorer')}
                    onClick={() => onRevealInExplorer(filePath)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 24,
                      height: 24,
                      padding: 0,
                      border: 'none',
                      borderRadius: 4,
                      background: 'transparent',
                      color: fg,
                      opacity: 0.8,
                      cursor: 'pointer',
                    }}
                  >
                    <FolderOpen size={13} />
                  </button>
                  <button
                    type="button"
                    title={t('desktop.removeFromRecent')}
                    aria-label={t('desktop.removeFromRecent')}
                    onClick={() => onRemoveRecent(filePath)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 24,
                      height: 24,
                      padding: 0,
                      border: 'none',
                      borderRadius: 4,
                      background: 'transparent',
                      color: mutedFg,
                      cursor: 'pointer',
                    }}
                  >
                    <X size={13} />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface RecentFilesMenuSectionProps {
  recentFiles: string[];
  isDark: boolean;
  border: string;
  fg: string;
  menuRowStyle: React.CSSProperties;
  onOpenFile: (path: string) => void;
  onClearAll: () => void;
}

export const RecentFilesMenuSection: React.FC<RecentFilesMenuSectionProps> = ({
  recentFiles,
  isDark,
  border,
  fg,
  menuRowStyle,
  onOpenFile,
  onClearAll,
}) => {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);

  if (recentFiles.length === 0) return null;

  const mutedFg = isDark ? '#a1a1aa' : '#64748b';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <div style={{ height: 1, background: border, margin: '3px 2px' }} />
      <button
        type="button"
        style={menuRowStyle}
        onClick={(e) => {
          e.stopPropagation();
          setExpanded((v) => !v);
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <Clock size={13} />
          <span>{t('desktop.recentFiles')}</span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10.5, color: mutedFg }}>
          <span>{recentFiles.length}</span>
          {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        </span>
      </button>

      {expanded && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
            paddingLeft: 10,
            maxHeight: 220,
            overflowY: 'auto',
          }}
        >
          {recentFiles.slice(0, 10).map((filePath) => {
            const name = extractFileName(filePath);
            return (
              <button
                key={filePath}
                type="button"
                title={filePath}
                onClick={() => onOpenFile(filePath)}
                style={{
                  ...menuRowStyle,
                  padding: '4px 6px',
                  fontSize: 11.5,
                  color: fg,
                }}
              >
                <span
                  style={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    flex: 1,
                  }}
                >
                  {name}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClearAll();
            }}
            style={{
              ...menuRowStyle,
              padding: '4px 6px',
              fontSize: 11,
              color: mutedFg,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Trash2 size={11} />
              <span>{t('desktop.clearRecent')}</span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
