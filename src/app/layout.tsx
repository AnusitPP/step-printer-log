import type { Metadata } from "next";
import "./globals.css";
import { Poppins, Noto_Sans_Thai } from "next/font/google";
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});
const thai = Noto_Sans_Thai({
  subsets: ["thai"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-thai",
  display: "swap",
});
export const metadata: Metadata = {
  title: "IQI Print | Printer Dashboard",
  description:
    "แดชบอร์ดการใช้งานเครื่องพิมพ์และค่าใช้จ่ายขององค์กร จากรายงาน ICT Committee",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th" className={`${poppins.variable} ${thai.variable}`}>
      <body>{children}</body>
    </html>
  );
}
