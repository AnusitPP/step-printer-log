export const summaryTopics = [
  { id: "overview", label: "ภาพรวม" },
  { id: "monthly", label: "รายเดือน" },
  { id: "printers", label: "เครื่องพิมพ์" },
  { id: "categories", label: "พนักงาน / โครงการ" },
  { id: "teams", label: "รายทีม" },
  { id: "expenses", label: "ค่าใช้จ่าย" },
  { id: "budget", label: "งบประมาณ" },
  { id: "actions", label: "โครงการ / แผนลดพิมพ์" },
] as const;
export type SummaryTopic = (typeof summaryTopics)[number]["id"];
