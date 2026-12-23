// ════════════════════════════════════════════════════════════════════════════
//  LA VENTE eBAY EN DIRECT, SERVIE PAR LE SERVEUR (18 déc. 2026, ebay-vendu-direct), EXÉCUTÉ.
//        node scripts/audit-ebay-vendu-direct-serveur.cjs [racine] [--sans-mutation]
//  Le défaut : la migration 058 (`vrm_jetons_ebay_serveur`, RESTRICTIVE en lecture) cache au navigateur toute ligne dont
//  l'id commence par `ebay_tokens`. L'app lisait `ebay_tokens_vendu_direct` par `lireTout` : la base rendait `[]` SANS
//  erreur ⇒ une vente faite sur eBay n'entrait jamais dans « vendue ailleurs », en silence. Exigé :
//    S1 aucune lecture du navigateur (src/, extension) ne vise une ligne cachée par une politique `not starts_with(id, …)`
//       des migrations (préfixes LUS dans supabase/migrations, jamais recopiés ici) ;
//    S2 la VRAIE route `api/ebay.js` (action `vendudirect`) sert la ligne du vendeur de la SESSION : filtre `owner`,
//       projection (jamais `select=data`), ni jeton ni autre champ ; absente ⇒ `direct:null` ; base en panne ⇒ 503 « pas su »
//       (jamais 200 avec une liste vide) ; sans session ⇒ 401 ;
//    S3 l'app (`lireVenduDirect`, `appliquerVenduDirect`) : lue ⇒ jointe ; pas su (réseau, 503, forme) ⇒ les deux listes
//       publiées INCOMPLÈTES (`complet:false`) avec la raison, rien d'ajouté ; l'écran des automatismes dit « — » ;
//    S4 câblé : Comptabilite demande `/api/ebay` et joint AVANT de publier.
//    M  mutations (503 rendu en 200 vide, pas su traité comme lu, filtre owner retiré) ⇒ rouge.
//  Données INVENTÉES (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { pathToFileURL } = require('url');
const args = process.argv.slice(2);
const R = path.resolve(args.find((a) => !a.startsWith('--')) || path.join(__dirname, '..'));
const PROPRIO = '11111111-1111-1111-1111-111111111111';
const AUTRE = '22222222-2222-2222-2222-222222222222';
process.env.VRM_OWNER_UID = PROPRIO;
process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://base.banc.test';

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 300) : '')); };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// ── S1 : les préfixes cachés au navigateur, LUS dans les migrations ─────────────
function prefixesCaches() {
  const dir = path.join(R, 'supabase', 'migrations'), out = new Set();
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.sql'))) {
    const s = fs.readFileSync(path.join(dir, f), 'utf8').replace(/--[^\n]*/g, '');
    for (const m of s.matchAll(/create\s+policy\s+\w+\s+on\s+public\.app_data\s+as\s+restrictive\s+for\s+(?:select|all)[\s\S]*?using\s*\(\s*not\s+starts_with\s*\(\s*id\s*,\s*'([^']+)'\s*\)/gi)) out.add(m[1]);
  }
  return [...out];
}
function lecturesCachees(prefixes, extra = null) {
  const fichiers = [];
  const parcourir = (d) => { if (!fs.existsSync(d)) return; for (const n of fs.readdirSync(d)) { const p = path.join(d, n); const st = fs.statSync(p); if (st.isDirectory()) { if (n !== 'node_modules') parcourir(p); } else if (/\.(jsx?|mjs)$/.test(n)) fichiers.push(p); } };
  parcourir(path.join(R, 'src')); parcourir(path.join(R, 'vinted-sync-extension'));
  const codes = fichiers.map((f) => [f, sansCommentaires(fs.readFileSync(f, 'utf8'))]);
  if (extra) codes.push([path.join(R, 'src', '(mutation).js'), sansCommentaires(extra)]);
  // les constantes (de tout le code client) dont la valeur est une ligne cachée
  const consts = new Set();
  for (const [, c] of codes) for (const m of c.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*['"`]([^'"`]+)['"`]/g)) if (prefixes.some((p) => m[2].startsWith(p))) consts.add(m[1]);
  const fautes = [];
  for (const [f, c] of codes) {
    for (const m of c.matchAll(/id=(?:eq|like|in)\.\(?([^&`'"\s)]*)/g)) {
      const v = m[1];
      const ident = (/^\$\{\s*([A-Za-z_$][\w$]*)\s*\}/.exec(v) || [])[1];
      if (prefixes.some((p) => v.startsWith(p)) || (ident && consts.has(ident))) fautes.push(path.relative(R, f) + ' : ' + m[0]);
    }
  }
  return fautes;
}

// ── S2 : la vraie route, contre une fausse base ───────────────────────────────
let BASE, REQS;
const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
global.fetch = async (url, opts = {}) => {
  const u = decodeURIComponent(String(url));
  if (u.includes('/auth/v1/user')) return (opts.headers && /banc-proprio/.test(String(opts.headers.Authorization || opts.headers.authorization || ''))) ? json({ id: PROPRIO, email: 'p@exemple.test' }) : json({ msg: 'non' }, 401);
  // (21 déc., offres finales) le CRM lit l'offre : vrm_acces rend un OBJET (la forme réelle) ; paiements pas exigés ⇒ plan libre.
  if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('vrm_acces_pour')) return json({ proprietaire: false, obligatoire: false });
  if (u.includes('/rest/v1/rpc/')) return json(true);
  if (u.includes('/rest/v1/app_data')) {
    if (/select=owner&limit=1/.test(u)) return json([{ owner: PROPRIO }]);
    REQS.push(u);
    const id = (/id=eq\.([^&]*)/.exec(u) || [])[1];
    if (id !== 'ebay_tokens_vendu_direct') return json([]);
    if (BASE.panne) return json({ message: 'panne' }, 500);
    const own = (/owner=eq\.([^&]*)/.exec(u) || [])[1];
    const lignes = BASE.lignes.filter((l) => !own || l.owner === own);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || '';
    return json(lignes.map((l) => { if (!sel || /(^|,)data(,|$)/.test(sel)) return { data: l.data }; const o = {}; for (const p of sel.split(',')) { const mm = /^(\w+):data->(\w+)$/.exec(p); if (mm) o[mm[1]] = l.data[mm[2]] === undefined ? null : l.data[mm[2]]; } return o; }));
  }
  return json({}, 404);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.end = () => r; r.setHeader = () => r; return r; };
