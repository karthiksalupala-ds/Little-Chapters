# Little Chapters — Copilot Handoff

## What this is

Little Chapters is a private, AI-powered childhood-memory companion for parents and families. It will organise photos, videos, voice notes, and written memories into timelines; track milestones; produce stories; and eventually support controlled family contribution.

The project is a **Next.js 16.5.3 App Router** application using TypeScript, Tailwind CSS 4, Prisma 6, and SQLite. The GitHub remote is already configured as `origin` for `karthiksalupala-ds/Little-Chapters`; do not run `git init` or replace the remote.

## Current state

- Phases 1–3 are committed and pushed: foundation, Prisma migration, secure authentication.
- Phase 4 styling was committed previously, but there are currently **uncommitted UI refinements** in the working tree. Preserve and review them before committing.
- The public route `/` is a work-in-progress cinematic product-film introduction. It uses Motion and layered media cards, not a book/scrapbook metaphor.
- `/login` and `/register` are working server-action forms with password hashing and session creation. They now have full-bleed editorial image panels.
- `/onboarding` and `/dashboard` exist but the dashboard is still an early empty-state / real-data foundation, not a finished product dashboard.

## Run locally

```powershell
npm.cmd run dev
```

Then open `http://localhost:3000`.

Quality checks:

```powershell
npm.cmd run lint
npx.cmd tsc --noEmit
npm.cmd run build
npx.cmd prisma validate
```

On PowerShell, use `npm.cmd` if execution policy blocks `npm.ps1`.

## Environment and secrets

`.env` is ignored by Git (`.env*` in `.gitignore`). Never commit it, database files, user media, or keys. Copy `.env.example` as the template:

```env
DATABASE_URL="file:./dev.db"
AUTH_SECRET="a-long-unique-production-secret"
SARVAM_API_KEY=""
```

`SARVAM_API_KEY` is intended only for server code. Never prefix it with `NEXT_PUBLIC_` or return it to the client. A local key may already be present; do not print it, move it, or add it to source control.

## Architecture

### Authentication

- Server actions: `src/app/(auth)/actions.ts`
- Session JWT and secure HTTP-only cookie: `src/lib/auth.ts`
- Password hashing: `bcryptjs` with 12 rounds.
- `requireUser()` redirects unauthenticated requests to `/login`.
- The application uses `export const instant = false` on request-bound pages because Next 16 has `cacheComponents` enabled.

### Database

- Schema: `prisma/schema.prisma`
- Development database: SQLite via `DATABASE_URL`.
- Existing domain models: `User`, `Child`, `Memory`, `Milestone`, `FamilyMembership`, `FamilyInvite`, `Story`, `AssistantMessage`, and `DismissedAlert`.
- Do not replace the schema or change migrations without a deliberate explanation. Run `npx prisma migrate dev` only after an approved schema change.

### UI and visual direction

- Global styles: `src/app/globals.css`
- Brand component: `src/components/brand.tsx`
- Application shell: `src/components/app-shell.tsx`
- Product film: `src/components/living-memory-book.tsx`
- Approved visual direction: warm ivory / botanical green / soft sage / muted peach / restrained lavender, premium editorial typography, emotional but not generic SaaS.
- The current requested public opening is a **3D interactive product introduction that feels like a launch film**. It should use real photography and layered motion surfaces. Do not use books, scrapbook pages, or placeholder gradient cards.
- The film now has three distinct scenes; each must retain unique real imagery, labels, timeline copy, and voice-memory copy.
- Current external editorial images come from Unsplash URLs. If making this production-ready, download appropriately licensed approved assets to `public/` and record attribution/asset source.

## Sarvam AI requirements

Read `AGENTS.md` before changing any Sarvam integration. Also read the current official docs at `https://docs.sarvam.ai/api/developer-tools/build-with-ai.md` and the specific endpoint docs before coding.

Required models and SDK calls:

- Speech to text: `saaras:v4` via `client.speechToText.transcribe`
- Stories/chat: `sarvam-105b` via `client.chat.completionsV2`
- Text-to-speech: `bulbul:v4-flash` via `client.textToSpeech.convert`
- Translation: `mayura:v1` via `client.text.translate`

Use the official installed `sarvamai` SDK, explicitly set the model, read the key from `process.env.SARVAM_API_KEY`, and put every call in server-only code / Route Handlers. Verify endpoint parameters in official docs immediately before implementation. Do not invent successful responses.

Suggested next Sarvam milestone: implement an authenticated server Route Handler for optional Bulbul narration of the public product-film transcript, with user-triggered playback only, captions, mute/replay, reduced-motion support, and graceful real error states. Do not autoplay sound. Test it with the locally configured key before claiming it works.

## Product roadmap

1. Finish the public product-film visual review and commit it.
2. Build child-profile onboarding against the existing `Child` model.
3. Build real-data dashboard from the user’s owned children/memories/milestones.
4. Add private memory upload/storage and timeline.
5. Add actual Sarvam integrations server-side, one at a time, with live testing.
6. Build milestones, story studio, sharing, and privacy/settings.

## Git workflow

Before changes: inspect `git status`, preserve existing work, and never reset or delete unrelated changes. Before a commit, inspect staged paths and scan for accidental `.env`, credentials, media, and database files. Make small meaningful commits and push to `origin main` only once lint, typecheck, and a production build pass.

Recent committed baseline:

```text
84a7c00 feat: add living memory book introduction
76d3d05 feat: establish premium visual system
ca9d923 feat: add secure parent authentication
89f5ed4 chore: add initial Prisma migration
fdb1319 chore: establish Little Chapters baseline
```

## Important user expectations

- Inspect before changing and preserve working authentication, Prisma, migration, and Git setup.
- The user values visual quality. Do not present unfinished placeholders as complete.
- Keep the app runnable after each phase; report files changed, tests, issues, and next step.
- Respond in a direct collaborative style. The user sometimes communicates in Telugu-English; understand intent, but keep technical handoff documentation in clear English.
