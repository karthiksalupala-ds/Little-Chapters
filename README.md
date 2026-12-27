# Little Chapters

<div align="center">

<img src="public/little-chapters-finale.gif" alt="Little Chapters animated product preview" width="900">

### Every Little Moment, A Forever Story.

[![Next.js](https://img.shields.io/badge/Next.js-16.5.3-173B31?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-173B31?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-173B31?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6.19.1-173B31?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![SQLite](https://img.shields.io/badge/Database-SQLite-173B31?logo=sqlite&logoColor=white)](https://sqlite.org/)
[![Status](https://img.shields.io/badge/Status-Active%20Development-EABAA1?color=EABAA1&labelColor=173B31)](#project-status)

**A private, AI-assisted family memory companion for photographs, voice notes, written stories and childhood milestones.**

[Quick Start](#quick-start) · [Features](#features) · [Screens](#screens) · [Architecture](#architecture) · [Development](#development)

</div>

---

## Why Little Chapters

Childhood produces thousands of ordinary moments that become irreplaceable
memories. Little Chapters gives families one private place to organise those
moments by child, date and milestone.

The product is intentionally designed as a quiet family archive, not a social
network or a generic photo-management dashboard.

> [!NOTE]
> The Render setup below is a single-instance hackathon deployment using a
> persistent disk for SQLite and private media. It is not a horizontally
> scalable production architecture; managed database and object storage remain
> future work.

---

## Screens

<div align="center">
  <table>
    <tr>
      <td align="center">
        <img src="public/images/demo/demo-family-01.jpg" alt="A family sharing a sunset by the water" width="280">
        <br>
        <sub><strong>Preserve</strong></sub>
      </td>
      <td align="center">
        <img src="public/images/demo/demo-family-02.jpg" alt="A little photographer peeking through a toy camera" width="280">
        <br>
        <sub><strong>Remember</strong></sub>
      </td>
      <td align="center">
        <img src="public/images/demo/demo-family-03.jpg" alt="A young child discovering color through finger painting" width="280">
        <br>
        <sub><strong>Retell</strong></sub>
      </td>
    </tr>
  </table>
</div>

> The introduction uses locally stored sample photography from Unsplash under
> the [Unsplash License](https://unsplash.com/license). These are fictional demo
> visuals, not photographs uploaded by a Little Chapters family.

---

## Features

### Implemented

- Secure parent registration and login
- Signed HttpOnly JWT sessions
- Child profile onboarding and multiple child profiles
- Parent ownership checks across child and memory operations
- Photo, video, voice and written memories
- Private media retrieval through authenticated routes
- Memory creation, editing, viewing and deletion
- Compact, responsive photo/video timeline grouped by month and year, with search and filters
- Milestone creation, editing, completion and reopening
- In-app milestone reminder states
- Real dashboard counts and recent memories
- Sarvam-powered writing suggestions across memory, profile, milestone and story text fields
- Shared AI Voice Helper across signed-in screens, with animated listening/transcription, editable transcript review, contextual field insertion and voice memory search
- In-browser voice-note recording with playback preview before saving
- Floating Little Chapters AI companion for memory prompts and app help
- Saaras v4 voice transcription
- Sarvam 105B memory organisation and story drafts
- Birthday Story Studio drafts built from up to eight approved memories
- Parent editing and explicit approval before story narration
- Animated photo-story video exports with story captions, optional narration, download and private timeline save
- Five selectable Bulbul v4 Flash narration voices for approved stories, with regeneration for voice comparison
- Responsive, warm editorial UI

### Planned

- Family invitations and contributor permissions
- Persistent cloud object storage
- Managed production database
- Deployment and export/data controls

---

## Project Status

| Phase | Scope | State |
|---|---|---|
| 1–3 | Foundation, Prisma and authentication | Complete |
| 4 | Public introduction and visual system | Complete |
| 5 | Memory capture and private storage | Complete |
| 6 | Chronological timeline and filters | Complete |
| 7 | Milestones and in-app reminders | Complete |
| 8 | Saaras, Sarvam 105B and Bulbul | Complete |
| 9 | Birthday Story Studio | Complete |
| 10 | Family sharing and deployment | Planned |

---

## Technology

| Area | Technology |
|---|---|
| Framework | Next.js 16.5.3 App Router |
| Language | TypeScript 5 |
| UI | React 19, Motion, Lucide |
| Styling | Tailwind CSS 4 and shared global CSS |
| Database | Prisma 6.19.1 with SQLite |
| Authentication | jose signed cookies and bcryptjs |
| Validation | Zod |
| AI | Official `sarvamai` SDK |

---

## Architecture

```mermaid
flowchart LR
    Parent[Parent] --> Auth[Secure Session]
    Auth --> Dashboard[Dashboard]
    Dashboard --> Children[Child Profiles]
    Dashboard --> Timeline[Memory Timeline]
    Dashboard --> Stories[Birthday Story Studio]
    Children --> Memories[Memories]
    Timeline --> Memories
    Memories --> Stories
    Memories --> PrivateMedia[Private Local Media]
    Memories --> AI[Server-only Sarvam Routes]
    Stories --> Video[In-browser Photo Video]
    Video --> PrivateMedia
    Stories --> AI
    AI --> Saaras[Saaras v4]
    AI --> Sarvam[Sarvam 105B]
    AI --> Bulbul[Bulbul v4 Flash]
    Bulbul --> PrivateAudio[Private Generated Audio]
```

### Main routes

| Route | Purpose |
|---|---|
| `/` | Public product introduction |
| `/login` and `/register` | Authentication |
| `/onboarding` | First child-profile setup |
| `/dashboard` | Parent and child overview |
| `/children` | Profile list and management |
| `/memories` | Chronological timeline |
| `/memories/new` | Add a memory |
| `/milestones` | Upcoming and completed milestones |
| `/stories` | Create a birthday story from selected memories |
| `/stories/[storyId]` | Review, edit, approve and narrate a story |

---

## Sarvam AI

Phase 8 currently provides server-only integrations:

| Product | Model | Purpose |
|---|---|---|
| Saaras | `saaras:v4` | Transcribe voice memories and short dictation in supported languages |
| Sarvam 105B | `sarvam-105b` | Suggest titles/tags and draft single- or multi-memory stories |
| Bulbul | `bulbul:v4-flash` | Narrate approved story text |

Approved stories can be narrated in English (India) with five selectable Bulbul
voices: Simran, Aditi, Chandrika, Shubh (gentle), and Sarang. Change the voice
and regenerate to compare; the selected voice is saved with the story.

After approving a story with photo memories, create a moving WebM photo video
using the story as captions and optionally include its saved narration. Keep the
page visible while it renders; the result can be downloaded or saved as a
private video memory.

The API key is read only from `SARVAM_API_KEY` in server code.
No provider key is exposed to the browser.

For exact endpoint requirements, use:

- [Sarvam developer instructions](https://docs.sarvam.ai/api/developer-tools/build-with-ai.md)
- [Sarvam speech-to-text](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe)
- [Sarvam chat completions](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2)
- [Sarvam text-to-speech](https://docs.sarvam.ai/api-reference/text-to-speech/convert)

---

## Private Storage

```text
Database metadata
  Prisma -> SQLite

Private family media
  storage/memories/
  storage/children/
  storage/stories/

Public access
  No direct URLs
  Ownership-checked API routes only
```

For the single-instance Render deployment, the persistent disk is mounted at
the app's existing `storage/` directory, so SQLite and private uploads survive
restarts and deploys. Keep one service instance; Render disks cannot be shared
across instances. Move media to object storage and SQLite to managed
infrastructure before scaling beyond this setup.

---

## Quick Start

### Requirements

- Node.js 20+
- npm

### Install

```powershell
npm.cmd install
```

### Configure

```powershell
Copy-Item .env.example .env
```

```env
DATABASE_URL="file:./demo.db"
AUTH_SECRET="replace-with-a-long-random-string"
SARVAM_API_KEY=""
```

Never commit `.env`, SQLite files, private media or API keys.

### Initialise and run

```powershell
npx.cmd prisma generate
npx.cmd prisma migrate dev
$env:DEMO_SEED_ENABLED = "true"
npm.cmd run demo:seed
Remove-Item Env:DEMO_SEED_ENABLED
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Hackathon demo account

The setup above seeds the fictional sample family into the dedicated demo
database before starting the app. `npm.cmd run dev` does not run a seed on
startup. To refresh demo records later, first confirm `.env` points to an
isolated demo database, then run:

```powershell
$env:DEMO_SEED_ENABLED = "true"
npm.cmd run demo:seed
Remove-Item Env:DEMO_SEED_ENABLED
```

Log in at `/login` with:

- Email: `demo@littlechapters.app`
- Password: `LittleChaptersDemo26!`

The seed creates a child profile, ten private sample photos, a video, written
memories, completed and upcoming milestones, and an unapproved story draft for
reviewers to inspect and approve. Its fictional photos are downloaded from
Unsplash and stored in the repository for reliable local use. The seed is
repeatable and only updates its sample records. AI generation and narration
require `SARVAM_API_KEY` in `.env`. Seeding is blocked unless
`DEMO_SEED_ENABLED=true` is set explicitly. Only enable it for an isolated
hackathon/demo database; never seed the shared demo account into a database
containing real family data.

### Deploy to Render

This repository includes a [Render Blueprint](render.yaml) for a single
Singapore-region Node service with a persistent disk. Render requires a paid
service plan for persistent disks; review its current pricing before creating
the service. After pushing this configuration to GitHub, use the
[Render deploy flow](https://render.com/deploy?repo=https://github.com/karthiksalupala-ds/Little-Chapters).

1. Push the repository and deployment changes to GitHub.
2. In Render, create a **Blueprint** from this repository and review the
   service plan and disk before confirming.
3. Provide `SARVAM_API_KEY` in Render's secret prompt (or set it later in the
   service environment). Never add the key to the repository.
4. Wait for the first deploy. The service applies Prisma migrations at startup;
   `AUTH_SECRET` is generated by Render. The database and private uploads are
   stored under `/opt/render/project/src/storage`.
5. To enable the fictional hackathon account, open the service's Shell and run
   `DEMO_SEED_ENABLED=true npm run demo:seed` once. Do this only on a dedicated
   demo deployment: the credentials are public and anyone can use that shared
   account. Do not seed a database that contains real family data.

Subsequent deploys run migrations but do not reseed or overwrite demo records.
Render persistent disks are single-instance and deployments briefly stop the
service while swapping instances. This setup is for a hackathon demonstration,
not a multi-user production launch.

---

## Development Checks

```powershell
npm.cmd run lint
npx.cmd tsc --noEmit
npx.cmd prisma validate
npx.cmd prisma migrate status
npm.cmd run build
```

---

## Security

- bcrypt password hashing
- Signed HttpOnly session cookies
- Zod server-side validation
- Parent ownership checks on child, memory, milestone and story operations
- Ownership-checked media and AI routes
- Private files outside `public/`
- Safe generated filenames
- Provider requests kept on the server
- Sarvam outputs shown as reviewable drafts before final approval

---

## Roadmap

- [ ] Family invitations and roles
- [ ] Contributor memory approval
- [ ] Privacy and data export controls
- [ ] Persistent object storage
- [ ] Managed production database
- [ ] Scalable production deployment, monitoring and observability

---

## Demo Assets

- [15-second system workflow demo](video-deliverables/system-demo/Little-Chapters-System-Demo-15s.mp4)
- [Animated product preview](public/little-chapters-finale.gif)
- [Online sample photo gallery](public/images/demo/)
- [Photo sources and license](public/images/demo/SOURCES.md)
- [Final montage video](public/little-chapters-finale.mp4)

These assets are demonstration content. Replace them with properly licensed
photography before a public release.

---

<div align="center">

<strong>Little Chapters</strong>

<em>Every Little Moment, A Forever Story.</em>

</div>
