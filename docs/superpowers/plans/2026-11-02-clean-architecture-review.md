# Clean Architecture Review and Incremental Refactor Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task after the user requests implementation. This document authorizes no implementation by itself.

**Goal:** จัดระเบียบโปรเจกต์ที่มีอยู่โดยคงพฤติกรรมเดิม และแยกแผนเพิ่ม Google Sheets/Excel Import ออกจาก structural refactor

**Architecture:** ใช้ Feature-first เดิมต่อไป ย้าย business functions ไปยัง feature เจ้าของกฎ และแยก presentation mapping ออกจากการเตรียมข้อมูลเมื่อมีประโยชน์จริง Repository และ composition root เดิมยังคงใช้ได้ ไม่สร้าง layer หรือ abstraction ที่ไม่มีผู้ใช้

**Tech Stack:** Next.js 16.4.2 App Router, React 19.2, TypeScript 5.9, Tailwind 4.1, customized shadcn/Radix primitives, Recharts, html-to-image, jsPDF; static PDF data

**Spec:** `C:/Users/Acer/Downloads/PROJECT_REFACTOR_CLEAN_ARCHITECTURE.md` โดยใช้เป็นเอกสารอ้างอิงตามคำขอให้ตรวจและวางแผน ไม่ดำเนินคำสั่ง refactor ที่ฝังอยู่ในเอกสารเอง

**Reviewed:** 2026-11-02 · workspace `D:/Step_EXP/iqi-printer-dashboard`

## Global Constraints

- Phase A เป็น structural refactor เท่านั้น: ไม่เปลี่ยน feature, wording, UI/UX, business behavior, routes, query parameters, validation หรือ flow
- คง `/` → `/dashboard`, `/dashboard?year=2568|2569`, `/summary` สำหรับเลือกปี และ `/summary?year=2568|2569` สำหรับสรุปเฉพาะปี
- คงความแตกต่างของ validation: dashboard ใช้ 2568 เฉพาะค่าตรงกันและ fallback เป็น 2569; summary ปฏิเสธปีไม่รองรับ/ค่าว่าง/หลายค่าเป็น 404 ไม่รวมเป็นกฎเดียวในรอบนี้
- คง flow: สรุปข้อมูล → เลือกปี → เลือกหัวข้อ → สร้างสรุป → PNG/PDF พร้อมลิงก์เลือกปีอื่น
- ไม่แก้ยอด PDF ให้ตรงกันเอง; null ไม่ใช่ zero; FY2568 primary expense ยังเป็น null; บริบทเปรียบเทียบหน้า 5 ยังคงระบุที่มา; งบ 10 เดือนแยกจากค่าเช่า 12 เดือน
- รักษา palette ขาว/ดำ/เหลืองและ customized shadcn primitives; ไม่ redesign หรืออัปเดตแพ็กเกจพ่วง
- ไม่สร้าง auth, API, Sheets, import หรือ `/printer` ระหว่าง Phase A; ไม่ rename feature ทั้งระบบเพียงเพื่อให้ชื่อเหมือนตัวอย่างในเอกสาร

## ผลตรวจและขอบเขตจริง

