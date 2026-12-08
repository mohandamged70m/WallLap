---
name: ui-design-system
description: Use when making visual design decisions about colors, typography, spacing, layout tokens, or motion.
---

# UI design system guide

- Use a dark-first visual system and CSS variables or the existing Tailwind theme for shared tokens.
- Define colors, a 4/8 px spacing scale, a type scale, and radii as reusable tokens rather than one-off values.
- Use tabular numerals for lap times and gaps.
- Keep driver A/B colors consistent across lap summaries, charts, map, and legends. Use team colors only where the data calls for them.
- Avoid rainbow palettes. Neutral mini-sectors need a distinct, understandable treatment.
- Meet at least 4.5:1 contrast for text and 3:1 for graphical elements.
- Keep motion under 200 ms and honor `prefers-reduced-motion`.
- Never use official Formula 1 logos or assets. Make the unofficial, unaffiliated status clear.
- Check colors in context and do not rely on color alone to communicate a result.
