const http = require('http');
const fs = require('fs/promises');
const path = require('path');
const { randomUUID } = require('crypto');

const { calculate } = require('./lib/calculator');
const { validate } = require('./lib/validate');
const storage = require('./lib/storage');
const { sendHtml, sendJson, readBody, parseQuery } = require('./lib/http-utils');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_BODY = 10 * 1024;

const ABOUT = {
  name: 'Sarsenbekov Sanzhar',
  studentId: 'TODO',
  variant: 17,
  domain: 'TODO',
};

const CATEGORIES = {
  A: { label: 'Team A wins', color: '#2e7d32' },
  draw: { label: 'Draw', color: '#f9a825' },
  B: { label: 'Team B wins', color: '#c62828' },
};

function categoryOf(result) {
  return CATEGORIES[result] || { label: 'Unknown', color: '#555555' };
}

/* rendering */

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function layout(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="/style.css">
  <title>${escapeHtml(title)}</title>
</head>
<body>
  <div class="wrapper">
    <header>
      <div class="container">
        <div class="header__content">
          <h1 class="header__title title">Assignment-1</h1>
          <nav class="header__nav">
            <ul class="header__nav-list">
              <li class="header__nav-item"><a href="/">Link 1</a></li>
              <li class="header__nav-item"><a href="">Link 2</a></li>
              <li class="header__nav-item"><a href="">Link 3</a></li>
              <li class="header__nav-item"><a href="">Link 4</a></li>
            </ul>
          </nav>
        </div>
      </div>
    </header>
    <main>
      <div class="container">
        <div class="main__content">
          <h1 class="title">${escapeHtml(title)}</h1>
          ${body}
        </div>
      </div>
    </main>
    <footer>
      <div class="container">
        <div class="footer__content">
          <div class="footer__right">
            <h1 class="footer__title title">Sarsenbekov Sanzhar</h1>
            <span>© 2026 Back-End Assignment-1</span>
          </div>
        </div>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

function errorFor(name, errors) {
  return errors[name] ? `<p class="field__error">${escapeHtml(errors[name])}</p>` : '';
}

function option(value, label, current) {
  const selected = String(value) === String(current) ? ' selected' : '';
  return `<option value="${escapeHtml(value)}"${selected}>${escapeHtml(label)}</option>`;
}

function renderForm(raw, errors) {
  const input = raw || {};
  const errs = errors || {};
  return layout(
    'Assignment-1',
    `<form class="form" method="post" action="/calculate">
      <div class="form__field">
        <label for="ratingA">Team A rating</label>
        <input id="ratingA" name="ratingA" type="number" min="0" max="4000" value="${escapeHtml(input.ratingA)}" required>
        ${errorFor('ratingA', errs)}
      </div>
      <div class="form__field">
        <label for="ratingB">Team B rating</label>
        <input id="ratingB" name="ratingB" type="number" min="0" max="4000" value="${escapeHtml(input.ratingB)}" required>
        ${errorFor('ratingB', errs)}
      </div>
      <div class="form__field">
        <label for="result">Result</label>
        <select id="result" name="result" required>
          ${option('A', 'Team A wins', input.result)}
          ${option('draw', 'Draw', input.result)}
          ${option('B', 'Team B wins', input.result)}
        </select>
        ${errorFor('result', errs)}
      </div>
      <div class="form__field">
        <label for="kFactor">K-factor</label>
        <select id="kFactor" name="kFactor" required>
          ${option(16, '16 — stable', input.kFactor)}
          ${option(24, '24 — standard', input.kFactor)}
          ${option(32, '32 — fast', input.kFactor)}
        </select>
        ${errorFor('kFactor', errs)}
      </div>
      <div class="actions">
        <button type="submit" class="button">Calculate ratings</button>
      </div>
    </form>`,
  );
}

function renderResult(values, result, history) {
  const sign = (n) => (n >= 0 ? `+${n}` : `${n}`);
  const category = categoryOf(values.result);

  const items = history
    .filter((entry) => entry && entry.input && entry.result)
    .slice(-10)
    .reverse()
    .map((entry) => {
      const cat = categoryOf(entry.input.result);
      return `<li>${escapeHtml(entry.createdAt)} &mdash; A ${entry.input.ratingA} &rarr; ${entry.result.newRatingA}, B ${entry.input.ratingB} &rarr; ${entry.result.newRatingB} <span style="color:${cat.color};font-weight:700">${escapeHtml(cat.label)}</span></li>`;
    })
    .join('');

  return layout(
    'Result',
    `<div class="result">
      <p><strong>Input:</strong> Team A = ${values.ratingA}, Team B = ${values.ratingB}, K-factor = ${values.kFactor}</p>
      <p><strong>Result:</strong> Team A: ${values.ratingA} &rarr; ${result.newRatingA} (${sign(result.changeA)}), Team B: ${values.ratingB} &rarr; ${result.newRatingB} (${sign(result.changeB)})</p>
      <p><strong>Category:</strong> <span style="color:${category.color};font-weight:700">${escapeHtml(category.label)}</span></p>
      <p><a href="/">Calculate again</a></p>
      <h2>Last 10 calculations</h2>
      <ul>${items || '<li>No calculations yet.</li>'}</ul>
    </div>`,
  );
}

/* helpers */

function methodNotAllowed(res, allowed) {
  res.writeHead(405, {
    'Allow': allowed.join(', '),
    'Content-Type': 'text/plain; charset=utf-8',
  });
  res.end('405 Method Not Allowed');
}

async function serveStatic(res, relativePath, type) {
  const filePath = path.join(PUBLIC_DIR, relativePath);
  const file = await fs.readFile(filePath);
  res.writeHead(200, { 'Content-Type': type });
  res.end(file);
}

async function saveCalculation(values, result) {
  const entry = {
    id: randomUUID(),
    input: values,
    result,
    createdAt: new Date().toISOString(),
  };
  await storage.addEntry(entry);
  return entry;
}

/* handlers */

function handleAbout(res) {
  const html = layout(
    'About',
    `<ul>
      <li>Name: ${escapeHtml(ABOUT.name)}</li>
      <li>Student ID: ${escapeHtml(ABOUT.studentId)}</li>
      <li>Variant: ${escapeHtml(ABOUT.variant)}</li>
      <li>Domain: ${escapeHtml(ABOUT.domain)}</li>
    </ul>`,
  );
  sendHtml(res, 200, html);
}

async function handleCalculateForm(req, res) {
  let body;
  try {
    body = await readBody(req, MAX_BODY);
  } catch (err) {
    if (err.code === 'PAYLOAD_TOO_LARGE') {
      return sendHtml(res, 413, layout('Payload Too Large', '<p>The request body is larger than 10 KB.</p>'));
    }
    throw err;
  }

  const raw = Object.fromEntries(new URLSearchParams(body));
  const { ok, values, errors } = validate(raw);

  if (!ok) {
    return sendHtml(res, 400, renderForm(raw, errors));
  }

  const result = calculate(values);
  await saveCalculation(values, result);
  const history = await storage.readHistory();
  return sendHtml(res, 200, renderResult(values, result, history));
}

async function handleApiCalculate(query, res) {
  const { ok, values, errors } = validate(query);
  if (!ok) {
    return sendJson(res, 400, { error: 'ValidationError', details: errors });
  }

  const result = calculate(values);
  const entry = await saveCalculation(values, result);
  return sendJson(res, 200, {
    input: values,
    result,
    calculatedAt: entry.createdAt,
  });
}

async function handleGetHistory(query, res) {
  let limit = 20;
  if (query.limit !== undefined) {
    if (!/^\d+$/.test(query.limit)) {
      return sendJson(res, 400, {
        error: 'ValidationError',
        details: { limit: 'limit must be an integer between 1 and 100' },
      });
    }
    limit = Number(query.limit);
    if (limit < 1 || limit > 100) {
      return sendJson(res, 400, {
        error: 'ValidationError',
        details: { limit: 'limit must be an integer between 1 and 100' },
      });
    }
  }

  const history = await storage.readHistory();
  const newestFirst = history.slice().reverse().slice(0, limit);
  return sendJson(res, 200, newestFirst);
}

async function handleDeleteHistory(res) {
  await storage.clearHistory();
  res.writeHead(204);
  res.end();
}

/* server */

const server = http.createServer(async (req, res) => {
  const startedAt = process.hrtime.bigint();
  const { pathname } = new URL(req.url, 'http://localhost');
  const method = req.method;

  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - startedAt) / 1e6;
    console.log(`${new Date().toISOString()} ${method} ${pathname} ${res.statusCode} ${ms.toFixed(1)}ms`);
  });

  try {
    if (pathname === '/') {
      if (method !== 'GET') return methodNotAllowed(res, ['GET']);
      return await serveStatic(res, 'index.html', 'text/html; charset=utf-8');
    }

    if (pathname === '/style.css' || pathname === '/css/style.css') {
      if (method !== 'GET') return methodNotAllowed(res, ['GET']);
      return await serveStatic(res, 'css/style.css', 'text/css; charset=utf-8');
    }

    if (pathname === '/about') {
      if (method !== 'GET') return methodNotAllowed(res, ['GET']);
      return handleAbout(res);
    }

    if (pathname === '/calculate') {
      if (method !== 'POST') return methodNotAllowed(res, ['POST']);
      return await handleCalculateForm(req, res);
    }

    if (pathname === '/api/calculate') {
      if (method !== 'GET') return methodNotAllowed(res, ['GET']);
      return await handleApiCalculate(parseQuery(req.url), res);
    }

    if (pathname === '/api/history') {
      if (method === 'GET') return await handleGetHistory(parseQuery(req.url), res);
      if (method === 'DELETE') return await handleDeleteHistory(res);
      return methodNotAllowed(res, ['GET', 'DELETE']);
    }

    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'NotFound' });
    }
    return sendHtml(res, 404, layout('Not Found', '<p>The page you are looking for does not exist.</p>'));
  } catch (err) {
    console.error(err);
    if (pathname.startsWith('/api/')) {
      return sendJson(res, 500, { error: 'InternalServerError' });
    }
    return sendHtml(res, 500, layout('Server Error', '<p>Something went wrong.</p>'));
  }
});

server.listen(PORT, () => {
  console.log(`Server is running: http://localhost:${PORT}`);
});
