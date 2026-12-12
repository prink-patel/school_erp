# Design System Specification (`@shivvilon/ui` & `@shivvilon/design-tokens`)

## 1. Design Philosophy
- **Clean, Modern Commercial SaaS:** High-clarity typography, generous whitespace, calm neutral surfaces, purposeful semantic accents, zero visual clutter.
- **Accessibility:** WCAG 2.1 AA contrast, keyboard navigation, ARIA roles on dialogs/drawers/tables, focus-visible rings.
- **Responsive:** Desktop-first data density for `school-erp-web`; mobile-first ergonomics for `teacher-portal-web` and `family-portal-web`.

## 2. Core Tokens
- **Typography:** `Inter` (UI/body) + `Plus Jakarta Sans` (headings/KPIs) + `JetBrains Mono` (receipts, IDs, financial amounts).
- **Color Palette:** Neutral Slate surfaces (`#F8FAFC`, `#FFFFFF`), Primary Indigo (`#4F46E5`), Semantic Emerald (Success), Amber (Warning), Rose (Error), Sky (Info).
- **Spacing & Radius:** 4px base grid (`4, 8, 12, 16, 24, 32, 48`); Radius `6px` (inputs/buttons), `10px` (cards), `14px` (modals/drawers).

## 3. Mandatory Screen States & Patterns
Every major screen across all 4 apps must implement:
1. Page Header (Title, Purpose subtitle, Breadcrumbs, Primary Action)
2. Search, Filter Bar & Bulk Actions
3. Data Table (TanStack Table with server-side pagination/sorting) or Form (React Hook Form + Zod)
4. Loading Skeleton (`loading.tsx` / inline skeleton)
5. Empty State (Clear illustration/message + CTA)
6. Error State (Recoverable retry boundary)
7. Success/Failure Toast & Inline Field Validation
