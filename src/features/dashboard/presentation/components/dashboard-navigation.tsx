"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/shared/lib/utils";
const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/printer/import", label: "อัปโหลด Excel" },
];
export function DashboardNavigation() {
  const pathname = usePathname();
  const [active, setActive] = useState("#overview");
  useEffect(() => {
    const sync = () => setActive(window.location.hash || "#overview");
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return (
    <nav aria-label="ส่วนต่าง ๆ ของแดชบอร์ด">
      {links.map((link) => (
        <a
          key={link.href}
          href={link.href}
          className={cn(
            "nav-link",
            (active === link.href ||
              (active === "#overview" && pathname === link.href)) &&
              "active",
          )}
          aria-current={
            active === link.href ||
            (active === "#overview" && pathname === link.href)
              ? "location"
              : undefined
          }
        >
          {link.label}
        </a>
      ))}
    </nav>
  );
}
