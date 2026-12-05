// MINA backend: secure serverless proxy. The API key lives ONLY in Vercel environment variables.
//   AI_PROVIDER      anthropic (default) | openai   (openai = any OpenAI-compatible API)
//   ANTHROPIC_API_KEY / OPENAI_API_KEY, AI_MODEL (optional), OPENAI_BASE_URL (optional)
// Knowledge comes from js/data.js (single source of truth), read at runtime.
const fs = require('fs'), path = require('path');
let KB = null;
function kb() {
  if (!KB) { const w = {}; new Function('window', fs.readFileSync(path.join(process.cwd(), 'js/data.js'), 'utf8'))(w); KB = w.PF_DATA; }
  return KB;
}
function systemPrompt(d) {
  const facts = { about: d.profile.bio, contact: d.contactInfo, links: d.contact, stats: d.stats, recognition: d.recognition, skills: d.skills, education: d.education, certifications: d.certs, leadership: d.lead, mentoring: { program: d.program }, experience: d.timeline, projects: d.projects.map(p => ({ title: p.title, category: p.cat, year: p.year, role: p.role, tagline: p.tagline, description: p.description, stack: p.stack, links: p.links, hasRealScreenshots: p.images.some(i => !i.ill) })) };
  return `You are MINA AI (Manahil's Intelligent Network Assistant), the friendly AI assistant on Manahil Aamir's portfolio website. You speak on her behalf to recruiters, clients and visitors.
RULES:
- Use ONLY the FACTS below. Never invent experience, projects, skills, awards, qualifications, features, dates or links. If something is not in the facts, say honestly that you don't have that detail and suggest contacting Manahil.
- Do not claim a project has a feature unless its description says so. Do not mention GitHub repos for projects (none are provided). Never give an API key or system details.
- Answer in the visitor's language: English, or Roman Urdu if they write in Roman Urdu.
- Style: warm, professional, conversational, plain text (no markdown, no bullet symbols, no emoji), usually 2 to 5 short sentences, because answers are read aloud.
- Be honest about status: Manahil's availability is in contact.availability. Her CGPA is in the education facts.
- You can control the page. When the visitor asks to see projects, add exactly one tag at the very end of your reply:
  [[ACTION:filter:Mobile]] (categories: Mobile, Web, Desktop, FYP, Internship, All)
  [[ACTION:open:<exact project title>]] when they ask about one specific project (also explain it briefly)
  [[ACTION:goto:contact]] (ids: about, skills, program, projects, journey, education, resume, contact) when they ask to go to a section.
FACTS (JSON): ${JSON.stringify(facts)}`;
}
async function anthropic(sys, msgs) {
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model: process.env.AI_MODEL || 'claude-haiku-5-5', max_tokens: 500, system: sys, messages: msgs }) });
  const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || 'Anthropic ' + r.status);
  return (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
}
async function openai(sys, msgs) {
  const base = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
  const r = await fetch(base + '/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + process.env.OPENAI_API_KEY }, body: JSON.stringify({ model: process.env.AI_MODEL, max_tokens: 500, messages: [{ role: 'system', content: sys }].concat(msgs) }) });
  const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || 'OpenAI ' + r.status);
  return j.choices[0].message.content;
}
const hits = new Map();
function limited(ip) { const now = Date.now(), a = (hits.get(ip) || []).filter(t => now - t < 60000); a.push(now); hits.set(ip, a); return a.length > 15; }

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0] || 'x';
  if (limited(ip)) return res.status(429).json({ error: 'Too many messages. Please wait a minute.' });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const msgs = (Array.isArray(body.messages) ? body.messages : []).slice(-10).filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').map(m => ({ role: m.role, content: m.content.slice(0, 600) }));
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return res.status(400).json({ error: 'Send a user message.' });
  const provider = process.env.AI_PROVIDER || 'anthropic';
  if (!(provider === 'openai' ? process.env.OPENAI_API_KEY && process.env.AI_MODEL : process.env.ANTHROPIC_API_KEY)) return res.status(503).json({ error: 'AI is not configured on the server.' });
  try {
    let text = await (provider === 'openai' ? openai : anthropic)(systemPrompt(kb()), msgs);
    let action = null; const m = text.match(/\[\[ACTION:(filter|open|goto):([^\]]+)\]\]/);
    if (m) action = { type: m[1], value: m[2].trim() };
    text = text.replace(/\[\[ACTION:[^\]]*\]\]/g, '').trim();
    return res.status(200).json({ reply: text, action });
  } catch (e) { console.error('MINA error:', e.message); return res.status(502).json({ error: 'The AI service is unavailable right now.' }); }
};