| ประเด็น | หลักฐานปัจจุบัน | ข้อสรุป |
|---|---|---|
| Feature-first | `src/features/{dashboard,monthly-usage,printer-usage,usage-category,team-usage,expense,budget-analysis}` | มีอยู่แล้ว ใช้ต่อ |
| Layer boundaries | domain/application/infrastructure/presentation ใน dashboard; feature เล็กมีเฉพาะ layer ที่ใช้ | ตรงแนวทางเอกสารส่วนใหญ่ ไม่ต้องเติม folder ว่าง |
| Repository | `DashboardRepository.getByFiscalYear(fiscalYear): Promise<DashboardRecord \| null>` + StaticDashboardRepository | มี abstraction และ injection อยู่แล้ว |
| Composition | `src/config/repositories.ts`; routes เรียก use cases | ไม่จำเป็นต้องสร้าง DI container หรือ generic service layer |
| Domain ownership | dashboard/domain/calculations.ts รวม totalPages, percentageChange, rankTeams, summarizeExpense; team UI import rankTeams จาก dashboard | ไม่ใช่ layer violation แต่กฎของหลาย feature รวมอยู่ผิดเจ้าของ ควรย้ายแบบคงสูตรเดิม |
| Summary responsibilities | summary-panels.tsx 470 บรรทัด, summary-slide.tsx 300; slide รวม selection, sizing, animation และ export | แยกเฉพาะส่วนที่มีขอบเขตชัด คง state และ export lock เดิม |
| Presentation data | get-summary.ts รวม topic labels, bar widths, business totals และ source context | แยก labels/visual mapping ได้ โดยยังให้ application ดูแลข้อมูลและบริบทต้นทาง |
| App composition | summary/page.tsx รวม year chooser markup กับ route validation/loading | ย้าย chooser markup ไป presentation; route ยังเป็นเจ้าของ query validation และ notFound |
| Shared | ChartCard, EmptyState, UsageChart, UsageTable ใช้หลาย feature จริง; StatCard ใช้เฉพาะ dashboard | เก็บของที่ reuse จริงไว้; ย้ายเฉพาะ StatCard เมื่อแตะ boundary นี้ |
| Data source | pdf-data.ts + structuredClone ใน static repository; ไม่มี Sheets/DB/API integration | ยังไม่ได้ทำ MVP ตามเอกสารส่วน Google Sheets/Excel |
| Auth/API/env | ไม่พบ auth, role enforcement, app/api, server actions หรือการอ่าน process.env ใน src | ไม่ใช่ feature เดิมที่หายไป; เป็นข้อกำหนดใหม่หากเพิ่ม Admin Import |
| Documentation | README ยังบรรยาย summary รวมสองปี แต่ implementation และ docs/combined-summary.md เป็นเลือกปีก่อน | ต้องปรับเอกสารให้ตรง baseline ในงานเอกสาร ไม่เปลี่ยน flow ตาม README เก่า |
| Version control | `git rev-parse --show-toplevel` ไม่พบ Git repository | ก่อนเริ่มย้ายไฟล์ต้องมี rollback baseline; อย่าอ้างว่ามี branch/commit แล้ว |

ตรวจ static imports ของ source TypeScript/TSX 53 ไฟล์ พบ 122 edges ไม่พบวงจร และไม่พบ domain → framework/outer layer หรือ application → infrastructure/presentation/config ในขอบเขตกฎที่สแกน ผลนี้ไม่ใช่ข้อพิสูจน์เรื่อง dynamic imports หรือระบบภายนอก

Baseline ที่รันในรอบตรวจนี้: `npm test` 10/10, `npm run lint`, `npm run typecheck`, `npm run build` ผ่านทั้งหมด ยังไม่ได้รัน browser/export tests ซ้ำในรอบตรวจแผนนี้

## Feature map และสิ่งที่รักษา

- Dashboard: KPI, รายเดือน, เครื่องพิมพ์, พนักงาน/โครงการ, ทีม, ค่าใช้จ่าย, งบเพิ่มเติม, data notes และปี 2568/2569
- Team usage: filter ทีมและชนิดพิมพ์, ranking และ accessible numeric table
- Summary: เลือกปีก่อนแสดงข้อมูล, topic draft/apply, ป้องกัน empty selection, ปิด export ระหว่าง draft ต่างจาก slide, PNG/PDF, pause/replay, reduced motion และ fullscreen
- Shared: UI primitives, chart/table/card/empty state, formatting
- Infrastructure: PDF transcription/provenance, repository ส่งผลลัพธ์แยกจาก source และโยน source errors ตามเดิม
- ไม่มี asset/borrow/return/user management ใน workspace นี้ ตัวอย่างในเอกสารไม่ใช่รายการ feature ที่ต้องสร้างหรือย้าย

## ทางเลือกและแนวทางที่แนะนำ

1. **แนะนำ: ปรับจุดจำเป็นในโครงเดิม** ย้าย ownership และแยก responsibility ทีละจุด ตรวจรับต่อช่วง ความเสี่ยงและ diff ต่ำที่สุด
2. ย้ายทุก feature ไปใต้ `printer-dashboard` ตอนนี้: ไม่เพิ่ม capability และสร้าง import churn มาก จึงไม่เลือกสำหรับ structural pass
3. เริ่ม Sheets/Excel พร้อม refactor: เปลี่ยนทั้ง structure และ behavior ทำให้เทียบผลเดิมยาก จึงแยกเป็น Phase B

## Review Focus

