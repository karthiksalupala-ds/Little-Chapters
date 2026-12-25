# Little Chapters

Little Chapters is a private, AI-powered childhood-memory companion for parents and families. It is built with Next.js, TypeScript, Prisma, SQLite, and Sarvam AI.

For full project context, architecture, visual direction, security guidance, and the current implementation roadmap, read [COPILOT_HANDOFF.md](./COPILOT_HANDOFF.md) before making changes.

## Getting Started

First, run the development server:

```bash
npm.cmd run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

Set up `.env` from `.env.example`. Never commit `.env`, database files, API keys, or private family media.

Run checks before committing:

```powershell
npm.cmd run lint
npx.cmd tsc --noEmit
npm.cmd run build
npx.cmd prisma validate
```

