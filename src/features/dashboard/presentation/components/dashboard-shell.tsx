import { Printer } from "lucide-react";
import type { ReactNode } from "react";
import { DashboardNavigation } from "./dashboard-navigation";
export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <div className="dashboard-shell">
      <a href="#main" className="skip-link">
        ข้ามไปเนื้อหา
      </a>
      <aside className="sidebar">
        <a
          href="/dashboard"
          className="workspace-profile"
          aria-label="IQI Print หน้าแรก"
        >
          <span className="workspace-mark">
            <Printer size={25} strokeWidth={1.6} />
          </span>
          <span className="workspace-name">IQI Print</span>
          <span className="workspace-subtitle">Organization workspace</span>
        </a>
        <DashboardNavigation />
        {/* <p className="sidebar-footnote">
          ICT Committee
          <br />
          <span>Print analytics · PDF / Excel</span>
        </p> */}
      </aside>
      <div className="main-area">
        <main id="main" className="dashboard-main">
          {children}
        </main>
      </div>
    </div>
  );
}
