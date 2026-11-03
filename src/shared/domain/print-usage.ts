export function totalPages(usage: {
  colorPages: number;
  bwPages: number;
}): number {
  return usage.colorPages + usage.bwPages;
}