const LIGNE = (owner, n) => ({ owner, data: { refresh_token: 'NE-DOIT-JAMAIS-SORTIR', masquer: [{ id: String(91020000 + n), uid: '111', num: String(n), o: '12-0000-' + n, at: 1 }], retirer: [] } });

async function route(fichier) {
  const mod = await import(pathToFileURL(fichier).href + '?t=' + Math.random());
  const appel = (body, session = true) => { const res = faireRes(); return mod.default({ method: 'POST', query: {}, headers: session ? { authorization: 'Bearer eyJh.banc-proprio.sig' } : {}, body }, res).then(() => res); };
  let k = 0; const d = (c) => { if (!c) k++; return c; };
  const out = [];
  BASE = { lignes: [LIGNE(AUTRE, 7), LIGNE(PROPRIO, 17)], panne: false }; REQS = [];
  let r = await appel({ action: 'vendudirect' });
  const lu = r.corps && r.corps.direct;
  out.push([d(r.code === 200 && r.corps.ok === true && lu && Array.isArray(lu.masquer) && lu.masquer.length === 1 && lu.masquer[0].num === '17'), 'S2 la ligne du vendeur de la SESSION est servie (pas celle d’un autre)', JSON.stringify(r.corps)]);
  const req = REQS.find((q) => q.includes('ebay_tokens_vendu_direct')) || '';
  out.push([d(req.includes('owner=eq.' + PROPRIO) && /select=masquer:data->masquer,retirer:data->retirer/.test(req) && !/select=data(?:[,&]|$)/.test(req)), 'S2 lue filtrée sur le vendeur, PROJETÉE (jamais select=data)', req]);
  out.push([d(!JSON.stringify(r.corps || {}).includes('NE-DOIT-JAMAIS-SORTIR') && Object.keys(lu || {}).sort().join(',') === 'masquer,retirer'), 'S2 aucun jeton, aucun autre champ ne sort', JSON.stringify(r.corps)]);
  BASE = { lignes: [LIGNE(AUTRE, 7)], panne: false }; REQS = [];
  r = await appel({ action: 'vendudirect' });
  out.push([d(r.code === 200 && r.corps.ok === true && r.corps.direct === null), 'S2 aucune ligne pour lui ⇒ direct:null (lu, rien de vendu en direct)', JSON.stringify(r.corps)]);
  BASE = { lignes: [LIGNE(PROPRIO, 17)], panne: true }; REQS = [];
  r = await appel({ action: 'vendudirect' });
  out.push([d(r.code === 503 && r.corps && r.corps.ok === false && r.corps.reason === 'pas-su'), 'S2 base en panne ⇒ 503 « pas su », jamais 200 avec une liste vide', r.code + ' ' + JSON.stringify(r.corps)]);
  r = await appel({ action: 'vendudirect' }, false);
  out.push([d(r.code === 401), 'S2 sans session ⇒ 401', String(r.code)]);
  return { k, out };
}

