# Figma visual update — 24 October 2026

Reference: Dashboard Community file `1gM49lSXiKsw1rXLSlioDT`, frame `0:2` (1440 × 900). Read through Figma design context with its rendered screenshot.

Applied the reference's black sidebar, large Poppins navigation, rounded white content canvas, 710px center / 350px right-column proportions at 1440px, blue bars, circular colored summary icons, pale right rail, green expense progress bars and original wallet/plant artwork. Thai text uses Noto Sans Thai; Latin uses Poppins, both self-hosted by Next font. The organization printer mark and fiscal-year control replace the sample profile and collaborator controls; the PDF data and all existing features remain available in the longer feed.

Six original artwork SVGs are stored in `public/figma/`; their native root dimensions are preserved. No temporary Figma asset URLs are used at runtime. The plot is rendered from actual PDF data rather than the sample's decorative bar graphic.

Verification: lint, typecheck, 3 calculation/source tests and production build passed. Chrome smoke covered both fiscal years, team and print-type filters, year persistence, fallback and redirect, with no page errors. Inspected desktop 1440×900 and mobile 390px screenshots. Checked overflow at 1440/1280/1024/768/390px. All six artwork images loaded and their rendered dimensions matched their native SVG dimensions.
