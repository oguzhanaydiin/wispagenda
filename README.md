# Wispagenda

Personal workday agenda on this device. Plan the clock, keep loose tasks, and park notes on the desk. Everything stays local — no account. Move days to another device with a backup (file or clipboard) from Settings.

## What's here

Today holds the clock and what is still loose. Add a block or a loose task, edit or delete it, mark work done or skipped, and send it to another day. Deleting a block or task asks first. A space is optional; pick a name already on this device or type a new one.

Focus shows the block you are in now: time left, plus Done and Skip. Desk keeps notes and pictures for the open day. Week lists each day's clock and loose work. Tasks is the loose list for that day. Spaces groups the open week and can rename or merge names. Search finds a title or space and lands on that work. Review reads how the day went.

A block can repeat weekly on the same weekday and keeps going as later weeks come into view. Edits update this day and future. Deleting a weekly block asks for this day, or this day and future.

The first open shows a short tour of Today, Focus, Desk, Week, Tasks, Spaces, Search, Review, and Settings. Settings can replay it. Reminders ping once when an open block starts, while this window is open. A closed app stays quiet. Theme follows the system, or stays light or dark. If today is open when midnight passes, the day follows.

## Run

```bash
pnpm install
pnpm tauri dev
```

Web-only (no desktop shell):

```bash
pnpm dev
```

## Windows install build

```bash
pnpm tauri build
```

Installer output lands under `src-tauri/target/release/bundle/` (NSIS and/or MSI). Install from there on this machine.

## Stack

Tauri 2, React 19, Vite, TypeScript, [wispui](https://github.com/oguzhanaydiin/wispui).
