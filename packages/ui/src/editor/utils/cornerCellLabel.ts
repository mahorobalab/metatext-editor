import type { GridSelection } from '@glideapps/glide-data-grid';
import { indexToExcelColumn } from '@metatext-editor/core';

export interface GetCornerCellLabelParams {
  selection: GridSelection;
  visibleColIndices: number[];
  noHeaderColumnStyle?: 'excel' | 'numbered';
}

function formatCellReference(
  actualCol: number,
  viewRow: number,
  noHeaderColumnStyle?: 'excel' | 'numbered',
): string {
  if (noHeaderColumnStyle === 'numbered') {
    return `R${viewRow + 1}C${actualCol + 1}`;
  }
  return `${indexToExcelColumn(actualCol)}${viewRow + 1}`;
}

/**
 * Computes the top-left corner cell reference label (e.g. "A1" or "R1C1")
 * from the current grid selection and column reference style.
 * For multi-cell, row, or column selections, uses the top-left cell.
 */
export function getCornerCellLabel({
  selection,
  visibleColIndices,
  noHeaderColumnStyle,
}: GetCornerCellLabelParams): string {
  if (selection.current) {
    const visCol = selection.current.range?.x ?? selection.current.cell[0];
    const viewRow = selection.current.range?.y ?? selection.current.cell[1];
    if (visCol >= 0 && viewRow >= 0) {
      const actualCol = visibleColIndices[visCol] ?? visCol;
      return formatCellReference(actualCol, viewRow, noHeaderColumnStyle);
    }
  }

  if (selection.columns.length > 0) {
    const firstVisCol = selection.columns.first();
    if (firstVisCol !== undefined && firstVisCol >= 0) {
      const actualCol = visibleColIndices[firstVisCol] ?? firstVisCol;
      return formatCellReference(actualCol, 0, noHeaderColumnStyle);
    }
  }

  if (selection.rows.length > 0) {
    const firstViewRow = selection.rows.first();
    if (firstViewRow !== undefined && firstViewRow >= 0) {
      const actualCol = visibleColIndices[0] ?? 0;
      return formatCellReference(actualCol, firstViewRow, noHeaderColumnStyle);
    }
  }

  return formatCellReference(0, 0, noHeaderColumnStyle);
}
