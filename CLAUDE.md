# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**手语多邻国 · Handingo** is a sign language learning web app: a Duolingo-style answer loop with forest tiers, badges, leaves currency, a daily quest, team bonuses and a quiz arena (知识竞赛). It runs at <https://shouyulove.cn/Handingo/>. The user-facing overview is `handingo-web/README.md`; this file is the working guide for changing the code.

## Repo layout

```
Handingo/
├── handingo-web/     Next.js app. Primary work directory; cd here for every pnpm command.
└── docs/specs/    The May 2026 MVP design spec, kept as a record. Its header lists what has changed since.
```

**All commands run from `handingo-web/`.**

## Commands

```bash
# dev / prod
pnpm dev                                    # next dev --webpack
pnpm build                                  # next build --webpack (also type-checks)
pnpm lint

# tests
pnpm test                                   # vitest run (all unit tests)
pnpm test:watch
pnpm vitest run tests/unit/scoring.test.ts  # single file
pnpm vitest run -t "lessonStars"            # single test by name
pnpm e2e                                    # playwright; starts the passport stub and the dev server itself
pnpm playwright install chromium            # one-time

# database
pnpm prisma migrate dev --name <verb_noun>  # create and apply a migration in development
pnpm prisma migrate deploy                  # apply pending migrations in production
pnpm prisma generate                        # MUST run after schema edits before TS will compile
pnpm prisma db seed                         # reseed the curriculum (see "Curriculum data")
pnpm prisma studio
```

## Stack version pitfalls (read first)

The inner `handingo-web/AGENTS.md` says *"This is NOT the Next.js you know"*. Heed it: **read `handingo-web/node_modules/next/dist/docs/` before writing route handlers, layouts, or new dynamic routes.**

- **Next.js 16**: `params` is `Promise<{...}>`, `cookies()` and `headers()` are async. The build uses webpack (`--webpack`), not Turbopack.
- **Loading boundaries change status codes.** A `loading.tsx` above a page turns its server `redirect()` and `notFound()` into HTTP 200 with client-side handling. The only loading boundary is `src/app/(home)/loading.tsx`, scoped to the home page on purpose, so `/me` still answers 307 when signed out and unknown entries still answer 404. Do not add a root `loading.tsx`.
- **Sub-path deployment**: production sets `NEXT_PUBLIC_BASE_PATH=/Handingo` at build time and at run time. Use `withBasePath()` and `appFetch()` from `src/lib/basePath.ts` for anything that is not a `next/link` or `next/navigation` call (plain `fetch`, `<form action>`, `<a href>`, `window.location`). Images go through `src/components/ui/AppImage.tsx`.
- **Tailwind 4**: CSS-first config in `src/app/globals.css`. There is **no `tailwind.config.ts`**. Tailwind scans every file that is not git-ignored, so keep test output (`test-results/`, `playwright-report/`) ignored or the dev server rebuilds in a loop.
- **Prisma 7**:
  - `prisma.config.ts` loads `dotenv/config` and declares `datasource.url` via `env('DATABASE_URL')`. The schema's `datasource` block has the provider only.
  - `PrismaClient` requires `{ adapter: new PrismaBetterSqlite3({...}) }`, see `src/lib/db.ts`.
  - Generator output is `src/generated/prisma/` (git-ignored); imports use `@/generated/prisma/client`.
- **Two env files**: Prisma CLI reads only `.env`; Next.js reads `.env` and `.env.local`. Keep `DATABASE_URL` in `.env`.
- **No `server-only` package**: do not `import 'server-only'` in `lib/` modules; it breaks `pnpm build`.
- **App SQLite is `handingo-web/dev.db`** in development. Do not confuse it with `data/sign-database/sign_themed.db`, the read-only dictionary.

## Architecture

```
src/app/                Routes and UI. Pages and route.ts files parse the request,
                        call services and render.
src/lib/<domain>/       Domain services. Prisma calls live here. Services return DTOs
                        (types in lib/<domain>/types.ts), not raw rows.
src/lib/db.ts           The single PrismaClient (better-sqlite3 driver adapter).
src/config/             Tunable numbers: scoring.ts, economy.ts, exam.ts.
```

