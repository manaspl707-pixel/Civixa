import { config } from '../config.js';
import { db } from '../db/database.js';
import type { RequiredDocSpec, SchemeRuleSet } from '../data/verifiedSchemes.js';
import { runApplicationDoctor } from './documentEngine.js';

export interface AssistantContext {
  userId: string;
  fullName: string;
  language: string;
  profile: Record<string, unknown> | null;
  docs: Array<{
    id: string;
    doc_type: string;
    title: string;
    status: string;
    issue_date: string | null;
    expiry_date: string | null;
    readability_score: number;
    ocr_text: string | null;
  }>;
  applications: Array<{
    id: string;
    scheme_id: string | null;
    scheme_name: string;
    status: string;
    journey_stage: string;
    progress_percent: number;
    target_deadline: string | null;
  }>;
  tasks: Array<{ title: string; status: string; priority: string }>;
}

interface SchemeRow {
  id: string;
  name: string;
  name_hi: string;
  category: string;
  ministry: string;
  summary: string;
  summary_hi: string;
  benefits_json: string;
  eligibility_rules_json: string;
  required_documents_json: string;
  application_steps_json: string;
  official_url: string;
}

function retrieveRelevantSchemes(query: string): SchemeRow[] {
  const all = db.prepare('SELECT * FROM government_schemes ORDER BY popularity_score DESC').all() as unknown as SchemeRow[];
  const q = query.toLowerCase();
  const tokens = q.split(/\s+/).filter((t) => t.length > 2);

  const scored = all.map((s) => {
    const hay = `${s.name} ${s.name_hi} ${s.category} ${s.ministry} ${s.summary}`.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (hay.includes(tok)) score += 3;
    }
    if (q.includes('scholarship') || q.includes('student') || q.includes('छात्रवृत्ति')) {
      if (s.category === 'Education') score += 8;
    }
    if (q.includes('farmer') || q.includes('kisan') || q.includes('crop') || q.includes('किसान')) {
      if (s.category === 'Agriculture') score += 8;
    }
    if (q.includes('health') || q.includes('hospital') || q.includes('ayushman') || q.includes('स्वास्थ्य')) {
      if (s.category === 'Healthcare') score += 8;
    }
    if (q.includes('house') || q.includes('awas') || q.includes('home') || q.includes('आवास')) {
      if (s.category === 'Housing') score += 8;
    }
    if (q.includes('business') || q.includes('loan') || q.includes('mudra') || q.includes('व्यापार')) {
      if (s.category === 'Business and Entrepreneurship') score += 8;
    }
    if (q.includes('women') || q.includes('mahila') || q.includes('didi') || q.includes('महिला')) {
      if (s.category === 'Women Empowerment') score += 8;
    }
    return { scheme: s, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map((x) => x.scheme);
}

function buildRuleBasedResponse(
  query: string,
  lang: 'en' | 'hi',
  ctx: AssistantContext,
  ragSchemes: SchemeRow[]
): { reply: string; citedSchemes: Array<{ id: string; name: string; official_url: string }>; suggestedActions: string[] } {
  const q = query.toLowerCase();
  const isHi = lang === 'hi';
  const expiredDocs = ctx.docs.filter((d) => d.status === 'expired');
  const pendingTasks = ctx.tasks.filter((t) => t.status !== 'completed');

  const activeApp = ctx.applications[0];
  let doctorSummary = '';
  let missingList: string[] = [];
  if (activeApp && activeApp.scheme_id) {
    const scheme = db.prepare('SELECT * FROM government_schemes WHERE id = ?').get(activeApp.scheme_id) as unknown as SchemeRow | undefined;
    if (scheme) {
      const reqDocs = JSON.parse(scheme.required_documents_json) as RequiredDocSpec[];
      const report = runApplicationDoctor(ctx.docs, reqDocs, {
        full_name: ctx.fullName,
        state: (ctx.profile?.state as string) || null,
        annual_income: (ctx.profile?.annual_income as number) || null,
      });
      missingList = report.missing_documents.map((m) => m.label);
      doctorSummary = isHi
        ? `आपके सक्रिय आवेदन (${activeApp.scheme_name}) के लिए तैयारी स्कोर ${report.readiness_score}/100 (${report.readiness_status}) है।`
        : `For your active journey (${activeApp.scheme_name}), your current AI readiness score is ${report.readiness_score}/100 (${report.readiness_status}).`;
    }
  }

  // Intent 1: Next steps / status / blocking / pending
  if (
    q.includes('next') ||
    q.includes('blocking') ||
    q.includes('status') ||
    q.includes('week') ||
    q.includes('क्या करूं') ||
    q.includes('अगला') ||
    q.includes('स्थिति')
  ) {
    const blockers: string[] = [];
    if (expiredDocs.length > 0) {
      blockers.push(
        isHi
          ? `समाप्त दस्तावेज़: ${expiredDocs.map((d) => d.title).join(', ')} (कृपया नवीनीकरण कराएं)`
          : `Expired document: ${expiredDocs.map((d) => d.title).join(', ')} (renewal recommended before applying)`
      );
    }
    if (missingList.length > 0) {
      blockers.push(
        isHi ? `अनुपस्थित दस्तावेज़: ${missingList.join(', ')}` : `Missing document(s): ${missingList.join(', ')}`
      );
    }
    if (pendingTasks.length > 0) {
      blockers.push(
        isHi
          ? `लंबित कार्य: ${pendingTasks.slice(0, 2).map((t) => t.title).join('; ')}`
          : `Pending tasks: ${pendingTasks.slice(0, 2).map((t) => t.title).join('; ')}`
      );
    }

    const reply = isHi
      ? `नमस्ते ${ctx.fullName}! ${doctorSummary}\n\nआपके अगले अनुशंसित कदम:\n${
          blockers.length > 0
            ? blockers.map((b, i) => `${i + 1}. ${b}`).join('\n')
            : '1. अपने दस्तावेज़ वॉल्ट और पात्रता की पुष्टि करें।\n2. आधिकारिक पोर्टल पर आवेदन चरण देखें।'
        }\n\n(नोट: यह AI मार्गदर्शन आपकी सहेजी गई जानकारी पर आधारित है, आधिकारिक सरकारी पोर्टल निर्णय नहीं।)`
      : `Hi ${ctx.fullName}! ${doctorSummary}\n\nHere are your priority next steps:\n${
          blockers.length > 0
            ? blockers.map((b, i) => `${i + 1}. ${b}`).join('\n')
            : '1. Review your eligibility summary.\n2. Proceed to the official portal checklist when ready.'
        }\n\nTip: Run the What-If Simulator to see how resolving these items raises your readiness score.`;

    return {
      reply,
      citedSchemes: ragSchemes.slice(0, 1).map((s) => ({ id: s.id, name: s.name, official_url: s.official_url })),
      suggestedActions: ['Open AI Application Doctor', 'Run What-If Simulator', 'View Digital Journey'],
    };
  }

  // Intent 2: Document check / required documents
  if (q.includes('document') || q.includes('certificate') || q.includes('दस्तावेज़') || q.includes('प्रमाण')) {
    const topScheme = ragSchemes[0];
    const reqDocs = topScheme ? (JSON.parse(topScheme.required_documents_json) as RequiredDocSpec[]) : [];
    const reply = isHi
      ? `आपके वॉल्ट में अभी ${ctx.docs.length} दस्तावेज़ हैं${
          expiredDocs.length > 0 ? ` (जिनमें ${expiredDocs.length} की वैधता समाप्त हो चुकी है)` : ''
        }।\n\n${topScheme ? `**${topScheme.name_hi}** के लिए प्रमुख आवश्यक दस्तावेज़:\n` : ''}${reqDocs
          .map((d) => `• ${d.labelHi} (${d.mandatory ? 'अनिवार्य' : 'वैकल्पिक'})`)
          .join('\n')}\n\nसटीक जांच के लिए AI Application Doctor का उपयोग करें।`
      : `You currently have ${ctx.docs.length} document(s) in your Document Vault${
          expiredDocs.length > 0 ? ` (${expiredDocs.length} expired: ${expiredDocs.map((d) => d.title).join(', ')})` : ''
        }.${
          missingList.length > 0 ? ` Missing for your active scheme: ${missingList.join(', ')}.` : ''
        }\n\n${
          topScheme ? `Key documents typically required for **${topScheme.name}**:\n` : ''
        }${reqDocs
          .map((d) => `• ${d.label} (${d.mandatory ? 'Mandatory' : 'Optional'}) — ${d.notes}`)
          .join('\n')}`;

    return {
      reply,
      citedSchemes: topScheme ? [{ id: topScheme.id, name: topScheme.name, official_url: topScheme.official_url }] : [],
      suggestedActions: ['Verify My Documents', 'Scan with Camera Assistant'],
    };
  }

  // Intent 3: Rejection reasons
  if (q.includes('reject') || q.includes('reason') || q.includes('अस्वीकार')) {
    const reply = isHi
      ? `सरकारी योजनाओं में आवेदन अस्वीकृति के सामान्य कारण:\n1. समाप्त या पुराना आय/निवास प्रमाण पत्र।\n2. आधार कार्ड और शैक्षणिक/बैंक रिकॉर्ड में नाम या जन्मतिथि का मेल न खाना।\n3. अनिवार्य दस्तावेज़ का धुंधला स्कैन या अनुपस्थिति।\n4. आय या श्रेणी सीमा से अधिक होना।\n\nआप AI Application Doctor में अपने दस्तावेज़ जांचकर इन त्रुटियों को पहले ही पकड़ सकते हैं।`
      : `Common reasons government scheme applications face delays or rejection:\n1. Expired Income or Residence certificates (many scholarships require certificates issued within 12 months).\n2. Name or DOB mismatch between Aadhaar, Bank Passbook, and Mark Sheets.\n3. Low-resolution/unreadable scans or missing mandatory caste/land certificates.\n4. Exceeding published family income ceilings.\n\nUse CIVIXA AI's Application Doctor and What-If Simulator to catch these issues before applying.`;
    return {
      reply,
      citedSchemes: [],
      suggestedActions: ['Run AI Application Doctor', 'Open What-If Simulator'],
    };
  }

  // Default: Scheme recommendation & explanation via RAG over verified schemes
  const schemeLines = ragSchemes
    .map((s) => {
      const rules = JSON.parse(s.eligibility_rules_json) as SchemeRuleSet;
      return isHi
        ? `• **${s.name_hi}** (${s.ministry})\n  ${s.summary_hi}\n  आधिकारिक पोर्टल: ${s.official_url}`
        : `• **${s.name}** (${s.ministry})\n  ${s.summary}\n  Key note: ${rules.notes}\n  Official source: ${s.official_url}`;
    })
    .join('\n\n');

  const reply = isHi
    ? `नमस्ते ${ctx.fullName}! आपकी प्रोफ़ाइल और प्रश्न के आधार पर ये सत्यापित सरकारी योजनाएं प्रासंगिक हैं:\n\n${schemeLines}\n\nअधिक सटीक जांच के लिए "Check My Eligibility" का उपयोग करें।`
    : `Hello ${ctx.fullName}! Based on your profile and question, here are verified government schemes from CIVIXA AI's knowledge base:\n\n${schemeLines}\n\nWould you like me to check your eligibility or verify your documents for any of these?`;

  return {
    reply,
    citedSchemes: ragSchemes.map((s) => ({ id: s.id, name: s.name, official_url: s.official_url })),
    suggestedActions: ['Check Eligibility', 'Explore All Schemes'],
  };
}

export async function generateAssistantReply(
  query: string,
  lang: 'en' | 'hi',
  ctx: AssistantContext
): Promise<{
  reply: string;
  provider: string;
  citedSchemes: Array<{ id: string; name: string; official_url: string }>;
  suggestedActions: string[];
}> {
  const ragSchemes = retrieveRelevantSchemes(query);
  const systemContext = `You are CIVI, the personal AI government assistant for CIVIXA AI in India.
Citizen: ${ctx.fullName}, Profile: ${JSON.stringify(ctx.profile || {})}.
Documents in Vault: ${ctx.docs.map((d) => `${d.title} (${d.doc_type}, status=${d.status}, expiry=${d.expiry_date || 'none'})`).join('; ') || 'none'}.
Active Applications: ${ctx.applications.map((a) => `${a.scheme_name} (${a.status}, stage=${a.journey_stage})`).join('; ') || 'none'}.
Verified Schemes Retrieved (RAG): ${ragSchemes
    .map((s) => `${s.name} | Ministry: ${s.ministry} | Rules: ${s.eligibility_rules_json} | URL: ${s.official_url}`)
    .join('\n')}.
Rules: Answer in ${lang === 'hi' ? 'Hindi (Devanagari, simple citizen-friendly)' : 'simple clear English'}. Never invent schemes, benefits, or eligibility rules. Never claim guaranteed eligibility or official submission. Cite official URLs.`;

  // Try Gemini if configured
  if (config.geminiApiKey) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          config.geminiModel
        )}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: `${systemContext}\n\nCitizen Question: ${query}` }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 600 },
          }),
        }
      );
      if (resp.ok) {
        const data = (await resp.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return {
            reply: text.trim(),
            provider: `gemini (${config.geminiModel})`,
            citedSchemes: ragSchemes.map((s) => ({ id: s.id, name: s.name, official_url: s.official_url })),
            suggestedActions: ['Check Eligibility', 'Run Application Doctor'],
          };
        }
      }
    } catch {
      // Fall through cleanly to rule-based RAG fallback
    }
  }

  // Try OpenAI if configured
  if (config.openaiApiKey) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.openaiApiKey}`,
        },
        body: JSON.stringify({
          model: config.openaiModel,
          messages: [
            { role: 'system', content: systemContext },
            { role: 'user', content: query },
          ],
          temperature: 0.3,
          max_tokens: 600,
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = data.choices?.[0]?.message?.content;
        if (text) {
          return {
            reply: text.trim(),
            provider: `openai (${config.openaiModel})`,
            citedSchemes: ragSchemes.map((s) => ({ id: s.id, name: s.name, official_url: s.official_url })),
            suggestedActions: ['Check Eligibility', 'Run Application Doctor'],
          };
        }
      }
    } catch {
      // Fall through cleanly
    }
  }

  const fallback = buildRuleBasedResponse(query, lang, ctx, ragSchemes);
  return {
    ...fallback,
    provider: 'civixa-rag-engine (verified local fallback)',
  };
}
