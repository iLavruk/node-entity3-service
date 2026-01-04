import request from 'supertest';
import nock from 'nock';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectToDatabase, disconnectFromDatabase } from '../src/db';
import { ReviewModel } from '../src/models/review';

let app: import('express').Express;
let mongoServer: MongoMemoryServer | null = null;
const externalMongoUri = process.env.TEST_MONGO_URI;

jest.setTimeout(30000);

beforeAll(async () => {
  if (!externalMongoUri) {
    mongoServer = await MongoMemoryServer.create();
    process.env.MONGO_URI = mongoServer.getUri();
  } else {
    process.env.MONGO_URI = externalMongoUri;
  }

  process.env.BOOK_SERVICE_URL = 'http://book-service';

  await connectToDatabase();
  app = (await import('../src/app')).default;
});

afterAll(async () => {
  await disconnectFromDatabase();
  if (mongoServer) {
    await mongoServer.stop();
  }
  nock.cleanAll();
});

beforeEach(async () => {
  await ReviewModel.deleteMany({});
  nock.cleanAll();
});

describe('POST /api/entity3', () => {
  it('creates a review and sets default createdAt', async () => {
    nock('http://book-service').get('/api/books/book-1').reply(200, { id: 'book-1' });

    const res = await request(app)
      .post('/api/entity3')
      .send({ bookId: 'book-1', rating: 5, comment: 'Great book!' })
      .expect(201);

    expect(res.body.bookId).toBe('book-1');
    expect(res.body.rating).toBe(5);
    expect(res.body.comment).toBe('Great book!');
    expect(res.body.createdAt).toBeTruthy();
  });

  it('returns 404 when related book is missing', async () => {
    nock('http://book-service').get('/api/books/missing-book').reply(404);

    const res = await request(app)
      .post('/api/entity3')
      .send({ bookId: 'missing-book', rating: 4 })
      .expect(404);

    expect(res.body.message).toContain('Related book not found');
  });

  it('validates rating boundaries', async () => {
    const res = await request(app)
      .post('/api/entity3')
      .send({ bookId: 'book-1', rating: 6 })
      .expect(400);

    expect(res.body.errors?.[0]).toMatch(/rating/);
  });
});

describe('GET /api/entity3', () => {
  it('lists reviews for a book sorted by createdAt desc and paginated', async () => {
    const bookId = 'book-1';
    const olderDate = new Date('2023-01-01T00:00:00Z');
    const newerDate = new Date('2023-01-02T00:00:00Z');

    await ReviewModel.create([
      { bookId, rating: 3, createdAt: olderDate },
      { bookId, rating: 5, createdAt: newerDate }
    ]);

    const firstPage = await request(app)
      .get('/api/entity3')
      .query({ entity1Id: bookId, size: 1, from: 0 })
      .expect(200);
    expect(firstPage.body).toHaveLength(1);
    expect(firstPage.body[0].rating).toBe(5);

    const secondPage = await request(app)
      .get('/api/entity3')
      .query({ entity1Id: bookId, size: 1, from: 1 })
      .expect(200);
    expect(secondPage.body).toHaveLength(1);
    expect(secondPage.body[0].rating).toBe(3);
  });
});

describe('POST /api/entity3/_counts', () => {
  it('returns counts per book using aggregation', async () => {
    await ReviewModel.create([
      { bookId: 'book-1', rating: 4 },
      { bookId: 'book-1', rating: 5 },
      { bookId: 'book-1', rating: 3 },
      { bookId: 'book-2', rating: 5 }
    ]);

    const res = await request(app)
      .post('/api/entity3/_counts')
      .send({ entity1Ids: ['book-1', 'book-2', 'book-3'] })
      .expect(200);

    expect(res.body).toEqual({ 'book-1': 3, 'book-2': 1, 'book-3': 0 });
  });

  it('validates empty ids array', async () => {
    const res = await request(app)
      .post('/api/entity3/_counts')
      .send({ entity1Ids: [] })
      .expect(400);

    expect(res.body.message).toContain('Validation failed');
  });
});