Pages and routes should not import `prisma`. Three test and helper routes still do (`api/pk/match/[matchId]/answer-key`, `api/pk/who`, `api/test/exam-answer-key`); do not add more.

### Domains (`src/lib/`)

| Domain | Owns | Key entry points |
|---|---|---|
| `auth/` | `User`, sessions | `passport.ts` (readPassport, currentPassportKey), `session.ts` (getSessionUser, sessionResponse), `service.ts` (findPassportUser, createPassportUser, claimLegacyUser), `jwt.ts` |
| `curriculum/` | `Unit/Lesson/Question/Media` | `service.ts` (getLessonTree, getQuestionsForLesson, gradeQuestionDetailed, getExamPoolForUnit, validateExamAnswers), `attempts.ts` (gradeAndRecord), `lessonQueue.ts` (pure queue helpers), `installThemedChapters.ts` |
| `progress/` | `LessonClear/DailyStat/UnitFinalExamPass`, streak, XP and leaves on `User` | `service.ts` (onLessonClear, onReviewClear, onUnitExamPass, getUserProgress, getWeeklyLeaders), `streak.ts`, `dailyQuest.ts`, `finalExam.ts`, `weekly.ts` |
| `vocabulary/` | `Attempt` read side, `ReviewSession` | `service.ts` (getWordRecords, createReview), `review.ts` (completeReview), `records.ts` (pure) |
| `mistakeBook/` | `MistakeNote` | `service.ts` (setMistake, getMistakeBook, getMistakeCountsByUnit, pickMistakeQuestionIds), `client.ts` (useMistakeSaved, setMistakeSaved; browser side) |
| `sentences/` | Themed chapters, sentence units, dialogues (static JSON) | `chapters.ts`, `library.ts`, `dialogues.ts` |
| `signDb/` | **Read-only** wrapper around `data/sign-database/` | `service.ts` (signs, meanings, themes, image paths), `library.ts` (dictionary browsing and search), `video.ts` and `source-original.ts` (sign videos) |
| `pk/` | `PkInvite/PkMatch/PkDailyXp` | `activity.ts` (single-device 现场竞赛), `roomStore.ts` (in-process rooms), `service.ts` (starts a match from a room), `matchEngine.ts` (pure reducer), `matchStore.ts` (in-process state, per-player snapshots), `questionBank.ts`, `difficulty.ts`, `awardXp.ts`. `PkInvite` is a leftover table from the old invite flow; nothing reads it |
| `badges/` | `Badge/UserBadge` | `defs.ts` (5 badges), `rules.ts` (pure), `service.ts` |
| `social/` | `Friendship` | `service.ts` (canonical-pair friendships, public profiles) |
| `profile/` | `User.nickname`, `User.bio`, `User.avatarSeed` | `avatars.ts` (the six pixel cats, `avatarKey()`), `profile.schema.ts` (`ProfileInput`, `Nickname`, `Bio`), `service.ts` (getMyProfile, updateMyProfile) |
| `teams/` | `Team/TeamMember/TeamInvite/TeamBonusEvent` | `service.ts`, `bonus.ts` |
| shared | | `env.ts` (zod-validated env), `basePath.ts`, `errorText.ts` (API error code to Chinese message), `date.ts` (Beijing dates), `transaction.ts`, `logger.ts` (pino) |

### Shared zod schemas (`*.schema.ts`)

Front end and API import the **same** zod object and inferred type. Do not redefine on either side.

- `lib/curriculum/learn.schema.ts`: `ClearLessonInput`, `ClearReviewInput`, `ClearLessonResult`
- `lib/curriculum/exam.schema.ts`: `ExamPoolInput`, `ExamPassInput`
- `lib/pk/pk.schema.ts`: room, activity and answer inputs
- `lib/social/friends.schema.ts`: `AddFriendInput`
- `lib/teams/team.schema.ts`: `CreateTeamInput`, `InviteByCodeInput`, `RespondInviteInput`

### The lesson-clear chain

