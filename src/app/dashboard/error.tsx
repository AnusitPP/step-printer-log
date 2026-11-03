"use client";
import { EmptyState } from "@/shared/components/dashboard-parts";
import { Button } from "@/shared/components/ui/button";
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div role="alert">
      <EmptyState
        title="ไม่สามารถโหลดข้อมูลได้"
        description="โปรดลองโหลดข้อมูลอีกครั้ง"
      />
      <Button onClick={reset} className="mt-4">
        ลองอีกครั้ง
      </Button>
    </div>
  );
}
