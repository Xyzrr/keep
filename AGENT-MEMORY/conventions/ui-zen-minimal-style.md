---
title: "Zen minimalist UI style"
tags: [conventions, ui, design]
keywords: [zen, minimalist, typography, neutral-palette, spacing]
created: 2026-03-02
updated: 2026-03-02
source: "src/styles/styles.css"
---

# Summary

Keep's UI style is intentionally zen and minimalist: soft neutral tones, spacious layout, restrained accents, and quiet typography hierarchy.

# Details

- Styling lives in `/Users/johnqian/Development/keep/src/styles/styles.css`.
- Visual direction:
- warm neutral background and surfaces
- low-contrast borders and subtle ambient gradient
- rounded but restrained geometry
- serif headings + clean sans body text
- Interaction model:
- sticky top bar with understated active-nav pills
- simple form controls and pill button style
- lightweight status chips and minimal loading indicator
- Utility classes used by templates:
- `.stack`, `.section-head`, `.list-clean`, `.topnav`, `.is-active`

# Implications / How to use

- New pages should reuse existing utility classes before creating new variants.
- Avoid dense cards, bright color blocks, or heavy shadows that break the zen tone.

# References

- `/Users/johnqian/Development/keep/src/styles/styles.css`
- `/Users/johnqian/Development/keep/src/views/layout.ts`
- `/Users/johnqian/Development/keep/src/views/crm.ts`
- `/Users/johnqian/Development/keep/src/views/artifacts.ts`
