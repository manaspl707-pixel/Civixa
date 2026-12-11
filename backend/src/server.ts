import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { initSchema } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { authRouter } from './routes/auth.js';
import { schemesRouter } from './routes/schemes.js';
import { eligibilityRouter } from './routes/eligibility.js';
import { documentsRouter } from './routes/documents.js';
import { simulatorRouter } from './routes/simulator.js';
import { applicationsRouter, dashboardRouter } from './routes/applications.js';
import { assistantRouter } from './routes/assistant.js';

initSchema();
seedDatabase();

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);

app.use(
  cors({
    origin: [config.frontendOrigin, 'http://127.0.0.1:5173'],
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'CIVIXA AI API',
    aiMode: config.geminiApiKey ? 'gemini' : config.openaiApiKey ? 'openai' : 'rag-fallback',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRouter);
app.use('/api/schemes', schemesRouter);
app.use('/api/eligibility', eligibilityRouter);
app.use('/api/documents', documentsRouter);
app.use('/api/simulator', simulatorRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/assistant', assistantRouter);

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(400).json({ error: err.message || 'Unexpected server error.' });
});

app.listen(config.port, () => {
  console.log(`CIVIXA AI backend running on http://localhost:${config.port}`);
});
