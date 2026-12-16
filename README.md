# 亞丁傳說 Online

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
