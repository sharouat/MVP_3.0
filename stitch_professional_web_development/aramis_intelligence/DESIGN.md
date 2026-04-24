# Design System Specification: ARAMIS Intelligence

## 1. Overview & Creative North Star: "The Digital Observatory"
The ARAMIS experience is defined by the concept of **The Digital Observatory**. Unlike standard enterprise dashboards that feel like static spreadsheets, this design system treats data as a living, breathing entity. 

The Creative North Star focuses on **Intellectual Clarity**. We achieve this by moving away from rigid, boxed-in layouts and toward an "Editorial Data" aesthetic. By utilizing intentional asymmetry, expansive breathing room, and high-contrast typographic scales, we transform a complex AutoML platform into a sophisticated workspace that feels less like "software" and more like a high-end instrument.

### Design Principles
*   **Dimensionality over Division:** We never use lines to separate ideas; we use depth.
*   **Data as Hero:** Data points are treated with the reverence of a headline, using mono-spaced accents to signal precision.
*   **Asymmetric Balance:** We utilize white space (and "dark space") to guide the eye, avoiding the "grid-prison" look of traditional SaaS.

---

## 2. Colors & Tonal Architecture
The palette is built on a foundation of deep, atmospheric navies and slates, providing a "Low-Light" environment that reduces cognitive load during high-performance tasks.

### The "No-Line" Rule
**Explicit Instruction:** Sectioning via 1px solid borders is prohibited. In this system, boundaries are defined exclusively through background color shifts. A `surface-container-low` card sitting on a `surface` background provides all the definition a user needs.

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers—stacked sheets of obsidian and frosted glass.
*   **Base Layer:** `surface` (#111319) - The infinite canvas.
*   **Primary Containers:** `surface-container-low` (#191b22) - Used for major layout blocks.
*   **Interactive Elements:** `surface-container-high` (#282a30) - For cards that require focus.
*   **Elevated Details:** `surface-container-highest` (#33343b) - For popovers and active state highlights.

### The "Glass & Gradient" Rule
To elevate the platform for "Premium Results," use `surface-variant` with a **20px Backdrop Blur**. This creates a "Glassmorphism" effect for floating modals or wizard steppers, allowing the underlying data visualizations to bleed through subtly.

---

## 3. Typography: Editorial Authority
We pair the geometric sophistication of **Manrope** for high-level communication with the functional rigor of **Inter** for data density.

*   **Display (Manrope):** Large, airy, and confident. Used for model names and high-level accuracy percentages.
*   **Headline (Manrope):** Set with tight letter-spacing (-0.02em) to feel authoritative.
*   **Data Points (Inter / Roboto Mono):** All numerical data in tables and charts should utilize a tabular-lining mono-spaced font to ensure vertical alignment and "Intelligent" vibes.
*   **Hierarchy Note:** Use `title-lg` for card headers but drop the opacity to 80% on `on-surface-variant` to keep the primary focus on the data content itself.

---

## 4. Elevation & Depth: Tonal Layering
Traditional drop shadows are too "heavy" for a high-performance AutoML tool. We use light to define space.

*   **Layering Principle:** Stacking tiers (e.g., a `surface-container-lowest` card on a `surface-container-low` section) creates a natural "recessed" or "lifted" look without artifacts.
*   **Ambient Shadows:** For floating elements (Modals, Tooltips), use a tinted shadow:
    *   *Color:* `on-surface` at 6% opacity.
    *   *Blur:* 40px.
    *   *Spread:* -5px.
*   **The Ghost Border:** If a border is required for accessibility (e.g., input fields), use `outline-variant` at **15% opacity**. Never use a 100% opaque border.

---

## 5. Components & Interaction Patterns

### Buttons: The Signature Action
*   **Primary:** A gradient transition from `primary` (#bac3ff) to `primary-container` (#4361ee). This provides a "glow" that flat colors lack.
*   **Secondary/Tertiary:** Use `surface-container-highest` with a `primary` text label. No border.

### Data Tables & Results
*   **The Separation Rule:** Forbid divider lines between rows. Use a 4px vertical gap and a subtle hover state shift to `surface-bright`.
*   **Status Badges:** Use `tertiary` (Success Green) and `error` (Warning Amber) with a 10% opacity background of the same color. The text remains 100% opaque for legibility.

### Wizard Steppers (The "AutoML Journey")
*   **Style:** Use a non-linear, vertical layout on the left-third of the screen.
*   **Visuals:** Active steps use a `primary` pulse; completed steps use a `tertiary` (success) check. Unfinished steps should remain in `on-surface-variant` at 40% opacity to minimize distraction.

### Cards
*   **Architecture:** Cards must not have borders. Use `surface-container-low`.
*   **Spacing:** Use a generous `xl` (0.75rem) corner radius to soften the "enterprise" feel and make it feel like a modern consumer product.

---

## 6. Do’s and Don’ts

### Do:
*   **Do** use `surface-container-lowest` for the "Premium Results" view (#0f1117) to make SVG charts pop.
*   **Do** use asymmetrical margins (e.g., a wider left margin for headlines) to create an editorial, high-end feel.
*   **Do** use `backdrop-filter: blur(12px)` on all navigation overlays.

### Don’t:
*   **Don’t** use pure black (#000000) or pure white (#FFFFFF). Use the provided surface and "on-surface" tokens.
*   **Don’t** use 1px dividers. If you need to separate content, use white space (16px, 24px, or 32px increments).
*   **Don’t** use standard "drop shadows." If it doesn't look like ambient light, it's too heavy.

---

## 7. Implementation Tokens

| Token | Value | Usage |
| :--- | :--- | :--- |
| **Primary Surface** | `#111319` | Main background |
| **Premium Surface** | `#0c0e14` | Results & Deep Data views |
| **Action Accent** | `#4361ee` | Buttons & Selection states |
| **Success State** | `#4edea3` | Model "Training Complete" |
| **Radius-LG** | `0.5rem` | Standard Card corner |
| **Radius-Full** | `9999px` | Status Pills & Chips |

**Director's Final Note:** The goal of this system is to make the user feel like they are operating a spacecraft, not a spreadsheet. Keep it dark, keep it deep, and let the data provide the light.