`progress.onLessonClear` runs in one transaction: `LessonClear` → `DailyStat` (XP and leaves) → `claimDailyQuestIfEligible` (at 100 XP for the day) → `settleTeamBonusesForUser` (only when the daily quest was just crossed) → `User` XP and leaves → `bumpStreakOnClear` → `awardBadges`. It is idempotent per `practiceId`: a repeated submit returns the stored `resultJson`, which is what makes the 「重新结算」 retry on the lesson page safe.

To add a reward or event: (1) write a pure compute function plus a DB wrapper, following `streak.ts` and `dailyQuest.ts`; (2) call it in `onLessonClear` and, if it applies, `onReviewClear`; (3) add it to the `ClearResult` type and the `ClearLessonResult` zod schema; (4) show it in `CompletionScreen`. Skip a step and the feature exists only in the database.

## Login: 手语分社统一通行证

Handingo has no accounts of its own. Identity comes from the unified passport service that runs on the same domain at `/auth/`.

- The browser carries the passport session cookie (`__Host-shouyulove_account`; plain `shouyulove_account` is accepted only when `NODE_ENV` is not `production`). `passport.ts` forwards that cookie to `${PASSPORT_URL}/api/me?project=handingo` and gets back the user UUID and a masked phone number. Handingo never stores phone numbers.
- `User.passportId` links one passport user to one Handingo user. `username` and `passwordHash` remain in the schema for accounts created before the switch; passport users get `syl_<uuid>` and a placeholder hash that no password matches.
- `POST /api/auth/passport`: signs in an existing user, or returns `{ needsProfile: true }` for a first visit; posting again with `nickname` creates the user.
- `POST /api/auth/passport/claim`: attaches a pre-switch account (old username and password) to the current passport. Limited to 5 failures per passport per 10 minutes.
- The Handingo session is a JWT in the `handingo_session` cookie holding `{ uid, pk }`, where `pk` is a fingerprint of the passport session it was created from. `getSessionUser()` rejects the session when the current passport cookie no longer matches, so signing out of the passport or switching accounts elsewhere signs the user out here too. Sessions without `pk` (issued before the switch) are rejected.
- `LogoutButton` signs out of the passport first, then clears the Handingo cookie.
- Local development and e2e use `tests/e2e/support/passport-stub.mjs`, which imitates the passport endpoints and proxies everything else to the dev server so both share one origin.

## Curriculum data

- `prisma/seed.ts` clears the curriculum, seeds 5 badges, the eight base chapters in `prisma/seed-data/` (常用语, 数字, 身体, 颜色, 时间, 生活, 食物, 蔬果) and then calls `installThemedChapters` for the themed chapters defined under `src/lib/sentences/`. Choices are shuffled with a deterministic PRNG (`SEED_SEED`, default 42). The seed validates that every chosen sign has an image and aborts otherwise.
- `prisma/seed-data/authorized-expansion.json` is the catalogue of expansion units (ids `dict-ext-unit-<key>`), read by `ForestPath` and `signDb/library.ts`. `communication.json` holds the 实际交流 lessons. **No script in this repository installs those two into the database**; they exist in the production database only.
- `Question.type` is `sign2word`, `word2sign` or `sentence-meaning`; `QuestionCard` renders by type. `Lesson.kind` is `vocabulary`, `communication` or `themed`.
- `getQuestionsForLesson()` never returns `answerIndex`. Grading is server-side.

### Sign dictionary (`data/sign-database/`)

Server-side only. The app reads it through `src/lib/signDb/` (better-sqlite3, read-only) and serves media through `GET /api/signs/image/[signId]`, `/api/signs/illustration/[signId]/[index]` and `/api/signs/video/[signId]`. `Media.path` stores those URLs; the front end never sees the raw directory.

The repository holds the May 2026 snapshot (2.2 MB database, 6699 images). The deployed app uses an expanded data set (17,573 signs, 39 themes, videos, sentence clips in `public/sentence-clips/`) that is deliberately **not** in this public repository. See `handingo-web/data/sign-database/README.md`. Do not add that data, or any internal host name or address, to the repository without the owner's say-so. The original-video host is read from `SIGNO_LIBRARY_HOST`.

