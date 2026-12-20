'use strict';

const fs = require('fs/promises');
const path = require('path');
const { resource } = require('./config');

const DATA_FILE = path.join(__dirname, '..', 'data', `${resource}.json`);

// Requests that change the file run one after another, so two of them can never
// read the same old data and overwrite each other's changes.
let queue = Promise.resolve();

// Create data/movies.json containing [] if it does not exist yet.
async function ensureFile() {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  try {
    await fs.writeFile(DATA_FILE, '[]\n', { encoding: 'utf8', flag: 'wx' }); // 'wx' fails if the file exists
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }
}

async function readAll() {
  await ensureFile();
  const text = await fs.readFile(DATA_FILE, 'utf8');
  return JSON.parse(text);
}

// Write to a temporary file first and rename it, so a crash cannot leave half a file behind.
async function writeAll(records) {
  const tempFile = `${DATA_FILE}.tmp`;
  await fs.writeFile(tempFile, `${JSON.stringify(records, null, 2)}\n`, 'utf8');
  await fs.rename(tempFile, DATA_FILE);
}

// Run a read-modify-write task after all earlier tasks have finished.
function withLock(task) {
  const result = queue.then(task);
  queue = result.catch(() => {}); // a failed task must not block the tasks behind it
  return result;
}

module.exports = { ensureFile, readAll, writeAll, withLock };
