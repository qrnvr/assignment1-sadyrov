'use strict';

const { basePath } = require('./config');
const handlers = require('./handlers');

// Each route is a path pattern plus the handler for every method it supports.
const routes = [
  { path: '/', methods: { GET: handlers.info } },
  { path: basePath, methods: { GET: handlers.list, POST: handlers.create } },
  {
    path: `${basePath}/:id`,
    methods: {
      GET: handlers.getOne,
      PUT: handlers.replace,
      PATCH: handlers.update,
      DELETE: handlers.remove,
    },
  },
];

const segmentsOf = (path) => path.split('/').filter(Boolean);

// Compare a pattern such as /api/movies/:id with a real path.
// Returns the parameters ({ id: '...' }) when it matches, or null.
function matchPath(pattern, pathname) {
  const patternParts = segmentsOf(pattern);
  const pathParts = segmentsOf(pathname);
  if (patternParts.length !== pathParts.length) return null;

  const params = {};
  for (let i = 0; i < patternParts.length; i++) {
    if (patternParts[i].startsWith(':')) {
      try {
        params[patternParts[i].slice(1)] = decodeURIComponent(pathParts[i]);
      } catch {
        return null; // broken % escape, so no route can match
      }
    } else if (patternParts[i] !== pathParts[i]) {
      return null;
    }
  }
  return params;
}

// Find the handler for a request. The result is one of:
//   { handler, params }  the path and the method both match
//   { allow }            the path exists but not for this method (405)
//   null                 no such path (404)
function resolve(method, pathname) {
  for (const route of routes) {
    const params = matchPath(route.path, pathname);
    if (!params) continue;
    if (Object.hasOwn(route.methods, method)) return { handler: route.methods[method], params };
    return { allow: Object.keys(route.methods).join(', ') };
  }
  return null;
}

module.exports = { resolve };
