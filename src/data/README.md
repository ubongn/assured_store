# Data layer — the swap point

Everything that touches persistence lives here. To move to a cloud backend later,
implement the repository interfaces in `repositories/` against an API instead of SQLite.

- `db/`           — expo-sqlite setup, schema, versioned migrations
- `repositories/` — interfaces + SQLite implementations (products, sales, users, reports)

See Phase 2.
