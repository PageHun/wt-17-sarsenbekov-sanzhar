# wt2-17-sarsenbekov-sanzhar

Assignment 2 — Express MVC web application. **Variant 17: Elo rating calculator.**

The A1 Elo calculator is kept as the `/calculator` feature, and the main resource of the
application is a journal of Elo-rated **matches** stored in `data/matches.json`.

## Run

```bash
npm install
npm test
npm start
```

Server: http://localhost:3000 — port comes from `process.env.PORT` (default `3000`).
Dev mode with auto-reload: `npm run dev`.

Runtime dependencies: `express` (5.x) and `ejs`. `supertest` is a dev dependency used by tests.

## Project structure

```text
app.js                 creates and exports the Express app
server.js              imports app.js and calls listen()
routes/                pages.routes.js, matches.routes.js, api.routes.js, calculator.routes.js
controllers/           matches.controller.js, calculator.controller.js
services/              matches.service.js, calculator.service.js
models/                matches.repository.js, history.repository.js (fs/promises)
middlewares/           logger.js, validate.js, load-item.js, not-found.js, error-handler.js
views/                 partials/header.ejs, partials/footer.ejs, home.ejs, about.ejs,
                       calculator.ejs, error.ejs, items/list.ejs, items/show.ejs, items/form.ejs
public/                css/style.css (and legacy A1 public/index.html)
lib/                   calculator.js from A1 (unchanged), schemas.js, errors.js
data/                  matches.json (12 seed records), history.json (A1 calculator history)
test/                  calculator.test.js (A1), api.test.js (Supertest + validator tests)
```

Layering rules: routes only wire routers/middleware/controllers; controllers use `req`/`res`
and services; services hold business rules and never use `req`, `res` or HTTP status codes
(they throw domain errors that the central error handler maps to statuses); repositories are
the only layer using `fs/promises`.

Middleware order in `app.js`: parsers and static → logger → routes → not-found → error handler.

## Pages (server-rendered with EJS)

| Method | Path | Purpose | Success | Errors |
|---|---|---|---|---|
| GET | `/` | Home page with domain description and links | 200 | — |
| GET | `/matches` | List with search, filters, sort and pagination | 200 | 400 invalid query |
| GET | `/matches/new` | Empty create form | 200 | — |
| POST | `/matches` | Create a match | 303 to `/matches/:id?msg=created` | 400 form with errors, 400 business rule |
| GET | `/matches/:id` | Match details | 200 | 404 |
| GET | `/matches/:id/edit` | Filled edit form | 200 | 404 |
| POST | `/matches/:id` | Update a match | 303 to `/matches/:id?msg=updated` | 400, 404, 409 |
| POST | `/matches/:id/delete` | Delete after `confirm()` | 303 to `/matches?msg=deleted` | 404 |
| GET | `/calculator` | A1 Elo calculator form (or result if query fields are given) | 200 | 400 |
| POST | `/calculator` | Calculate ratings and save history (alias: `POST /calculate`) | 200 | 400 |
| GET | `/about` | Name, student ID, variant, domain | 200 | — |
| any | unknown path | 404 page, or JSON for `/api/` paths | — | 404 |

List query parameters: `q` (case-insensitive search in `playerA`, `playerB`, `notes`),
`result` (`A`, `draw`, `B`), `status` (`scheduled`, `completed`, `cancelled`),
`sort` (`createdAt`, `updatedAt`, `playerA`, `playerB`, `ratingA`, `ratingB`, `result`, `status`),
`order` (`asc`, `desc`), `page`, `limit` (1–100, default 5). Any other `sort`, `order`,
`result`, `status`, `page`, `limit` or `q` value returns 400.

## JSON endpoints (read-only)

| Method | Path | Success | Errors |
|---|---|---|---|
| GET | `/api/matches` | 200, JSON array; supports `q`, `result`, `status`, `sort`, `order` | 400 JSON `ValidationError` with `details` |
| GET | `/api/matches/:id` | 200, JSON object | 404 `{ "error": "NotFound", "message": "Match not found" }` |
| GET | `/api/calculate` | 200, `{ input, result, calculatedAt }` | 400 JSON `ValidationError` |
| GET | `/api/history` | 200, JSON array, newest first (`?limit=1..100`, default 20) | 400 JSON |
| DELETE | `/api/history` | 204, empty body | — |
| any | unknown `/api/...` path | — | 404 JSON |

Pages and JSON endpoints share the same controllers, services and validation schemas.

## Business rules (service layer)

1. **Players must be different** — `playerA` and `playerB` are compared case-insensitively after
   trimming; the same player cannot play against themselves. The service throws a domain error
   which the central error handler returns as **400** (shown on the form for HTML requests).
2. **Cancelled matches are final** — a match with `status: "cancelled"` cannot be changed back to
   `scheduled` or `completed`. Any update that tries to reopen it returns **409 Conflict** with a
   clear message on the form. This is a state rule checked only in `services/matches.service.js`.

## Validation

`middlewares/validate.js` is a middleware factory `validate(schema)` supporting `string`, `number`,
`integer`, `date` and `enum` types with `required`, `min`, `max`, `enum`/`values`, `trim` and
`default`. It collects every field error and calls `next(err)` with a 400 `ValidationError` whose
`details` contains field messages. The same `matchSchema` in `lib/schemas.js` is used by both
create and update routes.

## Security and views

- `views/partials/header.ejs` and `footer.ejs` are included with `<%- include(...) %>`; the footer
  contains **Sarsenbekov Sanzhar, 251349**.
- All user data is printed with `<%= %>` (escaped). Creating a match with
  `playerA = <script>alert(1)</script>` renders `&lt;script&gt;alert(1)&lt;/script&gt;` in the
  details/list HTML and no script executes.
- Every input/select/textarea has a `<label for="...">`; client attributes (`required`, `minlength`,
  `maxlength`, `min`, `max`) match the server schema.
- Pages use responsive CSS with a mobile media query.

## Tests

`npm test` runs 16 tests with `node:test`: the 7 original A1 calculator tests plus 9 tests for
JSON endpoints, query validation, pagination-ready list data and the `validate(schema)` middleware
using Supertest.

## Screenshots checklist (for the report)

Suggested screenshots to attach: list with filters/sort/pagination, form with validation errors,
match details, 404 page, 409 cancelled-match form error, and the `<script>alert(1)</script>`
escaping test.
