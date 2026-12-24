// ════════════════════════════════════════════════════════════════════════════
//  L'ÉCRAN eBAY PAR LE CHEMIN COMMUN (24 déc., propositions 27 et 29, « balance les 50 »).
//        node scripts/audit-ebay-chemin-commun.cjs [--src dossier] [--sans-mutation]
//
//  L'écran eBay (`src/ecrans/Ebay.jsx`, `src/ecrans/EspaceEbay.jsx`) faisait seize appels `fetch('/api/ebay')` à lui, hors
//  de `appelEbay` (src/App.jsx) : sans la version de numérotation, sans le message d'échec dans la langue du vendeur
//  (`reponseTraduiteEbay`), chacun avec SA façon de dire « pas su ». Exigé :
//    C1 aucun `fetch(` vers `/api/ebay` dans ces écrans (commentaires retirés avant de chercher) ;
//    C2 `appelEbay` EXÉCUTÉ (le vrai texte d'App.jsx, faux `fetch`) : POST → `{ code, j }` avec la session ; GET (la sonde
//       publique) → `{ code, j }` sans corps ; réseau coupé → `{ code: 0, j: null }` (jamais levé) ; réponse illisible →
//       `j: null` ; un échec connu dit dans la langue (`error` traduit, le message de la route gardé dans `detail`) ;
//    C3 chaque geste qui écrit (sku, offre, modifierannonce, terminerannonce, sync) passe par `appelEbay` ;
//    M  MUTATIONS ⇒ au moins un contrôle ROUGE chacune.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2);
const iSrc = args.indexOf('--src');
const RACINE = iSrc >= 0 ? path.resolve(args[iSrc + 1]) : path.join(__dirname, '..');
const SANS_MUT = args.includes('--sans-mutation');
const ECRANS = ['src/ecrans/Ebay.jsx', 'src/ecrans/EspaceEbay.jsx'];

const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

function extraireFonction(src, nom) {
  const i = src.indexOf('async function ' + nom + '(');
  if (i < 0) return null;
  let j = src.indexOf('{', src.indexOf(')', i)), prof = 0;
  // le premier `{` après la liste des paramètres (qui peut contenir `{ methode = 'POST' } = {}`)
  const ouvre = src.indexOf(') {', i); if (ouvre < 0) return null; j = ouvre + 2;
  for (let k = j; k < src.length; k++) { const c = src[k]; if (c === '{') prof++; else if (c === '}') { prof--; if (prof === 0) return src.slice(i, k + 1); } }
  return null;
}

