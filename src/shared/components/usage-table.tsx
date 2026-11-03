import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
} from "@/shared/components/ui/table";
import { formatNullable } from "../utils/format";
import type { UsageChartRow } from "./usage-chart";
export function UsageTable({
  data,
  label,
}: {
  data: UsageChartRow[];
  label: string;
}) {
  return (
    <details className="mt-4 border-t border-border pt-3 text-xs">
      <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">
        ดูตารางข้อมูล · {label}
      </summary>
      <div className="mt-3 overflow-x-auto">
        <Table>
          <TableCaption className="sr-only">{label} หน่วยเป็นแผ่น</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">รายการ</TableHead>
              <TableHead scope="col">สี</TableHead>
              <TableHead scope="col">ขาวดำ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => (
              <TableRow key={row.name}>
                <TableHead scope="row">{row.name}</TableHead>
                <TableCell>{formatNullable(row.colorPages)}</TableCell>
                <TableCell>{formatNullable(row.bwPages)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </details>
  );
}
