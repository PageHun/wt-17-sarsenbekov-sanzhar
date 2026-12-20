const fs = require('fs/promises');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data', 'history.json');

let queue = Promise.resolve();

function enqueue(task) {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

async function ensureFile() {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  try {
    await fs.access(FILE);
  } catch {
    await fs.writeFile(FILE, '[]\n', 'utf8');
  }
}

async function readHistory() {
  await ensureFile();
  const raw = await fs.readFile(FILE, 'utf8');
  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    console.error(`history repository: ${FILE} is corrupted: ${err.message}`);
    const error = new Error('history file is corrupted');
    error.code = 'CORRUPTED_HISTORY';
    throw error;
  }
  return Array.isArray(data) ? data : [];
}

async function addEntry(entry) {
  return enqueue(async () => {
    const history = await readHistory();
    history.push(entry);
    await fs.writeFile(FILE, `${JSON.stringify(history, null, 2)}\n`, 'utf8');
    return entry;
  });
}

async function clearHistory() {
  return enqueue(async () => {
    await ensureFile();
    await fs.writeFile(FILE, '[]\n', 'utf8');
  });
}

module.exports = { readHistory, addEntry, clearHistory };
