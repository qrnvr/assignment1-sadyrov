'use strict';

const MIN_YEAR = 1888;
const MIN_RATING = 0;
const MAX_RATING = 10;

function stringError(name, value) {
  if (typeof value !== 'string') return `${name} must be a string`;
  if (value.trim() === '') return `${name} must not be empty`;
  return null;
}

function yearError(value) {
  const maxYear = new Date().getFullYear();
  if (!Number.isInteger(value)) return 'year must be an integer';
  if (value < MIN_YEAR || value > maxYear) return `year must be between ${MIN_YEAR} and ${maxYear}`;
  return null;
}

function ratingError(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'rating must be a number';
  if (value < MIN_RATING || value > MAX_RATING) return `rating must be between ${MIN_RATING} and ${MAX_RATING}`;
  return null;
}

// The fields of a movie, in the order they are saved and reported.
const FIELDS = [
  { name: 'title', required: true, check: (value) => stringError('title', value) },
  { name: 'genre', required: true, check: (value) => stringError('genre', value) },
  { name: 'year', required: false, check: yearError },
  { name: 'rating', required: false, check: ratingError },
];

const FIELD_NAMES = FIELDS.map((field) => field.name);

// Check a request body and collect EVERY problem, not just the first one.
// partial = false (POST, PUT): required fields must be present.
// partial = true  (PATCH): only the fields that were sent are checked.
// Returns the list of errors and the clean data; unknown fields are dropped.
function validateMovie(body, { partial = false } = {}) {
  const errors = [];
  const data = {};
  for (const field of FIELDS) {
    const value = body[field.name];
    if (value === undefined) {
      if (field.required && !partial) errors.push(`${field.name} is required`);
      continue;
    }
    const message = field.check(value);
    if (message) {
      errors.push(message);
    } else {
      data[field.name] = value;
    }
  }
  return { errors, data };
}

module.exports = { FIELD_NAMES, validateMovie };
