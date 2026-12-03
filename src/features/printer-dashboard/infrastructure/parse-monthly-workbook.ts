import { createHash } from "node:crypto";
import ExcelJS from "exceljs";
import JSZip from "jszip";
import {
  brands,
  calendarPeriod,
  fiscalMonths,
  ImportError,
  validatePeriod,
  type Brand,
  type ImportDraft,
  type UsageRow,
} from "../domain/monthly-import";
import type { WorkbookGrid } from "../domain/workbook-grid";

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
function checkArchive(buffer: Buffer) {
  if (
    buffer.length < 22 ||
    buffer.length > MAX_FILE_BYTES ||
    buffer.readUInt32LE(0) !== 0x04034b50
  )
    throw new ImportError("ไฟล์ต้องเป็น .xlsx ขนาดไม่เกิน 5 MB");
  let end = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--)
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      end = i;
      break;
    }
  if (end < 0) throw new ImportError("ไฟล์ Excel ไม่สมบูรณ์");
  const count = buffer.readUInt16LE(end + 10);
  let offset = buffer.readUInt32LE(end + 16),
    total = 0;
  if (count > 1000 || count === 0)
    throw new ImportError("โครงสร้างไฟล์ Excel ใหญ่เกินกำหนด");
  for (let i = 0; i < count; i++) {
    if (
      offset + 46 > buffer.length ||
      buffer.readUInt32LE(offset) !== 0x02014b50
    )
      throw new ImportError("โครงสร้างไฟล์ Excel ไม่ถูกต้อง");
    total += buffer.readUInt32LE(offset + 24);
    if (total > 20 * 1024 * 1024 || buffer.readUInt16LE(offset + 8) & 1)
      throw new ImportError("ไฟล์ Excel ใหญ่เกินกำหนดหรือมีการเข้ารหัส");
    offset +=
      46 +
      buffer.readUInt16LE(offset + 28) +
      buffer.readUInt16LE(offset + 30) +
      buffer.readUInt16LE(offset + 32);
  }
}
function value(cell: ExcelJS.Cell): unknown {
  const raw = cell.value;
  if (
    raw &&
    typeof raw === "object" &&
    ("formula" in raw || "sharedFormula" in raw)
  ) {
    // ExcelJS cell.value omits cached zero results; cell.result preserves them.
    if (cell.result === undefined)
      throw new ImportError(
        `${cell.worksheet.name}!${cell.address}: กรุณาคำนวณและบันทึกสูตรใน Excel ก่อนอัปโหลด`,
      );
    return cell.result;
  }
  if (raw && typeof raw === "object" && "error" in raw)
    throw new ImportError(
      `${cell.worksheet.name}!${cell.address}: สูตรมีข้อผิดพลาด`,
    );
  if (raw && typeof raw === "object" && "richText" in raw)
    return raw.richText.map((r) => r.text).join("");
  return raw;
}
const text = (cell: ExcelJS.Cell) => String(value(cell) ?? "").trim();
const norm = (s: string) => s.replace(/\s/g, "").toLowerCase();
function numeric(cell: ExcelJS.Cell, pages = false): number | null {
  const raw = value(cell);
  if (
    raw === null ||
    raw === undefined ||
    (typeof raw === "string" && ["", "-", "—"].includes(raw.trim()))
  )
    return null;
  const n =
    typeof raw === "number"
      ? raw
      : Number(String(raw).replace(/,/g, "").trim());
  if (!Number.isFinite(n) || n < 0 || (pages && !Number.isSafeInteger(n)))
    throw new ImportError(
      `${cell.worksheet.name}!${cell.address}: ตัวเลขไม่ถูกต้อง`,
    );
  if (Math.abs(n) > 1e10) throw new ImportError("ตัวเลขในไฟล์ใหญ่เกินกำหนด");
  return n;
}
function header(sheet: ExcelJS.Worksheet, required: string[]) {
  for (let row = 1; row <= Math.min(sheet.rowCount, 15); row++) {
    const map = new Map<string, number>();
    sheet.getRow(row).eachCell((cell, col) => map.set(norm(text(cell)), col));
    if (required.every((label) => map.has(norm(label)))) return { row, map };
  }
  throw new ImportError(
    `ชีต ${sheet.name}: ไม่พบหัวตาราง ${required.join(", ")}`,
  );
}
const DRAWING_PART = /^\/?xl\/drawings\/(?:_rels\/)?[^/]+\.xml(?:\.rels)?$/i;
const WORKSHEET_PART = /^\/?xl\/worksheets\/[^/]+\.xml$/i;
const DRAWING_REF =
  /<((?:[\w.-]+:)?)drawing\b[^>]*?(?:\/>|>[\s\S]*?<\/\1drawing>)/g;
