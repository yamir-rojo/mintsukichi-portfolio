---
name: "MINTSUKICHI â€” Nocturnal Dithered Void"
description: "Strictly monochromatic pure AMOLED black and stark white experimental portfolio design system with 1-bit Bayer dithering and asymmetric negative space."
---

## Overview

**MINTSUKICHI** is an experimental, minimalist, and melancholic personal portfolio design system for software engineering student and developer Yamir MatÃ­as Rojo Galleguillos. Set in a pure `#000000` AMOLED void over a nocturnal stormy dithered ocean horizon, the interface rejects conventional web chrome in favor of dramatic typographic scale contrast, vast negative space, and 1-bit Bayer dithered gothic emblems.

**Mandatory Constraints (Do's and Don'ts):**
- **Strictly NO cards, NO boxes, NO visible containers, NO decorative borders, NO glassmorphism, NO backdrop blurs, and NO generic template grids or navbars.**
- Every element floats organically in the `#000000` void and nocturnal dithered ocean.
- Strict monochromatic palette: pure `#000000` ground and stark `#FFFFFF` foreground.

## Colors

The palette is strictly monochromatic: pure AMOLED black (`surface`) paired with stark white (`on-surface` and `primary`) for maximum editorial contrast. No chromatic accents or soft gray surfaces are permitted.

```yaml
colors:
  primary: "#FFFFFF"
  on-primary: "#000000"
  surface: "#000000"
  on-surface: "#FFFFFF"
  surface-dim: "#050505"
  on-surface-dim: "#D4D4D4"
  muted: "#A3A3A3"
```

## Typography

A high-contrast pairing of **Cormorant** (Old Style Garalde serif for monumental display wordmarks and poetic chapter headings), **Source Code Pro** (monospace for crisp technical CV fragments, dates, and chapter navigation labels), and **Varela Round** (clean humanist body fallback).

```yaml
typography:
  display-hero:
    fontFamily: "Cormorant"
    fontSize: 120px
    fontWeight: 600
    lineHeight: 1.0
    letterSpacing: -2px
  display-hero-mobile:
    fontFamily: "Cormorant"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: -0.5px
  display-lg:
    fontFamily: "Cormorant"
    fontSize: 64px
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: -1px
  display-lg-mobile:
    fontFamily: "Cormorant"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Cormorant"
    fontSize: 36px
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: 0px
  headline-lg-mobile:
    fontFamily: "Cormorant"
    fontSize: 24px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Source Code Pro"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 1.5px
  body-lg:
    fontFamily: "Varela Round"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: 0px
  body-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: 0.5px
  label-lg:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 2px
  label-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: 1.5px
```

## Layout & Spacing

Asymmetric free-form composition floating in an expansive `#000000` void. Desktop (`1440px`) spreads fragments across asymmetric horizontal offsets with generous vertical breathing room (`section: 96px`), while mobile (`390px`) stacks fragments in a staggered editorial rhythm with safe outer margins.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  page-margin: 48px
  void-gap: 64px
  section: 96px
```

## Elevation & Depth

Zero elevation chrome: no shadows, no cards, no frosted glass, and no enclosing boxes. Visual hierarchy relies exclusively on dramatic typographic scale contrast, asymmetric placement in negative space, and 1-bit Bayer dithered imagery blending seamlessly into `#000000`.

## Shapes

All elements remain unframed and borderless (`0px` radius). Interactive gothic emblem buttons float without rectangular bounding boxes.

```yaml
rounded:
  none: 0px
  DEFAULT: 0px
  sm: 0px
  md: 0px
  lg: 0px
  full: 9999px
```

## Motion & Micro-interaction

Subtle, sharp monochrome transitions. Hovering an emblem button shifts opacity and scale slightly without layout shifts or blurs.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  chapter-reveal:
    duration: 300ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Ultra-minimal, factual Spanish CV fragments presented in uppercase monospace and expressive serif display. Zero invented filler, zero marketing copy, and zero explanatory prose.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** â†’ `@components/button.html` â€” `button-primary`, `button-icon`, `button-with-icon`
- **Typography** â†’ `@components/typography.html` â€” `typography-display`, `typography-body`, `typography-label`
