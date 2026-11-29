import { describe, expect, it } from 'vitest';
import { toggleInlineMarker } from '../editor/utils/commentFormat';

describe('commentFormat toggleInlineMarker', () => {
  it('wraps and unwraps bold around selected text', () => {
    const wrapped = toggleInlineMarker('hello world', 6, 11, '**');
    expect(wrapped).toEqual({
      nextText: 'hello **world**',
      selectionStart: 8,
      selectionEnd: 13,
    });

    const unwrapped = toggleInlineMarker(
      wrapped.nextText,
      wrapped.selectionStart,
      wrapped.selectionEnd,
      '**',
    );
    expect(unwrapped).toEqual({
      nextText: 'hello world',
      selectionStart: 6,
      selectionEnd: 11,
    });
  });

  it('wraps italic inside bold without stripping bold markers', () => {
    const wrapped = toggleInlineMarker('hello **world**', 8, 13, '*');
    expect(wrapped).toEqual({
      nextText: 'hello ***world***',
      selectionStart: 9,
      selectionEnd: 14,
    });

    const unwrapped = toggleInlineMarker(
      wrapped.nextText,
      wrapped.selectionStart,
      wrapped.selectionEnd,
      '*',
    );
    expect(unwrapped).toEqual({
      nextText: 'hello **world**',
      selectionStart: 8,
      selectionEnd: 13,
    });
  });

  it('inserts empty marker pair when selection is collapsed', () => {
    expect(toggleInlineMarker('abc', 1, 1, '**')).toEqual({
      nextText: 'a****bc',
      selectionStart: 3,
      selectionEnd: 3,
    });
    expect(toggleInlineMarker('abc', 1, 1, '*')).toEqual({
      nextText: 'a**bc',
      selectionStart: 2,
      selectionEnd: 2,
    });
  });
});
