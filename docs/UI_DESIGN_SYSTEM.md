# SkillConnect UI Design System — Apple iOS & macOS Aesthetic

## 1. Design Philosophy
The SkillConnect user interface is modeled after the elegance, minimalism, and clarity of modern Apple design languages (iOS 17/18 and macOS Sonoma/Sequoia). The interface prioritizes content clarity, functional hierarchy, tactile micro-interactions, and generous spatial balance without decorative clutter.

### Core Principles
- **Clarity and Focus:** Eliminates unnecessary visual noise, excessive gradient blends, and gratuitous animations. Every element serves an intuitive purpose.
- **Generous Spatial Rhythm:** Employs 8pt/16pt/24pt grid spacing with ample whitespace, creating an airy, refined executive feel.
- **Subtle Layering & Depth:** Uses multi-layered subtle shadows (`shadow-apple-sm`, `shadow-apple-md`, `shadow-apple-lg`), translucent glassmorphic navigation bars with backdrop blurs (`backdrop-blur-xl`), and delicate hairline borders.
- **Tactile Feedback:** Uses subtle button press compression (`active:scale-[0.98]` and `active:scale-[0.99]`) and smooth transitions (`transition-all duration-200`).
- **Consistent Design Tokens:** Centralized color palettes, border radii (`rounded-2xl`, `rounded-3xl`, `rounded-full`), and typography hierarchies.

---

## 2. Typography
SkillConnect leverages native Apple system font stacks for unmatched rendering fidelity:

```css
font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
-webkit-font-smoothing: antialiased;
-moz-osx-font-smoothing: grayscale;
letter-spacing: -0.011em;
```

### Hierarchy
| Level | Font Size | Line Height | Weight | Letter Spacing | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Large Title / Hero** | `text-4xl` to `text-7xl` | 1.08 | Bold (700) | `-0.025em` | Landing page hero statements |
| **Section Title** | `text-2xl` to `text-3xl` | 1.25 | Bold (700) | `-0.02em` | Page headers, module headings |
| **Card Header** | `text-base` | 1.4 | Semibold (600) | `-0.01em` | Widget and dashboard card headers |
| **Body Text** | `text-sm` | 1.5 | Normal (400) | `-0.011em` | Paragraphs, descriptions, forms |
| **Subtext / Meta** | `text-xs` | 1.4 | Medium (500) | Normal | Timestamps, status, field notes |
| **Captions & Badges** | `text-[10px]` to `text-[11px]` | 1.2 | Semibold (600) | `+0.05em` | Uppercase pill labels, micro-badges |

---

## 3. Color Tokens & Palette

### Accent Colors
- **Apple Blue (Primary Accent):** `#0071E3` (Hover: `#0077ED`, Light BG: `#EBF5FF`, Dark BG: `rgba(0, 113, 227, 0.15)`)
- **Emerald Green (Success / Verified):** `#10B981` (Dark: `#34D399`, Light BG: `#ECFDF5`)
- **Amber Gold (Pending / Alert):** `#F59E0B` (Dark: `#FBBF24`, Light BG: `#FFFBEB`)
- **Rose Red (Error / Rejected / Danger):** `#EF4444` (Dark: `#F87171`, Light BG: `#FEF2F2`)
- **Purple (Service Provider Accent):** `#8B5CF6` (Dark: `#A78BFA`, Light BG: `#F5F3FF`)

### Surface Tokens
| Surface Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| **Base Background** | `#F5F5F7` (`bg-[#F5F5F7]`) | `#0B0B0C` (`dark:bg-[#0B0B0C]`) | Global app backdrop |
| **Surface / Card** | `#FFFFFF` (`bg-white`) | `#1C1C1E` (`dark:bg-neutral-900`) | Main containers, modals, forms |
| **Elevated / Hover** | `#F9F9FB` (`bg-slate-50`) | `#242426` (`dark:bg-neutral-800`) | Nested card items, table rows |
| **Hairline Borders** | `rgba(229, 231, 235, 0.8)` | `rgba(44, 44, 46, 0.8)` | Minimal dividers and card edges |
| **Translucent Header** | `rgba(255, 255, 255, 0.85)` | `rgba(28, 28, 30, 0.85)` | Sticky navigation bars and headers |

---

## 4. Iconography
SkillConnect exclusively uses **Lucide React** icons.
- Icons are rendered with consistent stroke widths (`strokeWidth={2}` or `strokeWidth={1.75}`).
- Icon dimensions:
  - Micro / Inline: `w-3.5 h-3.5`
  - Standard Button / Form: `w-4 h-4`
  - StatCard / Section: `w-5 h-5` to `w-7 h-7`

---

## 5. Components & UI Elements

### 1. Apple Pill Buttons
- Height: `py-2.5 px-5` or `py-3 px-6`
- Radius: `rounded-full` or `rounded-2xl`
- States: Default, Hover (`hover:bg-[#0077ED]`), Active (`active:scale-95`), Disabled (`disabled:opacity-50`)

### 2. Segmented Pill Control (ThemeSwitcher)
- Horizontal pill containing Sun, Auto/System, and Moon controls.
- Active option switches background smoothly to pure white (in light) or dark neutral (in dark) with micro-shadow.

### 3. Glassmorphic Sticky Header
- `sticky top-0 z-40 bg-white/85 dark:bg-neutral-900/85 backdrop-blur-xl border-b border-slate-200/80 dark:border-neutral-800/80`
- Provides constant access to platform navigation, profile management, and theme controls.

### 4. Apple iOS Rounded Cards
- Containers use `rounded-3xl` with padding `p-6` to `p-10`.
- Drop shadows configured with Apple elevation profiles (`shadow-apple-sm`, `shadow-apple-md`, `shadow-apple-lg`).
