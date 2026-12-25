# Little Chapters

## Sarvam AI

Before writing or changing code that calls Sarvam AI, read
https://docs.sarvam.ai/api/developer-tools/build-with-ai.md and follow its
"Instructions for AI agents".

Look up every endpoint, parameter and model ID in the docs (append `.md` to a
page URL, or use the sarvam-docs MCP server) instead of relying on memory.

Use the official `sarvamai` SDK and read the key from `SARVAM_API_KEY`.
Never put the key in client code.

Models in this product:

- Speech to text: `saaras:v4` via `client.speechToText.transcribe`
- Chat / stories: `sarvam-105b` via `client.chat.completionsV2`
- Text to speech: `bulbul:v4-flash` via `client.textToSpeech.convert`
- Translation: `mayura:v1` via `client.text.translate`

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
