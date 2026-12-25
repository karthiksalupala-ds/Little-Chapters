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
> The current repository is a local-development implementation. Sarvam AI
> integrations are connected to server-only routes, but production object
> storage and a managed database are not yet implemented.

---

## Screens

<div align="center">
  <table>
    <tr>
      <td align="center">
        <img src="public/images/memory-01.jpg" alt="Family memory visual 1" width="280">
        <br>
        <sub><strong>Preserve</strong></sub>
      </td>
      <td align="center">
        <img src="public/images/memory-02.jpg" alt="Family memory visual 2" width="280">
        <br>
        <sub><strong>Remember</strong></sub>
      </td>
      <td align="center">
        <img src="public/images/memory-03.jpg" alt="Family memory visual 3" width="280">
        <br>
        <sub><strong>Retell</strong></sub>
      </td>
    </tr>
  </table>
</div>

> Demonstration photography is used only for UI development. Replace it with
> properly licensed production assets before public launch.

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
- Month/year timeline grouping, search and filters
- Milestone creation, editing, completion and reopening
- In-app milestone reminder states
- Real dashboard counts and recent memories
- Saaras v4 voice transcription
- Sarvam 105B memory organisation and story drafts
- Bulbul v4 Flash narration for approved story drafts
- Responsive, warm editorial UI

### Planned

- Birthday Story Studio
- Family invitations and contributor permissions
- Parent approval workflows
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
| 9 | Birthday Story Studio | Planned |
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
    Children --> Memories[Memories]
    Timeline --> Memories
    Memories --> PrivateMedia[Private Local Media]
    Memories --> AI[Server-only Sarvam Routes]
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

---

## Sarvam AI

Phase 8 currently provides server-only integrations:

| Product | Model | Purpose |
|---|---|---|
| Saaras | `saaras:v4` | Transcribe parent voice memories |
| Sarvam 105B | `sarvam-105b` | Suggest titles/tags and generate story drafts |
| Bulbul | `bulbul:v4-flash` | Narrate approved story text |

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

Local disk storage is suitable for development and a single-host deployment.
Before production, move media to persistent object storage and move SQLite to
managed infrastructure.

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
DATABASE_URL="file:./dev.db"
AUTH_SECRET="replace-with-a-long-random-string"
SARVAM_API_KEY=""
```

Never commit `.env`, SQLite files, private media or API keys.

### Initialise and run

```powershell
npx.cmd prisma generate
npx.cmd prisma migrate dev
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000).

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
- Parent ownership checks on child, memory and milestone operations
- Ownership-checked media and AI routes
- Private files outside `public/`
- Safe generated filenames
- Provider requests kept on the server
- Sarvam outputs shown as reviewable drafts before final approval

---

## Roadmap

- [ ] Birthday Story Studio
- [ ] Family invitations and roles
- [ ] Contributor memory approval
- [ ] Privacy and data export controls
- [ ] Persistent object storage
- [ ] Managed production database
- [ ] Deployment, monitoring and observability

---

## Demo Assets

- [Animated product preview](public/little-chapters-finale.gif)
- [Family memory visual 1](public/images/memory-01.jpg)
- [Family memory visual 2](public/images/memory-02.jpg)
- [Family memory visual 3](public/images/memory-03.jpg)
- [Family memory visual 4](public/images/memory-04.jpg)
- [Final montage video](public/little-chapters-finale.mp4)

These assets are demonstration content. Replace them with properly licensed
photography before a public release.

---

<div align="center">

<strong>Little Chapters</strong>

<em>Every Little Moment, A Forever Story.</em>

</div>
