# DESIGN.md — SAFENEST Visual Language & Craft Standards

> Sanctuary design system and Impeccable anti-pattern guardrails for SAFENEST.

## 1. Aesthetic Direction: Warm Editorial Sanctuary
SAFENEST should feel like a quiet, trustworthy, sunlit sanctuary — warm parchment surfaces, grounded espresso ink, dignified editorial typography, and generous breathing room. It must project **human warmth, steadiness, and institutional credibility** without looking like a generic SaaS template or a sterile government portal.

## 2. Color Palette (Preserved Core Tokens)
| Token | Hex | Role |
|---|---|---|
| `--color-cream` | `#FAF6F0` | Primary canvas / warm parchment background |
| `--color-paper` | `#FFFDF9` | Elevated editorial surface / hero light panel |
| `--color-sand` | `#F1EAE0` | Secondary warm surface, subtle chips, callout panels |
| `--color-sand-deep` | `#E5DACB` | Hairline borders, active nav pills, structural dividers |
| `--color-espresso` | `#3E2D23` | Primary ink, high-contrast authority panels, primary buttons |
| `--color-cocoa` | `#544135` | Body copy, secondary headings, hover fill for espresso |
| `--color-muted` | `#786355` | Captions, metadata, timestamps (meets AA contrast on `#FAF6F0` / `#FFFFFF`) |
| `--color-earth` | `#8B5E3C` | Eyebrow labels, interactive accents, focus rings |
| `--color-earth-dark` | `#6F482B` | Helpline secondary badges, pressed accent states |
| `--color-terracotta-soft` | `#E6B89C` | Warm highlight on dark espresso surfaces (icons, rules) |
| `--color-sage` | `#546B4D` | Privacy/verification reassurance, safe indicators |
| `--color-urgent` | `#9E3E33` | Immediate danger CTAs (`Call 112`, `Quick Exit`, urgent badges) — reserved strictly for safety/urgency |

## 3. Typography System (Zero `Inter` / Overused Font Guardrail)
- **Display & Section Headings (`--font-display`):** `Newsreader`, Georgia, serif — optical sizing, calm editorial poise, tight tracking (`-0.02em`), dignified authority.
- **Body, UI & Bilingual Devanagari (`--font-sans`):** `Plus Jakarta Sans`, `Noto Sans Devanagari`, system-ui, sans-serif — warm humanist geometry for Latin paired with crisp Devanagari legibility for Hindi (`hi`).
- **Numeric Precision:** Apply `font-variant-numeric: tabular-nums` to helpline numbers (`112`, `181`, `1098`), case reference IDs (`SN-2026-1001`), PINs, and timestamps.
- **Reading Measure:** Constrain long-form prose to `60–68ch` (`max-w-2xl` / `max-w-3xl`) with relaxed line-height (`1.6–1.7`).

## 4. Elevation, Borders & Motion
- **Borders over heavy drop shadows:** Use 1px warm borders (`#E5DACB`) paired with ultra-subtle warm-tinted shadows (`rgba(62, 45, 35, 0.06)`).
- **Focus States:** Every interactive control (links, buttons, inputs, selects) must have a clear, high-contrast `focus-visible` ring (`2px solid #8B5E3C` with `2px` offset).
- **Calm Motion:** Subtle, grounded transitions (`150–200ms ease-out`) for hover states and dropdowns. Never use bouncy, pulsing, or distracting animations.

## 5. Impeccable Anti-Patterns to Avoid
- No `Inter`, `Roboto`, or generic system-only stacks without deliberate pairing.
- No neon gradients, glassmorphic purple/blue AI aesthetics, or dark-mode cyber themes.
- No nested cards-inside-cards clutter; use warm tonal shifts (`#FAF6F0` → `#F1EAE0` → `#FFFFFF`) and clean hairline dividers instead.
- No unlabelled icon-only controls or ambiguous emergency buttons.
