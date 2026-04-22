import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { initStore, getStoreMode } from './store.js';
import authRoutes from './routes/auth.js';
import requestRoutes from './routes/requests.js';
import notificationRoutes from './routes/notifications.js';

dotenv.config();

await initStore();

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    mode: getStoreMode(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/notifications', notificationRoutes);

const distPath = path.resolve('dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error(err);
  const status = Number(err.status || 500);
  res.status(status).json({
    message: err.message || 'Something went wrong on the server.',
  });
});

app.listen(PORT, () => {
  console.log(`GO.help server listening on http://localhost:${PORT}`);
});

