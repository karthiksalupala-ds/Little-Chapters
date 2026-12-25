# Little Chapters

<div align="center">

<picture>
<<<<<<< HEAD
  <source media="
  (prefers-color-scheme: dark)" srcset="public/images/memory-04.jpg">
=======
>>>>>>> 32c79098bb3a83cac5afcb13901e539d305cdbd3
  <img src="public/images/memory-01.jpg" alt="Little Chapters family memory visual" width="900">
</picture>

### Every Little Moment, A Forever Story.

[![Next.js](https://img.shields.io/badge/Next.js-16.5.3-173B31?logo=nextdotjs&logoColor=FAF7F0)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-173B31?logo=react&logoColor=FAF7F0)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-173B31?logo=typescript&logoColor=FAF7F0)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6.19.1-173B31?logo=prisma&logoColor=FAF7F0)](https://www.prisma.io/)
[![SQLite](https://img.shields.io/badge/SQLite-Local-173B31?logo=sqlite&logoColor=FAF7F0)](https://www.sqlite.org/)

**A private childhood memory companion for families.**

</div>

---

## Why Little Chapters

Childhood moves quickly. Little Chapters helps parents keep the photographs,
voice recordings, written notes and milestones that make each chapter of a
child's life worth returning to.

It is designed as a calm family archive rather than another social network or
generic cloud storage dashboard.

## Product Preview

<div align="center">
  <table>
    <tr>
      <td align="center">
        <img src="public/images/memory-01.jpg" alt="Family memory preview one" width="280">
        <br>
        <sub>Preserve the moment</sub>
      </td>
      <td align="center">
        <img src="public/images/memory-02.jpg" alt="Family memory preview two" width="280">
        <br>
        <sub>Grow the timeline</sub>
      </td>
      <td align="center">
        <img src="public/images/memory-03.jpg" alt="Family memory preview three" width="280">
        <br>
        <sub>Keep it close</sub>
      </td>
    </tr>
  </table>
</div>

<div align="center">
  <img src="public/little-chapters-finale.gif" alt="Little Chapters animated demonstration" width="900">
</div>

> The photographs in this repository are demonstration assets used for visual
> development. They are not private customer memories or generated user data.

---

## Current Product Status

| Area | Status |
|---|---|
| Parent registration and login | Implemented |
| Secure signed session cookies | Implemented |
| Child profiles and onboarding | Implemented |
| Multiple child profiles | Implemented |
| Parent and child ownership checks | Implemented |
| Photo, video, voice and written memories | Implemented |
| Private memory media routes | Implemented |
| Memory create, view, edit and delete | Implemented |
| Dashboard memory counts and recent memories | Implemented |
| Month/year timeline grouping | Implemented |
| Timeline search and filters | Implemented |
| Milestones and custom milestone management | Implemented |
| Honesty in-app milestone reminders | Implemented |
| Sarvam AI transcription | Not implemented |
| Sarvam 105B memory organisation and stories | Not implemented |
| Bulbul story narration | Not implemented |
| Family invitations and contributor permissions | Not implemented |

---

## Core Features

### Parent Account

- Secure registration and login
- Password hashing with bcrypt
- Signed HttpOnly session cookies
- Server-side route authorization
- Existing-parent onboarding bypass

### Child Profiles

- Create and edit child profiles
- Name, date of birth and private description
- Optional profile photograph
- Multiple profiles under one authenticated parent
- Ownership-protected profile routes

### Memory Capture

- **Photo memories** — JPG, PNG and WebP
- **Video memories** — MP4, WebM and MOV
- **Voice memories** — MP3, M4A, WAV, WebM and OGG
- **Written memories** — comfortable editorial story content
- Title, memory date, personal note and tags
- Optional milestone association
- Drag-and-drop, file selection, previews and upload progress

### Chronological Timeline

- Child-specific memory timeline
- Memories grouped by month and year
- Search by title and personal note
- Filter by memory type, year, month and tag
- Cursor pagination
- Direct links from timeline cards to memory details

### Real Dashboard

- Parent greeting
- Multiple-child switcher
- Calculated child age
- Real memory count
- Recent memories
- Meaningful first-memory state

---

## Technology Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 App Router |
| Language | TypeScript |
| UI | React 19, Motion, Lucide |
| Styling | Tailwind CSS 4 and shared global design tokens |
| Database | Prisma 6 with SQLite |
| Authentication | jose JWT cookies and bcryptjs |
| Validation | Zod |
| Current AI SDK | Sarvamai package installed, integrations not implemented |

---

## Architecture

```text
src/
├── app/
│   ├── (auth)/                 # Login and registration
│   ├── dashboard/              # Real child and memory dashboard
│   ├── onboarding/             # First-child setup
│   ├── children/               # Profile list, detail and edit
│   ├── memories/               # Timeline, create, detail and edit
│   └── api/
│       ├── memories/           # Ownership-checked memory creation
│       ├── media/[memoryId]/   # Ownership-checked memory retrieval
│       └── child-photo/[id]/   # Ownership-checked child photo retrieval
├── components/
│   ├── app-shell.tsx
│   ├── child-profile-form.tsx
│   ├── memory-form.tsx
│   └── delete-memory-button.tsx
└── lib/
    ├── auth.ts
    ├── prisma.ts
    ├── child-actions.ts
    ├── memory-actions.ts
    ├── memory-storage.ts
    └── validators/
```

---

## Database

The primary Prisma models are:

- `User`
- `Child`
- `Memory`
- `Milestone`
- `FamilyMembership`
- `FamilyInvite`
- `Story`
- `AssistantMessage`
- `DismissedAlert`

Timeline indexes have been added for:

- `childId + capturedAt`
- `childId + type + capturedAt`
- `milestoneId`

SQLite is the supported local database for development and hackathon use.

---

## Private Media Storage

Memory metadata is stored in Prisma. Binary media is kept outside `public/` in
the ignored `storage/memories/` directory.

All media access is authenticated and ownership checked:

```text
Client
  -> /api/media/[memoryId]
  -> authenticated parent session
  -> memory owner lookup
  -> private filesystem read
  -> binary media response
```

Profile photographs use the same ownership-first pattern through
`/api/child-photo/[childId]`.

> Current disk storage is appropriate for local development and a single-host
> deployment. Production needs persistent object storage, lifecycle policies,
> malware scanning and authenticated delivery.

---

## Development Setup

### Requirements

- Node.js 20 or newer
- npm

### Install

```powershell
npm.cmd install
```

### Environment

Copy the environment template:

```powershell
Copy-Item .env.example .env
```

```env
DATABASE_URL="file:./dev.db"
AUTH_SECRET="replace-with-a-long-random-string"
SARVAM_API_KEY=""
```

Never commit `.env`, SQLite database files, private uploads or API keys.
`SARVAM_API_KEY` is reserved for server-only code.

### Database

```powershell
npx.cmd prisma generate
npx.cmd prisma migrate dev
npx.cmd prisma validate
```

### Run

```powershell
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Quality Checks

```powershell
npm.cmd run lint
npx.cmd tsc --noEmit
npx.cmd prisma validate
npx.cmd prisma migrate status
npm.cmd run build
```

---

## Security Model

- Passwords are hashed with bcrypt and never stored in plaintext.
- Sessions use signed HttpOnly cookies.
- Protected pages use `requireUser()`.
- Child and memory mutations verify `ownerId`.
- Media routes verify parent ownership before reading private files.
- Server actions validate data using Zod.
- Unique filenames prevent collisions and predictable media paths.
- Private media is outside the public Next.js directory.

---

## Roadmap

1. Milestone management and honest in-app reminders
2. Advanced timeline visualisations
3. Saaras v4 voice transcription
4. Sarvam 105B memory organisation and story drafts
5. Bulbul v4 Flash story narration
6. Birthday Story Studio
7. Family invitations, permissions and approval workflows
8. Persistent object storage and production deployment

---

## Demo Assets

The repository includes demonstration photography and a final-product montage:

- [Memory visual 1](public/images/memory-01.jpg)
- [Memory visual 2](public/images/memory-02.jpg)
- [Memory visual 3](public/images/memory-03.jpg)
- [Memory visual 4](public/images/memory-04.jpg)
- [Final montage](public/little-chapters-finale.mp4)

Replace demonstration assets with properly licensed production photography
before public launch. Do not present sample images as real family memories.

---

## Documentation

- [Project handoff](COPILOT_HANDOFF.md)
- [Repository agent instructions](AGENTS.md)
- [Prisma schema](prisma/schema.prisma)
