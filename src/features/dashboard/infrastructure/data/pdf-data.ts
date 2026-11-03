import type { DashboardRecord } from "../../domain/entities/dashboard";

/** Verbatim numerical transcription of the supplied ICT Committee PDF.
 * Page provenance is documented per section; null = no printed numeric label.
 * Never reconcile inconsistent source totals by modifying transcribed values.
 */
export const pdfData: Record<number, DashboardRecord> = {
  2569: {
    sourceLabel: "PDF หน้า 1–5",
    // Supplementary 13-page PDF, page 8: distinct 10-month budget snapshot.
    supplementaryAnalysis: {
      sourceLabel: "PDF ฉบับเพิ่มเติม (13 หน้า) หน้า 8",
      monthsCovered: 10,
      spent: 746423,
      remaining: 183577,
      reportedMonthlyAllowance: 91000,
      projectPrintCostPrevious: 75965.68,
      projectPrintCostCurrent: 112027,
      projectsPrevious: 42,
      projectsCurrent: 28,
      epsonMachinesPrevious: 12,
      epsonMachinesCurrent: 14,
      epsonCurrentRental: 278400,
      epsonPreviousRental: 288000,
      epsonPreviousMonths: 12,
      projectContext:
        "เอกสารอธิบายว่าค่าพิมพ์โครงการเพิ่มจากโครงการมาสเตอร์ไทยเชฟ และระบุว่าโครงการปิดแล้ว ณ เวลาที่จัดทำเอกสาร ไม่ใช่สถานะที่ตรวจสอบแบบปัจจุบัน",
      actions: [
        {
          title: "The Cost of Print",
          description:
            "มีภาพสื่อรณรงค์ติดตั้งบริเวณเครื่องพิมพ์ แต่ไม่มีผลประหยัดเชิงตัวเลข ตัวอย่างแผ่นพิมพ์เทียบเครื่องดื่มเป็นข้อความรณรงค์ ไม่ใช่อัตราค่าพิมพ์ที่ใช้คำนวณ",
          sourceLabel: "ฉบับเพิ่มเติม หน้า 2 และ 9",
          status: "มีภาพการติดตั้งสื่อ",
        },
        {
          title: "Paperless Hero",
          description:
            "ข้อเสนอแข่งขันลดการใช้กระดาษระดับทีมในเดือนกันยายนและตุลาคม เทียบกับค่าเฉลี่ยเดิม ยังไม่ได้ระบุผลลัพธ์",
          sourceLabel: "ฉบับเพิ่มเติม หน้า 9",
          status: "ข้อเสนอในเอกสาร",
        },
        {
          title: "Weekly monitor and report",
          description:
            "แนวทางให้ IT ติดตามและรายงานรายสัปดาห์ในเอกสาร ยังไม่ได้สร้างระบบอัตโนมัติหรือส่งรายงานจาก Dashboard นี้",
          sourceLabel: "ฉบับเพิ่มเติม หน้า 9",
          status: "แนวทางในเอกสาร",
        },
      ],
    },
    sectionSources: {
      monthly: "PDF หน้า 1",
      printers: "PDF หน้า 2",
      categories: "PDF หน้า 3",
      teams: "PDF หน้า 4",
    },
    externalMonthly: [],
    externalMonthlyUnit: null,
    printCosts: {
      internal: 387304.5,
      external: null,
      sourceLabel: "PDF หน้า 2–3",
    },
    printerCosts: [
      { printerName: "EPSON", bwCost: 51273, colorCost: 232035 },
      { printerName: "RICOH", bwCost: 123432, colorCost: 60124 },
    ],
    // PDF page 2. totalPages is colorPages + bwPages.
    summary: {
      fiscalYear: 2569,
      colorPages: 125022,
      bwPages: 298998,
      totalPages: 424020,
    },
    asOf: "1 กันยายน 2569",
    // PDF page 1: October/November B&W and February color lack numeric labels.
    monthly: [
      {
        month: "ต.ค. 68",
        monthOrder: 1,
        fiscalYear: 2569,
        colorPages: 8681,
        bwPages: null,
      },
      {
        month: "พ.ย. 68",
        monthOrder: 2,
        fiscalYear: 2569,
        colorPages: 13332,
        bwPages: null,
      },
      {
        month: "ธ.ค. 68",
        monthOrder: 3,
        fiscalYear: 2569,
        colorPages: 5610,
        bwPages: 16354,
      },
      {
        month: "ม.ค. 69",
        monthOrder: 4,
        fiscalYear: 2569,
        colorPages: 15148,
        bwPages: 22908,
      },
      {
        month: "ก.พ. 69",
        monthOrder: 5,
        fiscalYear: 2569,
        colorPages: null,
        bwPages: null,
      },
      {
        month: "มี.ค. 69",
        monthOrder: 6,
        fiscalYear: 2569,
        colorPages: 18168,
        bwPages: 36021,
      },
      {
        month: "เม.ย. 69",
        monthOrder: 7,
        fiscalYear: 2569,
        colorPages: 16468,
        bwPages: 30524,
      },
      {
        month: "พ.ค. 69",
        monthOrder: 8,
        fiscalYear: 2569,
        colorPages: 5861,
        bwPages: 25438,
      },
      {
        month: "มิ.ย. 69",
        monthOrder: 9,
        fiscalYear: 2569,
        colorPages: 8092,
        bwPages: 26160,
      },
      {
        month: "ก.ค. 69",
        monthOrder: 10,
        fiscalYear: 2569,
        colorPages: 5765,
        bwPages: 22399,
      },
      {
        month: "ส.ค. 69",
        monthOrder: 11,
        fiscalYear: 2569,
        colorPages: 4592,
        bwPages: 27424,
      },
    ],
    // PDF page 2.
    printers: [
      { printerName: "EPSON", colorPages: 103585, bwPages: 254915 },
      { printerName: "RICOH", colorPages: 21473, bwPages: 44083 },
    ],
    // PDF page 3.
    categories: [
      {
        category: "employee",
        label: "พนักงาน",
        count: 191,
        unit: "คน",
        colorPages: 84338,
        bwPages: 257729,
      },
      {
        category: "project",
        label: "โครงการ",
        count: 28,
        unit: "โครงการ",
        colorPages: 40684,
        bwPages: 41269,
      },
    ],
    // TODO PDF page 4 has no numerical labels; never estimate bar heights.
    teams: [],
    // PDF page 5. HP: source says no expenses yet, represented as zero.
    expense: {
      fiscalYear: 2569,
      reportedTotal: 803544,
      employeeCount: 184,
      rental: [
        { printerName: "RICOH", machines: 5, amount: 120000 },
        { printerName: "EPSON", machines: 14, amount: 334080 },
        { printerName: "HP", machines: 2, amount: 0 },
      ],
      employeePrintCost: 275277,
      projectPrintCost: 112027,
    },
    // Page 5 belongs to the 2569 section. Its 2568 column is comparison context only.
    expenseComparison: [
      {
        fiscalYear: 2568,
        reportedTotal: 938204,
        employeeCount: 243,
        rental: [
          { printerName: "RICOH", machines: 5, amount: 120000 },
          { printerName: "EPSON", machines: 12, amount: 288000 },
          { printerName: "HP", machines: 2, amount: 71880 },
        ],
        employeePrintCost: 382355.4,
        projectPrintCost: 75965.68,
      },
    ],
    notes: [
      "หน้า 1: ต.ค. และ พ.ย. ไม่มีตัวเลขขาวดำ; ก.พ. ไม่มีตัวเลขทั้งสองประเภท จึงเว้นว่าง ไม่ประมาณจากความสูงแท่ง และไม่มีข้อมูล ก.ย.",
      "หน้า 4: กราฟรายทีมไม่มีตัวเลขกำกับ จึงยังไม่แสดงอันดับปี 2569 (TODO: ขอข้อมูลตัวเลขต้นทาง)",
      "หน้า 2: ยอดสีแยกเครื่องรวม 125,058 แผ่น ต่างจากยอดสีรวม 125,022 แผ่นอยู่ 36 แผ่น",
      "หน้า 3: จำนวนพนักงาน 191 คน ต่างจากหน้า 5 ที่ระบุ 184 คน; ใช้จำนวนตามบริบทของแต่ละหน้า",
      "หน้า 2-3: ค่าพิมพ์รวมระบุ 387,304.5 บาท ขณะที่รายการค่าพิมพ์หน้า 5 รวม 387,304 บาท",
      "หน้า 5: ค่าเช่าเป็นรายการ 12 เดือน; ยอดการใช้งานระบุข้อมูล ณ 1 กันยายน 2569 จึงไม่ใช่การเทียบช่วงเวลาที่เท่ากันทั้งหมด",
      "หน้า 2: ค่าพิมพ์แยกเครื่องรวม 466,864 บาท ไม่ตรงค่าพิมพ์รวมที่รายงาน 387,304.5 บาท จึงเก็บค่าตามต้นฉบับแยกกัน",
      "หน้า 5 มีข้อความ 48.85% ของค่าใช้จ่ายมาจากค่าส่วนเกิน อยู่ระหว่างคอลัมน์ปี จึงไม่ระบุว่าเป็นสัดส่วนของปีใด",
      "หน้า 5: HP ระบุว่ายังไม่มีค่าใช้จ่าย ใช้ค่า 0 เพื่อคำนวณรายการ โดยไม่ถือว่าเป็นตัวเลขที่พิมพ์ในเอกสาร",
    ],
  },
  2568: {
    sourceLabel: "PDF หน้า 6–9",
    sectionSources: {
      monthly: "PDF หน้า 7",
      printers: "PDF หน้า 7",
      categories: "PDF หน้า 9",
      teams: "PDF หน้า 8",
    },
    // Page 7 gives numbered periods, not named calendar months, and no chart unit.
    externalMonthly: [13283, 12089, 4681, 7881, 9493, 11909, 10043, 11349].map(
      (value, index) => ({
        period: `เดือน ${index + 1}`,
        periodOrder: index + 1,
        fiscalYear: 2568,
        value,
      }),
    ),
    externalMonthlyUnit: null,
    printCosts: {
      internal: 446153.96,
      external: 262000,
      sourceLabel: "PDF หน้า 7 และ 9",
    },
    printerCosts: [],
    // PDF page 7. totalPages derived from headline values.
    summary: {
      fiscalYear: 2568,
      colorPages: 113944,
      bwPages: 453967,
      totalPages: 567911,
    },
    asOf: "1 ตุลาคม 2568",
    monthly: [],
    printers: [
      { printerName: "EPSON", colorPages: 58857, bwPages: 238768 },
      { printerName: "RICOH", colorPages: 61423, bwPages: 195293 },
      { printerName: "Finance", colorPages: 22651, bwPages: 13886 },
      { printerName: "INNO", colorPages: 76206, bwPages: 55354 },
    ],
    // PDF page 9.
    categories: [
      {
        category: "employee",
        label: "พนักงาน",
        count: 243,
        unit: "คน",
        colorPages: 94913,
        bwPages: 416425,
      },
      {
        category: "project",
        label: "โครงการ",
        count: 42,
        unit: "โครงการ",
        colorPages: 25367,
        bwPages: 17636,
      },
    ],
    // PDF page 8. Preserve original team labels.
    teams: [
      { teamCode: "AFP", fiscalYear: 2568, colorPages: 2148, bwPages: 67567 },
      { teamCode: "GA", fiscalYear: 2568, colorPages: 6379, bwPages: 35167 },
      { teamCode: "NMCO", fiscalYear: 2568, colorPages: 16290, bwPages: 25790 },
      { teamCode: "LES", fiscalYear: 2568, colorPages: 7996, bwPages: 31071 },
      { teamCode: "IFU", fiscalYear: 2568, colorPages: 5238, bwPages: 32588 },
      { teamCode: "IQI", fiscalYear: 2568, colorPages: 5402, bwPages: 14950 },
      {
        teamCode: "Techup",
        fiscalYear: 2568,
        colorPages: 10301,
        bwPages: 38663,
      },
      {
        teamCode: "Pubsec",
        fiscalYear: 2568,
        colorPages: 8189,
        bwPages: 15298,
      },
      { teamCode: "ISI", fiscalYear: 2568, colorPages: 2730, bwPages: 18032 },
    ],
    // Pages 6–9 do not provide total expenses or rental breakdowns.
    expense: null,
    notes: [
      "หน้า 7 มีกราฟยอดพิมพ์ภายนอก เดือน 1–8 ไม่ระบุชื่อเดือนปฏิทินหรือหน่วย และไม่แยกสี/ขาวดำ แสดงแยกจากยอดภายในองค์กร",
      "หน้า 7: ยอดแยกเครื่องรวมไม่ตรงยอดสรุปภายในองค์กร จึงแสดงค่าตามต้นฉบับโดยไม่ปรับยอด",
      "หน้า 9: ยอดแยกพนักงาน/โครงการรวมไม่ตรงยอดสรุปหน้า 7 จึงไม่ใช้แทน KPI",
      "หน้า 8: แสดงเฉพาะ 9 ทีมที่มีตัวเลขกำกับ ไม่ถือเป็นยอดรวมทุกทีมขององค์กร",
      "หน้า 7 และ 9: ค่าพิมพ์ภายในองค์กร 446,153.96 บาท เป็นค่าพิมพ์ ไม่ใช่ค่าใช้จ่ายรวมพร้อมค่าเช่า",
      "ชุดหน้า 6–9 ไม่มีรายละเอียดค่าเช่าหรือค่าใช้จ่ายรวม จึงไม่ดึงตารางเปรียบเทียบหน้า 5 มารวมในชุดปี 2568",
    ],
  },
};
