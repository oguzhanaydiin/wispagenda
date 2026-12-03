# Wispagenda 1.0

Personal workday agenda on this device. Not every idea — enough to feel finished.

## Already shipped

- Today clock and loose tasks (add, schedule, move, done, remove)
- Edit and delete a block
- Desk (notes, pictures, clipboard board)
- Week (clock and loose; selected day clearer)
- Review (past / today / future reading)
- Spaces (week grouped by space; set space on add / edit)
- Day switching and persistence on this device
- Send work to another day
- Theme

## Essentials still needed

1. **Settings** — real page: about / version, wipe or reset this device’s days and desk. Hide Focus in the nav until it exists (or ship a thin Focus later).
2. **Space picker** — suggest spaces already used on this device, not only free text.
3. **Edit a loose task** — change title and space without scheduling or deleting.
4. **Backup** — export and import days + desk JSON.
5. **First-run** — sample day is fine once; empty days stay empty after that.
6. **App copy** — README that is actually Wispagenda; version `1.0.0` on package and Tauri when cutting the release.
7. **Release build** — one clean Windows install path (`tauri build`).

Wipe / reset lives inside Settings. Backup without wipe still leaves junk on the device.

## Suggested order

Settings (and hide Focus) → space picker → edit loose task → backup → first-run polish → README / version → release build.

## Defer past 1.0

- Full Focus (timer / session)
- Rename or merge spaces globally
- Search
- Recurring blocks
- Cloud sync / multi-device
- Notifications
- Onboarding tour

Open each GitHub issue only when that item starts development.
