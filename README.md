# node-entity3-service

Node.js/TypeScript REST API for Entity 3 (book reviews) backed by MongoDB.

## Quick start
1. `npm install`
2. Copy `.env.example` to `.env` and set `MONGO_URI`, `BOOK_SERVICE_URL` (expects `GET /api/books/:id`), optional `PORT`.
3. Run Mongo (`docker-compose up -d mongo` or your own instance).
4. `npm run dev` (watch) or `npm start` (builds then runs).

## Endpoints
- `POST /api/entity3` — create a review; validates payload; verifies book exists; sets `createdAt` if absent.
- `GET /api/entity3?entity1Id=<bookId>&size=<n>&from=<offset>` — list reviews for a book, sorted by `createdAt` desc with pagination.
- `POST /api/entity3/_counts` — `{ entity1Ids: [] }` → counts per book via aggregation.

## Tests
Integration tests cover all endpoints: `npm test` (uses mongodb-memory-server, nock, supertest).
- If mongodb-memory-server binary download is blocked, set `TEST_MONGO_URI` to a running MongoDB instance (e.g., `mongodb://localhost:27017/entity3_test`) before running tests; they will use that database and clean the Review collection.