// ── S3 : la lecture et la jonction côté app ───────────────────────────────────
async function app(fichier) {
  let k = 0; const out = []; const d = (c, m, x) => { if (!c) k++; out.push([c, m, x]); };
  let D;
  try { D = await import(pathToFileURL(fichier).href + '?' + Math.random()); } catch (e) { d(false, 'S3 src/ebay/venduDirect.js se charge', e.message); return { k, out }; }
  if (typeof D.lireVenduDirect !== 'function' || typeof D.appliquerVenduDirect !== 'function') { d(false, 'S3 lireVenduDirect / appliquerVenduDirect existent'); return { k, out }; }
  const T = 1_800_000_000_000, H = 3600e3;
  const masq = { v: 1, at: T, items: [{ id: '91020009', uid: '111', num: '40', site: 'Leboncoin' }], complet: true };
  const rp = { v: 1, at: T, items: [], complet: true };
  const rep = (st, corps) => async () => new Response(JSON.stringify(corps), { status: st });
  const direct = { masquer: [{ id: '91020001', uid: '111', num: '17', o: '12-0000-1', at: T - H }], retirer: [] };
  let corpsVu = null;
  const lu = await D.lireVenduDirect(async (c) => { corpsVu = c; return new Response(JSON.stringify({ ok: true, direct }), { status: 200 }); });
  d(corpsVu && corpsVu.action === 'vendudirect' && lu.etat === 'lu', 'S3 la lecture passe par l’action serveur `vendudirect`', JSON.stringify(lu));
  const f = D.appliquerVenduDirect(masq, rp, lu, new Set(), T);
  d(f.masq.items.some((x) => x.id === '91020001' && x.site === 'eBay') && f.masq.complet === true, 'S3 lue ⇒ la vente eBay jointe, liste complète', JSON.stringify(f.masq));
  for (const [nom, appel] of [['503', rep(503, { ok: false, reason: 'pas-su' })], ['réseau', async () => { throw new Error('hors ligne'); }], ['forme', rep(200, { ok: true, direct: { masquer: 'x' } })], ['vieux serveur', rep(200, { ok: true })]]) {
    const l = await D.lireVenduDirect(appel);
    const g = D.appliquerVenduDirect(masq, rp, l, new Set(), T);
    d(l.etat === 'pas-su' && g.masq.complet === false && g.rp.complet === false && typeof g.masq.pasSu === 'string' && g.masq.pasSu.length > 0 && g.masq.items.length === 1 && g.ajoutes === 0,
      'S3 pas su (' + nom + ') ⇒ listes INCOMPLÈTES avec la raison, rien ajouté ni retiré', JSON.stringify({ l, m: g.masq }));
  }
  return { k, out };
}

async function regleEcran(fichier) {
  let k = 0; const out = [];
  try {
    const A = await import(pathToFileURL(fichier).href + '?' + Math.random());
    const store = { vinted_annonce_numeros: {}, vinted_masquer_ailleurs: { v: 1, items: [], complet: false, pasSu: 'vente eBay en direct pas relue' } };
    const ef = A.effetAutomatisme({ cle: 'masquer' }, { load: (c, def) => (c in store ? store[c] : def) });
    const c = !!(ef && ef.pasSu === true);
    if (!c) k++;
    out.push([c, 'S3 l’écran des automatismes reçoit « pas su » (il dit « — » avec la raison)', JSON.stringify(ef)]);
  } catch (e) { k++; out.push([false, 'S3 src/automatisations/regle.js se charge', e.message]); }
  return { k, out };
}

