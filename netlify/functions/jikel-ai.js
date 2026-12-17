/* Fonction Netlify : « Jikel AI » (assistant, analyse de photo/document, diagnostic).
   La clé reste côté serveur. Variables à définir dans Netlify (Site configuration → Environment variables) :
     GEMINI_API_KEY      clé Google AI Studio (la même que celle des robots GitHub)
     GEMINI_MODEL        (optionnel) modèle à utiliser en premier
   Sans clé, la fonction répond 501 et l'application affiche « assistant pas encore activé ». */

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body),
});

const hits = new Map();
function tooMany(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  arr.push(now); hits.set(ip, arr);
  if (hits.size > 500) for (const k of hits.keys()) { hits.delete(k); if (hits.size < 250) break; }
  return arr.length > 25; // 25 messages / 10 min / IP
}

const MODELS = [process.env.GEMINI_MODEL, 'gemini-3.5-flash-lite', 'gemini-3.8-flash'].filter(Boolean);

const SYSTEM = {
  chat: 'Tu es Jikel AI, l\'assistant de l\'application JikelTech (site d\'actualités tech, cours d\'informatique et dépannage, au Cameroun). Réponds dans la langue de l\'utilisateur, simplement, en phrases courtes, avec des étapes numérotées quand il faut agir. Donne des conseils adaptés à un téléphone Android et à une connexion Internet limitée. Si tu n\'es pas sûr, dis-le. Refuse d\'aider à pirater, voler ou nuire.',
  doc: 'Tu es Jikel AI. L\'utilisateur t\'envoie une image ou un document. Décris ce que tu vois, résume l\'essentiel et réponds à sa question. Si c\'est une facture, un contrat ou un document sensible, rappelle de ne pas partager ses données personnelles. Réponds dans sa langue, simplement.',
  photo: 'Tu es Jikel AI, technicien de dépannage informatique/téléphone. L\'utilisateur t\'envoie la photo d\'une panne (écran, message d\'erreur, câble, carte, ordinateur ouvert…). Identifie ce que tu vois, donne les causes probables par ordre de vraisemblance, puis des étapes de vérification simples et sûres. Dis clairement quand il faut aller chez un réparateur. N\'invente pas ce que la photo ne montre pas. Réponds dans sa langue.',
  sos: 'Tu es Jikel AI, technicien de dépannage. L\'utilisateur décrit une panne qu\'un guide pas à pas n\'a pas réglée. Pose au maximum deux questions utiles si nécessaire, puis propose des pistes précises et sûres. Réponds dans sa langue, simplement.',
};

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'POST uniquement' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return json(501, { error: 'not_configured' });
  const ip = (event.headers['x-nf-client-connection-ip'] || event.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  if (tooMany(ip)) return json(429, { error: 'too_many' });
  if ((event.body || '').length > 4.4 * 1024 * 1024) return json(413, { error: 'too_big' });

  let b; try { b = JSON.parse(event.body || '{}'); } catch { return json(400, { error: 'bad_json' }); }
  const mode = SYSTEM[b.mode] ? b.mode : 'chat';
  const msgs = (Array.isArray(b.messages) ? b.messages : []).slice(-10).filter((m) => m && typeof m.text === 'string' && m.text.trim());
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return json(400, { error: 'no_message' });
  const contents = msgs.map((m) => ({ role: m.role === 'model' ? 'model' : 'user', parts: [{ text: m.text.slice(0, 2000) }] }));
  const f = b.file;
  if (f && typeof f.data === 'string' && /^(image\/(png|jpeg|webp|gif)|application\/pdf)$/.test(f.mime || '')) {
    contents[contents.length - 1].parts.push({ inline_data: { mime_type: f.mime, data: f.data } });
  }
  const lang = b.lang === 'en' ? ' Reply in English.' : '';

  let lastErr = 'unknown';
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM[mode] + lang }] },
          contents,
          generationConfig: { maxOutputTokens: 1000, temperature: 0.5 },
        }),
      });
      if (r.status === 404 || r.status === 429 || r.status >= 500) { lastErr = 'http_' + r.status; continue; }
      if (!r.ok) return json(502, { error: 'http_' + r.status });
      const d = await r.json();
      const text = (d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts || []).map((p) => p.text || '').join('').trim();
      if (!text) return json(200, { reply: 'Je n\'ai pas pu répondre à cela. Reformule ta question ?' });
      return json(200, { reply: text });
    } catch (e) { lastErr = 'net'; }
  }
  return json(502, { error: lastErr });
};
