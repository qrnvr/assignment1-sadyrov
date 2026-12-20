'use strict';

const http = require('http');
const router = require('./router');
const storage = require('./storage');
const { HttpError, sendError } = require('./utils');

const PORT = process.env.PORT || 3000;

// Print one line per request when its response has been sent.
function logRequest(req, res, pathname) {
  const startedAt = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - startedAt;
    console.log(`[${new Date().toISOString()}] ${req.method} ${pathname} ${res.statusCode} - ${duration}ms`);
  });
}

function parseUrl(req) {
  try {
    return new URL(req.url, 'http://localhost');
  } catch {
    return null;
  }
}

// Find the right handler for the request and run it.
async function dispatch(req, res, url) {
  const match = router.resolve(req.method, url.pathname);
  if (!match) throw new HttpError(404, 'Route not found');
  if (match.allow) throw new HttpError(405, 'Method not allowed', { headers: { Allow: match.allow } });
  await match.handler(req, res, { params: match.params, url });
}

async function handleRequest(req, res) {
  const url = parseUrl(req);
  logRequest(req, res, url ? url.pathname : req.url);
  try {
    if (!url) throw new HttpError(400, 'Malformed request URL');
    await dispatch(req, res, url);
  } catch (err) {
    if (err instanceof HttpError) {
      sendError(res, err.status, err.message, { details: err.details, headers: err.headers });
    } else {
      console.error('Unexpected error:', err); // the stack trace stays in the server console
      if (res.headersSent) {
        res.end();
      } else {
        sendError(res, 500, 'Internal server error');
      }
    }
  }
}

async function start() {
  await storage.ensureFile(); // make sure data/movies.json exists before the first request
  const server = http.createServer(handleRequest);
  server.on('error', (err) => {
    console.error(`Server error: ${err.message}`);
    process.exit(1);
  });
  server.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error(`Could not start the server: ${err.message}`);
  process.exit(1);
});
