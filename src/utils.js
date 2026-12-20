'use strict';

const MAX_BODY_BYTES = 1024 * 1024; // 1 MB
const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };

// An error that already knows which HTTP response it should become.
class HttpError extends Error {
  constructor(status, message, { details, headers } = {}) {
    super(message);
    this.status = status;
    this.details = details;
    this.headers = headers;
  }
}

function sendJson(res, status, payload, headers = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    ...JSON_HEADERS,
    'Content-Length': Buffer.byteLength(body),
    ...headers,
  });
  res.end(body);
}

function sendNoContent(res) {
  res.writeHead(204, JSON_HEADERS);
  res.end();
}

// The details array is only added for validation errors.
function sendError(res, status, message, { details, headers } = {}) {
  const error = { status, message };
  if (details) error.details = details;
  sendJson(res, status, { error }, headers);
}

// Collect the raw request stream, then return it as a string.
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size <= MAX_BODY_BYTES) chunks.push(chunk); // keep reading, but stop storing, if it is too big
    });
    req.on('end', () => {
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, 'Request body is too large'));
      } else {
        resolve(Buffer.concat(chunks).toString('utf8'));
      }
    });
    req.on('error', reject);
  });
}

// Read the body and return it as a plain object; anything else is a 400.
async function parseBody(req) {
  const text = await readBody(req);
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Invalid JSON in request body');
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(400, 'Request body must be a JSON object');
  }
  return parsed;
}

module.exports = { HttpError, sendJson, sendNoContent, sendError, parseBody };