// Only cell values are imported. ExcelJS crashes on DrawingML parts written
// with a default namespace (<wsDr xmlns=...> instead of <xdr:wsDr>), which
// non-Excel generators produce, so pictures and their sheet references are
// removed before parsing. Comment shapes (.vml) are kept.
async function withoutDrawings(buffer: Buffer) {
  const zip = await JSZip.loadAsync(buffer);
  const drawings = Object.keys(zip.files).filter((name) =>
    DRAWING_PART.test(name),
  );
  if (!drawings.length) return buffer;
  for (const name of drawings) zip.remove(name);
  for (const name of Object.keys(zip.files).filter((n) =>
    WORKSHEET_PART.test(n),
  )) {
    const xml = await zip.file(name)!.async("string");
    zip.file(name, xml.replace(DRAWING_REF, ""));
  }
  return zip.generateAsync({ type: "nodebuffer", compression: "STORE" });
}
async function loadWorkbook(buffer: Buffer, filename: string) {
  if (!filename.toLowerCase().endsWith(".xlsx"))
    throw new ImportError("รองรับเฉพาะไฟล์ .xlsx");
  checkArchive(buffer);
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(
      (await withoutDrawings(buffer)) as unknown as Parameters<
        typeof workbook.xlsx.load
      >[0],
    );
  } catch {
    throw new ImportError(
      "อ่านไฟล์ Excel ไม่สำเร็จ กรุณาตรวจสอบว่าเป็นไฟล์ .xlsx ที่เปิดได้",
    );
  }
  if (workbook.worksheets.length > 12)
    throw new ImportError("จำนวนชีตมากเกินกำหนด");
  for (const sheet of workbook.worksheets)
    if (sheet.rowCount > 3000 || sheet.columnCount > 60)
      throw new ImportError(`ชีต ${sheet.name} ใหญ่เกินกำหนด`);
  return workbook;
}

export async function detectWorkbookPeriod(buffer: Buffer, filename: string) {
  const workbook = await loadWorkbook(buffer, filename);
  const evidence: {
    sheet: string;
    title: string;
    year: number;
    month: number;
  }[] = [];
  for (const sheet of workbook.worksheets) {
    for (let row = 1; row <= Math.min(15, sheet.rowCount); row++) {
      // Read title cells independently so dates from unrelated cells cannot combine.
      for (
        let column = 1;
        column <= Math.min(60, sheet.columnCount);
        column++
      ) {
        const cell = sheet.getCell(row, column);
        if (cell.isMerged && cell.master.address !== cell.address) continue;
        const title = text(cell).replace(/[๐-๙]/g, (digit) =>
          String("๐๑๒๓๔๕๖๗๘๙".indexOf(digit)),
        );
        const matches = [
          ...title.matchAll(
            /(?:ประจำ\s*)?เดือน\s*(ตุลาคม|พฤศจิกายน|ธันวาคม|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน)\s*(?:พ\.?\s*ศ\.?\s*)?(25\d{2}|26\d{2})/g,
          ),
        ];
        for (const match of matches) {
          const month = fiscalMonths.indexOf(match[1]) + 1;
          const year = Number(match[2]) + (month <= 3 ? 1 : 0);
          validatePeriod(year, month);
          evidence.push({
            sheet: sheet.name,
            title: title.slice(0, 500),
            year,
            month,
          });
        }
      }
    }
  }
  const periods = new Set(evidence.map((row) => `${row.year}-${row.month}`));
  return {
    period:
      periods.size === 1
        ? { year: String(evidence[0].year), month: String(evidence[0].month) }
        : null,
    evidence,
    conflict: periods.size > 1,
  };
}

