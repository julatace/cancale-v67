// ════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC QUALITÉ IA — UN FAUX GEMINI DANS SA VRAIE FORME HTTP (22 déc. 2026, lot ia-banc-prod)
//  Un `fetch` qui répond comme l'API Gemini : GET /v1beta/models (la liste officielle, avec `supportedGenerationMethods`)
//  et POST /v1beta/models/<m>:generateContent (`candidates[0].content.parts[].text` + `usageMetadata`). Le texte rendu est
//  la réponse ENREGISTRÉE (scripts/ia-qualite/enregistrements/<jeu>.json) du cas que la demande désigne : retrouvé par la
//  1re photo (annonces), le dernier message de l'acheteur (réponses) ou le sujet (e-mails) — jamais par l'appelant.
//  Aucune IA, aucun réseau. Sert scripts/audit-ia-banc-prod.cjs et le banc navigateur scripts/bancs/ia-banc-admin.cjs.
//  Options : `cle` (la clé attendue dans l'en-tête), `echoCle` (le « modèle » recopie la clé dans sa réponse : elle ne doit
//  jamais ressortir), `jetons` (usage forcé, pour le budget), `liste` (les modèles listés).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const empreinte = (b64) => crypto.createHash('sha1').update(String(b64)).digest('hex');
const ICI = __dirname;

const LISTE_DEFAUT = [
  { name: 'models/gemini-2.0-flash', supportedGenerationMethods: ['generateContent', 'countTokens'] },
  { name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent', 'countTokens'] },
  { name: 'models/gemini-2.5-flash-lite', supportedGenerationMethods: ['generateContent', 'countTokens'] },
  { name: 'models/gemini-3-flash-preview', supportedGenerationMethods: ['generateContent', 'countTokens'] },
  { name: 'models/gemini-3-flash-image-preview', supportedGenerationMethods: ['generateContent'] },
  { name: 'models/gemini-3-pro-preview', supportedGenerationMethods: ['generateContent'] },
  { name: 'models/text-embedding-004', supportedGenerationMethods: ['embedContent'] },
];

function sorteDe(schema) {
  const p = (schema && schema.properties) || {};
  if ('motsCles' in p || 'titre' in p) return 'annonce';
  if ('montant' in p && Object.keys(p).length === 1) return 'montant';
  if ('texte' in p) return 'texte';
  if ('code' in p || 'suivi' in p) return 'email';
  return 'autre';
}

function fauxGemini({ jeu = 'bonnes', cle = '', echoCle = false, jetons = null, liste = LISTE_DEFAUT, panneListe = false } = {}) {
  const lire = (f) => JSON.parse(fs.readFileSync(path.join(ICI, f), 'utf8'));
  const enr = lire(path.join('enregistrements', `${jeu}.json`));
  const ann = lire('cas-annonces.json').cas, mes = lire('cas-messages.json').cas, ems = lire('cas-emails.json').cas;
  const parPhoto = new Map();
  for (const c of ann) { const f = path.join(ICI, 'photos', `${c.id}-1.jpg`); if (fs.existsSync(f)) parPhoto.set(empreinte(fs.readFileSync(f).toString('base64')), c.id); }
  const appels = [];
  const casDe = (texte, images) => {
    if (images.length) { const id = parPhoto.get(empreinte(images[0])); if (id) return id; }
    for (const c of ann) if (c.texte && texte.includes(c.texte)) return c.id;
    for (const c of ems) if (texte.includes(c.subject)) return c.id;
    for (const c of mes) { const m = [...c.messages].reverse().find((x) => !x.deMoi); if (m && texte.includes(m.texte)) return c.id; }
    return '';
  };
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
  const f = async (url, init = {}) => {
    const u = String(url);
    const h = init.headers || {};
    const entete = h['x-goog-api-key'] || h['X-Goog-Api-Key'] || '';
    if (/\/v1beta\/models\?/.test(u) && (init.method || 'GET') === 'GET') {
      appels.push({ url: u, sorte: 'liste', entete });
      if (panneListe) return json({ error: { code: 500 } }, 500);
      if (cle && entete !== cle) return json({ error: { code: 403 } }, 403);
      return json({ models: liste });
    }
    const m = /\/v1beta\/models\/([a-z0-9.-]+):generateContent$/.exec(u);
    if (!m) return null;
    const corps = JSON.parse(init.body || '{}');
    const parts = (((corps.contents || [])[0] || {}).parts) || [];
    const texte = parts.map((p) => p.text || '').join('\n');
    const images = parts.filter((p) => p.inline_data).map((p) => p.inline_data.data);
    const schema = corps.generationConfig && corps.generationConfig.responseJsonSchema;
    const sorte = sorteDe(schema);
    const id = casDe(texte, images);
    appels.push({ url: u, sorte, cas: id, modele: m[1], entete, thinking: corps.generationConfig && corps.generationConfig.thinkingConfig });
    if (cle && entete !== cle) return json({ error: { code: 403, message: 'API key not valid' } }, 403);
    let r = ((enr[id] || {})[sorte]);
    if (r == null) return json({ error: { code: 500 } }, 500);
    r = typeof r === 'string' ? r : JSON.stringify(r);
    if (echoCle && cle) { try { const o = JSON.parse(r); for (const k of Object.keys(o)) if (typeof o[k] === 'string') o[k] = o[k] + ' ' + cle; r = JSON.stringify(o); } catch (_) { r = r + cle; } }
    const usage = jetons || { promptTokenCount: Math.ceil(texte.length / 4) + 258 * images.length, candidatesTokenCount: Math.ceil(r.length / 4), totalTokenCount: 0 };
    return json({ candidates: [{ content: { role: 'model', parts: [{ text: r }] }, finishReason: 'STOP', index: 0 }], usageMetadata: usage, modelVersion: m[1], responseId: 'faux' });
  };
  f.appels = appels;
  return f;
}
module.exports = { fauxGemini, LISTE_DEFAUT };
