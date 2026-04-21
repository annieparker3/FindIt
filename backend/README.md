# FindIt Campus Backend

Express backend that proxies Gemini requests for the FindIt Campus frontend.

## Setup

1. Install dependencies:
   `npm install`
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY`.
   Optional: set `SQLITE_PATH` (default `./data/findit.db`).
3. Start in dev mode:
   `npm run dev`

Default server URL: `http://localhost:3001`

## API Endpoints

- `GET /health`
- `POST /api/gemini/chat` with `{ "prompt": "..." }`
- `POST /api/gemini/search` with `{ "prompt": "..." }`
- `POST /api/gemini/maps` with `{ "prompt": "...", "userLocation": { "lat": 0, "lng": 0 } }`
