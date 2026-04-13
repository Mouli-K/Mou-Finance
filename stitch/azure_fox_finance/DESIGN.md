# Design System Specification

## 1. Overview & Creative North Star: "The Guided Sanctuary"
This design system moves away from the sterile, spreadsheet-like nature of traditional finance and toward a concept we call **"The Guided Sanctuary."** Our goal is to create a digital environment that feels as secure as a vault but as approachable as a high-end concierge service.

By breaking the rigid, boxy layouts of legacy banking, we employ **Intentional Asymmetry** and **Tonal Depth**. We utilize the mascot—a clever, minimalist fox—not just as a decorative element, but as a functional guide that "interacts" with the UI layers (e.g., peeking from behind a card or resting on a navigation bar). The experience should feel like an editorial spread: spacious, authoritative, and deeply intentional.

---

## 2. Colors & Surface Philosophy
The palette utilizes deep, "Trustworthy" blues and "Growth" greens, contrasted against a sophisticated lilac-tinted neutral base.

### Surface Hierarchy & The "No-Line" Rule
To achieve a premium feel, **1px solid borders are strictly prohibited** for sectioning content. Boundaries are defined through background shifts and elevation tiers.

*   **Layering Logic:** 
    *   **Level 0 (Base):** `surface` (#faf8ff) – The primary canvas.
    *   **Level 1 (Sections):** `surface_container_low` (#f2f3fe) – Used for grouping large content blocks.
    *   **Level 2 (Interaction):** `surface_container_lowest` (#ffffff) – Reserved for primary cards and input fields to make them "pop" against the lower tiers.
*   **The Glass & Gradient Rule:** For hero sections and high-impact tracking (e.g., "Monthly Savings"), use a linear gradient from `primary` (#0040a1) to `primary_container` (#0056d2). For floating overlays, use a **Glassmorphism** effect: `surface_container_low` at 80% opacity with a `20px` backdrop-blur.

---

## 3. Typography: The Editorial Voice
We use a dual-typeface system to balance professional authority with modern friendliness.

*   **The Authority (Manrope):** Used for `display` and `headline` scales. Its geometric but slightly softened character provides a bespoke, editorial look.
*   **The Utility (Inter):** Used for `title`, `body`, and `label` scales. Inter’s high x-height ensures maximum legibility for complex financial data.

**Key Stylings:**
*   **Display-LG (3.5rem):** Used for primary account balances. Use `-0.02em` letter spacing for a tighter, premium feel.
*   **Headline-MD (1.75rem):** Used for section headers.
*   **Label-SM (0.6875rem):** Used for micro-data (e.g., "Last updated"). Always use uppercase with `0.05em` letter spacing.

---

## 4. Elevation & Depth
Depth is achieved through **Tonal Layering** rather than structural lines.

*   **The Layering Principle:** Place a `surface_container_lowest` card on top of a `surface_container` background to create a "Natural Lift."
*   **Ambient Shadows:** For floating CTAs, use a shadow with a 24px blur and 6% opacity, tinted with `on_surface` (#191b23). This mimics soft, natural gallery lighting.
*   **The "Ghost Border" Fallback:** If accessibility requires a container boundary, use `outline_variant` (#c3c6d6) at 15% opacity. Never use a 100% opaque border.

---

## 5. Components

### Cards & Lists (The "Breathable" Grid)
*   **Construction:** Cards must use the `xl` (1.5rem) corner radius.
*   **No Dividers:** Forbid the use of horizontal lines. Separate list items using 12px of vertical whitespace or by alternating `surface` and `surface_container_low` backgrounds.
*   **Mascot Integration:** The fox mascot should occasionally "break the container," with an ear or tail overlapping the edge of a card to create a 3D effect.

### Buttons & Interaction
*   **Primary Button:** Uses the `primary` color with `full` (pill) roundedness. Apply a subtle gradient from `primary` to `primary_container` to avoid a flat "template" look.
*   **Secondary/Action Chips:** Use `secondary_container` (#a0f399) with `on_secondary_container` (#217128) text. These represent "positive" financial actions (e.g., "Add Funds," "Savings Reached").
*   **Bottom Navigation:** Use a glassmorphic background (`surface` at 85% opacity + blur). The active state should not use a box, but a subtle `secondary_fixed` (#a3f69c) dot beneath the icon.

### Input Fields
*   **State Styling:** Use `surface_container_lowest` for the fill. On focus, the container should not get a heavy border; instead, shift the background color to `surface_bright` and apply a soft `primary` ambient shadow.

---

## 6. Do’s and Don’ts

### Do:
*   **Use Asymmetric Margins:** Give headlines more "top-room" than "bottom-room" to create an editorial flow.
*   **Color-Code Contextually:** Use `tertiary` (#6a3c00) for "Wise Advice" or "Tips" from the mascot—it provides a warm, human contrast to the professional blues.
*   **Layer Surfaces:** Use `surface_container_high` for small, inset elements (like search bars) to create a "carved out" look.

### Don’t:
*   **Don’t Use Pure Black:** Always use `on_surface` (#191b23) for text to maintain the soft, premium feel.
*   **Don’t Use Standard Dividers:** Never use a `1px` line to separate data. Use whitespace or tonal shifts.
*   **Don’t Over-Animate:** The mascot should have subtle, purposeful movements (a tail twitch or an eye blink), never distracting from the financial data.