import React from 'react';

export interface WrapToggleResult {
  nextText: string;
  selectionStart: number;
  selectionEnd: number;
}

/**
 * Toggle Markdown-style inline markers (`**` for bold, `*` for italic) around
 * the selected range in a comment textarea.
 */
export function toggleInlineMarker(
  text: string,
  start: number,
  end: number,
  marker: '**' | '*',
): WrapToggleResult {
  const mLen = marker.length;
  const selected = text.slice(start, end);

  // Case 1: Selected text itself is wrapped with the marker
  if (
    selected.length >= mLen * 2 &&
    selected.startsWith(marker) &&
    selected.endsWith(marker) &&
    (marker === '**' || !(selected.startsWith('**') && selected.endsWith('**')))
  ) {
    const inner = selected.slice(mLen, selected.length - mLen);
    return {
      nextText: text.slice(0, start) + inner + text.slice(end),
      selectionStart: start,
      selectionEnd: start + inner.length,
    };
  }

  // Case 2: Surrounding characters immediately outside selection are the marker
  const before = text.slice(Math.max(0, start - mLen), start);
  const after = text.slice(end, end + mLen);
  const isItalicInsideBold =
    marker === '*' &&
    text.slice(Math.max(0, start - 2), start) === '**' &&
    text.slice(end, end + 2) === '**' &&
    !(text.slice(Math.max(0, start - 3), start) === '***' && text.slice(end, end + 3) === '***');

  if (before === marker && after === marker && !isItalicInsideBold) {
    return {
      nextText: text.slice(0, start - mLen) + selected + text.slice(end + mLen),
      selectionStart: start - mLen,
      selectionEnd: end - mLen,
    };
  }

  // Case 3: Wrap selection (or insert empty pair and place caret inside)
  const nextText = text.slice(0, start) + marker + selected + marker + text.slice(end);
  return {
    nextText,
    selectionStart: start + mLen,
    selectionEnd: end + mLen,
  };
}

const INLINE_FORMAT_RE = /(\*\*\*[^*\n]+?\*\*\*|\*\*[^*\n]+?\*\*|\*[^*\n]+?\*)/g;

/**
 * Safely render inline bold (`**text**`), italic (`*text*`), and bold+italic (`***text***`)
 * without dangerouslySetInnerHTML.
 */
export function renderFormattedCommentText(text: string): React.ReactNode {
  if (!text.includes('*')) return text;

  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  INLINE_FORMAT_RE.lastIndex = 0;

  while ((match = INLINE_FORMAT_RE.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith('***') && token.endsWith('***')) {
      nodes.push(
        <strong key={match.index}>
          <em>{token.slice(3, -3)}</em>
        </strong>,
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(<strong key={match.index}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(<em key={match.index}>{token.slice(1, -1)}</em>);
    } else {
      nodes.push(token);
    }
    lastIdx = match.index + token.length;
  }

  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }

  return nodes.length > 0 ? nodes : text;
}
