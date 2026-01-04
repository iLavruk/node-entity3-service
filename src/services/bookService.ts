import axios from 'axios';
import { config } from '../config';

const buildBookUrl = (bookId: string) => {
  const normalizedBase = config.bookServiceUrl.replace(/\/$/, '');
  return `${normalizedBase}/api/books/${bookId}`;
};

export const verifyBookExists = async (bookId: string): Promise<boolean> => {
  try {
    const response = await axios.get(buildBookUrl(bookId));
    return response.status === 200;
  } catch (error: any) {
    const status = error?.response?.status;
    if (status === 404) return false;
    // Propagate other errors so the caller can handle upstream issues (e.g., timeout, 5xx)
    throw new Error('Book service is unavailable');
  }
};
