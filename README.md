# LifeOS — Personal Life Organizer (v2)

A responsive, frontend-only personal productivity web application built with **React 18, TypeScript, Vite, React Router, Tailwind CSS, Lucide React, Recharts, Zod**, and versioned **LocalStorage** persistence.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Run strict TypeScript checking:
   ```bash
   npm run typecheck
   ```
4. Build for production:
   ```bash
   npm run build
   ```
5. Preview the production build:
   ```bash
   npm run preview
   ```

## Architecture

```text
├── app/            # App entry, React Router setup, AppContext state provider
src/
├── components/
│   ├── common/     # EmptyState, PageHeader, Tabs, PaginationBar, FilterToolbar
│   ├── layout/     # AppShell (sidebar/drawer/header/recovery banner), AuthLayout
│   └── ui/         # Design-token Button, FormControls, Card, Modal, StatusChip, Toast
├── features/
│   ├── auth/       # LoginPage, RegisterPage (mock auth, Zod validated, no passwords stored)
│   ├── dashboard/  # DashboardPage (dynamic stats, month/year filters, independent empty states)
│   ├── workouts/   # WorkoutsPage (Mon–Sun plan, session-only vs template edits, weekly history & audit)
│   ├── tasks/      # TasksPage (pinned tasks, CRUD, sort/filter/search, task history w/ month/year filters)
│   ├── otaku/      # OtakuPage (custom categories, custom types, type filter, card detail modal)
│   ├── goals/      # GoalsPage (milestone CRUD, progress history charts, archived state, filters)
│   └── profile/    # ProfilePage, SettingsPage (light/dark tokens, page size, reset/clear data)
├── hooks/          # usePagination, useToast
├── lib/            # constants, Zod schemas
├── services/       # storageService (versioned + migrations), authService, workoutService, taskService, otakuService, goalService, historyService, seedData
├── types/          # Strict TypeScript domain models
└── utils/          # Local calendar/Monday-week date utilities, ID generator
```

## Notes

- **Mock Authentication Only:** Frontend-only authentication uses LocalStorage metadata and **never stores raw passwords**. It is isolated inside `src/services/authService.ts` so it can be replaced with a real API later. It does not provide production security.
- **Storage & Migrations:** All browser storage access is encapsulated inside `src/services/storageService.ts` under key `plo_app_data_v1` (with schema validation via Zod and upgrade migration support).
- **Future Backend & PWA Ready:** Feature UIs interact through service functions and `AppContext` rather than accessing LocalStorage directly.