(async () => {
  const prefixes = prefixesCaches();
  dit(prefixes.includes('ebay_tokens'), 'S1 la politique 058 est lue dans les migrations (préfixes cachés : ' + prefixes.join(', ') + ')');
  const fautes = lecturesCachees(prefixes);
  dit(fautes.length === 0, 'S1 aucune lecture du navigateur ne vise une ligne que la RLS lui cache', fautes.join(' | '));

  const API = path.join(R, 'api', 'ebay.js');
  const r2 = await route(API);
  for (const [c, m, x] of r2.out) dit(c, m, x);
  const r3 = await app(path.join(R, 'src', 'ebay', 'venduDirect.js'));
  for (const [c, m, x] of r3.out) dit(c, m, x);
  const r4 = await regleEcran(path.join(R, 'src', 'automatisations', 'regle.js'));
  for (const [c, m, x] of r4.out) dit(c, m, x);
  const G = lire('src/automatisations/FeuilleGuide.jsx');
  dit(/if \(ef\.pasSu\) return tr\('ac\.f\.effet\.pasSu'\)/.test(G) && /"ac\.f\.effet\.pasSu": "— /.test(lire('src/i18n/langues/fr/automatismesClairs.js')), 'S3 la feuille dit « — » et la raison (texte traduit)');

  const C = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  const bloc = (/listeRetirerPartout\(data(?:, Date\.now\(\), \{ vintedComptes \})?\); \}[\s\S]{0,3000}?publierSiNeuf\(MASQUER_CLE, l\)/.exec(C) || [''])[0];
  dit(/lireVenduDirect\(\(corps\) => fetch\('\/api\/ebay'[^;]*vrmEcritLignes: \['ebay_tokens_vendu_direct'\]/.test(bloc), 'S4 la demande déclare la seule ligne en jeu (`vrmEcritLignes`) : les lectures partagées ne sont pas vidées');
  dit(/lireVenduDirect\(\(corps\) => fetch\('\/api\/ebay'/.test(bloc) && /appliquerVenduDirect\(l, rp, lecture, dataRp\.commandesEbay\)/.test(bloc) && bloc.indexOf('appliquerVenduDirect') < bloc.indexOf('publierSiNeuf'), 'S4 Comptabilite demande au serveur et joint AVANT de publier');

  if (!args.includes('--sans-mutation')) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vds-mut-'));
    const srcApi = fs.readFileSync(API, 'utf8');
    const mutApi = [
      ['503 rendu en 200 vide', srcApi.replace("if (!Array.isArray(rows)) { res.status(503)", "if (false) { res.status(503)").replace('const r0 = rows[0];', 'const r0 = (rows || [])[0];')],
      ['projection en select=data', srcApi.replace('select=masquer:data->masquer,retirer:data->retirer`);', 'select=data`);')],
    ];
    for (const [nom, code] of mutApi) {
      if (code === srcApi) { dit(false, 'M mutation « ' + nom + ' » appliquée (texte introuvable)'); continue; }
      const f = path.join(path.dirname(API), '._mut-vds-' + process.pid + '.js');
      fs.writeFileSync(f, code);
      let k; try { k = (await route(f)).k; } finally { fs.unlinkSync(f); }
      dit(k > 0, 'M route « ' + nom + ' » ⇒ rouge', 'contrôles en échec : ' + k);
    }
    const SRC = path.join(R, 'src', 'ebay', 'venduDirect.js');
    const srcApp = fs.readFileSync(SRC, 'utf8');
    const mutApp = [
      ['pas su traité comme lu', srcApp.replace("if (lecture && lecture.etat === 'lu') return", "if (true) return")],
      ['503 lu comme vide', srcApp.replace("if (!r || !r.ok) return { etat: 'pas-su', raison: 'serveur ' + (r && r.status ? r.status : '?') };", "if (!r || !r.ok) return { etat: 'lu', direct: null };")],
    ];
    for (const [nom, code] of mutApp) {
      if (code === srcApp) { dit(false, 'M mutation « ' + nom + ' » appliquée (texte introuvable)'); continue; }
      const f = path.join(dir, nom.replace(/\W+/g, '-') + '.mjs');
      fs.writeFileSync(f, code);
      dit((await app(f)).k > 0, 'M app « ' + nom + ' » ⇒ rouge');
    }
    // l'ancienne lecture directe remise (code client de plus, rien n'est écrit dans le dépôt) ⇒ S1 rouge
    const n = lecturesCachees(prefixes, "const LIGNE_X_MUT = 'ebay_tokens_vendu_direct'; lireTout(`owner=eq.x&id=eq.${LIGNE_X_MUT}&select=masquer:data->masquer`);").length;
    dit(n > 0, 'M une lecture directe de la ligne cachée remise ⇒ S1 rouge');
  }
  console.log(`\n${ok} OK · ${ko} KO`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
