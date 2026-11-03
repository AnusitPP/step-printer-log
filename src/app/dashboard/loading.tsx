import { Skeleton } from "@/shared/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="กำลังโหลดข้อมูล" className="workspace-feed">
      <Skeleton className="mb-8 h-20 w-2/3" />
      <div className="flex flex-col gap-4">
        {[1, 2, 3, 4].map((item) => (
          <Skeleton key={item} className="h-16" />
        ))}
      </div>
      <Skeleton className="mt-7 h-72" />
      <span className="sr-only">กำลังโหลดข้อมูล</span>
    </div>
  );
}
