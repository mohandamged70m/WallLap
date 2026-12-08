---
name: frontend-dataviz
description: Use when building telemetry charts, the delta chart, SVG track map, or synchronized chart-map interactions.
---

# Frontend data visualization guide

- Load and validate project-owned JSON in server components. The website must not call TracingInsights at runtime.
- Keep components server-rendered by default. Use client components only for browser interaction such as scrubbing and shared hover.
- Maintain one shared hover distance/index so telemetry charts, delta chart, and map marker stay synchronized.
- Keep charts in LTR even when surrounding text is Arabic RTL.
- Build the SVG `viewBox` from the observed X/Y bounds, handle degenerate bounds, and flip the Y axis for conventional map orientation.
- Color mini-sectors by the faster driver, with neutral ties. Include winner and gap in text; color alone is not an explanation.
- Memoize expensive derived chart or track geometry. Do not recompute heavy transforms during render.
- Keep visualizations responsive and usable on touch screens; support scrubbing as well as pointer hover.
- Label units and axes, expose accessible names/descriptions, and provide keyboard-accessible interaction.