export async function parseMonthlyWorkbook(
  buffer: Buffer,
  filename: string,
  fiscalYear: number,
  fiscalMonth: number,
  options: { ricohNoUsageConfirmed?: boolean } = {},
): Promise<ImportDraft> {
  validatePeriod(fiscalYear, fiscalMonth);
  const workbook = await loadWorkbook(buffer, filename);
  const result: ImportDraft = {
    fiscalYear,
    fiscalMonth,
    sourceFile: filename.split(/[\\/]/).pop()!.slice(0, 200),
    sourceHash: createHash("sha256").update(buffer).digest("hex"),
    usage: [],
    expenses: [],
    warnings: [],
    reportedTotals: [],
    ricohNoUsageConfirmed: options.ricohNoUsageConfirmed === true,
  };
  const sheet = (names: string[]) =>
    workbook.worksheets.find((s) => names.map(norm).includes(norm(s.name)));
  const epson = sheet(["EPSON"]);
  if (epson) {
    const h = header(epson, [
      "Team",
      "Print Color",
      "Print B&W",
      "Copy Color",
      "Copy B&W",
    ]);
    for (let row = h.row + 1; row <= epson.rowCount; row++) {
      const team = text(epson.getCell(row, h.map.get("team")!));
      if (/^(total|รวม)/i.test(team)) break;
      if (!team) continue;
      const quantities = [
        "Print Color",
        "Print B&W",
        "Copy Color",
        "Copy B&W",
      ].map((name) =>
        numeric(epson.getCell(row, h.map.get(norm(name))!), true),
      );
      if (quantities.some((n) => n === null))
        throw new ImportError(
          `EPSON แถว ${row}: จำนวนหน้าต้องครบทั้ง Print/Copy สีและขาวดำ`,
        );
      const [printColor, printBw, copyColor, copyBw] = quantities as number[];
      const bwCost = /cost/i.test(text(epson.getCell(h.row, 7)))
          ? numeric(epson.getCell(row, 7))
          : null,
        colorCost = /cost/i.test(text(epson.getCell(h.row, 9)))
          ? numeric(epson.getCell(row, 9))
          : null;
      result.usage.push({
        brand: "EPSON",
        team,
        calculatedCostSatang:
          bwCost !== null && colorCost !== null
            ? Math.round((bwCost + colorCost) * 100)
            : null,
        invoiceAllocation: /จำนวนเงิน/.test(text(epson.getCell(h.row, 12)))
          ? numeric(epson.getCell(row, 12))
          : null,
        printColor,
        printBw,
        copyColor,
        copyBw,
        bwPages: printBw + copyBw,
        colorPages: printColor + copyColor,
        projectCode: text(
          epson.getCell(row, h.map.get(norm("Code สำหรับหักค่าใช้จ่าย")) ?? 13),
        ),
        sourceSheet: epson.name,
        sourceRow: row,
      });
    }
  }
  let ricohLayoutValid = false;
  const ricoh = sheet(["RICOH"]);
  if (ricoh) {
    // The supplied RICOH format reports totals in J/K with a two-row header.
    const top = Array.from(
      { length: Math.min(ricoh.rowCount, 15) },
      (_, i) => i + 1,
    ).find((row) => norm(text(ricoh.getCell(row, 2))) === "username");
    if (top) {
      const expected: [number, number, string[]][] = [
        [top, 4, ["copies"]],
        [top, 7, ["prints"]],
        [top, 10, ["total"]],
        [top + 1, 4, ["bw", "b&w"]],
        [top + 1, 5, ["color"]],
        [top + 1, 7, ["bw", "b&w"]],
        [top + 1, 8, ["color"]],
        [top + 1, 10, ["bw", "b&w"]],
        [top + 1, 11, ["color"]],
      ];
      if (
        expected.some(
          ([row, col, labels]) =>
            !labels.includes(norm(text(ricoh.getCell(row, col)))),
        )
      )
        throw new ImportError(
          "RICOH: หัวตารางจำนวนพิมพ์ไม่ตรงรูปแบบ กรุณาตรวจคอลัมน์ก่อนนำเข้า",
        );
      ricohLayoutValid = true;
      const period = calendarPeriod(fiscalYear, fiscalMonth);
      for (let row = 1; row < top; row++) {
        const label = text(ricoh.getCell(row, 1));
        const dates = [...label.matchAll(/(\d{4})-(\d{2})-(\d{2})/g)];
        if (
          dates.length &&
          dates.some(
            (date) =>
              Number(date[1]) !== period.year ||
              Number(date[2]) !== period.month,
          )
        )
          result.warnings.push(
            `RICOH: ช่วงวันที่ ${label} ต่างจากเดือนที่เลือก กรุณายืนยันช่วงข้อมูล`,
          );
      }
    }
    if (top)
      for (let row = top + 2; row <= ricoh.rowCount; row++) {
        if (/^(total|รวม)/i.test(text(ricoh.getCell(row, 1)))) break;
        const bwPages = numeric(ricoh.getCell(row, 10), true),
          colorPages = numeric(ricoh.getCell(row, 11), true);
        const printBw = numeric(ricoh.getCell(row, 7), true),
          printColor = numeric(ricoh.getCell(row, 8), true),
          copyBw = numeric(ricoh.getCell(row, 4), true),
          copyColor = numeric(ricoh.getCell(row, 5), true);
        if (
          [bwPages, colorPages, printBw, printColor, copyBw, copyColor].every(
            (n) => n === null,
          )
        )
          continue;
        for (const { label, total, printed, copied } of [
          { label: "ขาวดำ", total: bwPages, printed: printBw, copied: copyBw },
          {
            label: "สี",
            total: colorPages,
            printed: printColor,
            copied: copyColor,
          },
        ]) {
          if (
            total !== null &&
            (total < (printed ?? 0) + (copied ?? 0) ||
              (printed !== null &&
                copied !== null &&
                total !== printed + copied))
          )
            result.warnings.push(
              `RICOH แถว ${row} (${label}): Total ${total} ไม่ตรงกับ Print ${printed ?? "ไม่ระบุ"} + Copy ${copied ?? "ไม่ระบุ"} · ใช้ยอด Total ตามไฟล์ ${total} แผ่น โดยไม่แก้ต้นฉบับ`,
            );
        }
        result.usage.push({
          brand: "RICOH",
          team: null,
          bwPages,
          colorPages,
          printBw,
          printColor,
          copyBw,
          copyColor,
          projectCode: "",
          sourceSheet: ricoh.name,
          sourceRow: row,
        } satisfies UsageRow);
      }
    if (result.usage.some((r) => r.brand === "RICOH"))
      result.warnings.push(
        "RICOH เป็นข้อมูลรายผู้ใช้ ยังไม่จับคู่เป็นทีม และไม่นำชื่อบุคคลมาแสดงเป็นชื่อทีม",
      );
  }
  for (const brand of brands) {
    const budget = sheet(
      brand === "EPSON" ? ["งบ ESPON", "งบ EPSON"] : ["งบ Ricoh", "งบ RICOH"],
    );
    if (!budget) {
      result.warnings.push(`ไม่พบชีตงบ ${brand}`);
      continue;
    }
    const h = header(budget, ["ทีม", "รหัสโครงการ", "ชื่อโครงการ", "หมายเหตุ"]);
    const amountColumn =
      h.map.get(norm("จำนวนเงิน")) ?? h.map.get(norm("จำนวนเงินที่หัก"));
    if (!amountColumn)
      throw new ImportError(`ชีต ${budget.name}: ไม่พบคอลัมน์จำนวนเงิน`);
    const title = text(budget.getCell(1, 1));
    const period = calendarPeriod(fiscalYear, fiscalMonth);
    const titleMonth = fiscalMonths.find((m) => title.includes(m));
    const titleYear = title.match(/25\d{2}/)?.[0];
    if (
      (titleMonth && titleMonth !== fiscalMonths[fiscalMonth - 1]) ||
      (titleYear && Number(titleYear) !== period.year + 543)
    )
      result.warnings.push(
        `${budget.name}: หัวตารางระบุ ${titleMonth ?? "ไม่ระบุเดือน"} ${titleYear ?? ""} ต่างจากช่วงที่เลือก กรุณายืนยันช่วงข้อมูล`,
      );
    for (let row = h.row + 1; row <= budget.rowCount; row++) {
      const first = text(budget.getCell(row, 1));
      if (/^(total|รวม)/i.test(first)) {
        const n = numeric(budget.getCell(row, amountColumn));
        result.reportedTotals.push({
          brand,
          amountSatang: n === null ? null : Math.round(n * 100),
        });
        break;
      }
      const team = text(budget.getCell(row, h.map.get(norm("ทีม"))!));
      if (!team) continue;
      const note = text(budget.getCell(row, h.map.get(norm("หมายเหตุ"))!));
      if (!/เช่า|ส่วนเกิน/.test(note))
        throw new ImportError(
          `${budget.name} แถว ${row}: หมายเหตุต้องระบุค่าเช่าหรือค่าส่วนเกิน`,
        );
      const amount = numeric(budget.getCell(row, amountColumn));
      result.expenses.push({
        brand: brand as Brand,
        team,
        projectCode: text(budget.getCell(row, h.map.get(norm("รหัสโครงการ"))!)),
        projectName: text(budget.getCell(row, h.map.get(norm("ชื่อโครงการ"))!)),
        type: /เช่า/.test(note) ? "RENTAL" : "EXCESS",
        amountSatang:
          amount === null ? null : Math.round((amount + Number.EPSILON) * 100),
        sourceSheet: budget.name,
        sourceRow: row,
      });
    }
  }
  if (!result.usage.length && !result.expenses.length && !ricohLayoutValid)
    throw new ImportError("ไม่พบข้อมูลในรูปแบบ EPSON/RICOH ที่รองรับ");
  if (options.ricohNoUsageConfirmed) {
    const usage = result.usage.filter((row) => row.brand === "RICOH");
    if (
      usage.some((row) =>
        [
          row.bwPages,
          row.colorPages,
          row.printBw,
          row.printColor,
          row.copyBw,
          row.copyColor,
        ].some((n) => n !== null && n > 0),
      )
    )
      throw new ImportError(
        "RICOH มีตัวเลขใช้งานในไฟล์ จึงยืนยันว่าไม่มีการใช้งานไม่ได้ กรุณาตรวจสอบ",
      );
    if (!usage.length)
      result.usage.push({
        brand: "RICOH",
        team: null,
        bwPages: 0,
        colorPages: 0,
        printBw: 0,
        printColor: 0,
        copyBw: 0,
        copyColor: 0,
        projectCode: "",
        sourceSheet: "ผู้ใช้ตรวจยืนยันไม่มีการใช้งาน",
        sourceRow: 0,
      });
    result.warnings.push(
      "RICOH: ผู้ใช้ตรวจยืนยันไม่มีการใช้งานเดือนนี้ (0 แผ่น) ส่วนค่าเช่า/ค่าใช้จ่ายที่ว่างยังคงเป็นไม่มีข้อมูล",
    );
  }
  for (const brand of brands) {
    if (!result.usage.some((r) => r.brand === brand))
      result.warnings.push(
        `${brand}: ยังไม่มีข้อมูลปริมาณพิมพ์ ไม่แทนด้วยศูนย์`,
      );
    const missing = result.expenses.filter(
      (r) => r.brand === brand && r.amountSatang === null,
    ).length;
    if (missing)
      result.warnings.push(
        `${brand}: ${missing} รายการค่าใช้จ่ายว่างหรือเป็นขีด เก็บเป็นยังไม่มีข้อมูล`,
      );
    const rows = result.expenses.filter(
      (r) => r.brand === brand && r.amountSatang !== null,
    );
    const reported = result.reportedTotals.find(
      (r) => r.brand === brand,
    )?.amountSatang;
    const sum = rows.reduce((total, r) => total + r.amountSatang!, 0);
    if (
      rows.length &&
      reported !== undefined &&
      reported !== null &&
      reported !== sum
    )
      result.warnings.push(
        `${brand}: ยอดรวมในชีตต่างจากรายการ ${(reported - sum) / 100} บาท`,
      );
  }
  const allocations = result.usage.filter(
    (r) => r.brand === "EPSON" && r.invoiceAllocation != null,
  );
  const excess = result.expenses.filter(
    (r) =>
      r.brand === "EPSON" && r.type === "EXCESS" && r.amountSatang !== null,
  );
  if (allocations.length && excess.length) {
    const invoice = Math.round(
      allocations.reduce((sum, r) => sum + r.invoiceAllocation!, 0) * 100,
    );
    const expense = excess.reduce((sum, r) => sum + r.amountSatang!, 0);
    if (invoice !== expense)
      result.warnings.push(
        `EPSON: ยอดจัดสรรใบแจ้งหนี้ต่างจากรายการค่าส่วนเกินที่ปัดเศษแล้ว ${((invoice - expense) / 100).toFixed(2)} บาท คงยอดทั้งสองตามต้นฉบับ`,
      );
  }
  if (
    !result.usage.length &&
    !result.expenses.some((r) => r.amountSatang !== null)
  )
    throw new ImportError(
      "ไม่พบข้อมูลใช้งานหรือค่าใช้จ่ายที่นำเข้าได้ในรูปแบบ EPSON/RICOH",
    );
  result.warnings.push(
    "ค่าใช้จ่ายตามชีตงบแยกจากต้นทุนคำนวณจำนวนแผ่น และคงชื่อทีมตามต้นฉบับ ไม่รวมชื่อที่ต่างกันอัตโนมัติ",
  );
  return result;
}

