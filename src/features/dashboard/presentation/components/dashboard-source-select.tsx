"use client";
import { useRouter } from "next/navigation";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
} from "@/shared/components/ui/select";
export function DashboardSourceSelect({
  source,
}: {
  source: "monthly" | "pdf";
}) {
  const router = useRouter();
  return (
    <Select
      value={source}
      onValueChange={(value) =>
        router.push(
          value === "pdf" ? "/dashboard?source=pdf&year=2569" : "/dashboard",
        )
      }
    >
      <SelectTrigger aria-label="ชุดข้อมูล" className="w-full sm:w-56">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectItem value="monthly">ข้อมูลปัจจุบัน (Excel)</SelectItem>
          <SelectItem value="pdf">ข้อมูลย้อนหลัง (PDF)</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
