const fs = require('fs/promises');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data', 'matches.json');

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

async function readAll() {
  await ensureFile();
  const raw = await fs.readFile(FILE, 'utf8');
  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    console.error(`matches repository: ${FILE} is corrupted: ${err.message}`);
    const error = new Error('matches data file is corrupted');
    error.code = 'CORRUPTED_DATA';
    throw error;
  }
  return Array.isArray(data) ? data : [];
}

async function writeAll(items) {
  await ensureFile();
  await fs.writeFile(FILE, `${JSON.stringify(items, null, 2)}\n`, 'utf8');
}

async function findAll() {
  return readAll();
}

async function findById(id) {
  const items = await readAll();
  return items.find((item) => item.id === id) || null;
}

async function insert(item) {
  return enqueue(async () => {
    const items = await readAll();
    items.push(item);
    await writeAll(items);
    return item;
  });
}

async function update(id, replacement) {
  return enqueue(async () => {
    const items = await readAll();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return null;
    items[index] = replacement;
    await writeAll(items);
    return replacement;
  });
}

async function remove(id) {
  return enqueue(async () => {
    const items = await readAll();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const [removed] = items.splice(index, 1);
    await writeAll(items);
    return removed;
  });
}

module.exports = { findAll, findById, insert, update, remove };
