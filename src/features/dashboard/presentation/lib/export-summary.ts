export const SUMMARY_WIDTH = 2400;
export const SUMMARY_HEIGHT = 1350;

export async function exportSummary(
  element: HTMLElement,
  kind: "png" | "pdf",
  filename: string,
): Promise<void> {
  await document.fonts.ready;
  const { toPng } = await import("html-to-image");
  const image = await toPng(element, {
    width: SUMMARY_WIDTH,
    height: SUMMARY_HEIGHT,
    pixelRatio: 2,
    backgroundColor: "#ffffff",
    preferredFontFormat: "woff2",
    style: { transform: "none" },
  });
  if (kind === "pdf") {
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({
      orientation: "landscape",
      unit: "pt",
      format: [1200, 675],
      compress: true,
    });
    pdf.addImage(image, "PNG", 0, 0, 1200, 675, undefined, "FAST");
    pdf.save(`${filename}.pdf`);
  } else {
    const link = document.createElement("a");
    link.href = image;
    link.download = `${filename}.png`;
    link.click();
  }
}
