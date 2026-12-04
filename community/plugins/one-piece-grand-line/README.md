# One Piece: Grand Line Edition

Complete community reference template demonstrating every theming, UI hook, audio, companion, and `/swarm` sidecar visualization capability in this fork.

Pair with the **`one-piece-grand-line`** folder theme (which bundles the offline `Rye` and `Pirata One` woodblock fonts plus the Grand Line nautical sea chart).

## Features

- **6 Live-Switchable Saga Palettes** via the title-bar Log Pose compass or floating bottom-right HUD (`Grand Line Night`, `Wanted Poster`, `Gear 5`, `Wano Kuni`, `Egghead Island`, `Roronoa Zoro`).
- **Live Berry Bounty (`₿`) & Woodblock Wanted Poster Modal** with embedded portrait artwork (`assets/wanted-portrait.jpg`), editable Pirate Name & Epithet, 8 rank tiers, and voyage stats.
- **Animated Pixel Straw Hat Companion** patrolling the bottom edge (walks, sprints during streaming/swarms, leaps & cheers on completed replies, naps when idle).
- **Reversible Pirate UI Terminology Re-skin** (`Set Sail`, `Ship's Logbook`, `Islands & Territories`, `Den Den Transmissions`, `Shipwright Deck`, `Captain's Quarters`).
- **Synthesized Web Audio Den Den Mushi & Haki Alerts** (zero external audio files).
- **Straw Hat Grand Fleet `/swarm` Sidecar Visualization (`swarm.js` + `styles/swarm.css`)**:
  - Replaces every Swarm bee sprite across Overview, Board, Members, Hive, and Mentions with crisp 22×18 2-frame One Piece pixel characters.
  - **Nami** leads as Coordinator; **Luffy, Zoro, Sanji, Chopper, Robin, Franky, Usopp, Brook, Jinbe, Trafalgar Law, Shanks, and Ace** auto-match by worker name or auto-assign uniquely to generic workers, with a tinted **Grand Fleet Pirate Sailor** fallback for swarms larger than 12 crewmates.
  - Adds the Grand Fleet War Room banner, sea-chart radar behind the Hex Graph, glowing island hex borders, and pirate sub-tab labels.
- **Optional Discord Rich Presence** displaying your live Berry Bounty and Pirate Rank via `plugin.presence`.
