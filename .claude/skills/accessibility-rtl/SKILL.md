---
name: accessibility-rtl
description: Use when implementing accessibility, Arabic content, bidirectional text, or right-to-left layouts.
---

# Accessibility and RTL guide

- Prefer semantic HTML, keyboard-operable controls, visible focus, and descriptive labels.
- Give charts accessible names and descriptions; do not make chart meaning available only through hover.
- Never rely on color alone. State the mini-sector winner and time gap in words and numbers.
- Apply `lang="ar"` and `dir="rtl"` only to Arabic content blocks. Keep charts and their axes LTR.
- Check Arabic mixed with Latin driver codes, units, times, and punctuation for correct visual ordering.
- Use intentional digit and punctuation formatting; do not silently change the underlying measured values.
- Ensure tap targets are at least 44 px and respect reduced-motion preferences.
- Verify contrast: at least 4.5:1 for text and 3:1 for graphical information.