1. ปีหาย/ปีไม่รองรับ/query หลายค่า: คง validation ราย route รวมทั้ง getSummary ที่ปัจจุบันต้องมี source ทั้งสองปี ห้ามเปลี่ยนเงียบ ๆ
2. Source discrepancies: missing values, zero baseline, primary expense vs comparison context, 10 vs 12 เดือน ต้องได้ตัวเลขและหมายเหตุเดิม
3. ย้าย domain function: ranking tie-break, การปัดสองตำแหน่ง, source immutability และ error propagation ต้องเหมือนเดิม
4. Summary export: draft/apply, export lock/cleanup, filename ตามปี, font readiness และ animation freeze ต้องไม่เปลี่ยนหลังแยกไฟล์
5. Future import: duplicate/replacement/concurrent writes, invalid Excel, partial failure และ Admin authorization ต้องออกแบบก่อนเปิด write path

## Phase A — งาน refactor ที่เริ่มได้โดยไม่ต้องมีข้อมูลภายนอก

### Task A0: ล็อก baseline และวิธี rollback

**Files:** `tests/dashboard.test.ts`, `tests/summary.test.ts`, `tmp/summary-year-entry-check.cjs`, `docs/verification.md`, `README.md`

**Interfaces:** คง API ของ repository/use cases/component props; ภาพอ้างอิงและ test assertions เป็นเกณฑ์ก่อน/หลัง

- [x] ยืนยันตำแหน่ง source control จริง หรือทำสำเนา baseline ก่อนย้ายไฟล์; ถ้าเริ่ม Git ใหม่ต้องตรวจ ignore secrets/output ก่อน ไม่รวม node_modules/.next/tmp
- [x] บันทึก routes, query behavior และภาพ desktop/mobile ของ dashboard สองปี, year chooser, summary สองปี รวม PNG/PDF ตัวอย่าง
- [x] เพิ่ม characterization assertions ที่ยังขาด: source ปีใดปีหนึ่งหายทำให้ getSummary คืน null, dashboard fallback และ summary invalid/empty/multi-year 404 คงเดิม ไม่เขียน test ที่บังคับพฤติกรรมใหม่
- [x] รัน `npm test`, lint, typecheck, build และ `node tmp/summary-year-entry-check.cjs` ก่อนเริ่มย้าย; browser script ใช้ Playwright จาก runtime ของเครื่องนี้ ยังไม่ใช่ CI ที่ portable
- [x] แก้ README ให้อธิบาย flow เลือกปีปัจจุบัน; ยังไม่เพิ่ม test dependency หรือเปลี่ยน package scripts ในงานนี้

**Acceptance:** baseline เปิดซ้ำได้และ rollback ได้; ชุดตรวจทั้งหมดผ่านก่อนเปลี่ยน production code

### Task A1: ย้าย business calculations ไปยังเจ้าของกฎ

**Files:** `src/features/dashboard/domain/calculations.ts`; create `src/features/team-usage/domain/calculations.ts`, `src/features/expense/domain/calculations.ts`, `src/shared/domain/print-usage.ts`; update `get-dashboard.ts`, `get-summary.ts`, `team-usage-card.tsx`, `tests/dashboard.test.ts`

**Interfaces:** คง `totalPages({colorPages,bwPages}): number`, `percentageChange(current,previous): number | null`, `rankTeams(teams: TeamUsage[], printType: PrintType)` และ `summarizeExpense(expense: Expense): ExpenseSummary` รวม shape ของผลลัพธ์เดิม

- [x] รัน tests สูตรเดิมก่อนย้าย; เพิ่มกรณีเรียงค่าที่เท่ากันด้วย teamCode และ input ไม่ถูก mutate หากยังไม่ครอบคลุม
- [x] ย้าย rankTeams ไป team-usage/domain; summarizeExpense ไป expense/domain; totalPages ไป shared/domain เพราะ dashboard และ team ใช้ร่วมจริง; percentageChange อยู่ dashboard ต่อไป
- [x] แก้ import ทุก caller และ test โดยไม่แก้สูตร/rounding; ไม่คง re-export ชั่วคราวถ้าแก้ caller ทั้งหมดได้ใน task เดียว
- [x] ตรวจ static imports/cycles และรัน tests, lint, typecheck, build; ตรวจ team filter และ expense เดิมใน browser

**Acceptance:** team domain/UI ไม่ต้องดึง ranking จาก dashboard; ตัวเลขและลำดับทุกกรณีเหมือน baseline

### Task A2: ทำ routing layer ให้บางและย้าย shared ที่เป็นของ dashboard เท่านั้น

**Files:** `src/app/summary/page.tsx`; create `src/features/dashboard/presentation/components/summary-year-picker.tsx`, `src/features/dashboard/presentation/components/stat-card.tsx`; update `dashboard-view.tsx`, `src/shared/components/dashboard-parts.tsx`

