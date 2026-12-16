# 亞丁傳說 Online

## 3D Action RPG build

Open `/arpg.html` for the separate Three.js isometric ARPG prototype: animated 3D player/enemy models, click-to-move, real-time enemy aggro, combat skills, random equipment drops, pickup, inventory, equipment slots, 3D paper-doll preview, character stats, save/load and a portal-linked graveyard zone. Model provenance is documented in `ARPG_ASSETS.md`.

The original 2D prototype remains available at `/`.

A browser-playable 2D isometric fantasy MMORPG-inspired prototype.

## Current prototype
- Canvas-based isometric field
- Keyboard movement (WASD / arrow keys)
- Select and attack nearby monsters
- HP / MP / XP / leveling / gold
- Healing potions, rest and monster respawns

## Run locally
Serve this directory with any static HTTP server, for example:
`python -m http.server 8080`

Then open http://localhost:8080.

## Deployment
The included `render.yaml` describes a Render static site.

## Important status
This is currently a single-player browser prototype. It does not yet have accounts, server-authoritative combat, persistent characters, chat, trading or true multiplayer. Those require a separate real-time backend and database.

All artwork in this prototype uses canvas shapes and emoji placeholders; replace with original sprite assets before a production release.
