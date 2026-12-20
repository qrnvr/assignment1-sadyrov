# Assignment 1: Server-Side Programming Fundamentals with Node.js

A small JSON API for **movies**, written in pure Node.js (no Express, no other framework). The data is stored in a JSON file.

| | |
|---|---|
| **Full name** | Arnur Sadyrov |
| **Group** | SE-2532 |
| **Last digit of student ID** | 2 |
| **Variant** | 2: Movies, path `/api/movies`, filter by `genre` |
| **Course** | Web Technologies 2 (Back End), Assignment 1 |

## How to install and run

You need Node.js 22 or newer. The project has no dependencies, but `npm install` is safe to run.

```bash
npm install        # nothing to download: package.json has no dependencies
npm start          # starts the server on http://localhost:3000
npm run dev        # same, but restarts when a file changes (node --watch)
```

To use another port, set `PORT`: `PORT=4000 npm start` (macOS, Linux, Git Bash) or `$env:PORT=4000; npm start` (Windows PowerShell). Without `PORT` the server uses 3000.

The data is saved in `data/movies.json` and survives a restart. If the file is missing, the server creates it with `[]`.

## The movie resource

| Field | Type | Rule | Required |
|---|---|---|---|
| `title` | string | not empty | **yes** |
| `genre` | string | not empty | **yes** |
| `year` | integer | from 1888 to the current year | no |
| `rating` | number | from 0 to 10 | no |

The server adds `id` (`crypto.randomUUID()`), `createdAt` and `updatedAt` (ISO 8601). Values for these sent by the client are ignored, and so are fields that are not in the table.

## Endpoints

Base URL: `http://localhost:3000`

| Method | Path | What it does | Success | Errors | Example |
|---|---|---|---|---|---|
| GET | `/` | API info: name, group, variant, resource, endpoints | 200 | | `curl http://localhost:3000/` |
| GET | `/api/movies` | List all movies. Optional filter `?genre=` (case-insensitive exact match) | 200 | | `curl "http://localhost:3000/api/movies?genre=sci-fi"` |
| GET | `/api/movies/:id` | Get one movie | 200 | 404 | `curl http://localhost:3000/api/movies/<id>` |
| POST | `/api/movies` | Create a movie | 201 + `Location` | 400 | `curl -i -X POST http://localhost:3000/api/movies -H "Content-Type: application/json" -d '{"title":"Arrival","genre":"Sci-Fi","year":2016,"rating":7.9}'` |
| PUT | `/api/movies/:id` | Replace a movie (all required fields must be sent) | 200 | 400, 404 | `curl -X PUT http://localhost:3000/api/movies/<id> -H "Content-Type: application/json" -d '{"title":"Arrival","genre":"Drama"}'` |
| PATCH | `/api/movies/:id` | Update only the fields that are sent | 200 | 400, 404 | `curl -X PATCH http://localhost:3000/api/movies/<id> -H "Content-Type: application/json" -d '{"rating":8.1}'` |
| DELETE | `/api/movies/:id` | Delete a movie | 204 (empty body) | 404 | `curl -i -X DELETE http://localhost:3000/api/movies/<id>` |

Replace `<id>` with an id from the list. On Windows `cmd`, the single quotes around the JSON do not work; use PowerShell, Git Bash or Postman instead.

Other results: an unknown path returns **404**, a known path with an unsupported method returns **405** with an `Allow` header, an unexpected error returns **500** with a generic message (no stack trace), and a request body larger than 1 MB returns **413**. For PUT and PATCH the server checks that the record exists (404) before it checks the body (400).

## Response format

Every response has `Content-Type: application/json; charset=utf-8`.

```jsonc
// one record
{ "data": { "id": "...", "title": "Arrival", "genre": "Sci-Fi", "year": 2016, "rating": 7.9, "createdAt": "...", "updatedAt": "..." } }

// a list
{ "count": 2, "data": [ ... ] }

// an error ("details" is only present for validation errors, and lists every problem)
{ "error": { "status": 400, "message": "Validation failed", "details": ["title is required", "year must be an integer"] } }
```

## Project structure

```
assignment1-sadyrov/
├── src/
│   ├── server.js      # creates the server, request logger, top-level error handling
│   ├── router.js      # matches method + path (including :id) to a handler; 404 and 405
│   ├── handlers.js    # one function per endpoint
│   ├── storage.js     # readAll(), writeAll(), write queue, with fs/promises
│   ├── validate.js    # validation rules for the movie fields
│   ├── utils.js       # sendJson(), sendError(), parseBody(), HttpError
│   └── config.js      # student info, resource name and path, filter field
├── data/movies.json   # 7 sample movies
├── postman/assignment1.postman_collection.json
├── package.json
├── .gitignore
└── README.md
```

## Testing with Postman

Import `postman/assignment1.postman_collection.json` (Collection v2.1), start the server, and run the requests in order. It has one request for each of the 7 endpoints, one extra request for the filter, and 4 error cases: invalid JSON (400), validation error (400), record not found (404) and unsupported method (405). Each request has tests, and the create request saves the new id for the requests after it.

## AI usage statement

Claude (Anthropic's AI assistant) was used to write the first version of the source code in `src/`, the sample data, this README and the Postman collection, and to test all endpoints, including the error cases, persistence and parallel requests. No other AI tools were used.