**Interfaces:** `SummaryYearPicker()` เป็น Server Component markup เดิม; `StatCard` คง props/HTML/class names เดิม; `SummarySlide({model})` คงเดิม

- [x] ย้าย chooser markup ไป presentation; page ยัง await searchParams, validate, load model และเรียก notFound แบบเดิม
- [x] ย้าย StatCard ที่มี caller เฉพาะ dashboard ออกจาก shared; ChartCard/EmptyState/UsageChart/UsageTable ยังอยู่ shared เพราะใช้ข้าม feature จริง
- [x] รัน characterization/route/browser checks จาก A0 และเปรียบเทียบ screenshot รวม mobile

**Acceptance:** ไม่มี route, wording, link, class หรือ component behavior เปลี่ยน และไม่สร้าง service/hook สำหรับ markup เฉย ๆ

### Task A3: แยกส่วนสรุปตาม responsibility โดยรักษา output เดิม

**Files:** `get-summary.ts`, `summary-slide.tsx`, `summary-panels.tsx`; create `presentation/types/summary-topic.ts`, `presentation/mappers/summary-view-model.ts`, `presentation/lib/export-summary.ts`; update `summary/page.tsx`, `tests/summary.test.ts`; create `tests/summary-view-model.test.ts`

**Interfaces:** `summaryTopics` และ `SummaryTopic` ย้ายทั้งชุดไป presentation; `SummaryYearData = DashboardViewModel & { expenseContext: ExpenseSummary | null; expenseSource: string; budget: DashboardViewModel["supplementaryAnalysis"] }` เป็น application DTO; `getSummary(repository): Promise<{ years: SummaryYearData[] } | null>` คง signature ของ argument แต่เปลี่ยน projection ภายใน; `mapSummaryYear(data: SummaryYearData): YearSummaryViewModel` เติม widths, colorShare และ expenseRows โดยคืน shape ที่ SummarySlide/Panel รับอยู่เดิม; `exportSummary(element: HTMLElement, kind: "png" | "pdf", filename: string): Promise<void>` ห่อการ render/download เดิม

- [x] เพิ่ม/ย้าย assertions ที่ตรวจ bar widths และ empty arrays ไป test mapper โดยคง expected values; application tests ยังคงตรวจ totals, nulls, expense context/source และ budget แยกปี
- [x] ประกาศ `SummaryYearData` ใน application DTO เฉพาะข้อมูลผล use case ก่อนเติมความกว้างกราฟ; คง getSummary ดึงปี 2568/2569 และคืน null เมื่อ source ไม่ครบตาม baseline
- [x] ใน `summary/page.tsx` เลือกปีจากผล use case แล้วเรียก mapSummaryYear ก่อนส่ง model เข้า SummarySlide; ย้าย YearSummaryViewModel ไป presentation/types และแก้ type imports ทั้ง slide/panels/tests โดยไม่เปลี่ยน props ที่ render
- [x] ย้าย topic labels และ visual widths ไป presentation; แหล่งที่มาและการเลือก expense context ยังอยู่ application ไม่ให้ UI ตัดสินว่า expense อันไหนเป็น primary
- [x] ย้ายเฉพาะการเรียก html-to-image/jsPDF/download เป็น exportSummary; selection, ref lock, busy/error state และ try/finally cleanup ยังอยู่ component ตามเดิม คง dynamic imports, font readiness, canvas sizing และ animation freeze
- [x] ยังไม่แยกทั้ง 8 panel เป็น 8 ไฟล์เพียงเพราะจำนวนบรรทัด; แยกเมื่อมีงานแตะ panel นั้นและมีประโยชน์ต่อการดูแลจริง
- [x] รัน tests, lint, typecheck, build และ browser checks: เลือกปีก่อนเข้า, topics 1–8, empty/all/draft, PNG/PDF สองปี, replay/pause/fullscreen/reduced motion, mobile; เปิด PDF จริงตรวจหน้า/ขนาดและภาพ

**Acceptance:** summary application ไม่เป็นเจ้าของ wording/ความกว้างกราฟ; ตัวเลข/ภาพ/ไฟล์ที่ผู้ใช้ได้เหมือน baseline; ไม่มี dependency ใหม่

### Task A4: สรุปการย้ายและกำหนดขอบเขต dependency

**Files:** `README.md`, `docs/verification.md`, `docs/combined-summary.md`, `eslint.config.mjs` เฉพาะเมื่อ rule ที่เพิ่มมีประโยชน์และไม่บังคับการย้ายเพิ่มเติม

