// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « CLÉS DU WIDGET ET DES SMS : EN-TÊTE ET RENOUVELLEMENT » (17 déc., securite-serveur, S3-2)
//
//  La clé dans l'adresse (`?k=`) finit dans les journaux de requêtes. Transition : `?k=` reste accepté (le raccourci
//  de Julien), l'en-tête l'est aussi, et la clé du widget peut se RENOUVELER depuis Réglages.
//  K1 (exécuté, vrai api/widget.js) SMS avec la clé en EN-TÊTE (`x-vrm-sms`) : le frein PAR JETON s'applique (429 au
//     plus tard au 21ᵉ appel de la minute) — avant, seule l'adresse IP était freinée ;
//  K2 idem `Authorization: Bearer` ; K3 widget, en-tête `x-vrm-key` : freiné aussi ;
//  K4 l'écran Réglages → Widget iPhone a « Nouvelle clé », derrière une confirmation, qui écrit une clé neuve de
//     28 signes dans `vrm_widget_token`.
//  Mutation : --mutation=entete ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };
process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
global.fetch = async () => ({ ok: false, status: 503, headers: { get: () => null }, json: async () => ({}), text: async () => '' });

(async () => {
  const src = path.join(R, 'api/widget.js');
  let t = fs.readFileSync(src, 'utf8');
  if (MUT === 'entete') {
    const a = "const cleEnTete = sms ? (h['x-vrm-sms'] || String(h.authorization || '').replace(/^Bearer\\s+/i, '')) : h['x-vrm-key'];";
    if (!t.includes(a)) { console.error('mutation : texte introuvable'); process.exit(2); }
    t = t.replace(a, "const cleEnTete = sms ? '' : h['x-vrm-key'];");
  }
  const copie = path.join(R, 'api', `.widget-${process.pid}.mjs`);
  fs.writeFileSync(copie, t);
  let W;
  try { W = (await import(pathToFileURL(copie).href)).default; } finally { fs.unlinkSync(copie); }
  const appel = async (query, headers) => {
    const r = { code: 0, h: {}, setHeader(k, v) { this.h[String(k).toLowerCase()] = v; }, status(c) { this.code = c; return this; }, json() { return this; }, send() { return this; }, end() { return this; } };
    try { await W({ method: 'GET', query, headers }, r); } catch (_) {}
    return r;
  };
  const rafale = async (query, headers) => { const codes = []; for (let i = 0; i < 25; i++) codes.push((await appel(query, headers)).code); return codes; };
  const c1 = await rafale({ mode: 'sms' }, { 'x-vrm-sms': 'JetonSmsEnTeteAAAAAAAAAAAAAAAAAA' });
  dit(c1.indexOf(429) > 0 && c1.indexOf(429) <= 20, 'K1 SMS, clé en en-tête x-vrm-sms : freinée par jeton', `1er 429 à ${c1.indexOf(429)}`);
  const c2 = await rafale({ mode: 'sms' }, { authorization: 'Bearer JetonSmsBearerBBBBBBBBBBBBBBBBBBB' });
  dit(c2.indexOf(429) > 0 && c2.indexOf(429) <= 20, 'K2 SMS, clé en Authorization: Bearer : freinée par jeton', `1er 429 à ${c2.indexOf(429)}`);
  const c3 = await rafale({}, { 'x-vrm-key': 'CleWidgetEnTeteCCCCCCCCCCCCC' });
  dit(c3.indexOf(429) > 0 && c3.indexOf(429) <= 20, 'K3 widget, clé en en-tête x-vrm-key : freinée par jeton', `1er 429 à ${c3.indexOf(429)}`);

  const reg = fs.readFileSync(path.join(R, 'src/ecrans/Reglages.jsx'), 'utf8');
  const fn = (/const nouvelleCleWidget = \(\) => \{([\s\S]*?)\n  \};/.exec(reg) || [])[1] || '';
  dit(/crypto\.getRandomValues/.test(fn) && /\.slice\(0, 28\)/.test(fn) && /save\('vrm_widget_token', t\)/.test(fn)
    && /data-widget-nouvelle="" onClick=\{\(\)=>setConfWidget\(true\)\}/.test(reg) && /data-widget-confirmer="" onClick=\{nouvelleCleWidget\}/.test(reg),
    'K4 Réglages → Widget iPhone : « Nouvelle clé » derrière une confirmation, clé neuve de 28 signes rangée');
  console.log(`\n${ko ? '❌' : '✅'} ${n - ko}/${n}${MUT ? ` (mutation ${MUT})` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
