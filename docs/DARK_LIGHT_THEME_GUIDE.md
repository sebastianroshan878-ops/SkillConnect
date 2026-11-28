# SkillConnect Dark & Light Theme Implementation Guide

## 1. Overview
SkillConnect features a centralized, zero-flash Apple-inspired theme management system. Users can seamlessly choose between **Light Mode**, **Dark Mode**, and **System Default (Auto)**.

The theme system is built using:
- **Tailwind CSS class-based dark mode (`darkMode: 'class'`)**
- **React Context Provider (`ThemeContext.jsx`)**
- **LocalStorage persistence** (`skillconnect_theme`)
- **Native OS preference detection** (`window.matchMedia('(prefers-color-scheme: dark)')`)
- **Apple Segmented Pill Switcher (`ThemeSwitcher.jsx`)**

---

## 2. Architecture & Data Flow

```mermaid
flowchart TD
    UserPreference["User Choice / OS Media Query"] --> ThemeProvider["ThemeProvider (ThemeContext.jsx)"]
    ThemeProvider --> PersistStorage["localStorage ('skillconnect_theme')"]
    ThemeProvider --> DOMClass["document.documentElement.classList.add/remove('dark')"]
    ThemeProvider --> Components["All Components & Pages (via dark: utilities)"]
```

### Key States in `ThemeContext`
- `theme`: The user's explicit preference — `'light'`, `'dark'`, or `'system'` (defaults to `'system'`).
- `resolvedTheme`: The active calculated theme applied to the DOM — `'light'` or `'dark'`.
- `setTheme(mode)`: Sets and persists the new mode to `localStorage`.
- `toggleTheme()`: One-click toggle between `'light'` and `'dark'`.

---

## 3. Zero Flash on Initial Page Load
When the user opens the application, `ThemeContext` reads `localStorage` synchronously during its initial state initialization function (`useState(() => ...)`). If the preference is set to `'dark'`, or if `'system'` is selected and the OS prefers dark mode, the `.dark` class is appended immediately before any paint cycle occurs.

---

## 4. Theme Switcher Component
The `ThemeSwitcher` component is available across the platform in:
1. **Landing Page Navigation Bar (`Navbar.jsx`)**
2. **Customer Portal Sidebar & Header**
3. **Provider Portal Sidebar & Header**
4. **Administrator Console Sidebar & Header**
5. **Main Login, Customer Login, Provider Login, and Admin Login screens**
6. **Customer Settings, Provider Settings, and Admin Settings pages**

### Usage Examples

#### Full Segmented Control
```jsx
import ThemeSwitcher from '../components/ThemeSwitcher';

// Displays segmented 3-state pill: Light | Auto | Dark
<ThemeSwitcher />
```

#### Compact Micro-Toggle
```jsx
import ThemeSwitcher from '../components/ThemeSwitcher';

// Displays compact circular button with Sun/Moon icon toggle
<ThemeSwitcher compact={true} />
```

---

## 5. Styling Guidelines for Developers
When writing or extending UI components, follow the standardized Apple color token pairing:

| UI Layer | Light Mode Tailwind Class | Dark Mode Tailwind Class |
| :--- | :--- | :--- |
| **Page Backdrop** | `bg-[#F5F5F7]` | `dark:bg-[#0B0B0C]` |
| **Cards & Surfaces** | `bg-white` | `dark:bg-neutral-900` |
| **Nested / Table Items** | `bg-slate-50/70` | `dark:bg-neutral-800/60` |
| **Subtle Dividers** | `border-slate-200/80` | `dark:border-neutral-800` |
| **Primary Typography** | `text-slate-900` | `dark:text-white` |
| **Secondary Typography** | `text-slate-500` | `dark:text-neutral-400` |
| **Muted Metadata** | `text-slate-400` | `dark:text-neutral-500` |
| **Input Fields** | `bg-white border-slate-200 text-slate-900` | `dark:bg-neutral-800 dark:border-neutral-700 dark:text-white` |
| **Shadows** | `shadow-apple-sm` or `shadow-apple-md` | `dark:shadow-apple-dark` |

Always include `transition-colors duration-200` on containers to enable fluid, pleasant theme transitions.
