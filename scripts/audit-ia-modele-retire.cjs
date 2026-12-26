// AUDIT « LE MODÈLE D'IA RETIRÉ PAR GOOGLE » (26 déc.) : `gemini-2.5-flash` répondait 404, aucune annonce n'était remplie, rien ne le
// disait. On EXÉCUTE le vrai `fournisseurGemini`, le réseau remplacé par un faux Google.  node scripts/audit-ia-modele-retire.cjs [--src <fichier>]
const path = require('path'), { pathToFileURL } = require('url');
const i = process.argv.indexOf('--src'), SRC = i > 0 ? path.resolve(process.argv[i + 1]) : path.join(__dirname, '..', 'api', '_lib', 'ia-en-ligne.js');
let ok = 0, ko = 0; const dit = (c, m, d) => { c ? ok++ : ko++; console.log(`  ${c ? '✅' : '❌'} ${m}${c ? '' : ' → ' + d}`); };
(async () => {
  const S = await import(pathToFileURL(SRC).href); console.warn = () => {};
  const rep = (status, j) => ({ ok: status === 200, status, json: async () => j }), BON = { candidates: [{ content: { parts: [{ text: '{"titre":"x"}' }] } }] };
  const google = (vivants, refuse) => { const vus = []; return { vus, f: async (u, o) => {
    if (o.method === 'GET') { vus.push('liste'); return rep(200, { models: vivants.map((n) => ({ name: 'models/' + n, supportedGenerationMethods: ['generateContent'] })) }); }
    const m = /models\/([^:]+):/.exec(u)[1], g = JSON.parse(o.body).generationConfig; vus.push(m);
    return !vivants.includes(m) ? rep(404, {}) : refuse && g.thinkingConfig ? rep(400, {}) : rep(200, BON); } }; };
  const d = (x) => ({ cle: 'k', texte: 't', images: [], schema: { type: 'object' }, sortieMax: 100, ...x });
  dit(S.MODELE_DEFAUT !== 'gemini-2.5-flash', 'M1 le modèle par défaut n’est plus celui que Google a retiré', S.MODELE_DEFAUT);
  { const g = google([S.MODELE_DEFAUT]); const r = await S.fournisseurGemini(d({ modele: S.MODELE_DEFAUT }), g.f); dit(r.ok && g.vus.length === 1, 'M2 modèle vivant ⇒ un seul appel', JSON.stringify(g.vus)); }
  { const g = google(['gemini-3.8-flash', 'gemini-3.5-flash']); const r = await S.fournisseurGemini(d({ modele: 'gemini-2.5-flash', secours: true }), g.f); dit(r.ok && g.vus.join() === 'gemini-2.5-flash,liste,gemini-3.8-flash', 'M3 retiré, propriétaire ⇒ le plus récent de la liste officielle répond', JSON.stringify([r, g.vus])); }
  { const g = google(['gemini-3.8-flash']); const r = await S.fournisseurGemini(d({ modele: 'gemini-2.5-flash' }), g.f); dit(!r.ok && r.raison === 'modele-retire' && g.vus.length === 1, 'M4 retiré, client ⇒ jamais un modèle que le banc n’a pas jugé ; la raison est nommée', JSON.stringify([r, g.vus])); }
  { const g = google(['gemini-3.8-flash'], true); const r = await S.fournisseurGemini(d({ modele: 'gemini-3.8-flash' }), g.f); dit(r.ok && g.vus.length === 2, 'M5 une option refusée (400) ⇒ la même demande sans elle, une fois', JSON.stringify([r, g.vus])); }
  { const g = google([]); const r = await S.fournisseurGemini(d({ modele: 'gemini-9-flash', secours: true }), g.f); dit(!r.ok && g.vus.length === 2, 'M6 rien de vivant ⇒ on s’arrête (jamais une boucle)', JSON.stringify(g.vus)); }
  console.log(`\naudit-ia-modele-retire : ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})();
