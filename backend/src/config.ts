import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

const ROOT_DIR = process.cwd();

export const config = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  authSecret:
    process.env.AUTH_SECRET || 'civixa-hackathon-coderelay-5-dev-secret-key-2026',
  tokenTtlHours: Number(process.env.TOKEN_TTL_HOURS || 72),
  databasePath: path.resolve(ROOT_DIR, process.env.DATABASE_PATH || './data/civixa.db'),
  uploadDir: path.resolve(ROOT_DIR, process.env.UPLOAD_DIR || './data/uploads'),
  maxFileSizeBytes: Number(process.env.MAX_FILE_SIZE_MB || 10) * 1024 * 1024,
  aiProvider: (process.env.AI_PROVIDER || 'fallback').toLowerCase(),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  ocrLang: process.env.OCR_LANG || 'eng',
  enableServerOcr: process.env.ENABLE_SERVER_OCR !== 'false',
};