async function juger(lire) {
  const r = [];
  const dit = (ok, quoi) => r.push({ ok: !!ok, quoi });
  // C1
  for (const f of ECRANS) {
    const s = sansCommentaires(lire(f) || '');
    const n = (s.match(/fetch\s*\(\s*(['"`])(?:https?:\/\/[^'"`]*)?\/api\/ebay/g) || []).length;
    dit(s.length > 0 && n === 0, `C1 ${f} : aucun fetch direct vers /api/ebay (vu ${n})`);
  }
  // C3
  const e = sansCommentaires(lire('src/ecrans/Ebay.jsx') || '');
  for (const a of ['sku', 'offre', 'modifierannonce', 'terminerannonce', 'sync', 'status', 'authurl', 'finances', 'commandessuite', 'offreinfo']) {
    const re = a === 'offre' ? /appelEbay\(corps\)[\s\S]{0,80}j0 \|\| \{\}/ : new RegExp(`appelEbay\\(\\{\\s*action:\\s*'${a}'`);
    dit(re.test(e), `C3 « ${a} » part par appelEbay`);
  }
  // C2 : le vrai appelEbay, exécuté
  const app = lire('src/App.jsx') || '';
  const texte = extraireFonction(app, 'appelEbay');
  dit(!!texte, 'C2 appelEbay trouvé dans App.jsx');
  if (!texte) return r;
  const { reponseTraduiteEbay } = await import(path.join(RACINE, 'src/ebay/erreurServeur.js'));
  const appels = [];
  let mode = 'json';
  const fauxFetch = async (url, init) => {
    appels.push({ url, init: init || null });
    if (mode === 'coupe') throw new TypeError('Failed to fetch');
    if (mode === 'html') return { status: 504, json: async () => { throw new SyntaxError('Unexpected token <'); } };
    if (mode === 'refus') return { status: 429, json: async () => ({ ok: false, reason: 'quota', error: 'eBay limite les demandes.' }) };
    return { status: 200, json: async () => (init && init.body ? { ok: true, recu: JSON.parse(init.body) } : { ready: true, canConsent: false }) };
  };
  let langue = 'fr';
  // eslint-disable-next-line no-new-func
  // (24 déc.) le module de traduction des échecs est chargé à la demande (`await import(...)`) : le banc lui sert le vrai module.
  const texteExec = texte.replace("await import('./ebay/erreurServeur.js')", '({ reponseTraduiteEbay })');
  const fabrique = new Function('fetch', 'enTeteSession', 'versionNumerotation', 'reponseTraduiteEbay', 'langueCourante', 'aCleTr', 'tr', texteExec + '\nreturn appelEbay;');
  const appelEbay = fabrique(fauxFetch, () => ({ authorization: 'Bearer jeton-de-banc' }), () => 7, reponseTraduiteEbay, () => langue,
    (k) => k === 'ebt.panne.quota' || k === 'ebt.panne.quota.geste', (k) => (k === 'ebt.panne.quota' ? 'eBay limits requests.' : 'Try again later.'));
  let x = await appelEbay({ action: 'status' });
  const a0 = appels[appels.length - 1];
  dit(x && x.code === 200 && x.j && x.j.ok === true && a0.url === '/api/ebay' && a0.init && a0.init.method === 'POST' && a0.init.headers.authorization === 'Bearer jeton-de-banc', 'C2 POST : { code, j } avec la session');
  x = await appelEbay({ action: 'publish', item: {} });
  dit(x.j && x.j.recu && x.j.recu.numerotation === 7, 'C2 publish : la version de numérotation part avec');
  x = await appelEbay(null, { methode: 'GET' });
  const a1 = appels[appels.length - 1];
  dit(x && x.code === 200 && x.j && x.j.ready === true && a1.url === '/api/ebay' && (!a1.init || !a1.init.body), 'C2 GET : la sonde publique, sans corps, même forme');
  mode = 'coupe';
  let leve = false; try { x = await appelEbay({ action: 'sync' }); } catch (_) { leve = true; }
  dit(!leve && x.code === 0 && x.j === null, 'C2 réseau coupé (POST) : { code: 0, j: null }, jamais levé');
  leve = false; try { x = await appelEbay(null, { methode: 'GET' }); } catch (_) { leve = true; }
  dit(!leve && x.code === 0 && x.j === null, 'C2 réseau coupé (GET) : { code: 0, j: null }, jamais levé');
  mode = 'html';
  x = await appelEbay({ action: 'finances' });
  dit(x.code === 504 && x.j === null, 'C2 réponse illisible : j null (pas su), le code gardé');
  mode = 'refus'; langue = 'en';
  x = await appelEbay({ action: 'offre' });
  dit(x.code === 429 && x.j && x.j.error === 'eBay limits requests. Try again later.' && x.j.detail === 'eBay limite les demandes.', 'C2 un échec connu dit dans la langue, le message de la route dans detail');
  return r;
}

(async () => {
  const lireDe = (racine, remplacements = {}) => (f) => { const p = path.join(racine, f); let s = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; if (remplacements[f]) s = remplacements[f](s); return s; };
  const base = await juger(lireDe(RACINE));
  let rouges = base.filter((x) => !x.ok);
  for (const x of base) console.log((x.ok ? '  ✓ ' : '  ✗ ') + x.quoi);
  if (!SANS_MUT) {
    const MUT = [
      ['src/ecrans/Ebay.jsx', (s) => s.replace("const { j } = await appelEbay({ action: 'finances'", "const r0 = await fetch('/api/ebay', { method: 'POST' }); const { j } = await appelEbay({ action: 'finances'"), 'un fetch direct remis'],
      ['src/ecrans/EspaceEbay.jsx', (s) => s.replace('export default function EspaceEbay(', "const sonde = () => fetch(\"/api/ebay\");\nexport default function EspaceEbay("), 'un fetch direct dans l\'onglet'],
      ['src/App.jsx', (s) => s.replace("try { const r = await fetch('/api/ebay'); let j = null;", "{ const r = await fetch('/api/ebay'); let j = null;").replace("return { code: r.status, j }; }\n    catch (_) { return { code: 0, j: null }; }", "return { code: r.status, j }; }"), 'GET qui lève sur coupure'],
      ['src/App.jsx', (s) => s.replace('j = ets.reponseTraduiteEbay(j,', 'j = (j) || ets.reponseTraduiteEbay(j,'), 'échec plus traduit'],
      ['src/ecrans/Ebay.jsx', (s) => s.replace("appelEbay({action:'terminerannonce'", "fetch('/api/ebay',{action:'terminerannonce'"), 'terminer hors du chemin'],
    ];
    for (const [f, fn, nom] of MUT) {
      const avant = fs.readFileSync(path.join(RACINE, f), 'utf8');
      if (fn(avant) === avant) { console.log(`  ✗ M mutation « ${nom} » ne s'applique plus`); rouges.push({ quoi: 'mutation ' + nom }); continue; }
      const r = await juger(lireDe(RACINE, { [f]: fn }));
      const tue = r.some((x) => !x.ok);
      console.log((tue ? '  ✓ ' : '  ✗ ') + `M mutation « ${nom} » ⇒ rouge`);
      if (!tue) rouges.push({ quoi: 'mutation ' + nom });
    }
  }
  console.log(rouges.length ? `\n✗ ${rouges.length} contrôle(s) rouge(s)` : '\n✓ audit-ebay-chemin-commun : vert');
  process.exit(rouges.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
