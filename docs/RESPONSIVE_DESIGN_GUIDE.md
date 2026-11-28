# SkillConnect Responsive Design & Breakpoint Architecture

## 1. Overview
SkillConnect is engineered mobile-first to deliver an identical premium Apple experience across iPhones, iPads, MacBooks, and large desktop monitors.

---

## 2. Breakpoint Grid Specification

| Breakpoint | Minimum Width | Target Devices | Key Layout Behaviors |
| :--- | :--- | :--- | :--- |
| **`default` (Mobile)** | `< 640px` | iPhone SE, 13/14/15/16 Pro, Galaxy | Single-column cards, full-width inputs, collapsible mobile drawer, compact theme toggle |
| **`sm` (Large Mobile)** | `≥ 640px` | Phablets, small landscape screens | 2-column KPI stats, 2-column form grids |
| **`md` (Tablet)** | `≥ 768px` | iPad Mini, iPad 10th Gen | Desktop navigation header visible, 2-column role selectors |
| **`lg` (Laptop)** | `≥ 1024px` | MacBook Air, MacBook Pro 14", iPad Pro | Fixed collapsible sidebar visible (`w-64` or `w-20`), main content offset (`pl-64`) |
| **`xl` (Desktop)** | `≥ 1280px` | Studio Display, iMac 24", External monitors | Max-width constraints (`max-w-7xl`), 4-column KPI cards, side-by-side analytics widgets |

---

## 3. Responsive Navigation Behaviors

### Mobile Navigation (`< 1024px`)
- **Header:** Shows logo, compact theme toggle button, and hamburger menu trigger.
- **Sidebar:** Positioned off-screen with CSS translation (`-translate-x-full`). Clicking the bottom floating menu button slides the sidebar smoothly onto screen with a blurred dark backdrop (`backdrop-blur-sm bg-black/40`).
- **Dismissal:** Tapping anywhere outside the drawer or tapping an internal navigation link automatically closes the drawer.

### Desktop Navigation (`≥ 1024px`)
- **Sidebar:** Remains pinned to the left edge of the viewport.
- **Collapsible Rail Mode:** Clicking the collapse arrow switches the sidebar from `w-64` to `w-20`, condensing labels into icon-only tooltips for maximum screen real estate.
- **Content Area:** Smoothly expands with `transition-all duration-300`.

---

## 4. Touch Targets & Form Ergonomics
- **Touch Targets:** All buttons, pills, dropdown toggles, and form inputs meet Apple's **44x44pt minimum touch target guideline**.
- **Input Zoom Prevention:** Font sizes on form inputs are set to `text-sm` (14px) or `text-base` (16px) to prevent unwanted mobile iOS browser auto-zoom.
- **Dynamic Padding:** Containers scale from `p-4` / `p-6` on mobile to `p-8` / `p-12` on desktop for optimal spatial breathing room.
