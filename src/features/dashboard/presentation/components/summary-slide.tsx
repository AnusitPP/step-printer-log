"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCheck,
  Download,
  FileDown,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { summaryTopics, type SummaryTopic } from "../types/summary-topic";
import type { YearSummaryViewModel } from "../types/summary-view-model";
import { SummaryPanel } from "./summary-panels";
import { Button } from "@/shared/components/ui/button";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/shared/components/ui/toggle-group";

import {
  exportSummary,
  SUMMARY_WIDTH as WIDTH,
  SUMMARY_HEIGHT as HEIGHT,
} from "../lib/export-summary";
const allTopics = summaryTopics.map((t) => t.id);
export function SummarySlide({ model }: { model: YearSummaryViewModel }) {
  const year = model.summary.fiscalYear;
  const optionsId = `summary-options-${year}`;
  const viewport = useRef<HTMLDivElement>(null);
  const slide = useRef<HTMLElement>(null);
  const exportLock = useRef(false);
  const [scale, setScale] = useState(1);
  const [replay, setReplay] = useState(0);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState<"png" | "pdf" | null>(null);
  const [error, setError] = useState("");
  const [choosing, setChoosing] = useState(true);
  const [draft, setDraft] = useState<SummaryTopic[]>(allTopics);
  const [selected, setSelected] = useState<SummaryTopic[]>(allTopics);
  const dirty = allTopics.some(
    (t) => draft.includes(t) !== selected.includes(t),
  );
  const count = selected.length;
  const columns = count <= 2 ? count : count <= 4 ? 2 : count <= 6 ? 3 : 4;
  const rows = Math.ceil(count / columns);
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setScale(
        document.fullscreenElement === element
          ? Math.min(
              entry.contentRect.width / WIDTH,
              entry.contentRect.height / HEIGHT,
            )
          : entry.contentRect.width / WIDTH,
      ),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  async function download(kind: "png" | "pdf") {
    if (!slide.current || exportLock.current) return;
    exportLock.current = true;
    setBusy(kind);
    setError("");
    const element = slide.current;
    element.dataset.exporting = "true";
    try {
      await exportSummary(
        element,
        kind,
        `IQI-printer-summary-${year}-${selected.join("-")}`,
      );
    } catch {
      setError("ดาวน์โหลดไม่สำเร็จ กรุณาลองอีกครั้ง");
    } finally {
      delete element.dataset.exporting;
      exportLock.current = false;
      setBusy(null);
    }
  }
  return (
    <section
      className="summary-year"
      aria-label={`สรุปปีงบประมาณ ${year}`}
      data-year={year}
    >
      <div className="summary-toolbar">
        <h2 className="summary-year-title">ปีงบประมาณ {year}</h2>
        <div className="summary-controls">
          <Button
            variant="outline"
            size="sm"
            disabled={!!busy}
            aria-expanded={choosing}
            aria-controls={optionsId}
            onClick={() => setChoosing(!choosing)}
          >
            <SlidersHorizontal size={15} />
            เลือกข้อมูล ({count}/{allTopics.length})
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={!!busy}
            title="เล่นใหม่"
            aria-label="เล่นใหม่"
            onClick={() => {
              setReplay(replay + 1);
              setPaused(false);
            }}
          >
            <RotateCcw size={16} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={!!busy}
            title={paused ? "เล่นต่อ" : "หยุดการเคลื่อนไหว"}
            aria-label={paused ? "เล่นต่อ" : "หยุดการเคลื่อนไหว"}
            aria-pressed={paused}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title="เต็มจอ"
            aria-label="เต็มจอ"
            onClick={() =>
              viewport.current
                ?.requestFullscreen()
                .catch(() => setError("เบราว์เซอร์ไม่รองรับการแสดงเต็มจอ"))
            }
          >
            <Maximize size={16} />
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!!busy || dirty}
            onClick={() => download("png")}
          >
            <Download size={15} />
            {busy === "png" ? "กำลังสร้าง…" : "PNG"}
          </Button>
          <Button
            size="sm"
            disabled={!!busy || dirty}
            onClick={() => download("pdf")}
          >
            <FileDown size={15} />
            {busy === "pdf" ? "กำลังสร้าง…" : "PDF"}
          </Button>
        </div>
      </div>
      <div id={optionsId} className="summary-options" hidden={!choosing}>
        <div className="summary-options-heading">
          <span>เลือกหัวข้อ · ปีงบประมาณ {year}</span>
          <Button
            variant="ghost"
            size="sm"
            disabled={!!busy}
            onClick={() => setDraft(allTopics)}
          >
            <CheckCheck size={15} />
            เลือกทั้งหมด
          </Button>
        </div>
        <ToggleGroup
          type="multiple"
          variant="outline"
          size="sm"
          spacing={2}
          value={draft}
          disabled={!!busy}
          onValueChange={(values) => setDraft(values as SummaryTopic[])}
          aria-label={`หัวข้อสรุปปี ${year}`}
          className="flex-wrap"
        >
          {summaryTopics.map((t) => (
            <ToggleGroupItem key={t.id} value={t.id}>
              {t.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="summary-options-footer">
          <span role="status">
            {draft.length
              ? `${draft.length} หัวข้อ · ${dirty ? "รอสร้างสรุป" : "1 หน้า"}`
              : "เลือกอย่างน้อย 1 หัวข้อ"}
          </span>
          <Button
            size="sm"
            disabled={!draft.length || !!busy}
            onClick={() => {
              setSelected(allTopics.filter((t) => draft.includes(t)));
              setChoosing(false);
              setReplay(replay + 1);
              setPaused(false);
            }}
          >
            สร้างสรุป 1 หน้า
          </Button>
        </div>
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div ref={viewport} className="summary-viewport">
        <div
          className="summary-frame"
          style={{ width: WIDTH * scale, height: HEIGHT * scale }}
        >
          <article
            key={replay}
            ref={slide}
            className="presentation-slide"
            data-paused={paused}
            data-count={count}
            style={{ transform: `scale(${scale})` }}
            aria-label={`สรุปเครื่องพิมพ์ปีงบประมาณ ${year}`}
          >
            <header className="poster-heading">
              <div>
                <p>ICT COMMITTEE · PRINTER SUMMARY</p>
                <h2>
                  {count === allTopics.length
                    ? "ภาพรวมเครื่องพิมพ์"
                    : count === 1
                      ? summaryTopics.find((t) => selected.includes(t.id))
                          ?.label
                      : `เครื่องพิมพ์ · ${count} หัวข้อ`}
                </h2>
              </div>
              <div className="poster-years">
                <span>{year}</span>
              </div>
            </header>
            <div
              className="poster-grid"
              style={{
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
              }}
            >
              {selected.map((topic) => (
                <SummaryPanel key={topic} topic={topic} model={model} />
              ))}
            </div>
            <footer className="poster-footer">
              <span>
                <i className="poster-key color" />
                สี <i className="poster-key" />
                ขาวดำ (ปริมาณพิมพ์) · — ไม่ระบุ ≠ 0 · Δ ส่วนต่างจากยอดรายงาน · ณ{" "}
                {model.asOf}
              </span>
              <span>
                {model.sourceLabel}
                {model.budget ? " · เพิ่มเติม หน้า 8–9" : ""} · คงยอดตามเอกสาร
              </span>
            </footer>
          </article>
        </div>
      </div>
    </section>
  );
}