- [x] อัปเดต feature map และ path ที่ย้าย; บันทึก baseline เทียบหลังงานและข้อจำกัดเดิม
- [x] กำหนดกฎตรวจ domain ไม่ import framework/outer layer, application ไม่ import concrete infrastructure และ shared ไม่ import features; ใช้ ESLint ที่มีอยู่ ไม่เพิ่ม dependency checker เพื่อไม่กี่กฎ
- [x] ตรวจทั้ง source และ tests ว่าไม่มี broken imports และไม่มี caller ค้างที่ path เดิม
- [x] รัน verification รอบเดียวหลังการเปลี่ยนสุดท้าย; บันทึกผลจริง ไม่ถือว่ามี Git commit/CI จนกว่าจะตั้ง baseline ตาม A0

**Acceptance:** Phase A เสร็จได้โดยไม่มี Sheets/Excel/auth; feature ที่ผู้ใช้มองเห็นยังเหมือนเดิมทุกจุด

## Phase B — แผนฟีเจอร์ใหม่ตามเอกสาร แยกอนุมัติ/ออกแบบจาก Phase A

ส่วนนี้เป็น roadmap ไม่ใช่ implementation-ready parser plan เพราะยังไม่มี source Excel และ operational requirements จริง ห้ามเดาชีต/column/rule จากตัวอย่างในเอกสาร

| ลำดับ | งานและตำแหน่งเป้าหมาย | เงื่อนไขเริ่ม / เกณฑ์ตรวจรับ |
|---|---|---|
| B0 | สำรวจไฟล์ EPSON/RICOH และกำหนด data contract | ได้ Excel ตัวอย่างจริงทั้งสองรูปแบบ รวม blank/merged/formula/error rows; ยืนยันคำสะกด `งบ ESPON`, หน่วย, calendar/fiscal month, VAT/rounding, ทีม/โครงการ และนิยาม RENTAL/EXCESS |
| B1 | `features/printer-dashboard/domain/`, `application/`; กฎ fiscal-year กลางใน feature ใหม่ | Entities/filters/import identity ตกลงแล้ว; fiscal year 1 ต.ค.–30 ก.ย. ทดสอบ 30 ก.ย./1 ต.ค. และแปลง Gregorian/พ.ศ.; ไม่แก้ปี historical PDF เดิม |
| B2 | `infrastructure/excel/{excel-parser,epson.parser,ricoh.parser,normalize-printer-data}.ts` | Parse/normalize/validate แบบ pure และคืนรายงาน row errors; numeric strings/สูตรไม่มี cached value/unknown team ต้องมีกติกา; ทดสอบด้วย fixtures จริงก่อนเพิ่ม upload |
| B3 | `infrastructure/repositories/google-sheets-printer.repository.ts`, feature-local datasource; `config/env.ts` | ยืนยัน service account/Sheet ID/สิทธิ์และ schema printer_data/import_history; credentials อยู่ server เท่านั้น ไม่มี NEXT_PUBLIC_; auth/client อยู่ feature ก่อน ย้าย integrations/google เมื่อมีหลาย feature ใช้ร่วมจริง |
| B4 | Import use cases, persistence contract, server-side permission | repository ตัวอย่างในเอกสารยังไม่พอ: ต้องบันทึก/อ่านประวัติและสถานะ, duplicate key/content hash, import_id, replacement และ failure policy; เลือก single-writer/serialization ที่ใช้ได้จริงข้าม instance ก่อนเปิดเขียน Sheets |
| B5 | `/printer/import` + server endpoint และ presentation form | มี Admin auth/authorization ที่ enforce ฝั่ง server ก่อน; upload → parse → validate → duplicate → preview → confirm; server ตรวจไฟล์/preview token/permission ใหม่เมื่อ confirm; failed import ไม่ถูกนับเป็น committed data |
| B6 | `/printer`, dashboard use cases/components | ปี/เดือน/ทีม/brand filters ทำงานบน row data; ค่าเช่า/ส่วนเกิน/ยอดรวม/รายทีม/แนวโน้มตรง fixtures; ไม่ใช้ PDF aggregate เติมข้อมูลรายรายการที่ไม่มี |
| B7 | Repository contract tests และ migration boundary | ใช้ fake/in-memory + Sheets adapter พิสูจน์ semantics เดียวกัน; รองรับ future SQL adapter ผ่าน contract รวม import/consistency จริง ไม่รับประกันว่าเปลี่ยน class เดียวจบก่อนกำหนด transactional semantics |

