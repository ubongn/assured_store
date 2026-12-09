# Assured Store

Offline-first inventory and sales (POS) app built with **Expo + React Native + TypeScript**.

- **App name:** Assured Store · **Package:** `com.assured.store`
- **Android-first**, fully offline in v1 (SQLite), with a repository layer designed
  so a cloud backend + web dashboard can be added later without rewriting screens.

## Status (v1 roadmap)

| Phase | Feature | Status |
|---|---|---|
| 1 | Scaffold, theme, tab shell | ✅ done |
| 2 | Data layer (SQLite schema + repositories) | ✅ done |
| 3 | Auth & roles (admin / cashier) | ✅ done |
| 4 | Products & stock management | ✅ done |
| 5 | POS / checkout | ✅ done |
| 6 | Barcode scanning | ✅ done |
| 7 | Sales history & reports | ✅ done |
| 8 | Receipts (PDF) | ✅ done |
| 9 | Android build (EAS) | ⬜ next |

## Getting started

```bash
npm install
npm start          # Expo dev server — press "a" for Android
```

## Structure

```
src/
├── app/          # Expo Router routes
│   ├── _layout.tsx        # root stack + theme provider
│   └── (tabs)/            # POS · Products · Reports · More
├── data/         # ⭐ swap point: SQLite + repository interfaces
├── domain/       # entities & pure business rules
├── services/     # auth, receipts, reports
├── features/     # screens grouped by feature
├── components/   # shared UI (ThemedText, ThemedView, …)
├── store/        # Zustand stores (session, cart, filters)
├── constants/    # theme (colors, spacing, fonts)
└── hooks/        # useTheme, useColorScheme
```

## Conventions

- Path alias: `@/*` → `src/*`
- Colors come from `useTheme()` — never hardcode hex values in screens.
- All persistence goes through repository interfaces in `src/data/repositories`.
