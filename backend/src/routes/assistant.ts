import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { generateAssistantReply } from '../services/aiAssistant.js';
import { sanitizeText } from '../utils/crypto.js';

export const assistantRouter = Router();

assistantRouter.get('/history', requireAuth, (req, res) => {
  const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : 'default';
  const rows = db
    .prepare(
      `SELECT id, session_id, role, message, language, context_meta_json, created_at
       FROM ai_conversations
       WHERE user_id = ? AND session_id = ?
       ORDER BY created_at ASC`
    )
    .all(req.user!.id, sessionId) as Array<Record<string, unknown>>;

  res.json({
    messages: rows.map((r) => ({
      id: r.id,
      session_id: r.session_id,
      role: r.role,
      message: r.message,
      language: r.language,
      meta: r.context_meta_json ? JSON.parse(String(r.context_meta_json)) : null,
      created_at: r.created_at,
    })),
  });
});

assistantRouter.delete('/history', requireAuth, (req, res) => {
  const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : 'default';
  db.prepare('DELETE FROM ai_conversations WHERE user_id = ? AND session_id = ?').run(
    req.user!.id,
    sessionId
  );
  res.json({ cleared: true });
});

assistantRouter.post('/chat', requireAuth, async (req, res) => {
  const message = sanitizeText(req.body?.message || '', 1500);
  const lang: 'en' | 'hi' = req.body?.language === 'hi' ? 'hi' : 'en';
  const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId : 'default';

  if (!message) {
    res.status(400).json({ error: 'Message cannot be empty.' });
    return;
  }

  const userId = req.user!.id;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO ai_conversations (id, user_id, session_id, role, message, language, created_at)
     VALUES (?, ?, ?, 'user', ?, ?, ?)`
  ).run(`msg-${crypto.randomUUID()}`, userId, sessionId, message, lang, now);

  const profile = db
    .prepare('SELECT * FROM citizen_profiles WHERE user_id = ?')
    .get(userId) as Record<string, unknown> | null;
  const docs = db
    .prepare('SELECT id, doc_type, title, status, issue_date, expiry_date, readability_score, ocr_text FROM uploaded_documents WHERE user_id = ?')
    .all(userId) as Array<{
      id: string;
      doc_type: string;
      title: string;
      status: string;
      issue_date: string | null;
      expiry_date: string | null;
      readability_score: number;
      ocr_text: string | null;
    }>;
  const applications = db
    .prepare('SELECT id, scheme_id, scheme_name, status, journey_stage, progress_percent, target_deadline FROM application_records WHERE user_id = ?')
    .all(userId) as Array<{
      id: string;
      scheme_id: string | null;
      scheme_name: string;
      status: string;
      journey_stage: string;
      progress_percent: number;
      target_deadline: string | null;
    }>;
  const tasks = db
    .prepare('SELECT title, status, priority FROM application_tasks WHERE user_id = ?')
    .all(userId) as Array<{ title: string; status: string; priority: string }>;

  const result = await generateAssistantReply(message, lang, {
    userId,
    fullName: req.user!.full_name,
    language: lang,
    profile,
    docs,
    applications,
    tasks,
  });

  const replyTime = new Date().toISOString();
  const meta = {
    provider: result.provider,
    citedSchemes: result.citedSchemes,
    suggestedActions: result.suggestedActions,
  };
  const replyId = `msg-${crypto.randomUUID()}`;

  db.prepare(
    `INSERT INTO ai_conversations (id, user_id, session_id, role, message, language, context_meta_json, created_at)
     VALUES (?, ?, ?, 'assistant', ?, ?, ?, ?)`
  ).run(replyId, userId, sessionId, result.reply, lang, JSON.stringify(meta), replyTime);

  res.json({
    id: replyId,
    role: 'assistant',
    message: result.reply,
    language: lang,
    meta,
    created_at: replyTime,
  });
});

assistantRouter.post('/grievance-draft', requireAuth, (req, res) => {
  const transcript = sanitizeText(req.body?.transcript || '', 1500);
  const department = sanitizeText(req.body?.department || 'District / State Grievance Cell', 120);
  const lang: 'en' | 'hi' = req.body?.language === 'hi' ? 'hi' : 'en';

  if (!transcript) {
    res.status(400).json({ error: 'Please speak or type your issue description first.' });
    return;
  }

  const profile = db
    .prepare('SELECT state, district FROM citizen_profiles WHERE user_id = ?')
    .get(req.user!.id) as { state?: string; district?: string } | undefined;

  const location = [profile?.district, profile?.state].filter(Boolean).join(', ') || 'India';
  const today = new Date().toISOString().slice(0, 10);

  const draft =
    lang === 'hi'
      ? `विषय: सरकारी सेवा / योजना आवेदन से संबंधित शिकायत एवं सहायता अनुरोध\n\nसेवा में,\nसक्षम अधिकारी,\n${department}\nस्थान: ${location}\nदिनांक: ${today}\n\nमहोदय/महोदया,\nमैं ${req.user!.full_name} आपका ध्यान निम्नलिखित समस्या की ओर आकर्षित करना चाहता/चाहती हूँ:\n"${transcript}"\n\nकृपया मेरे आवेदन/दस्तावेज़ की स्थिति की समीक्षा कर आवश्यक मार्गदर्शन एवं समाधान प्रदान करने की कृपा करें।\n\nभवदीय,\n${req.user!.full_name}\n(यह ड्राफ्ट CIVIXA AI Voice Assistant द्वारा तैयार किया गया है — भेजने से पहले विवरण जांच लें।)`
      : `Subject: Citizen Service Request / Grievance Regarding Government Scheme Application\n\nTo,\nThe Nodal / Grievance Redressal Officer,\n${department}\nLocation: ${location}\nDate: ${today}\n\nRespected Sir/Madam,\n\nI, ${req.user!.full_name}, wish to bring the following issue to your attention for timely review:\n"${transcript}"\n\nI kindly request you to review the concerned records and advise on the next steps for resolution.\n\nSincerely,\n${req.user!.full_name}\n\n[Prepared with CIVIXA AI Voice-to-Government Assistant — Review details before submitting on CPGRAMS (pgportal.gov.in) or your State Grievance Portal.]`;

  res.json({
    draft,
    portalReference: 'https://pgportal.gov.in',
    note: 'Draft prepared locally. Submit officially on CPGRAMS or the relevant State portal.',
  });
});
