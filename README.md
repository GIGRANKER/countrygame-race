# BEAST DASH LIVE — TikTok Interactive Racing Game

A 60 FPS, 9:16 portrait (1080×1920) interactive racing game built for **TikTok Live** (OBS Studio / TikTok LIVE Studio). Every viewer gift, combo burst (`×50`), chat cheer, and special power-up gift synchronizes live to animate and turbo-boost custom neon beasts on screen.

## Quick Start
1. Double-click **`start-game.bat`** (or run `node server.js` in this folder).
2. Two pages open automatically:
   - **9:16 Game View (for OBS / TikTok LIVE Studio)**: `http://localhost:3000`
   - **Private Streamer Dashboard**: `http://localhost:3000/dashboard`

## Connecting to Your TikTok Live Stream
- **Direct Mode (Recommended)**: Go LIVE on TikTok, open `/dashboard`, enter your `@username`, and click **Connect Live**.
- **TikFinity Fallback**: If TikTok rate-limits direct connections in your region, open TikFinity Desktop with WebSocket enabled (`ws://localhost:21213`), switch Mode to **TikFinity Bridge**, and click **Connect Live**.
- **Test Before Going Live**: Click **Start Auto-Demo Stream** in the dashboard (or hover over the Game View and click **Start Demo**), or press keys `1`–`8` and `Space` on the Game View!

## OBS / TikTok LIVE Studio Setup
1. Add a **Browser Source**.
2. Set URL to `http://localhost:3000`.
3. Set Width to `1080` and Height to `1920` (or `540 × 960`).
4. Check **Control audio via OBS** if you want to mix the synthesized SFX.
