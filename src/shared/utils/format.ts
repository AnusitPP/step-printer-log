const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});
const percentFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
});
export const formatNumber = (value: number) => numberFormatter.format(value);
export const formatMoney = (value: number) => `฿${formatNumber(value)}`;
export const formatPercent = (value: number) =>
  `${value > 0 ? "+" : ""}${percentFormatter.format(value)}%`;
export const formatNullable = (value: number | null) =>
  value === null ? "ไม่มีตัวเลขกำกับ" : formatNumber(value);