/** Rows shown per sheet in a preview; the sheet's full size is reported separately. */
export const PREVIEW_MAX_ROWS = 500;

/** Plain number formats the preview can reproduce: 0, #,##0, 0.00, 0.##, 0%, … */
const SIMPLE_NUMBER_FORMAT = /^[#0,]*0(?:\.([0#]+))?(%?)$/;

/**
 * Formats a number like Excel for simple formats. Any other format shows the
 * raw value, so an unsupported format never changes its magnitude or precision.
 */
function displayNumber(number: number, format: string | undefined) {
  const match = format ? SIMPLE_NUMBER_FORMAT.exec(format) : null;
  if (!match) return String(number);
  const decimals = match[1] ?? "";
  return new Intl.NumberFormat("en-US", {
    useGrouping: format!.includes(","),
    minimumFractionDigits: decimals.replace(/#/g, "").length,
    maximumFractionDigits: decimals.length,
    style: match[2] ? "percent" : "decimal",
  }).format(number);
}

/** What Excel would show in the cell, without failing on formula errors. */
function displayText(cell: ExcelJS.Cell): string {
  let raw: unknown = cell.value;
  if (raw && typeof raw === "object") {
    if ("formula" in raw || "sharedFormula" in raw) raw = cell.result;
    if (raw && typeof raw === "object" && "error" in raw)
      return String((raw as { error: unknown }).error);
    if (raw && typeof raw === "object" && "richText" in raw)
      return (raw as ExcelJS.CellRichTextValue).richText
        .map((run) => run.text)
        .join("");
    if (raw && typeof raw === "object" && "text" in raw)
      return String((raw as { text: unknown }).text);
  }
  if (raw === null || raw === undefined) return "";
  if (raw instanceof Date) return raw.toISOString().slice(0, 10);
  if (typeof raw === "number") return displayNumber(raw, cell.numFmt);
  return String(raw);
}

/** Read-only grid of every sheet, for showing the workbook like Excel does. */
export async function readWorkbookGrid(
  buffer: Buffer,
  filename: string,
  maxRows = PREVIEW_MAX_ROWS,
): Promise<WorkbookGrid> {
  const workbook = await loadWorkbook(buffer, filename);
  return {
    sheets: workbook.worksheets.map((sheet) => {
      const rowCount = sheet.rowCount,
        columnCount = sheet.columnCount;
      const rows: string[][] = [];
      for (let row = 1; row <= Math.min(rowCount, maxRows); row++) {
        const cells: string[] = [];
        for (let column = 1; column <= columnCount; column++)
          cells.push(displayText(sheet.getCell(row, column)));
        rows.push(cells);
      }
      const merges = (sheet.model as { merges?: string[] }).merges ?? [];
      return { name: sheet.name, rowCount, columnCount, rows, merges };
    }),
  };
}
