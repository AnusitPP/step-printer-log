"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { CalendarDays, LoaderCircle } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
export function FiscalYearSelect({ fiscalYear }: { fiscalYear: number }) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  return (
    <div className="fiscal-year-select" aria-busy={pending}>
      <Select
        value={String(fiscalYear)}
        disabled={pending}
        onValueChange={(value) => {
          const next = new URLSearchParams(params);
          next.set("year", value);
          startTransition(() =>
            router.replace(`/dashboard?${next.toString()}`, { scroll: false }),
          );
        }}
      >
        <SelectTrigger aria-label="ปีงบประมาณ" size="sm">
          <span aria-hidden="true">{pending ? <LoaderCircle className="animate-spin" /> : <CalendarDays />}</span>
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" align="end" sideOffset={6}>
          <SelectGroup>
            <SelectItem value="2569">2569</SelectItem>
            <SelectItem value="2568">2568</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}