License: non-commercial educational and accessibility use, derived from 《国家通用手语词典》; keep the attribution on any deployment.

## Lesson runtime

1. The user picks a choice (click, or keys 1 to 4 / A to D).
2. `QuestionCard` POSTs `/api/learn/grade-question`, which grades **and records the Attempt** (`gradeAndRecord`, idempotent per client `eventId`) and returns `{ isCorrect, correctIndex, explanation, ... }`.
3. The card shows the verdict, the correct answer and the explanation, with a sticky next button (Enter also works).
4. A wrong answer sends the question to the back of the queue (`advanceLessonQueue`); the lesson cannot finish until every question is answered correctly.
5. When the queue is empty the page POSTs `/api/learn/clear-lesson` with the last answer per question and a `practiceId`. On network failure the page keeps the answers and offers 「重新结算」.

Lessons therefore always end at correct == total, and `lessonStars` returns 3 for any non-empty lesson. `/review` (`ReviewFlow`) and the unit exam (`ExamFlow`, 20 questions, all must be right, `EXAM_QUESTION_COUNT`) reuse `QuestionCard`.

## Profile (`/me`, `/me/edit`, `/profile/[code]`)

A user can change three things on `/me/edit` (`ProfileForm`, `PATCH /api/me/profile`, any subset of the fields): nickname (1 to 20 characters), a one-line 个人签名 stored in `User.bio` (up to 40 characters, may be empty) and the avatar. Line breaks and runs of whitespace in nickname and bio collapse to one space.

Avatars are 24×24 pixel animal heads: 56 of them in 8 groups (cats, dogs, rabbits, bears, foxes, hamsters, birds, and a group of one-offs), several breeds per animal. `scripts/build-avatars.py` composes each head from shapes (ears, skull, cheeks), paints the breed's markings, adds the face, an outline and a shaded rim, and writes both `public/art/avatars/<key>.svg` and `src/lib/profile/avatars.generated.ts` (species and avatar list with labels and background colours); add an animal or breed by adding one `add(...)` line there and rerunning it (`build-avatars.py sheet.png [prefix]` renders a contact sheet to look at). Keys are `<species>-<breed>` and the chosen key is stored in the existing `User.avatarSeed` column. `avatarKey()` in `src/lib/profile/avatars.ts` maps anything unknown, including the column default `"default"`, to the orange cat, and still understands the six short names (`orange`, `black`, `white`, `grey`, `cow`, `siamese`) stored by the first version, so no data migration is needed. The picker on `/me/edit` shows species chips first, then that species' breeds. `<Avatar>` (`components/ui/Avatar.tsx`) renders one; it is what stands for a person in the header, `/me`, public profiles, the leaderboard, friend and team lists, match history and duel rooms. The tier animals (`Mascot`) are still used for the tier label and for decoration, not as a person's picture. There is no image upload.

## 知识竞赛 (`/pk`)

Two things share the page:

