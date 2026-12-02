# Sign Language Database (backend-only)

This directory is the runtime home of the 手语词典 data used by 手语多林国 · Handingo.

## Contents

- `sign_themed.db` (2.2 MB, committed) — SQLite snapshot with:
  - `signs(id, image_path, description, source_entry, letter, volume, theme)`
  - `meanings(id, sign_id, text, variant_index, order_in_entry)` — one row per Chinese word synonym
  - `themes(name, difficulty_rank, tier)` — 31 themes across 7 tiers (入门→专项)
- `images/` (≈350 MB, committed) — 6699 sign illustration JPGs (`v{vol}_{key}.jpg`, ~695×399)

## Where the data came from

Derived from 《国家通用手语词典（全四册）》. Non-commercial use only. Upstream:
`../../sign-language-database/` (sibling directory at repo root).

## Snapshot in this repository vs. the deployed data

What is committed here is the May 2026 snapshot (the 2.2 MB database and 6699 images). The deployed
app runs on an expanded data set that is **not** in this public repository:

- a larger `sign_themed.db` (about 16 MB: 17,573 signs, 39 themes, and an extra `source_entries` table that `src/lib/signDb/library.ts` looks for)
- additional images under `images/`
- `videos/pku/<signId>.mp4` and `videos/source-original/<signId>.mp4` (served by `GET /api/signs/video/[signId]`)
- `sources/source-pack/media-index.json` (index used by `src/lib/signDb/source-original.ts`)

The sentence clips for themed chapters live outside this folder, in `public/sentence-clips/`, and are
not in the repository either.

`pnpm sign-db:bootstrap` copies `sign_themed.db` and `images/` from an upstream folder given by
`SIGN_DB_SRC=/abs/path/to/sign-language-database`. It only matters if you keep such a folder; the
committed snapshot does not need it.

## How app code reads this

- Never hit it directly. Go through `src/lib/signDb/` (better-sqlite3 readonly).
- Images are served via `GET /api/signs/image/[signId]`; `Media.path` in the
  curriculum DB stores exactly that URL.

## License / attribution

Non-commercial, educational, accessibility use. Any public deployment must
preserve the attribution to the official dictionary and provide a takedown contact.
