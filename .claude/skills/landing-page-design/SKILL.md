---
name: landing-page-design
description: Design and styling rules for the GrabFlow video downloader landing page. Use when designing or styling the GrabFlow landing page - writing or changing its HTML structure, CSS, colours, fonts, spacing, layout or animations, or turning the Figma design into code.
---

# GrabFlow landing page design rules

When you use this skill, say so to the user: "Using the landing-page-design skill."

## 1. Figma design → CSS

The Figma design (read with the Figma MCP, summarised in `design-spec.md`) is the source of truth. These rules fill gaps only.

1. **Colours** → copy every colour from the Figma variables (`get_variable_defs`) into CSS custom properties in `:root` in `src/css/styles.css`. Keep the Figma names in kebab-case (e.g. `Brand/Primary` → `--brand-primary`). Never hard-code a hex value inside a component rule; always use a variable.
2. **Fonts** → use the Figma font family, weights, sizes and line heights. Put sizes in variables (`--fs-h1`, `--fs-body`...) and use `clamp()` so desktop sizes scale down on phones.
3. **Spacing & sizes** → copy padding, gaps, border radius and max widths from the Figma frame. Round to a 4px scale (4, 8, 12, 16, 24, 32, 48, 64, 96). Store them as `--space-*` and `--radius-*` variables.
4. **Sections** → keep the same section order and content structure as the Figma frame.
5. **Compare** → keep the Figma screenshot (`screenshots/figma-design.png`). After building, screenshot the page at 1280px and compare it side by side: layout, colours, font sizes, spacing. Fix any big differences.

## 2. Default palette (when Figma doesn't say otherwise)

```css
:root {
  --bg: #0b0d1a;
  --surface: #151831;
  --primary-start: #7b5cff;
  --primary-end: #ff4fd8;
  --gradient-primary: linear-gradient(135deg, var(--primary-start), var(--primary-end));
  --accent: #00d4ff;
  --text: #eef0ff;
  --text-muted: #9aa0c3;

  /* Platform colours: SMALL accents only (chips, icon tint, thin borders) */
  --yt: #ff3b3b;
  --ig-gradient: linear-gradient(45deg, #feda75, #fa7e1e, #d62976, #962fbf, #4f5bd5);
  --tt-cyan: #25f4ee;
  --tt-pink: #fe2c55;
}
```

Never use platform colours for large backgrounds. Do not copy official platform logos; draw simple original shapes and write the name next to them.

## 3. Font

Use the Figma font. Otherwise use **Poppins** from Google Fonts (weights 400, 500, 600, 700) with `display=swap`, and the fallback `system-ui, -apple-system, "Segoe UI", sans-serif`.

## 4. Animation rules (smooth and decent, not flashy)

- Duration **200–800ms**. Hover effects take 200–300ms; reveals take 500–800ms. Slow background loops (floating shapes, gradient shift) can be longer, but they must be subtle.
- Easing: **ease-out**, e.g. `cubic-bezier(0.22, 1, 0.36, 1)`.
- Animate **only `transform` and `opacity`**. Never animate width, height, top, left, margin or box-shadow directly. To animate a glow, fade in a pseudo-element's opacity.
- Small movements: reveals slide 16–24px, hovers lift 2–4px, tilt up to 8°.
- Stagger card reveals by 80–120ms.
- Use IntersectionObserver for scroll reveals and reveal each element once.
- **Turn animations off for `prefers-reduced-motion: reduce`**:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
  .reveal { opacity: 1 !important; transform: none !important; }
}
```

The JavaScript must also check `matchMedia('(prefers-reduced-motion: reduce)')` and skip tilt, count-up and other JS animations, showing the final state instead.

## 5. Layout rules

- **Mobile-first**: base styles target phones; add `min-width` media queries at 768px and 1024px.
- Content max width **1200px**, centred. Side padding **16px** on phones (24px or more on bigger screens).
- **No horizontal scroll** at any width down to 320px. Put `overflow-x: clip` on decorative wrappers and never give an element a fixed width wider than its container.
- Every button and tappable link is **at least 44px tall** (and 44px wide for icon buttons).
- **Visible focus outlines**: `:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }`. Never remove an outline without replacing it.
- **Contrast**: body text at least 4.5:1 against its background, large text at least 3:1. Muted text `#9aa0c3` on `#0b0d1a` passes; don't put muted text on bright gradients.
- Semantic HTML: `header`, `nav`, `main`, `section` (each with a heading), `footer`. Exactly one `h1`.
- Icon-only buttons need an `aria-label`. Decorative SVGs get `aria-hidden="true"`; meaningful images get an `alt`.

## 6. Checklist (the page must pass all of these before it's finished)

- [ ] Colours, fonts and spacing come from Figma / CSS variables, with no stray hex values in component rules
- [ ] Page roughly matches the Figma screenshot at 1280px
- [ ] Looks right at 375px, 768px and 1280px
- [ ] No horizontal scroll at 375px (`document.documentElement.scrollWidth <= innerWidth`)
- [ ] All buttons are at least 44px tall; icon buttons have an `aria-label`
- [ ] Tab key reaches every link, button and input in a logical order with a visible focus outline
- [ ] Hamburger menu opens and closes, and `aria-expanded` updates
- [ ] Animations use only transform and opacity, run 200–800ms with ease-out, and are off with reduced motion
- [ ] Exactly one `h1`, every section has a heading, every image has alt text
- [ ] No console errors or 404s
- [ ] No "Lorem ipsum"; demo note "Demo: downloading is not connected yet." is visible on the result card
- [ ] No official platform logos; footer has the "not affiliated" line