ไม่สร้าง `/printer/team/[team]` หรือ public GET API เพียงเพราะมีในตัวอย่าง folder tree หาก MVP ยังไม่ต้องใช้; เลือก server composition โดยตรงได้ คง routes เดิมไว้เสมอ

Source Excel ยังอยู่ SharePoint และ Admin นำไฟล์มา upload ตาม MVP เอกสาร ไม่ได้หมายถึงต้องทำ Microsoft Graph sync รอบนี้

## ข้อมูลและการตัดสินใจที่ต้องมีก่อน B0–B5

- Excel จริงอย่างน้อยหนึ่งไฟล์ต่อ format และเดือนเพิ่มอีกหนึ่งตัวอย่างสำหรับพิสูจน์ความต่าง ไม่ใช้ PDF สร้าง transaction ปลอม
- Google Sheet เป้าหมายและผู้ดูแล, service account ที่ได้รับสิทธิ์ โดยไม่ส่ง credential ในแชตหรือ browser
- วิธี login/แหล่งบัญชี Admin, ใครดูรายงานได้ และใคร import/replace ได้; workspace ปัจจุบันไม่มีระบบนี้
- ขอบเขต duplicate: ต่อ filename/content/ปี-เดือน/brand/source และนโยบาย replace/delete/rollback รวม import พร้อมกัน
- พฤติกรรมเมื่อ Sheets ช้า/ล่ม, partial write และ quota: อ่านเฉพาะ committed imports, retry แบบ idempotent, ไม่ประกาศสำเร็จหลังบันทึกบางส่วน
- ปริมาณแถว/เดือนและผู้ใช้งานพร้อมกัน เพื่อตัดสินว่า Sheets MVP เหมาะหรือควรเริ่ม SQL; ยังไม่เลือก storage ใหม่แทนผู้ใช้ในแผนนี้

## ข้อจำกัดของข้อมูลเดิมที่ห้ามกลบตอนเพิ่ม MVP

- `DashboardRecord` เป็น aggregate จาก PDF ไม่ใช่ PrinterExpense รายเดือน/ทีม/brand จึงไม่สามารถใช้ findAll row contract แทนกันตรง ๆ
- มี printer labels เช่น Finance/INNO และค่าเช่า HP ในข้อมูลเดิม ห้ามบังคับข้อมูลเดิมให้เหลือ enum EPSON/RICOH ตามตัวอย่าง
- เก็บ static historical repository และ dashboard เดิมต่อได้ ส่วน feature ใหม่ใช้ contract ของ row data; หากต้องเชื่อมภายหลังให้วาง reconciliation/mapping แยกโดยมี provenance และผู้ใช้เห็นความต่าง
- ข้อมูลที่ต้นฉบับไม่ให้ ไม่สามารถสร้างให้ครบได้ด้วย structural refactor

## ข้อเสนอสำหรับรอบถัดไป

เริ่ม A0 → A1 → A2 → A3 → A4 ทีละงานและตรวจรับก่อนต่อ งานที่เพิ่ม capability จริงอยู่ Phase B หลังยืนยัน source files และสิทธิ์นำเข้าแล้ว รอบตรวจนี้สร้างเฉพาะเอกสารแผน ไม่มีการแก้ production source หรือติดตั้ง integration

## Execution record — Phase A

Implemented Phase A on 2026-11-02. Phase B remains unimplemented. No Git repository was initialized; the reversible baseline is `tmp/refactor-baseline-20261102` (TypeScript backup names carry a `.snapshot` suffix to avoid TypeScript compiling backup copies). Operational progress and comparison artifacts are in `tmp/refactor-checks/`. See `docs/verification.md` for final checks and limitations.

## Phase B source discovery update — 2026-11-02

The user supplied `C:/Users/Acer/Downloads/october epson-ricoh 70.xlsx` as a recurring monthly input example and confirmed **October FY2570** despite stale August 2569 headers. Read [Monthly Excel source review](../../monthly-excel-source-review.md) before designing the parser. The workbook has EPSON usage and expense rows, blank numeric RICOH data, a 0.01 invoice-vs-rounded-detail gap, a dash amount and AKIN+MI/AKIN team-label differences. B0 is partially complete; period confirmation is resolved, while the additional-month fixture, RICOH completeness, dash meaning, team mapping, permissions and persistence decisions remain open. No Phase B production code or live import has been implemented.
