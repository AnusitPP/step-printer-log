import {
  ChartNoAxesCombined,
  Coins,
  Files,
  Leaf,
  Monitor,
  Printer,
  Users,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import type { YearSummaryViewModel } from "../types/summary-view-model";
import type { SummaryTopic } from "../types/summary-topic";
import { formatMoney, formatNumber } from "@/shared/utils/format";
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from "@/shared/components/ui/empty";

const n = (v: number | null) => (v === null ? "—" : formatNumber(v));
const money = (v: number | null) => (v === null ? "—" : formatMoney(v));
function Note({ children }: { children: ReactNode }) {
  return <p className="info-note">{children}</p>;
}
function Missing({ year, children }: { year: number; children: ReactNode }) {
  return (
    <Empty>
      <EmptyHeader className="w-full max-w-none">
        <EmptyTitle className="whitespace-nowrap">
          ไม่มีข้อมูลปี {year}
        </EmptyTitle>
        <EmptyDescription className="w-full">{children}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
function Bar({
  width,
  color = false,
  split,
}: {
  width: number;
  color?: boolean;
  split?: number;
}) {
  return (
    <span className="info-track">
      <i
        className={color ? "info-fill color" : "info-fill"}
        style={{ width: `${width}%` }}
      >
        {split !== undefined && <span style={{ width: `${split}%` }} />}
      </i>
    </span>
  );
}
function Panel({
  title,
  icon,
  children,
  topic,
  badge,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  topic: SummaryTopic;
  badge?: ReactNode;
}) {
  return (
    <section className="poster-panel poster-enter" data-topic={topic}>
      <h3>
        {icon}
        {title}
        {badge && <span className="info-heading-badge">{badge}</span>}
      </h3>
      <div className="poster-panel-body">{children}</div>
    </section>
  );
}
function ColorValues({ color, bw }: { color: number; bw: number }) {
  return (
    <span className="info-color-values">
      <span>
        <i className="poster-key color" />
        {n(color)}
      </span>
      <span>
        <i className="poster-key" />
        {n(bw)}
      </span>
    </span>
  );
}
export function SummaryPanel({
  topic,
  model: m,
}: {
  topic: SummaryTopic;
  model: YearSummaryViewModel;
}) {
  const year = m.summary.fiscalYear;
  const budget = m.budget;
  if (topic === "overview")
    return (
      <Panel topic={topic} title="พิมพ์ภายใน" icon={<Printer />} badge={year}>
        <div className="info-overview">
          <div>
            <div className="info-year-line">
              <span>ปีงบประมาณ {year}</span>
              <small>แผ่น</small>
            </div>
            <strong className="info-hero">{n(m.summary.totalPages)}</strong>
            <Bar width={100} split={m.colorShare} />
            <ColorValues color={m.summary.colorPages} bw={m.summary.bwPages} />
            <div className="info-share-line">
              <span>
                สี <b>{m.colorShare.toFixed(1)}%</b>
              </span>
              <span>ณ {m.asOf}</span>
            </div>
          </div>
        </div>
        <Note>{m.sourceLabel} · คงยอดรายงานตามเอกสาร</Note>
      </Panel>
    );
  if (topic === "monthly")
    return (
      <Panel
        topic={topic}
        title="รายเดือน"
        icon={<ChartNoAxesCombined />}
        badge={year}
      >
        {m.monthly.length > 0 ? (
          <>
            <div className="info-chart-label">ภายใน · แผ่น</div>
            <div
              className="info-monthly"
              role="group"
              aria-label={`การพิมพ์รายเดือนปี ${year} แยกสีและขาวดำ`}
            >
              {m.monthly.map((p) => (
                <div className="info-month-row" key={p.month}>
                  <span>{p.month}</span>
                  <div data-unknown={p.colorPages === null}>
                    <Bar width={p.colorWidth} color />
                    <b>{n(p.colorPages)}</b>
                  </div>
                  <div data-unknown={p.bwPages === null}>
                    <Bar width={p.bwWidth} />
                    <b>{n(p.bwPages)}</b>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <Note>ภายใน: ไม่มีข้อมูลรายเดือนในเอกสาร</Note>
        )}
        {m.externalMonthly.length > 0 ? (
          <>
            <div className="info-chart-label">
              ภายนอก · {m.externalMonthlyUnit ?? "หน่วยไม่ระบุ"}
            </div>
            <div
              className="info-external"
              role="group"
              aria-label={`ข้อมูลภายนอกปี ${year} ไม่ระบุเดือนปฏิทิน`}
            >
              {m.externalMonthly.map((p) => (
                <div key={p.periodOrder}>
                  <b>{n(p.value)}</b>
                  <div>
                    <i style={{ height: `${p.width}%` }} />
                  </div>
                  <span>{p.periodOrder}</span>
                </div>
              ))}
            </div>
            <Note>ช่วง 1–8 ≠ เดือนปฏิทิน</Note>
          </>
        ) : (
          <Note>ภายนอก: ไม่มีข้อมูลรายเดือนในเอกสาร</Note>
        )}
        <Note>{m.sectionSources.monthly} · — ไม่ระบุ ≠ 0</Note>
      </Panel>
    );
  if (topic === "printers")
    return (
      <Panel topic={topic} title="เครื่องพิมพ์" icon={<Printer />} badge={year}>
        <div className="info-printers">
          {m.printers.map((p) => (
            <div className="info-printer-row" key={p.printerName}>
              <div>
                <span>{p.printerName}</span>
                <ColorValues color={p.colorPages} bw={p.bwPages} />
              </div>
              <Bar width={p.width} split={p.colorShare} />
            </div>
          ))}
        </div>
        {m.printerCosts.length > 0 ? (
          <>
            <div className="info-chart-label">ค่าพิมพ์ · บาท</div>
            <div className="info-printer-costs">
              {m.printerCosts.map((p) => (
                <div key={p.printerName}>
                  <Printer size={20} />
                  <span>{p.printerName}</span>
                  <ColorValues color={p.colorCost} bw={p.bwCost} />
                </div>
              ))}
            </div>
            <Note>
              ค่าเครื่อง {money(m.reconciliation.printerCostTotal)} · Δ{" "}
              {money(m.reconciliation.printerCostGap)}
            </Note>
          </>
        ) : (
          <Note>ค่าพิมพ์แยกรายเครื่อง: ไม่มีข้อมูลปี {year}</Note>
        )}
        <Note>
          Δ ปริมาณจากยอดรายงาน {n(m.reconciliation.printerPagesGap)} แผ่น
        </Note>
      </Panel>
    );
  if (topic === "categories")
    return (
      <Panel
        topic={topic}
        title="พนักงาน / โครงการ"
        icon={<Users />}
        badge={year}
      >
        <div className="info-categories">
          <div>
            <div className="info-chart-label">ปริมาณพิมพ์ · แผ่น</div>
            {m.categories.map((c) => (
              <div className="info-category" key={c.category}>
                <div className="info-category-count">
                  {c.category === "employee" ? <Users /> : <Files />}
                  <strong>{n(c.count)}</strong>
                  <small>{c.unit}</small>
                </div>
                <div>
                  <div className="info-category-label">
                    {c.label}
                    <b>สี {c.colorShare.toFixed(1)}%</b>
                  </div>
                  <Bar width={c.width} split={c.colorShare} />
                  <ColorValues color={c.colorPages} bw={c.bwPages} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <Note>Δ จากยอดรายงาน {n(m.reconciliation.categoryPagesGap)} แผ่น</Note>
        {m.expenseContext && (
          <Note>
            พนักงานในบริบทค่าใช้จ่าย {n(m.expenseContext.employeeCount)} คน ·
            จำนวนแต่ละบริบทอาจต่างกัน
          </Note>
        )}
      </Panel>
    );
  if (topic === "teams")
    return (
      <Panel topic={topic} title="รายทีม" icon={<Users />} badge={year}>
        {m.teams.length > 0 ? (
          <>
            <div
              className="info-teams"
              role="group"
              aria-label={`การพิมพ์รายทีมปี ${year} แยกสีและขาวดำ`}
            >
              {m.teams.map((t) => (
                <div key={t.teamCode}>
                  <strong>{t.teamCode}</strong>
                  <div>
                    <Bar width={t.width} split={t.colorShare} />
                    <ColorValues color={t.colorPages} bw={t.bwPages} />
                  </div>
                </div>
              ))}
            </div>
            <Note>{m.sectionSources.teams} · ไม่ใช่ยอดรวมทั้งองค์กร</Note>
          </>
        ) : (
          <Missing year={year}>
            เอกสารไม่ระบุตัวเลขรายทีม จึงไม่แทนค่าด้วยศูนย์
          </Missing>
        )}
      </Panel>
    );
  if (topic === "expenses") {
    const expense = m.expenseContext;
    return (
      <Panel topic={topic} title="ค่าใช้จ่าย" icon={<Coins />} badge="บาท">
        <div className="info-print-costs">
          <div>
            <span>ภายใน</span>
            <strong>{money(m.printCosts.internal)}</strong>
          </div>
          <div>
            <span>ภายนอก</span>
            <strong>{money(m.printCosts.external)}</strong>
          </div>
        </div>
        {expense ? (
          <>
            <div className="info-chart-label">รวมเช่า · ยอดรายงานปี {year}</div>
            <div className="info-expense-totals">
              <div>
                <strong>{n(expense.reportedTotal)}</strong>
              </div>
            </div>
            <div className="info-expense-rows">
              {m.expenseRows.map((r) => (
                <div key={r.label}>
                  <span>
                    {r.label}
                    {r.machines !== null && <small>{r.machines} เครื่อง</small>}
                  </span>
                  <div>
                    <Bar width={r.width} />
                    <b>{money(r.value)}</b>
                  </div>
                </div>
              ))}
            </div>
            <Note>
              {m.expenseSource} · เช่า 12 เดือน
              <br />Δ ยอดคำนวณ − ยอดรายงาน {money(expense.difference)}
            </Note>
            {year === 2569 && (
              <Note>
                HP ยังไม่มีค่าใช้จ่าย · ค่าพิมพ์แต่ละหน้าเอกสารต่างกัน 0.50 บาท
              </Note>
            )}
          </>
        ) : (
          <Note>ไม่มีข้อมูลค่าใช้จ่ายรวมค่าเช่าปี {year}</Note>
        )}
      </Panel>
    );
  }
  if (topic === "budget")
    return (
      <Panel topic={topic} title="งบประมาณ" icon={<Wallet />} badge={year}>
        {budget ? (
          <>
            <div className="info-budget-visual">
              <div
                className="info-donut"
                role="img"
                aria-label={`ใช้งบแล้ว ${budget.spentShare.toFixed(1)}%`}
              >
                <svg viewBox="0 0 200 200" aria-hidden="true">
                  <circle
                    cx="100"
                    cy="100"
                    r="76"
                    fill="none"
                    stroke="var(--primary)"
                    strokeWidth="28"
                  />
                  <circle
                    className="info-ring"
                    cx="100"
                    cy="100"
                    r="76"
                    fill="none"
                    stroke="var(--foreground)"
                    strokeWidth="28"
                    pathLength="100"
                    strokeDasharray={`${budget.spentShare} 100`}
                    transform="rotate(-90 100 100)"
                  />
                </svg>
                <div>
                  <strong>{budget.spentShare.toFixed(0)}%</strong>
                  <span>ใช้แล้ว · {budget.monthsCovered} เดือน</span>
                </div>
              </div>
              <div className="info-budget-values">
                <span>
                  <i className="poster-key" />
                  ใช้ไป<strong>{money(budget.spent)}</strong>
                </span>
                <span>
                  <i className="poster-key color" />
                  เหลือ<strong>{money(budget.remaining)}</strong>
                </span>
              </div>
            </div>
            <div className="info-budget-stats">
              <div>
                <small>งบคำนวณ</small>
                <strong>{money(budget.derivedBudget)}</strong>
              </div>
              <div>
                <small>ต่อเดือน (เอกสาร)</small>
                <strong>≈ {money(budget.reportedMonthlyAllowance)}</strong>
              </div>
            </div>
            <div className="info-epson">
              <Printer />
              <span>EPSON</span>
              <strong>{budget.epsonMachinesCurrent}</strong>
              <small>เครื่อง</small>
            </div>
            <div className="info-rental-pair">
              <div>
                <span>ค่าเช่า · {budget.monthsCovered} เดือน</span>
                <b>{money(budget.epsonCurrentRental)}</b>
              </div>
            </div>
            <Note>
              {budget.sourceLabel} · งบ {budget.monthsCovered} เดือน ≠ เช่า 12
              เดือน
            </Note>
          </>
        ) : (
          <Missing year={year}>ไม่มีข้อมูลงบประมาณในเอกสารของปีนี้</Missing>
        )}
      </Panel>
    );
  return (
    <Panel topic={topic} title="โครงการ / ลดพิมพ์" icon={<Leaf />} badge={year}>
      {budget ? (
        <>
          <div className="info-project-kpi">
            <span>ค่าพิมพ์โครงการ · บาท</span>
            <strong>{money(budget.projectPrintCostCurrent)}</strong>
          </div>
          <div className="info-project-count">
            <Files />
            <span>โครงการ</span>
            <strong>{budget.projectsCurrent}</strong>
          </div>
          <Note>Master Thai Chef / ปิด ATDOC · ตามเอกสาร ณ เวลาจัดทำ</Note>
          <div className="info-action-flow">
            {budget.actions.map((action, i) => (
              <div key={action.title}>
                {i === 0 ? (
                  <Printer />
                ) : i === 1 ? (
                  <Monitor />
                ) : (
                  <ChartNoAxesCombined />
                )}
                <strong title={action.title}>
                  {i === 0 ? "รณรงค์" : i === 1 ? "Paperless" : "รายสัปดาห์"}
                </strong>
                <span>{i === 0 ? "มีภาพติดตั้ง" : "ข้อเสนอ"}</span>
              </div>
            ))}
          </div>
          <Note>Paperless Hero: ก.ย.–ต.ค. (เสนอ) · ผลประหยัด: ยังไม่ระบุ</Note>
        </>
      ) : (
        <Missing year={year}>ไม่มีข้อมูลแผนลดพิมพ์ในเอกสารของปีนี้</Missing>
      )}
    </Panel>
  );
}
