'use strict';

const crypto = require('crypto');
const config = require('./config');
const storage = require('./storage');
const { FIELD_NAMES, validateMovie } = require('./validate');
const { HttpError, sendJson, sendNoContent, parseBody } = require('./utils');

const notFound = () => new HttpError(404, 'Movie not found');
const validationFailed = (details) => new HttpError(400, 'Validation failed', { details });

// A record always has the same key order: id, the movie fields, createdAt, updatedAt.
function buildRecord(id, fields, createdAt, updatedAt) {
  const record = { id };
  for (const name of FIELD_NAMES) {
    if (fields[name] !== undefined) record[name] = fields[name];
  }
  return Object.assign(record, { createdAt, updatedAt });
}

// Used by PUT and PATCH: the record must exist (404) before the body is looked at (400).
async function assertExists(id) {
  const movies = await storage.readAll();
  if (!movies.some((movie) => movie.id === id)) throw notFound();
}

// Apply a change to one record inside the storage lock.
// merge = true keeps the old values (PATCH); merge = false replaces them (PUT).
async function saveChanges(id, data, { merge }) {
  return storage.withLock(async () => {
    const movies = await storage.readAll();
    const index = movies.findIndex((movie) => movie.id === id);
    if (index === -1) throw notFound(); // it may have been deleted while the body was being read
    const old = movies[index];
    const fields = merge ? { ...old, ...data } : data;
    movies[index] = buildRecord(id, fields, old.createdAt, new Date().toISOString());
    await storage.writeAll(movies);
    return movies[index];
  });
}

// GET /
async function info(req, res) {
  sendJson(res, 200, {
    data: {
      fullName: config.student.fullName,
      group: config.student.group,
      variant: config.student.variant,
      resource: config.resource,
      endpoints: config.endpoints,
    },
  });
}

// GET /api/movies and GET /api/movies?genre=drama
async function list(req, res, { url }) {
  let movies = await storage.readAll();
  const wanted = url.searchParams.get(config.filterField);
  if (wanted !== null) {
    const lowered = wanted.toLowerCase();
    movies = movies.filter((movie) => movie[config.filterField].toLowerCase() === lowered);
  }
  sendJson(res, 200, { count: movies.length, data: movies });
}

// GET /api/movies/:id
async function getOne(req, res, { params }) {
  const movies = await storage.readAll();
  const movie = movies.find((item) => item.id === params.id);
  if (!movie) throw notFound();
  sendJson(res, 200, { data: movie });
}

// POST /api/movies
async function create(req, res) {
  const { errors, data } = validateMovie(await parseBody(req));
  if (errors.length > 0) throw validationFailed(errors);

  const now = new Date().toISOString();
  const movie = buildRecord(crypto.randomUUID(), data, now, now);
  await storage.withLock(async () => {
    const movies = await storage.readAll();
    movies.push(movie);
    await storage.writeAll(movies);
  });
  sendJson(res, 201, { data: movie }, { Location: `${config.basePath}/${movie.id}` });
}

// PUT /api/movies/:id (replace: all required fields must be sent)
async function replace(req, res, { params }) {
  await assertExists(params.id);
  const { errors, data } = validateMovie(await parseBody(req));
  if (errors.length > 0) throw validationFailed(errors);

  const movie = await saveChanges(params.id, data, { merge: false });
  sendJson(res, 200, { data: movie });
}

// PATCH /api/movies/:id (update only the fields that were sent)
async function update(req, res, { params }) {
  await assertExists(params.id);
  const { errors, data } = validateMovie(await parseBody(req), { partial: true });
  if (errors.length > 0) throw validationFailed(errors);

  const movie = await saveChanges(params.id, data, { merge: true });
  sendJson(res, 200, { data: movie });
}

// DELETE /api/movies/:id
async function remove(req, res, { params }) {
  await storage.withLock(async () => {
    const movies = await storage.readAll();
    const index = movies.findIndex((movie) => movie.id === params.id);
    if (index === -1) throw notFound();
    movies.splice(index, 1);
    await storage.writeAll(movies);
  });
  sendNoContent(res);
}

module.exports = { info, list, getOne, create, replace, update, remove };
