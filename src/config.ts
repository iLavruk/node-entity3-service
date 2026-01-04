import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/entity3',
  bookServiceUrl: process.env.BOOK_SERVICE_URL || 'http://localhost:3001'
};
