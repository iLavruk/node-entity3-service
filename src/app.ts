import express from 'express';
import reviewsRouter from './routes/reviews';

const app = express();

app.use(express.json());
app.use('/api', reviewsRouter);

app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

app.use((err: any, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const status = err.status || 500;
  const message = err.message || 'Internal server error';
  // eslint-disable-next-line no-console
  console.error(err);
  res.status(status).json({ message });
});

export default app;
