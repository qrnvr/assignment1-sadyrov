'use strict';

// Everything that depends on the student variant lives here.
// Last digit of the student ID is 2, so the resource is Movies.
const resource = 'movies';
const basePath = `/api/${resource}`;

module.exports = {
  student: {
    fullName: 'Arnur Sadyrov',
    group: 'SE-2532',
    variant: 2,
  },
  resource,
  basePath,
  filterField: 'genre',
  endpoints: [
    'GET /',
    `GET ${basePath}`,
    `GET ${basePath}/:id`,
    `POST ${basePath}`,
    `PUT ${basePath}/:id`,
    `PATCH ${basePath}/:id`,
    `DELETE ${basePath}/:id`,
  ],
};
