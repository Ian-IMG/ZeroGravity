# Zero-Day Terminal

Interactive black-and-green hacker deck and `/swarm` visualization showcase template for ZeroGravity.

Pair with the **`zero-day-terminal`** folder theme (which bundles the offline `assets/matrix-grid.svg` circuit backdrop, CRT scanlines, glowing composer focus, and 4 black-and-green phosphor palettes).

## Features

- **4 Live-Switchable Green Phosphor Palettes** (`Classic Phosphor`, `Emerald Breach`, `Toxic Neon`, `Stealth Ops`) plus a live **CRT Scanlines** toggle.
- **Matrix Digital Rain Canvas Overlay** rendering subtle low-opacity falling terminal glyphs behind the workspace.
- **`[ROOT@ZEROGRAVITY]` Telemetry HUD & Hacker Command Deck Modal** with quick palette switching, Swarm launcher prompt, and target flagging from conversation context menus.
- **Reversible Terminal UI Mode** re-skinning sidebar labels (`>_ New Shell`, `Active Shells`, `Target Nodes`, `Cron Daemons`, `Kernel Modules`, `/etc/config`) and cleanly restoring original labels on disable.
- **Zero-Dependency Web Audio Terminal Synth** for crisp retro beep cues with no external audio files.
- **Hacker `/swarm` Sidecar Visualization (`swarm.js` + `styles/swarm.css`)**:
  - Replaces Swarm bee sprites across Overview, Board, Members, Hive, and Mentions with crisp 22×18 2-frame pixel-art hacker operatives.
  - **`root`** leads as SysOp Coordinator; **`daemon`, `cipher`, `proxy`, `kernel`, `ghost`, `packet`, `exploit`, `scanner`, `firewall`, `tracer`, `payload`, and `botnet`** auto-match by worker name or auto-assign uniquely, with a deterministically tinted **`node-bot`** fallback for larger swarms.
  - Restyles the Swarm board header, hex graph borders, and status badges in live-synced phosphor green.
