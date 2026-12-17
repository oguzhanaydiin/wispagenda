# Wispagenda

Personal workday agenda on this device. Plan the clock, keep loose tasks, and park notes on the desk. Everything stays local — no account. Move days to another device with a backup (file or clipboard) from Settings.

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