- **现场竞赛** (`ActivityPanel`, `lib/pk/activity.ts`, `POST /api/pk/activity`): one device, four difficulty levels (`difficulty.ts`), works without signing in.
- **联机对战** (`RoomEntry`, `/pk/room/[code]`, `/pk/match/[matchId]`): two signed-in players meet in a room and race.
  - Rooms (`roomStore.ts`): `POST /api/pk/room` creates one and returns a 4-digit code; opening `/pk/room/[code]` joins it (`POST /api/pk/room/[code]`), no friendship needed, two players at most. The host picks theme and difficulty (`PATCH`), either side can leave (`DELETE`; the host leaving closes the room). `GET /api/pk/room/[code]/events` pushes every change. The room knows who has the room page open (`present`); the host can only start while the guest is present. A room survives its matches, so the result screen links back to it for a rematch, and closes after 15 idle minutes.
  - Race (`matchEngine.ts`): `POST /api/pk/room/[code]/start` builds one set of 15 questions and creates the match. After a 4-second countdown both players start at the same server moment and work through the same questions independently, one answer per question. Scoring (`scoreAnswer`, constants in `types.ts`): a right answer is +10 plus a speed bonus of up to +5 (full within the first second after that player's question appeared, one point less per second), a wrong answer is −5, so scores can go negative. Questions that come with a demo video (`hasVideo`, decided when the match is created; shown to the player as `untimed` with the tag 视频题不计时) are not timed: a right answer always earns the full +15, because watching the video takes time. The match ends when both players have answered everything and the higher score wins; equal scores are a draw. When one player finishes first the other gets 60 more seconds (`FINISH_GRACE_MS`), and there is an overall 5-minute limit (`MATCH_MAX_MS`); unanswered questions score nothing. Quitting hands the win to the other player. `PkMatch.aScore/bScore` hold the points; `mode` is `race`.

Transport: server to client is **SSE** (`lib/sse.ts`), client to server is plain `POST`. Every push to a player is that player's full snapshot (`MatchState`: own question, the next question's image to preload, both scores and both progress counts, time left once someone has finished) with a `seq` number. The answer `POST` returns the same kind of snapshot, and the page drops any snapshot older than the one it has, because the two arrive on different connections. Countdown timers on the page run on the local clock from "milliseconds remaining", so the two devices do not need matching clocks. Match state, rooms, subscribers and timers live in in-process `Map`s on `globalThis`, which matches the single-process SQLite deployment. A restart loses rooms and matches in progress (the page shows 对局已中断, no XP); finished matches are in `PkMatch`. `/pk/match/*` is an immersive route (no header or bottom nav).

XP (`awardXp.ts`): win 20, lose 15, draw 10; only the first 3 matches per user per day count. PK does not go through `onLessonClear`, so it does not touch streak, leaves, the daily quest or team bonuses.

## UI

The interface is 「林间积木」, a tactile game-style system: everything pressable is a block with a coloured face and a darker edge underneath (`box-shadow: 0 4px 0`), and pressing it sinks it onto the edge. The earlier riso (套印) look is gone; only the component name `Riso` survives.

