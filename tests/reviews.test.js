"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const nock_1 = __importDefault(require("nock"));
const mongodb_memory_server_1 = require("mongodb-memory-server");
const db_1 = require("../src/db");
const review_1 = require("../src/models/review");
let app;
let mongoServer;
beforeAll(async () => {
    mongoServer = await mongodb_memory_server_1.MongoMemoryServer.create();
    process.env.MONGO_URI = mongoServer.getUri();
    process.env.BOOK_SERVICE_URL = 'http://book-service';
    await (0, db_1.connectToDatabase)();
    app = (await Promise.resolve().then(() => __importStar(require('../src/app')))).default;
});
afterAll(async () => {
    await (0, db_1.disconnectFromDatabase)();
    await mongoServer.stop();
    nock_1.default.cleanAll();
});
beforeEach(async () => {
    await review_1.ReviewModel.deleteMany({});
    nock_1.default.cleanAll();
});
describe('POST /api/entity3', () => {
    it('creates a review and sets default createdAt', async () => {
        (0, nock_1.default)('http://book-service').get('/api/books/book-1').reply(200, { id: 'book-1' });
        const res = await (0, supertest_1.default)(app)
            .post('/api/entity3')
            .send({ bookId: 'book-1', rating: 5, comment: 'Great book!' })
            .expect(201);
        expect(res.body.bookId).toBe('book-1');
        expect(res.body.rating).toBe(5);
        expect(res.body.comment).toBe('Great book!');
        expect(res.body.createdAt).toBeTruthy();
    });
    it('returns 404 when related book is missing', async () => {
        (0, nock_1.default)('http://book-service').get('/api/books/missing-book').reply(404);
        const res = await (0, supertest_1.default)(app)
            .post('/api/entity3')
            .send({ bookId: 'missing-book', rating: 4 })
            .expect(404);
        expect(res.body.message).toContain('Related book not found');
    });
    it('validates rating boundaries', async () => {
        var _a;
        const res = await (0, supertest_1.default)(app)
            .post('/api/entity3')
            .send({ bookId: 'book-1', rating: 6 })
            .expect(400);
        expect((_a = res.body.errors) === null || _a === void 0 ? void 0 : _a[0]).toMatch(/rating/);
    });
});
describe('GET /api/entity3', () => {
    it('lists reviews for a book sorted by createdAt desc and paginated', async () => {
        const bookId = 'book-1';
        const olderDate = new Date('2023-01-01T00:00:00Z');
        const newerDate = new Date('2023-01-02T00:00:00Z');
        await review_1.ReviewModel.create([
            { bookId, rating: 3, createdAt: olderDate },
            { bookId, rating: 5, createdAt: newerDate }
        ]);
        const firstPage = await (0, supertest_1.default)(app)
            .get('/api/entity3')
            .query({ entity1Id: bookId, size: 1, from: 0 })
            .expect(200);
        expect(firstPage.body).toHaveLength(1);
        expect(firstPage.body[0].rating).toBe(5);
        const secondPage = await (0, supertest_1.default)(app)
            .get('/api/entity3')
            .query({ entity1Id: bookId, size: 1, from: 1 })
            .expect(200);
        expect(secondPage.body).toHaveLength(1);
        expect(secondPage.body[0].rating).toBe(3);
    });
});
describe('POST /api/entity3/_counts', () => {
    it('returns counts per book using aggregation', async () => {
        await review_1.ReviewModel.create([
            { bookId: 'book-1', rating: 4 },
            { bookId: 'book-1', rating: 5 },
            { bookId: 'book-1', rating: 3 },
            { bookId: 'book-2', rating: 5 }
        ]);
        const res = await (0, supertest_1.default)(app)
            .post('/api/entity3/_counts')
            .send({ entity1Ids: ['book-1', 'book-2', 'book-3'] })
            .expect(200);
        expect(res.body).toEqual({ 'book-1': 3, 'book-2': 1, 'book-3': 0 });
    });
    it('validates empty ids array', async () => {
        const res = await (0, supertest_1.default)(app)
            .post('/api/entity3/_counts')
            .send({ entity1Ids: [] })
            .expect(400);
        expect(res.body.message).toContain('Validation failed');
    });
});
