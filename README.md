# Last Drop

Last Drop is a React/Vite game with private, in-memory multiplayer rooms and peer-to-peer voice. The production deployment is one Node.js service: Express serves Vite's `dist` bundle and Socket.IO shares that HTTP server and origin.

## Requirements and local development

Use Node.js 22.12 or later in the Node 22 line. The package `engines` range lets Render select a current Node 22 release.

```powershell
npm ci
Copy-Item .env.example .env
npm run dev:all
```

Open `http://localhost:5173` for the Vite frontend; it proxies Socket.IO to port 3001. `npm run dev` also works with a separately running `npm run server`. Local development allows cross-origin requests for convenience; production accepts same-origin Socket.IO connections by default.

Run the game in two browser windows to create a private room and join by code or invitation link. The computer mode works offline. Microphone access requires HTTPS or localhost. Headphones are recommended.

## Tests and local production test

```powershell
npm test
npm run build
npm run test:production
```

`test:production` starts the built production server on a temporary local port and checks health, the home page and direct room-link fallback, rejected foreign Socket.IO origins, room create/join, real-time game actions, reconnect/resume, voice signalling, round results/readiness, rematch, and the lost-room response after a server restart. Voice signalling is tested; real microphone/ICE connectivity still needs two HTTPS browsers and suitable network conditions.

To manually open the production UI, use one PowerShell terminal:

```powershell
$env:NODE_ENV = 'production'
$env:PORT = '3001'
npm start
```

In another terminal:

```powershell
Invoke-RestMethod http://localhost:3001/healthz
((Invoke-WebRequest 'http://localhost:3001/?room=ABC234').StatusCode)
```

Then visit `http://localhost:3001` in two browser windows, try computer mode, and create/join a room. `npm run build` must run before `npm start`.

## Deploy to Render through GitHub

1. Push the Last Drop project to a GitHub repository. If it is in a subdirectory, use the directory containing this `package.json` as Render's **Root Directory** (for example `last-drop-v3/last-drop`).
2. In Render, choose **New + → Blueprint** and select that repository, or create a **Web Service** from it and copy the settings in `render.yaml`.
3. Use the lowest-cost instance appropriate for testing (the blueprint selects Render's Free plan where available). Build command: `npm ci && npm run build`. Start command: `npm start`. Health check path: `/healthz`. `render.yaml` disables automatic deploys on later Git pushes; use Render's manual deploy action when you want to publish changes.
4. Wait for the build/deploy to finish, then open the HTTPS URL Render assigns. Both players use that same URL; invitations use its current origin, and the Socket.IO connection automatically stays same-origin.
5. Test from two different networks/devices. Grant microphone permission in each browser. Keep the Render service and HTTPS URL available while testing.

The app uses no database. Rooms, reconnection tokens, scores, and readiness are process memory and are lost on deploy/restart. Render's free service may sleep when idle; waking can take time and an instance restart ends active rooms. Use a paid always-on instance only if friends need uninterrupted sessions.

## Environment variables

Copy `.env.example` for local work. Render variables should be added in the service's Environment settings; never commit `.env` or private credentials.

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | Platform-provided in production | HTTP port. Defaults to 3001 locally; listens on `0.0.0.0`. |
| `NODE_ENV` | Set to `production` on Render | Enables strict same-origin checks and proxy-aware HTTPS headers. |
| `ALLOWED_ORIGINS` | No | Optional comma-separated exact trusted origins. Leave unset for same-origin production. Development can use Vite's proxy. |
| `STUN_URLS` | No | Comma-separated STUN URLs; defaults to Google's public STUN endpoint. |
| `TURN_URLS` | No | Comma-separated TURN/TURNS URLs for a TURN service. Configure together with `TURN_SHARED_SECRET`. |
| `TURN_SHARED_SECRET` | No | At least 32 characters. Keep only in server environment settings; used to mint expiring coturn REST credentials, never sent to the browser. |
| `TURN_TTL_SECONDS` | No | Lifetime of generated browser TURN credentials; defaults to 3600, allowed range 60–86400. |
| `MAX_ACTIVE_ROOMS` | No | In-memory room cap; defaults to 500 (allowed range 1–5000). |
| `MAX_CONNECTIONS` | No | Concurrent Socket.IO connection cap; defaults to 1000 (allowed range 1–10000). |
| `VITE_SERVER_URL` | Development only | Optional separate Socket.IO server URL for local development. Do not set for production; frontend values are public. |

### Optional TURN relay

Without TURN, STUN-only voice can fail when a carrier, firewall, or NAT blocks direct peer-to-peer connections; gameplay remains available. To use coturn or a compatible TURN provider, set `TURN_URLS` and a private `TURN_SHARED_SECRET` in the server's environment, and configure the TURN service for REST/shared-secret authentication with that same secret. The server creates time-limited usernames/passwords using the coturn REST HMAC-SHA1 scheme and returns only those expiring values to room clients. Never put the shared secret, provider API keys, or static TURN passwords in a `VITE_*` variable or frontend bundle. Follow the TURN provider's documentation for TLS and relay ports.

## Operational limits

- The game server validates Socket.IO payload shapes, enforces per-socket event limits, caps incoming Socket.IO messages/connections/rooms, and only routes voice signals between room members.
- A disconnected player has 30 seconds to resume with their session token. If they do not, the room is closed. Explicit server restarts close rooms and clients are told to create a new room.
- There is no persistence, authentication, matchmaking, or cross-instance coordination. Run one instance only; horizontal scaling would require shared session/room coordination and sticky transport handling.
- Voice uses WebRTC and browser microphone permissions; a TURN provider is optional for testing but may be required for reliable calls across restrictive mobile and Wi-Fi networks. Audio permission/autoplay remains controlled by each browser, especially iOS Safari.
