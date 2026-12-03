/** A read-only, Excel-like snapshot of one worksheet for previewing. */
export interface SheetGrid {
  name: string;
  /** Size of the used range in the workbook. */
  rowCount: number;
  columnCount: number;
  /** Displayed rows (top of the sheet); each row has `columnCount` cells. */
  rows: string[][];
  /** Merged ranges such as "A1:D1". */
  merges: string[];
}

export interface WorkbookGrid {
  sheets: SheetGrid[];
}

/** 1 → "A", 27 → "AA", as in Excel column headers. */
export function columnLabel(index: number) {
  let label = "";
  for (let n = index; n > 0; n = Math.floor((n - 1) / 26))
    label = String.fromCharCode(65 + ((n - 1) % 26)) + label;
  return label;
}

function parseCell(ref: string) {
  const match = /^([A-Z]+)(\d+)$/.exec(ref.toUpperCase());
  if (!match) return null;
  const column = [...match[1]].reduce(
    (total, char) => total * 26 + char.charCodeAt(0) - 64,
    0,
  );
  return { row: Number(match[2]), column };
}

export type CellSpan = { rowSpan: number; colSpan: number } | "covered";

/**
 * Maps 1-based "row:column" keys to the span of a merge's top-left cell, or
 * "covered" for the other cells of the merge, so a table can render merges
 * with rowSpan/colSpan. Ranges outside the displayed rows are clipped.
 */
export function mergeLayout(merges: string[], visibleRows: number) {
  const layout = new Map<string, CellSpan>();
  for (const range of merges) {
    const [from, to = from] = range.split(":");
    const start = parseCell(from),
      end = parseCell(to);
    if (!start || !end || start.row > visibleRows) continue;
    const lastRow = Math.min(end.row, visibleRows);
    for (let row = start.row; row <= lastRow; row++)
      for (let column = start.column; column <= end.column; column++)
        layout.set(`${row}:${column}`, "covered");
    layout.set(`${start.row}:${start.column}`, {
      rowSpan: lastRow - start.row + 1,
      colSpan: end.column - start.column + 1,
    });
  }
  return layout;
}
