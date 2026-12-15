# GrabFlow design spec

## Source
- Figma: https://www.figma.com/design/qG4KZpJOWTGNKkktG2gWgF/Untitled?node-id=0-1
- Read on 2026-12-10: the file has one page ("Page 1") with **no frames or layers**.
- So the page is built from the landing-page-design skill defaults. When a Figma frame exists, re-read it and update `src/css/styles.css` `:root` to match.

## Tokens used (skill defaults)
| Token | Value |
|---|---|
| `--bg` | #0b0d1a |
| `--surface` | #151831 |
| `--primary-start` → `--primary-end` | #7b5cff → #ff4fd8 (135° gradient) |
| `--accent` | #00d4ff |
| `--text` / `--text-muted` | #eef0ff / #9aa0c3 |
| Font | Poppins 400/500/600/700, fallback system-ui |
| Container | 1200px, gutters 16px (phone) / 24px (768px+) |

## Sections (in order)
1. Header: logo, nav (hamburger below 768px), "Start downloading" button
2. Hero: h1, link box + "Get video", platform chips, result card (demo note)
3. Platforms: YouTube, Instagram, TikTok cards
4. How it works: 3 steps
5. Features: 6 cards
6. Stats: 4 count-up numbers
7. FAQ: 5 questions
8. CTA banner
9. Footer: "not affiliated" line
