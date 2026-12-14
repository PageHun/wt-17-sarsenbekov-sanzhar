# wt2-17-sarsenbekov-sanzhar

Assignment 1 — Node.js web service without Express. **Variant 17: Elo rating calculator.**

## Run

```bash
npm install
npm test
npm start
```

Server: http://localhost:3000 — port comes from `process.env.PORT` (default `3000`).
Dev mode with auto-reload: `npm run dev`.

## Endpoints

| Method | Path | Input | Success | Errors |
|---|---|---|---|---|
| GET | `/` | — | 200, HTML form | — |
| GET | `/style.css` | — | 200, text/css | — |
| POST | `/calculate` | form body (`application/x-www-form-urlencoded`) | 200, HTML result | 400 HTML page with errors and kept values; 413 if body > 10 KB |
| GET | `/api/calculate` | same fields in query string | 200, JSON `{ input, result, calculatedAt }` | 400 JSON `{ "error": "ValidationError", "details": { "<field>": "<message>" } }` |
| GET | `/api/history` | `?limit=` (1–100, default 20) | 200, JSON array, newest first | 400 invalid `limit` |
| DELETE | `/api/history` | — | 204, empty body | — |
| GET | `/about` | — | 200, HTML (name, student ID, variant, domain) | — |
| any | unknown path | — | — | 404 HTML (JSON for paths starting with `/api/`) |
| any | wrong method on a known path | — | — | 405 with `Allow` header |