- Colour roles are fixed: gold (`--color-butter`) is the call to action and rewards, green (`--color-leaf`) is correct and progress, red (`--color-heart`) is wrong, blue (`--color-sky`) is selection, orange (`--color-peach`) is the streak. Soft fills and edges are derived from one colour with `color-mix` (`--plate`).
- Everything visual is in `src/app/globals.css` (tokens, buttons, cards, forms, path nodes, quiz, result sheet, completion, motion). New pages reuse those classes.
- `components/ui/Riso.tsx`: icons with thick ink lines and flat fills (`<Riso name=... />`, add one by adding an entry to `ICONS`) and the brand mark. `components/ui/blocks.tsx`: `PageHead`, `Section`, `RowLink`, `Stat`, `Streak`. `components/ui/button.tsx`: `Button` and `buttonClass` (`primary` gold, `good` green after a right answer, `heart` red after a wrong one, `ink` white secondary).
- Headings, buttons and labels use Noto Sans SC ExtraBold (`HandingoHei`); numerals and Latin use Rubik ExtraBold (`HandingoLatin`, classes `.num`, `.latin`). Both are self-hosted subsets in `src/app/fonts/`. **After changing interface text or lesson content, rerun `scripts/build-fonts.py`**, or new characters fall back to the system font. Nicknames use the system font because they can contain any character.
- **Feedback is visual first.** Many users are deaf or hard of hearing, so colour, movement and counting numbers carry every piece of feedback; sound and vibration (`src/lib/feel.ts`, synthesised with Web Audio, switch on `/me` stored in `localStorage`) are an extra layer. `prefers-reduced-motion` stops all motion.
- The moment-to-moment loop is where the feedback lives (`QuestionCard`, `QuizChrome`): the choice turns green and squishes or turns red and shakes, a result sheet slides up from the bottom in the same colour with a rotating word of praise, a 连对 (combo) counter appears from the second right answer in a row and resets on a miss, a sheen sweeps the progress bar, and the pitch of the chime rises with the combo. `CompletionScreen` then stages confetti, stars, counting stat tiles (XP, accuracy, leaves, best combo), the level bar growing from its old to its new position, a level-up banner, and news rows (streak, daily chest, team bonus, badges).
- Home (`(home)/page.tsx`): the header HUD (`getHud` in `lib/progress/hud.ts`: live streak and leaves), the daily chest (`DailyQuestBanner`), the path, then `StreakCard` (this week's seven days, `getWeekActivity`) and `LevelCard`. On phones the chest sits above the path and the other cards below it so the node marked 开始 is on the first screen.
- The home path is computed on the server and drawn on the client: `ForestPath` turns each unit into a plain `UnitData` object and `UnitSection` (client) renders the nodes only for the unit that is open, and for the others when their `<details>` is first opened. With 40-odd units this took the home page HTML from about 800 KB to about 115 KB. Keep heavy lookups (the chapter JSON files) in `ForestPath`, not in the client component.
- Every `:hover` rule sits inside `@media (hover: hover)`. On touch screens a tapped element keeps its hover style, which made the next question's choice in the same position look selected.
- Leaving a quiz after answering at least one question asks first (`QuizTop`, `<dialog class="sheet leave">`).
- `Confetti` (`components/ui/Confetti.tsx`) is shared by the lesson completion screen, a won duel and a passed unit exam.
- Sign descriptions pass through `tidyDescription()` (`lib/signDb/text.ts`) on their way out: about 500 dictionary entries contain an empty pair of quotes where the printed book had a small picture of a hand shape, and that reads as 「如图所示的形状」 instead.
- `getSessionUser()` and `getHud()` are wrapped in React `cache()`, so the layout and the page share one lookup per request.
- `next.config.ts` gives `/art/*` (avatars and mascots) a one-day browser cache with stale-while-revalidate; redrawn art under the same file name takes up to a day to show for returning visitors.
- The mistake book (错题本, `/mistakes`) holds only questions the learner chose to keep: `MistakeToggle` in `QuestionCard` and `ExamFlow` posts to `/api/learn/mistake-book`. Wrong answers are **not** added automatically. `lib/mistakeBook/client.ts` keeps one browser-side copy of the saved ids, applies each click at once and sends the requests one after another per question, so quick double clicks both count. `/review?mode=book`, `?unitId=` and `?questionId=` draw from the book; `/review` with no parameters is still 今日复习 (spaced review of words answered wrong, from `Attempt`).
- No native `<select>`: use `components/ui/Select.tsx` (button plus listbox card, hidden input for forms, arrow keys, Enter, Esc). Put it in a `<div className="field">`, not a `<label>`: a label would forward clicks inside the list to the button and reopen it.
- A page that only redirects goes in `redirects()` in `next.config.ts`, not in a page calling `redirect()`: with the root `loading.tsx` a page-level redirect is streamed and answers 200 first.
- All pictures in the app are pixel art drawn by two scripts, as SVG: `scripts/build-avatars.py` (56 avatar heads, 24x24) and `scripts/build-mascots.py` (the seven level animals, 32x32, built from layered shapes; five badge icons and seven pieces of path scenery, 16x16, typed as letter grids). Do not add generated or stock illustrations; add a drawing to the script and run it (`python3 scripts/build-mascots.py sheet.png` also renders a sheet to look at). Show them with `image-rendering: pixelated`.
- The logo is drawn by the same script: the orange tabby (the default avatar) with its tongue out, on a green block, 20x20 cells (`public/art/logo.svg`, `BrandMark`). Show it at a multiple of 20 px (40 in the header) so every cell lands on whole screen pixels. With Pillow installed the script also redraws `src/app/icon.png` and `src/app/apple-icon.png` (the latter fills the whole square, phones cut their own corners).
- The home path decorates the gap between two lessons: `ForestPath` computes a `scenery` list per unit (one large plant on the empty side, sometimes a small one opposite) and puts the learner's level animal (`buddy`) next to the lesson marked 开始. `BADGE_ART` (`lib/badges/art.ts`) lists the badges that have an icon and their seal colour; a badge without one falls back to its emoji.
- Which units are open (`lib/curriculum/unlock.ts`, pure, `trackAccess`): the first five of a track, plus completed ones, ones the learner chose, and ones already started (progress from earlier rules stays usable). Completing a unit (every `vocabulary`/`themed` lesson cleared, or its exam passed) earns one credit; `POST /api/learn/unlock-unit` spends a credit on any locked unit and records it in `UnitUnlock`. There are two tracks with separate credits, themed units and vocabulary units. `getUnitAccess(userId | null)` feeds the home page (`ForestPath` draws a locked unit as a grey banner; tapping it opens a sheet to open it or go straight to its exam) and `isLessonUnlockedForUser` (lessons inside an open unit unlock one after another; units do not depend on each other). The unit exam is never locked: passing it for a locked unit completes that unit. `clear-lesson` and `exam/pass` return `unitCredits` when a credit was just earned, and the completion screens say so.
- Phones first. Every page is checked at 390 and 320 px: no sideways scroll, and anything tappable is at least 44 px tall (small chips grow to 44 px below 900 px; the 32 px switch carries an invisible larger hit area). `touch-action: manipulation` is set on links and buttons. Filters in the dictionary apply as soon as a value is picked (`Select submitOnChange`). `app/manifest.ts` plus `public/art/app-192.png` / `app-512.png` (drawn by `build-mascots.py`, full-bleed so the system can mask them) make "add to home screen" open the app standalone.
- Friends and chat. Adding by friend code makes both people friends at once (no request step); `removeFriend` undoes it. `FriendMessage` holds three kinds: `text` (cleaned by `cleanMessage`, at most 200 characters), `cheer`, and `room` (a duel invitation whose body is the 4-digit room code). `lib/social/chat.ts` only lets friends send (`NOT_FRIENDS` → 403) and caps a sender at 20 messages a minute. The chat page (`/friends/[code]`, an immersive route) polls `GET /api/friends/[code]/messages?after=<ISO time>` every 3 s while visible; reading marks the other side's messages read. There is no push and no moderation beyond length and rate: say so if someone asks for group chat or images.
- Wording: plain names, not forest-themed ones. It is 好友, 首页, 学习路线, 登录, 昵称; do not bring back 林友, 回到森林, 森林之路 and the like. (落叶 stays as the name of the currency, with its leaf icon, and badge titles keep their names.)
- Contest questions have no themes. `lib/pk/questionBank.ts` turns the whole dictionary into four pools by difficulty, from labels already in the data: themed everyday words up to `difficulty_rank` 12 (小树苗), the remaining themed everyday words (小树叶), general words without a theme (小树枝), and subject terms, that is every sign whose source module is not 通用手语四册 (小小树). A pool keeps one sign per label, drops labels longer than six characters and a short list of words unfit for a contest (`SKIP`), and borrows from a neighbouring level if it has fewer than 60 words (the public snapshot has no subject terms). Distractors come from the same pool, prefer the same length, and are never another meaning of the correct sign. `lib/pk/recent.ts` remembers each player's last 300 signs in memory so a rematch does not repeat them; the live activity sends its own `exclude` list kept in localStorage. `PkMatch.theme` is now always `PK_BANK` (大题库) and hidden in the UI; older rows keep the theme they had.
- Levels (`lib/progress/level.ts`): `User.tier` is a level driven by total XP (`LEVEL_XP`), one animal per level. `getSessionUser()` corrects the stored value whenever the signed-in user's XP has crossed a threshold; other people's lists read the stored value.
- `components/forest/`: `ForestPath` (collapsible units on the home page), `Mascot` (`TIER_MASCOT[1..7]` maps tier to one of seven animals in `public/art/mascots/`), `TierBadge`.
- Navigation (`components/nav/`): three tabs (主线, 知识竞赛, 词典). Friends are reached from the profile page (first row on `/me`), not from a tab; the unread message count, computed in the root layout, shows as a red dot on the avatar. There is no 个人 tab: the avatar at the top right links to `/me` and lights up on the profile pages (`isProfileRoute`). The 词典 tab covers `/dictionary` and `/mistakes`, which share a two-way switch (`BookSwitch`) at the same spot on both pages, top bar at 900 px and wider, bottom bar below. `routeChrome.ts` decides which routes hide the chrome (lessons, exams, review).
- Motion respects `prefers-reduced-motion`.
- Keep `data-testid` attributes; `tests/e2e/` depends on `passport-login`, `nickname-input`, `register-submit`, `logout`, `lesson-link`, `choice-N`, `answer-feedback`, `next-question`, `lesson-complete`, `xp-gain`, `pk-room-create`, `pk-room-code-input`, `pk-room-join`, `room-code`, `room-guest`, `room-settings`, `room-theme-*`, `pk-difficulty-*`, `room-start`, `room-wait`, `room-leave`, `room-gone`, `duel-question` (carries `data-question-index`), `duel-choice-N`, `duel-score-self`, `duel-score-opponent`, `duel-score-opponent-progress` (carries `data-answered`), `duel-gain`, `duel-untimed`, `duel-waiting`, `duel-grace`, `duel-again`, `duel-finished`, `combo`, `verdict-combo`, `best-combo`, `level-progress`, `level-up`, `level-card`, `hud`, `streak-card`, `sound-switch`, `me-edit`, `me-nickname`, `me-bio`, `avatar-species-<species>`, `avatar-<key>`, `avatar-current`, `profile-nickname`, `profile-bio`, `profile-save`, `profile-bio-text`; `<Avatar>` carries `data-avatar`.

## Testing notes

- **Vitest** unit tests in `tests/unit/` (117 cases in 17 files), all pure functions except `signDb.service` and `pk.questionBank`, which read `data/sign-database/`.
- **Playwright** e2e in `tests/e2e/` (5 cases): `login.spec.ts`, `happy-path.spec.ts`, `profile.spec.ts`, `pk-duel.spec.ts`. The config starts the passport stub on port 3000 and the dev server on port 3001; tests talk to port 3000. A global setup (`tests/e2e/support/warm-up.ts`) requests every route the specs use before they run, because the dev server reloads open pages the first time it compiles a route and that drops in-page state such as a player waiting in a room. Add new routes to that list when a spec starts using them. `NEXT_PUBLIC_BASE_PATH` must be unset. Determinism comes from test-only routes that return answer keys (`/api/test/lesson-answers`, `/api/test/exam-answer-key`, `/api/pk/match/[id]/answer-key`); they answer 404 when `NODE_ENV=production`. The passport stub also relays a browser disconnect to the dev server; room presence depends on that.
- `scripts/qa/race.py` drives the whole 联机对战 flow with three accounts on two screen widths. `scripts/qa/profile.py` does the same for the profile page, and `scripts/qa/lesson.py` plays the first lesson as a new user (answer feedback, combo, completion, the home page afterwards, the sound switch). `race.py dev <dir>` runs against the e2e setup above; `race.py qa <dir>` runs against a production build started with `PASSPORT_URL` pointing at `scripts/qa/qa-stub.cjs`, behind `scripts/qa/edge.mjs` (a local HTTPS front that strips `/Handingo` like the production proxy). Without the answer key it always picks the first choice.
- Web changes should be checked at desktop and phone widths (1440, 390 and 320 px).

## Known gaps

- No installer in the repository for the expansion and communication units (see "Curriculum data").
- There is no weekly league: `User.tier` is the XP level described above, and the leaderboard only ranks this week's XP.
- Leaves (`User.leaves`) are earned and displayed but cannot be spent.
- There is no rate limit on the Handingo side beyond the claim endpoint; the passport service has its own.

## Working on this repo

- After **any** schema change: edit `prisma/schema.prisma`, run `pnpm prisma migrate dev --name <verb_noun>`, then `pnpm prisma generate`.
- New database access goes into a service function under `src/lib/<domain>/`, not into `app/`.
- API errors are short English codes (`{ error: 'bad input' }`); add the Chinese text for a new code to `src/lib/errorText.ts`.
- When replacing curriculum content, edit `prisma/seed-data/*.ts` and register new chapters in `prisma/seed-data/index.ts`. Each `LessonSpec.signIds` is the distractor pool for that lesson, so curate it for easily confused signs.
