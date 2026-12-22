---
name: "WeWon — Warm Minimalist Design System"
description: "A calm, human, non-clinical warm minimalist design system for WeWon's anonymous peer-to-peer problem-solving workspace."
---

## Overview

WeWon is an anonymous peer-to-peer problem-solving web app built around a **Warm Minimalist + Cozy Workspace** aesthetic. It blends the approachable warmth of Headspace, the soft card grid clarity of Craft, and the crisp structural discipline of shadcn/ui.

The interface avoids sterile, clinical therapy tropes in favor of a quiet, tactile paper-and-ink workspace where people feel safe opening up, collaborating on practical steps, and celebrating small wins together. Generous whitespace, soft rounded cards, geometric abstract avatars, and calm typography keep the focus on human connection and forward momentum.

## Colors

The palette pairs warm paper neutrals with grounded botanical and sunlit accents. Color is never the sole carrier of meaning—mode shifts, status pills, and safety actions always pair color with clear labels and thin-stroke icons.

- **Warm Paper Off-White (`#FAF8F5`)**: The primary canvas background, reducing glare and evoking a calm physical notebook.
- **Pure White (`#FFFFFF`) & Warm Stone Border (`#E8E4DC`)**: Card surfaces sit cleanly above the warm paper canvas, defined by hairline stone borders rather than heavy shadows.
- **Deep Soft Charcoal (`#242926`) & Muted Slate Gray (`#5E6862`)**: High-legibility ink tones for primary reading and quieter metadata.
- **Muted Sage Green (`#4F7A65`) & Soft Tint (`#EEF4F0`)**: Anchors trust, calm focus, and **Healer Mode** (offering grounded support).
- **Warm Sunrise Gold (`#E69F45`) & Soft Tint (`#FDF6EB`)**: Anchors **Ally Mode** and **"We Won" celebration moments**, paired with deep charcoal or warm espresso text for crisp contrast.
- **Muted Terracotta (`#C95D4E`)**: Reserved for subtle danger, boundary setting, and reporting actions without harsh alarmism.

```yaml
colors:
  warm-paper-off-white: "#FAF8F5"
  card-surface: "#FFFFFF"
  warm-stone-border: "#E8E4DC"
  deep-soft-charcoal: "#242926"
  muted-slate-gray: "#5E6862"
  muted-sage-green: "#4F7A65"
  muted-sage-tint: "#EEF4F0"
  warm-sunrise-gold: "#E69F45"
  warm-sunrise-tint: "#FDF6EB"
  muted-terracotta: "#C95D4E"
  muted-terracotta-tint: "#FFEDEA"
  primary: "#4F7A65"
  on-primary: "#FFFFFF"
  primary-container: "#EEF4F0"
  on-primary-container: "#244F3C"
  primary-hover: "#3C6753"
  secondary: "#E69F45"
  on-secondary: "#242926"
  secondary-container: "#FDF6EB"
  on-secondary-container: "#663E00"
  secondary-hover: "#C5832B"
  surface: "#FAF8F5"
  on-surface: "#242926"
  surface-container: "#F2F0ED"
  surface-container-lowest: "#FFFFFF"
  on-surface-variant: "#5E6862"
  outline: "#C8C6C4"
  outline-variant: "#E8E4DC"
  error: "#A03F32"
  on-error: "#FFFFFF"
  error-container: "#FFEDEA"
  on-error-container: "#621109"
```

## Typography

WeWon uses a warm editorial pairing that separates emotional reflection from structured problem-solving:

- **Lora** (Editorial Serif): Used for main headlines, prompts, and "We Won" celebration moments to bring human warmth and literary calm.
- **Plus Jakarta Sans** (Geometric Sans-Serif): Used for body text, peer chat messages, category pill tags, checklists, and UI controls for effortless scanning.
- **Icons**: Clean, thin-stroke Lucide icons (`1.5px` stroke weight) with rounded caps and joins.

Icons: Lucide

```yaml
typography:
  display-lg:
    fontFamily: "Lora"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 46px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Lora"
    fontSize: 30px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Lora"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Lora"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.15px
  headline-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.25px
```

## Layout & Spacing

The workspace uses a **Fluid Grid** on mobile (`< 768px`, 4 columns, `16px` gutters) and a **Centered Max-Width Grid** on tablet (`768px–1023px`, 8 columns) and desktop (`>= 1024px`, 12 columns, max-width `1120px`, `24px` gutters).

Generous whitespace is a core part of the calm experience: cards breathe with `24px` internal padding and `24px–32px` gaps between major workspace blocks, while keeping micro-spacing inside pills and checklists tight on a `4px` / `8px` base rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

WeWon uses **Low-Contrast Outlines & Tonal Layering** with **zero heavy drop shadows**. Depth comes from placing Pure White (`#FFFFFF`) cards on top of the Warm Paper Off-White (`#FAF8F5`) background, separated by a crisp `1px` Warm Stone Border (`#E8E4DC`).

Interactive hover states subtly shift surface tint (`#EEF4F0` for Healer/Sage, `#FDF6EB` for Ally/Sunrise) or deepen the hairline border rather than lifting elements with dark shadows.

## Shapes

Every interactive and containment surface feels soft and approachable:

- **Cards & Workspace Panels**: Generous `rounded-2xl` (`16px`) corners.
- **Buttons, Pill Tags & Mode Badges**: Full `rounded-full` (`9999px`) capsule silhouettes.
- **Inputs & Checklist Rows**: Soft `rounded-lg` (`12px`) corners for structured clarity inside cards.
- **Avatars**: Circular (`rounded-full`) geometric abstract SVG/vector compositions—never real human photographs—protecting anonymity while preserving warmth.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 8px
  lg: 12px
  xl: 16px
  2xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is unhurried, gentle, and reassuring. State transitions on buttons and pills respond smoothly within `150ms`, while cards, drawers, and "We Won" celebration banners enter with a soft deceleration curve. Nothing bounces aggressively, loops continuously, or distracts from reading and writing. Honor `prefers-reduced-motion` by reducing transitions to simple opacity fades.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice**: Warm, grounded, and peer-to-peer—like a thoughtful friend at a quiet table. Never clinical ("diagnosis", "patient", "symptoms") and never overly bubbly ("supercharged!", "crush it!").
- **Capitalisation**: Sentence case across all headings, buttons, pills, and checklist items.
- **Terminology**: Use **Healer** (supportive peer), **Ally** (collaborative partner), **Session** or **Thread** (conversation), and **Win** (resolved step or milestone).
- **Action labels**: Clear, encouraging verb phrases (`Share a step`, `Switch to Healer Mode`, `Mark as won`, `Report concern`).
- **Empty & error states**: Reassuring and actionable—never blame the user, and always offer a gentle next step.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Avatar** → `@components/avatar.html` — `avatar-image`, `avatar-editable`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
