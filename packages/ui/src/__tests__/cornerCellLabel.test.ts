import { CompactSelection, type GridSelection } from '@glideapps/glide-data-grid';
import { describe, expect, it } from 'vitest';
import { getCornerCellLabel } from '../editor/utils/cornerCellLabel';

function emptySelection(): GridSelection {
  return {
    columns: CompactSelection.empty(),
    rows: CompactSelection.empty(),
  };
}

describe('getCornerCellLabel', () => {
  const cols = [0, 1, 2, 3, 4];

  it('returns A1 or R1C1 when nothing is selected', () => {
    expect(
      getCornerCellLabel({
        selection: emptySelection(),
        visibleColIndices: cols,
      }),
    ).toBe('A1');

    expect(
      getCornerCellLabel({
        selection: emptySelection(),
        visibleColIndices: cols,
        noHeaderColumnStyle: 'excel',
      }),
    ).toBe('A1');

    expect(
      getCornerCellLabel({
        selection: emptySelection(),
        visibleColIndices: cols,
        noHeaderColumnStyle: 'numbered',
      }),
    ).toBe('R1C1');
  });

  it('formats single cell selection in A1 and R1C1 styles', () => {
    const selection: GridSelection = {
      ...emptySelection(),
      current: {
        cell: [2, 4],
        range: { x: 2, y: 4, width: 1, height: 1 },
        rangeStack: [],
      },
    };

    expect(
      getCornerCellLabel({
        selection,
        visibleColIndices: cols,
        noHeaderColumnStyle: 'excel',
      }),
    ).toBe('C5');

    expect(
      getCornerCellLabel({
        selection,
        visibleColIndices: cols,
        noHeaderColumnStyle: 'numbered',
      }),
    ).toBe('R5C3');
  });

  it('uses the top-left cell for multi-cell range selections', () => {
    const selection: GridSelection = {
      ...emptySelection(),
      current: {
        cell: [3, 5],
        range: { x: 1, y: 2, width: 3, height: 4 },
        rangeStack: [],
      },
    };

    expect(
      getCornerCellLabel({
        selection,
        visibleColIndices: cols,
        noHeaderColumnStyle: 'excel',
      }),
    ).toBe('B3');

    expect(
      getCornerCellLabel({
        selection,
        visibleColIndices: cols,
        noHeaderColumnStyle: 'numbered',
      }),
    ).toBe('R3C2');
  });

  it('maps visual column index through visibleColIndices when columns are hidden', () => {
    const selection: GridSelection = {
      ...emptySelection(),
      current: {
        cell: [2, 0],
        range: { x: 2, y: 0, width: 1, height: 1 },
        rangeStack: [],
      },
    };

    expect(
      getCornerCellLabel({
        selection,
        visibleColIndices: [0, 2, 5, 26],
        noHeaderColumnStyle: 'excel',
      }),
    ).toBe('F1');

    expect(
      getCornerCellLabel({
        selection,
        visibleColIndices: [0, 2, 5, 26],
        noHeaderColumnStyle: 'numbered',
      }),
    ).toBe('R1C6');

    const wideColSelection: GridSelection = {
      ...emptySelection(),
      current: {
        cell: [3, 9],
        range: { x: 3, y: 9, width: 1, height: 1 },
        rangeStack: [],
      },
    };

    expect(
      getCornerCellLabel({
        selection: wideColSelection,
        visibleColIndices: [0, 2, 5, 26],
        noHeaderColumnStyle: 'excel',
      }),
    ).toBe('AA10');
  });

  it('uses the top-left cell for column selections', () => {
    const selection: GridSelection = {
      columns: CompactSelection.fromSingleSelection([1, 4]),
      rows: CompactSelection.empty(),
    };

    expect(
      getCornerCellLabel({
        selection,
        visibleColIndices: cols,
        noHeaderColumnStyle: 'excel',
      }),
    ).toBe('B1');

    expect(
      getCornerCellLabel({
        selection,
        visibleColIndices: cols,
        noHeaderColumnStyle: 'numbered',
      }),
    ).toBe('R1C2');
  });

  it('uses the top-left cell for row selections', () => {
    const selection: GridSelection = {
      columns: CompactSelection.empty(),
      rows: CompactSelection.fromSingleSelection([3, 7]),
    };

    expect(
      getCornerCellLabel({
        selection,
        visibleColIndices: [2, 3, 4],
        noHeaderColumnStyle: 'excel',
      }),
    ).toBe('C4');

    expect(
      getCornerCellLabel({
        selection,
        visibleColIndices: [2, 3, 4],
        noHeaderColumnStyle: 'numbered',
      }),
    ).toBe('R4C3');
  });
});
