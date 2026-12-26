#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE CANAL TEST (22 déc. 2026)        node scripts/audit-canal-test.cjs [--mutations]
// ════════════════════════════════════════════════════════════════════════════
// Julien : « il faudrait deux versions : une version test et une version pour tout le monde. Sinon les choses que je
// teste et qui ne marchent pas, tous les utilisateurs les ont. » Mode d'emploi : docs/passation/2026-12-22-canal-test.md.
//
// Ce qui est EXÉCUTÉ (jamais lu comme du texte, sauf G) :
//  A. la porte `enTest(id, compte)` (src/canal/enTest.js) : un non-testeur ne voit jamais une nouveauté en test ;
//     « pas su » ⇒ public (éteinte) ; 'tous' ⇒ tout le monde ; 'retire' ⇒ personne ; id inconnu ⇒ éteinte.
//  B. la route serveur (api/_lib/canal-test.js) sur une fausse base servie dans la VRAIE forme (projection, CAS sur rev) :
//     statut de testeur, propriétaire toujours testeur, 403 + rien écrit pour un autre compte, lecture KO ⇒ rien écrit,
//     « Valider » ⇒ un non-testeur la voit à la lecture suivante (aucun déploiement), conflit ⇒ 409, e-mail ⇒ compte.
//  C. la liste des testeurs n'est jamais écrite par le navigateur : aucun fichier de src/ ne nomme la ligne ni n'écrit
//     app_data pour elle ; la ligne appartient au propriétaire NEUTRE (aucune session ne peut l'écrire, RLS) ;
//     l'app ne fait que GET sur la route, et le POST de l'écran du propriétaire va à la route (clé de service côté serveur).
//  D. le zip test n'est proposé qu'aux testeurs : CanalTesteur rendu (esbuild + react-dom/server) pour un testeur, un
//     non-testeur, « pas su » ; seuls CanalTesteur et l'écran du propriétaire nomment le zip test dans src/.
//  E. l'extension (VRAI background.js dans un vm) : `CANAL_EXT` lu dans le numéro ; `enTestExt` — public : 'tous' seul ;
//     test : 'test' et 'tous' ; sans configuration ⇒ éteinte ; `formeConfig` accepte `canal`, refuse une forme fausse.
//     La route de configuration : sans `&canal=1`, la configuration d'AVANT, octet pour octet (extensions anciennes) ;
//     avec, `canal` et une version qui monte à chaque « Valider ».
//  F. les versions : zip test = zip public + les 4 changements de numéro/nom (rien d'autre), version X.Y.(900+Z),
//     un seul dossier VRM-extension/, public < 900, extension-version.json `test` = la version du zip test.
//  G. `extSait` ne promet une capacité en test qu'à travers `promesseExtEnTest` ; CLAUDE.md §6 porte la règle.
//  --mutations : chaque garde est réaffaiblie dans une copie ; l'audit DOIT devenir rouge pour chacune.
// Aucune donnée réelle (dépôt public) : tout est inventé. Lecture seule sur le dépôt.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), zlib = require('zlib');
const { pathToFileURL } = require('url');
const RACINE_DEPOT = path.join(__dirname, '..');

const lireZip = (buf) => {
  const out = {}; let i = 0;
  while ((i = buf.indexOf('PK\x03\x04', i, 'latin1')) >= 0) {
    const meth = buf.readUInt16LE(i + 8), csize = buf.readUInt32LE(i + 18), nlen = buf.readUInt16LE(i + 26), elen = buf.readUInt16LE(i + 28);
    const nom = buf.slice(i + 30, i + 30 + nlen).toString('utf8'); const deb = i + 30 + nlen + elen; const brut = buf.slice(deb, deb + csize);
    let contenu = null; try { contenu = meth === 0 ? brut : zlib.inflateRawSync(brut); } catch (_) {}
    out[nom] = contenu; i = deb + csize;
  }
  return out;
};

const PROPRIO = '11111111-1111-4111-8111-111111111111';
const TESTEUR = '22222222-2222-4222-8222-222222222222';
const AUTRE = '33333333-3333-4333-8333-333333333333';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const REG = [{ id: 'essai-a', date: '2026-12-22', description: 'a', extension: false }, { id: 'essai-ext', date: '2026-12-22', description: 'b', extension: true }];

// Une fausse base PostgREST qui sert la VRAIE forme de la ligne `vrm_canal_test` (select=data, filtre de rev au PATCH).
function fausseBase({ ligne = null, lectureKO = false, ecritureKO = false } = {}) {
  const b = { ligne: ligne ? JSON.parse(JSON.stringify(ligne)) : null, ecritures: 0, lectures: 0, urls: [] };
  b.fetcher = async (u, o = {}) => {
    const url = String(u); b.urls.push((o.method || 'GET') + ' ' + url);
    const rep = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
    if (/\/auth\/v1\/admin\/users/.test(url)) return rep(200, { users: [{ id: PROPRIO, email: 'proprio@exemple.test' }, { id: TESTEUR, email: 'testeur@exemple.test' }, { id: AUTRE, email: 'autre@exemple.test' }] });
    if (!/\/rest\/v1\/app_data/.test(url)) return rep(404, null);
    if (!url.includes(`owner=eq.${NEUTRE}`) && !(o.body && String(o.body).includes(NEUTRE))) return rep(400, { message: 'propriétaire inattendu' });
    if (!o.method || o.method === 'GET') {
      b.lectures++;
      if (lectureKO) return rep(500, null);
      if (!/select=data(&|$)/.test(url)) return rep(400, { message: 'projection inattendue' });
      return rep(200, b.ligne ? [{ data: b.ligne }] : []);
    }
    if (ecritureKO) return rep(500, null);
    const corps = JSON.parse(o.body);
    if (o.method === 'POST') { if (b.ligne) return rep(201, []); b.ecritures++; b.ligne = corps[0].data; return rep(201, [corps[0]]); }
    if (o.method === 'PATCH') {
      const m = /data->>rev=(eq\.(\d+)|is\.null)/.exec(url);
      const revAvant = b.ligne ? b.ligne.rev : undefined;
      const conforme = m && (m[2] !== undefined ? Number(m[2]) === revAvant : revAvant == null);
      if (!conforme) return rep(200, []);
      b.ecritures++; b.ligne = corps.data; return rep(200, [{ data: corps.data }]);
    }
    return rep(405, null);
  };
  return b;
}

async function lancer(R, { bavard = true } = {}) {
  let ok = 0, ko = 0;
  const dit = (bon, quoi, detail) => { if (bon) { ok++; if (bavard) console.log(`  ✅ ${quoi}`); } else { ko++; if (bavard) console.log(`  ❌ ${quoi}${detail !== undefined ? ' — ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 300) : ''}`); } };
  const imp = async (rel) => { try { return await import(pathToFileURL(path.join(R, rel)).href + '?t=' + Date.now() + Math.random()); } catch (e) { return { __erreur: String(e && e.message).slice(0, 200) }; } };

  // ── A. LA PORTE ────────────────────────────────────────────────────────────
  if (bavard) console.log('\nA. La porte enTest(id, compte)');
  const P = await imp('src/canal/enTest.js');
  const enTest = typeof P.enTest === 'function' ? P.enTest : null;
  dit(!!enTest, 'A0 src/canal/enTest.js exporte enTest et un registre EN_TEST', P.__erreur);
  const e = (id, c) => (enTest ? enTest(id, c, REG) : null);
  dit(e('essai-a', { testeur: false, etats: { 'essai-a': 'test' } }) === false, 'A1 un NON-testeur ne voit jamais une nouveauté en test');
  dit(e('essai-a', { testeur: false, etats: {} }) === false, 'A1b non-testeur, nouveauté sans état (défaut « en test ») ⇒ éteinte');
  dit(e('essai-a', { testeur: true, etats: { 'essai-a': 'test' } }) === true, 'A2 un testeur la voit');
  dit([undefined, null, {}, { etats: {} }, { testeur: 'oui', etats: {} }, { testeur: true }, { testeur: true, etats: null }].every((c) => e('essai-a', c) === false), 'A3 « pas su » (en cours, ratée, forme inconnue) ⇒ public : éteinte, même pour un testeur');
  dit(e('essai-a', { testeur: false, etats: { 'essai-a': 'tous' } }) === true, 'A4 « Valider pour tous » ⇒ un non-testeur la voit');
  dit(e('essai-a', { testeur: true, etats: { 'essai-a': 'retire' } }) === false, 'A5 « Retirer » ⇒ coupée pour tous, testeurs compris');
  dit(e('inconnue', { testeur: true, etats: { inconnue: 'tous' } }) === false, 'A6 un identifiant absent du registre ⇒ éteint');
  dit(e('essai-a', { testeur: true, etats: { 'essai-a': 'bizarre' } }) === false, 'A7 un état inconnu ⇒ éteint');
  const reg = Array.isArray(P.EN_TEST) ? P.EN_TEST : [];
  dit(reg.length > 0 && reg.every((n) => /^[a-z][a-z0-9-]{2,39}$/.test(n.id) && /^\d{4}-\d{2}-\d{2}$/.test(n.date) && typeof n.description === 'string' && n.description.length > 10 && typeof n.extension === 'boolean') && new Set(reg.map((n) => n.id)).size === reg.length,
    'A8 chaque entrée du registre : id, date, description, extension (ids uniques)');
  if (typeof P.promesseExtEnTest === 'function') {
    const pe = P.promesseExtEnTest;
    dit(pe('essai-ext', { testeur: true, etats: {} }, '5.748.900', REG) === true && pe('essai-ext', { testeur: true, etats: {} }, '5.748.0', REG) === false
      && pe('essai-ext', { testeur: false, etats: {} }, '5.748.900', REG) === false && pe('essai-ext', { testeur: false, etats: { 'essai-ext': 'tous' } }, '5.748.0', REG) === true
      && pe('essai-ext', null, '5.748.900', REG) === false && pe('essai-a', { testeur: true, etats: {} }, '5.748.900', REG) === false,
      'A9 capacité d’extension en test : promise au testeur AVEC le paquet test, à tous une fois validée, jamais sur « pas su »');
  } else dit(false, 'A9 promesseExtEnTest existe');

  // ── B. LA ROUTE SERVEUR ───────────────────────────────────────────────────
  if (bavard) console.log('\nB. La route mode=canal (api/_lib/canal-test.js)');
  const S = await imp('api/_lib/canal-test.js');
  const route = typeof S.routeCanal === 'function' ? S.routeCanal : null;
  dit(!!route, 'B0 api/_lib/canal-test.js exporte routeCanal', S.__erreur);
  const env = { SUPABASE_URL: 'https://banc.exemple.test', SUPABASE_SERVICE_KEY: 'cle-de-banc' };
  const lireUtilisateurs = async (_env, f) => { const r = await f(`${_env.SUPABASE_URL}/auth/v1/admin/users?page=1&per_page=1000`); const j = await r.json(); return j.users.map((u) => ({ id: u.id, email: u.email })); };
  const appel = async (base, { qui, methode = 'GET', quoi, corps, proprio = PROPRIO }) => {
    if (S.oublierCanal) S.oublierCanal();
    if (!route) return { code: 0, corps: {} };
    try { return await route({ methode, quoi, corps, qui: async () => qui, proprio: async () => proprio, env, fetcher: base.fetcher, lireUtilisateurs, registre: REG }); } catch (x) { return { code: -1, corps: { erreur: String(x && x.message) } }; }
  };
  const ligne0 = { v: 1, rev: 3, versionCanal: 2, testeurs: [TESTEUR], nouveautes: {}, journal: [] };
  {
    const b = fausseBase({ ligne: ligne0 });
    const rA = await appel(b, { qui: AUTRE }), rT = await appel(b, { qui: TESTEUR }), rP = await appel(b, { qui: PROPRIO });
    dit(rA.code === 200 && rA.corps.testeur === false && rT.corps.testeur === true && rP.corps.testeur === true, 'B1 statut lu côté serveur : un autre compte n’est pas testeur ; un testeur listé l’est ; le propriétaire l’est toujours', [rA.corps.testeur, rT.corps.testeur, rP.corps.testeur]);
    dit(rA.corps && !('testeurs' in rA.corps) && JSON.stringify(rA.corps).indexOf(TESTEUR) < 0, 'B1b la lecture d’une session ne donne jamais la liste des autres');
    dit(rA.corps.etats && rA.corps.etats['essai-a'] === 'test' && enTest && enTest('essai-a', rA.corps, REG) === false && enTest('essai-a', rT.corps, REG) === true, 'B1c bout à bout : la réponse du serveur ⇒ la porte (non-testeur éteint, testeur allumé)');
    const rAdm = await appel(b, { qui: AUTRE, quoi: 'admin' });
    dit(rAdm.code === 403, 'B1d la liste des testeurs (admin) : propriétaire seul (403)', rAdm.code);
    const rAdmP = await appel(b, { qui: PROPRIO, quoi: 'admin' });
    dit(rAdmP.code === 200 && Array.isArray(rAdmP.corps.testeurs) && rAdmP.corps.testeurs.some((t) => t.email === 'testeur@exemple.test') && rAdmP.corps.testeurs[0].proprietaire === true, 'B1e le propriétaire voit les testeurs (e-mails) et lui-même en tête');
  }
  {
    const b = fausseBase({ ligne: ligne0, lectureKO: true });
    const r = await appel(b, { qui: TESTEUR });
    dit(r.code === 503 && r.corps.ok === false, 'B2 base muette ⇒ 503 « pas su » (l’app reste publique)', r.code);
    const rp = await appel(b, { qui: PROPRIO, methode: 'POST', corps: { action: 'valider', id: 'essai-a' } });
    dit(rp.code === 503 && b.ecritures === 0 && !b.urls.some((u) => /^(PATCH|POST) /.test(u)), 'B3 lecture KO ⇒ AUCUNE écriture (lire-fusionner-réécrire)', b.urls);
  }
  {
    const b = fausseBase({ ligne: ligne0 });
    const r1 = await appel(b, { qui: TESTEUR, methode: 'POST', corps: { action: 'valider', id: 'essai-a' } });
    const r2 = await appel(b, { qui: AUTRE, methode: 'POST', corps: { action: 'ajouter-testeur', uid: AUTRE } });
    const r3 = await appel(b, { qui: AUTRE, methode: 'POST', corps: { action: 'valider', id: 'essai-a' }, proprio: null });
    dit(r1.code === 403 && r2.code === 403 && r3.code === 503 && b.ecritures === 0 && !b.urls.some((u) => /^(PATCH|POST) /.test(u)), 'B4 un autre compte (testeur compris) ⇒ 403 ; propriétaire pas su ⇒ 503 ; rien écrit', [r1.code, r2.code, r3.code]);
    const sans = await appel(b, { qui: null });
    dit(sans.code === 401, 'B4b sans session ⇒ 401', sans.code);
  }
  {
    const b = fausseBase({ ligne: ligne0 });
    const avant = await appel(b, { qui: AUTRE });
    const v = await appel(b, { qui: PROPRIO, methode: 'POST', corps: { action: 'valider', id: 'essai-a' } });
    const apres = await appel(b, { qui: AUTRE });
    dit(enTest && enTest('essai-a', avant.corps, REG) === false && v.code === 200 && b.ecritures === 1 && enTest('essai-a', apres.corps, REG) === true,
      'B5 « Valider pour tous » (propriétaire) ⇒ écrit UNE fois, et un non-testeur la voit à la lecture suivante — sans déploiement', [v.code, b.ecritures, apres.corps]);
    dit(b.ligne.versionCanal === 3 && b.ligne.rev === 4, 'B5b la version du canal monte (l’extension relit) et rev aussi (CAS)', [b.ligne.versionCanal, b.ligne.rev]);
    const rt = await appel(b, { qui: PROPRIO, methode: 'POST', corps: { action: 'retirer', id: 'essai-a' } });
    const apres2 = await appel(b, { qui: TESTEUR });
    dit(rt.code === 200 && enTest('essai-a', apres2.corps, REG) === false, '« Retirer » ⇒ coupée pour tous, testeur compris');
    const inc = await appel(b, { qui: PROPRIO, methode: 'POST', corps: { action: 'valider', id: 'pas-au-registre' } });
    dit(inc.code === 400, 'B5c une nouveauté absente du registre ne s’écrit pas', inc.code);
  }
  {
    const b = fausseBase({ ligne: ligne0 });
    const r = await appel(b, { qui: PROPRIO, methode: 'POST', corps: { action: 'ajouter-testeur', email: 'Autre@Exemple.test' } });
    const lu = await appel(b, { qui: AUTRE });
    const inc = await appel(b, { qui: PROPRIO, methode: 'POST', corps: { action: 'ajouter-testeur', email: 'personne@exemple.test' } });
    const rp = await appel(b, { qui: PROPRIO, methode: 'POST', corps: { action: 'retirer-testeur', uid: PROPRIO } });
    dit(r.code === 200 && lu.corps.testeur === true && inc.code === 404 && rp.code === 400, 'B6 ajouter un testeur par e-mail (compte trouvé côté serveur) ; e-mail inconnu ⇒ 404 ; le propriétaire ne se retire pas', [r.code, lu.corps.testeur, inc.code, rp.code]);
    dit(!JSON.stringify(b.ligne.journal).includes(AUTRE), 'B6b aucun identifiant de vendeur au journal');
  }
  {
    const b = fausseBase({ ligne: ligne0 });
    const f0 = b.fetcher;
    b.fetcher = async (u, o) => { if (o && o.method === 'PATCH') b.ligne.rev = 99; return f0(u, o); };   // quelqu'un a écrit entre-temps
    const r = await appel(b, { qui: PROPRIO, methode: 'POST', corps: { action: 'valider', id: 'essai-a' } });
    dit(r.code === 409 && b.ecritures === 0, 'B7 deux onglets : la seconde écriture ne remplace pas la première (409)', r.code);
  }

  // ── C. JAMAIS ÉCRITE PAR LE NAVIGATEUR ───────────────────────────────────────
  if (bavard) console.log('\nC. La liste des testeurs n’est jamais écrite par le navigateur');
  const fichiersSrc = [];
  const parcourir = (d) => { let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch (_) {} for (const x of es) { const p = path.join(d, x.name); if (x.isDirectory()) parcourir(p); else if (/\.(jsx?|mjs)$/.test(x.name)) fichiersSrc.push(p); } };
  parcourir(path.join(R, 'src'));
  const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
  const nommeLigne = fichiersSrc.filter((f) => sansCommentaires(fs.readFileSync(f, 'utf8')).includes('vrm_canal_test'));
  dit(nommeLigne.length === 0, 'C1 aucun fichier de src/ ne nomme la ligne vrm_canal_test (le navigateur ne la lit ni ne l’écrit)', nommeLigne.map((f) => path.relative(R, f)));
  const libS = fs.existsSync(path.join(R, 'api/_lib/canal-test.js')) ? fs.readFileSync(path.join(R, 'api/_lib/canal-test.js'), 'utf8') : '';
  dit(/export const NEUTRE = '00000000-0000-0000-0000-000000000000'/.test(libS) && /owner: NEUTRE, id: ID_CANAL/.test(libS) && /owner=eq\.\$\{NEUTRE\}&id=eq\.\$\{ID_CANAL\}/.test(libS) && /sbCle\(service\)/.test(libS),
    'C2 la ligne appartient au propriétaire NEUTRE et s’écrit avec la clé de service (aucune session ne peut l’écrire : RLS)');
  const etatSrc = fs.existsSync(path.join(R, 'src/canal/etat.js')) ? sansCommentaires(fs.readFileSync(path.join(R, 'src/canal/etat.js'), 'utf8')) : '';
  dit(etatSrc.includes("URL_CANAL = '/api/compte?mode=canal'") && !/method\s*:/.test(etatSrc) && !/localStorage|sessionStorage|indexedDB/.test(etatSrc), 'C3 l’app ne fait que LIRE (GET) et ne garde rien dans le navigateur');
  const adm = fs.existsSync(path.join(R, 'src/canal/EnTestAdmin.jsx')) ? sansCommentaires(fs.readFileSync(path.join(R, 'src/canal/EnTestAdmin.jsx'), 'utf8')) : '';
  dit(/fetcher\(URL_CANAL, \{ method: 'POST'/.test(adm) && !/rest\/v1|app_data|supabase/i.test(adm), 'C4 l’écran du propriétaire écrit par la ROUTE (le serveur vérifie et écrit), jamais dans la base');
  const compteJs = fs.existsSync(path.join(R, 'api/compte.js')) ? fs.readFileSync(path.join(R, 'api/compte.js'), 'utf8') : '';
  dit(/if \(mode === 'canal'\)/.test(compteJs) && /routeCanal\(/.test(compteJs), 'C5 la route vit dans api/compte.js (aucune fonction api/ de plus)');
  const nApi = fs.existsSync(path.join(R, 'api')) ? fs.readdirSync(path.join(R, 'api')).filter((f) => f.endsWith('.js')).length : 99;
  dit(nApi <= 12, 'C6 12 fonctions api/ au plus (plan Hobby)', nApi);

  // ── D. LE ZIP TEST N'EST PROPOSÉ QU'AUX TESTEURS ─────────────────────────────
  if (bavard) console.log('\nD. Le zip test n’est proposé qu’aux testeurs');
  const nommeZip = fichiersSrc.filter((f) => /VRM-extension-test\.zip/.test(sansCommentaires(fs.readFileSync(f, 'utf8')))).map((f) => path.relative(R, f)).sort();
  dit(nommeZip.join(',') === 'src/canal/CanalTesteur.jsx,src/canal/EnTestAdmin.jsx', 'D1 seuls CanalTesteur (testeurs) et l’écran « En test » (propriétaire) nomment le zip test', nommeZip);
  const reglages = fs.existsSync(path.join(R, 'src/ecrans/Reglages.jsx')) ? fs.readFileSync(path.join(R, 'src/ecrans/Reglages.jsx'), 'utf8') : '';
  dit(/proprioInst && \{ id:'canal-en-test'/.test(reglages) && /estTesteur && \{ id:'canal-testeur'/.test(reglages) && /const estTesteur = useTesteur\(/.test(reglages), 'D2 Réglages : « En test » au propriétaire, « Canal test » aux testeurs (lu côté serveur)');
  let rendu = null;
  try {
    const esbuild = require(path.join(RACINE_DEPOT, 'node_modules', 'esbuild'));
    const sortie = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-canal-')), 'canal.cjs');
    const entree = path.join(path.dirname(sortie), 'entree.jsx');
    fs.writeFileSync(entree, `import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server';
      import { CanalTesteur, EssaiCanal } from ${JSON.stringify(path.join(R, 'src/canal/CanalTesteur.jsx'))};
      import { lireCanal, _oublierCanal } from ${JSON.stringify(path.join(R, 'src/canal/etat.js'))};
      export async function rendre(reponse) {
        _oublierCanal();
        const entetes = () => ({ Authorization: 'Bearer banc' });
        if (reponse !== 'enCours') await lireCanal({ entetes, fetcher: async () => (reponse === 'panne' ? { ok: false, status: 503, json: async () => ({ ok: false }) } : { ok: true, status: 200, json: async () => reponse }) });
        else lireCanal({ entetes, fetcher: () => new Promise(() => {}) });
        return renderToStaticMarkup(React.createElement('div', null, React.createElement(CanalTesteur, { entetes, versionPublique: '5.748.0', versionInstallee: '5.748.900' }), React.createElement(EssaiCanal, { entetes })));
      }`);
    esbuild.buildSync({ entryPoints: [entree], bundle: true, platform: 'node', format: 'cjs', outfile: sortie, jsx: 'automatic', logLevel: 'silent', nodePaths: [path.join(RACINE_DEPOT, 'node_modules')], define: { 'process.env.NODE_ENV': '"production"' } });
    rendu = require(sortie).rendre;
  } catch (x) { dit(false, 'D3 CanalTesteur se compile pour le banc', String(x && x.message).slice(0, 300)); }
  if (rendu) {
    const t = await rendu({ ok: true, testeur: true, etats: { 'essai-canal': 'test' } });
    const n = await rendu({ ok: true, testeur: false, etats: { 'essai-canal': 'test' } });
    const p = await rendu('panne');
    const c = await rendu('enCours');
    const f = await rendu({ ok: true, testeur: 'oui', etats: {} });
    dit(/VRM-extension-test\.zip\?v=5\.748\.900/.test(t) && /data-canal-zip-test/.test(t), 'D3 un testeur reçoit le zip test (5.748.900)');
    dit(![n, p, c, f].some((h) => /VRM-extension-test|data-canal-testeur-panneau/.test(h)), 'D4 non-testeur, panne, lecture en cours, forme fausse ⇒ ni panneau ni zip test');
    dit(/data-essai-canal/.test(t) && ![n, p, c, f].some((h) => /data-essai-canal/.test(h)), 'D5 la nouveauté d’essai : testeur oui ; non-testeur et « pas su » non');
    const v = await rendu({ ok: true, testeur: false, etats: { 'essai-canal': 'tous' } });
    dit(/data-essai-canal/.test(v) && !/VRM-extension-test/.test(v), 'D6 validée pour tous ⇒ le non-testeur voit la nouveauté (toujours pas le zip test)');
  }

  // ── E. L'EXTENSION ──────────────────────────────────────────────────────────
  if (bavard) console.log('\nE. L’extension (vrai background.js) et la configuration distante');
  const BG = path.join(R, 'vinted-sync-extension', 'background.js');
  let fond = null;
  try {
    const { faireFond } = require(path.join(RACINE_DEPOT, 'scripts', '_fond-vm.cjs'));
    fond = (version) => {
      let s = fs.readFileSync(BG, 'utf8');
      if (version) s = s.replace(/const CODE_VERSION = '[^']+'/, `const CODE_VERSION = '${version}'`);
      const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-canal-bg-')), 'background.js'); fs.writeFileSync(f, s);
      const F = faireFond({ src: f, store: {} });
      return (expr) => { try { return vm.runInContext(expr, F.ctx); } catch (x) { return { __erreur: String(x && x.message) }; } };
    };
  } catch (x) { dit(false, 'E0 le fond se charge', String(x && x.message).slice(0, 200)); }
  // ⏸ (24 déc., train app 7) La partie EXTENSION du canal test (CANAL_EXT, enTestExt, `&canal=1`, le zip test) n'a pas de version
  // montée : elle part avec le prochain train d'extension (une extension non versionnée n'entre jamais dans un train d'app, §6).
  // Tant que le background.js servi ne la porte pas, E1–E7 et F sont SAUTÉS ET DITS ; dès qu'il la porte, ils jugent comme avant.
  const extCanal = fs.existsSync(BG) && /const CANAL_EXT\b/.test(fs.readFileSync(BG, 'utf8'));
  if (!extCanal) console.log('⏸  E1–E7 et F reportés : la partie extension du canal test part au train d’extension (background.js sans CANAL_EXT)');
  if (fond && extCanal) {
    const pub = fond(null);
    const cv = pub('CODE_VERSION');
    const test = fond(String(cv).replace(/\.(\d+)$/, (m, z) => '.' + (900 + Number(z))));
    dit(pub('CANAL_EXT') === 'public' && test('CANAL_EXT') === 'test', 'E1 le canal se lit dans le numéro du code (public X.Y.Z, test X.Y.(900+Z))', [pub('CANAL_EXT'), test('CANAL_EXT')]);
    const cfg = (canal) => `({ canal: ${JSON.stringify(canal)} })`;
    const t1 = (g, c) => g(`enTestExt('nv-x', ${c})`);
    dit(t1(pub, cfg({ 'nv-x': 'test' })) === false && t1(pub, cfg({ 'nv-x': 'tous' })) === true && t1(pub, cfg({ 'nv-x': 'retire' })) === false, 'E2 paquet PUBLIC : allumée seulement une fois validée pour tous');
    dit(t1(test, cfg({ 'nv-x': 'test' })) === true && t1(test, cfg({ 'nv-x': 'tous' })) === true && t1(test, cfg({ 'nv-x': 'retire' })) === false, 'E3 paquet TEST : allumée en test, éteinte si retirée');
    dit(t1(test, 'null') === false && t1(test, cfg({})) === false && pub("enTestExt('nv-x')") === false, 'E4 sans configuration ou id inconnu (« pas su ») ⇒ éteinte, même dans le paquet test');
    const forme = (o) => pub(`(() => { const r = formeConfig(${JSON.stringify(o)}); return r.config ? 'ok:' + JSON.stringify(r.config.canal) : r.raison; })()`);
    const base = { format: 1, nom: 'vrm-config-extension', version: 1002, emise: '2026-12-22', expire: '2027-01-30' };
    dit(forme({ ...base, canal: { 'nv-x': 'tous' } }) === 'ok:{"nv-x":"tous"}' && forme(base) === 'ok:{}', 'E5 formeConfig accepte `canal` (et son absence)');
    dit(['canal'].every((r) => forme({ ...base, canal: { 'nv-x': 'allume' } }) === r && forme({ ...base, canal: { 'NV X': 'tous' } }) === r && forme({ ...base, canal: ['tous'] }) === r && forme({ ...base, canal: { constructor: 'tous' } }) === r), 'E6 une forme fausse de `canal` ⇒ configuration refusée entière');
    dit(/const CONFIG_URL = 'https:\/\/vrm\.center\/api\/compte\?mode=config-extension&canal=1'/.test(fs.readFileSync(BG, 'utf8')), 'E7 l’extension demande la configuration AVEC le canal');
  }
  const C = await imp('api/_lib/config-extension.js');
  if (typeof C.routeConfigExtension === 'function' && typeof C.configAvecCanal === 'function') {
    const crypto = require('crypto');
    const k = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ type: 'pkcs8', format: 'pem' });
    const ancien = process.env.VRM_CONFIG_CLE_PRIVEE; process.env.VRM_CONFIG_CLE_PRIVEE = k;
    const servir = (query) => new Promise((ok) => { const res = {}; const rep = (_r, code, corps) => ok({ code, corps }); const r = C.routeConfigExtension({ method: 'GET', query }, res, rep, { lireCanal: async () => ({ versionCanal: 5 }), etatsExtension: () => ({ 'nv-x': 'tous' }) }); if (r && r.then) r.then(() => {}); });
    const sans = await servir({ mode: 'config-extension' });
    const avec = await servir({ mode: 'config-extension', canal: '1' });
    const panne = await new Promise((ok) => { C.routeConfigExtension({ method: 'GET', query: { canal: '1' } }, {}, (_r, code, corps) => ok({ code, corps }), { lireCanal: async () => undefined, etatsExtension: () => ({}) }); });
    if (ancien === undefined) delete process.env.VRM_CONFIG_CLE_PRIVEE; else process.env.VRM_CONFIG_CLE_PRIVEE = ancien;
    let cs = null, ca = null; try { cs = JSON.parse(sans.corps.charge); ca = JSON.parse(avec.corps.charge); } catch (_) {}
    dit(sans.code === 200 && cs && JSON.stringify(cs) === JSON.stringify(C.CONFIG_EXTENSION) && !('canal' in cs), 'E8 sans `&canal=1` : la configuration d’AVANT, octet pour octet (une extension ancienne refuserait `canal`)');
    dit(avec.code === 200 && ca && ca.canal && ca.canal['nv-x'] === 'tous' && ca.version === C.CONFIG_EXTENSION.version * 1000 + 5 && ca.version > cs.version, 'E9 avec `&canal=1` : `canal` et une version qui monte avec chaque « Valider »', ca && ca.version);
    dit(panne.code === 503, 'E10 canal pas lu ⇒ 503 (l’extension garde ce qu’elle a)', panne.code);
  } else dit(false, 'E8 api/_lib/config-extension.js sert la variante `&canal=1`', C.__erreur);

  // ── F. LES VERSIONS ─────────────────────────────────────────────────────────
  if (bavard) console.log('\nF. Deux paquets, versions immuables');
  const ZP = path.join(R, 'public/VRM-extension.zip'), ZT = path.join(R, 'public/VRM-extension-test.zip');
  if (extCanal) dit(fs.existsSync(ZT), 'F1 public/VRM-extension-test.zip est livré à côté du zip public');
  if (extCanal && fs.existsSync(ZT) && fs.existsSync(ZP)) {
    const zp = lireZip(fs.readFileSync(ZP)), zt = lireZip(fs.readFileSync(ZT));
    const fp = Object.keys(zp).filter((n) => !n.endsWith('/')).sort(), ft = Object.keys(zt).filter((n) => !n.endsWith('/')).sort();
    dit(ft.length > 0 && ft.every((n) => n.startsWith('VRM-extension/') && !n.includes('..') /* (24 déc.) le train a ajouté _locales/ : UN dossier de tête, ses sous-dossiers permis */), 'F2 le zip test se dézippe en UN dossier VRM-extension/ (il remplace la publique au même endroit)');
    let vP = '', vT = '', nP = '', nT = ''; try { const mp = JSON.parse(zp['VRM-extension/manifest.json']); const mt = JSON.parse(zt['VRM-extension/manifest.json']); vP = mp.version; vT = mt.version; nP = mp.name; nT = mt.name; } catch (_) {}
    const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(vP);
    const attendu = m ? `${m[1]}.${m[2]}.${900 + Number(m[3])}` : '?';
    dit(m && Number(m[3]) < 900, 'F3 un numéro PUBLIC n’atteint jamais 900 (réservé au canal test)', vP);
    dit(vT === attendu, 'F4 version test = X.Y.(900+Z) de la publique (PLUS HAUTE, dérivée, jamais choisie à la main)', `test ${vT} · attendu ${attendu}`);
    const subst = { 'background.js': [`const CODE_VERSION = '${vP}'`, `const CODE_VERSION = '${vT}'`], 'lbc-inject.js': [`CAPTEUR_VERSION='${vP}'`, `CAPTEUR_VERSION='${vT}'`], 'lbc-relay.js': [`relaisVersion:'${vP}'`, `relaisVersion:'${vT}'`] };
    const ecarts = [];
    if (fp.join() !== ft.join()) ecarts.push('liste des fichiers');
    for (const n of fp) {
      const f = n.slice('VRM-extension/'.length);
      if (!zt[n] || !zp[n]) continue;
      let a = zp[n].toString('utf8');
      if (f === 'manifest.json') a = a.replace(`"version": "${vP}"`, `"version": "${vT}"`).replace(`"name": "${nP}"`, `"name": "${nP} (test)"`);
      else if (subst[f]) a = a.replace(subst[f][0], subst[f][1]);
      if (a !== zt[n].toString('utf8')) ecarts.push(f);
    }
    dit(ecarts.length === 0 && nT === nP + ' (test)', 'F5 zip test = zip public + les 4 changements de numéro et de nom, RIEN d’autre (un contenu test par contenu public)', ecarts);
    let ev = null; try { ev = JSON.parse(fs.readFileSync(path.join(R, 'public/extension-version.json'), 'utf8')); } catch (_) {}
    dit(ev && ev.version === vP && ev.test === vT, 'F6 public/extension-version.json : `version` = publique, `test` = paquet test', ev);
    const zipScript = fs.existsSync(path.join(R, 'scripts/zip-extension.cjs')) ? fs.readFileSync(path.join(R, 'scripts/zip-extension.cjs'), 'utf8') : '';
    dit(/paquetTest\(src, TEST_PUBLIC\)/.test(zipScript), 'F7 scripts/zip-extension.cjs fabrique le paquet test avec la publique (jamais l’un sans l’autre)');
  }

  // ── G. EXT_CAPACITES ET CLAUDE.md ───────────────────────────────────────────
  if (bavard) console.log('\nG. EXT_CAPACITES et la règle écrite');
  const app = fs.existsSync(path.join(R, 'src/App.jsx')) ? fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8') : '';
  const iS = app.indexOf('const extSait = (quoi) => {');
  const corpsExtSait = iS >= 0 ? app.slice(iS, app.indexOf('\n};', iS)) : '';
  dit(/const EXT_CAPACITES_EN_TEST = \{/.test(app) && /\n  if \(Object\.prototype\.hasOwnProperty\.call\(EXT_CAPACITES_EN_TEST, quoi\) && !promesseExtEnTest\(EXT_CAPACITES_EN_TEST\[quoi\], canalActuel\(\), vmrExtPresent\(\) \? vmrExtVersion\(\) : ''\)\) return /.test(corpsExtSait) && corpsExtSait.indexOf('EXT_CAPACITES_EN_TEST') >= 0 && corpsExtSait.indexOf('EXT_CAPACITES_EN_TEST') < corpsExtSait.indexOf("if (!vmrExtPresent()) return 'absente';"),
    'G1 extSait : une capacité en test passe d’abord par promesseExtEnTest (aucune promesse sinon)');
  const enTestCaps = (() => { const mm = /const EXT_CAPACITES_EN_TEST = (\{[^}]*\});/.exec(app); try { return mm ? Function('return ' + mm[1])() : null; } catch (_) { return null; } })();
  dit(enTestCaps && Object.values(enTestCaps).every((id) => reg.some((n) => n.id === id && n.extension === true)), 'G2 chaque capacité en test nomme une nouveauté du registre marquée `extension`');
  const claude = fs.existsSync(path.join(R, 'CLAUDE.md')) ? fs.readFileSync(path.join(R, 'CLAUDE.md'), 'utf8') : '';
  const i6 = claude.indexOf('## 6.'), i7 = claude.indexOf('## 7.');
  dit(i6 >= 0 && /canal test/i.test(claude.slice(i6, i7)) && /2026-12-22-canal-test\.md/.test(claude.slice(i6, i7)) && Buffer.byteLength(claude) < 60000, 'G3 CLAUDE.md §6 porte la règle (et reste sous 60 000 octets)', Buffer.byteLength(claude));
  dit(fs.existsSync(path.join(R, 'docs/passation/2026-12-22-canal-test.md')), 'G4 le mode d’emploi existe (docs/passation/2026-12-22-canal-test.md)');

  return { ok, ko };
}

// ── MUTATIONS : chaque garde réaffaiblie ⇒ rouge ──────────────────────────────
const MUTATIONS = [
  ['porte : un non-testeur voit la nouveauté en test', 'src/canal/enTest.js', 'return compte.testeur === true;\n}', 'return true;\n}'],
  ['porte : « pas su » vaut oui', 'src/canal/enTest.js', "if (!compte || typeof compte !== 'object' || typeof compte.testeur !== 'boolean') return false;", "if (!compte || typeof compte !== 'object' || typeof compte.testeur !== 'boolean') return true;"],
  ['porte : « retirer » ne coupe pas', 'src/canal/enTest.js', "if (e === 'retire') return false;", "if (e === 'retire') return compte.testeur;"],
  ['serveur : tout le monde est testeur', 'api/_lib/canal-test.js', 'return propreCanal(data).testeurs.includes(u);', 'return true;'],
  ['serveur : le propriétaire n’est plus vérifié', 'api/_lib/canal-test.js', "if (String(u).toLowerCase() !== String(p).toLowerCase()) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };", ''],
  ['serveur : une lecture ratée écrit quand même', 'api/_lib/canal-test.js', "if (brut === undefined) return { code: 503, corps: { ok: false, raison: 'lecture' } };", ''],
  ['serveur : « Valider » ne monte pas la version du canal', 'api/_lib/canal-test.js', 'n.versionCanal = d.versionCanal + 1;', ''],
  ['serveur : plus de comparer-et-échanger', 'api/_lib/canal-test.js', "return Array.isArray(j) && j.length === 1 ? true : 'conflit';", 'return true;'],
  ['app : le zip test pour tous', 'src/canal/CanalTesteur.jsx', "if (!compte || compte.testeur !== true) return null;", 'if (!compte) return null;'],
  ['app : la lecture écrit la ligne', 'src/canal/etat.js', "const r = await fetcher(URL_CANAL, { headers: h, cache: 'no-store' });", "const r = await fetcher(URL_CANAL, { headers: h, cache: 'no-store', method: 'POST', body: '{\"id\":\"vrm_canal_test\"}' });"],
  ['extension : le paquet public allume une nouveauté en test', 'vinted-sync-extension/background.js', "if (e === 'test') return CANAL_EXT === 'test';", "if (e === 'test') return true;"],
  ['extension : `canal` pas contrôlé', 'vinted-sync-extension/background.js', "(v !== 'test' && v !== 'tous' && v !== 'retire')) return { raison: 'canal' };", ') {}'],
  ['config : `canal` servi aux anciennes extensions', 'api/_lib/config-extension.js', "const veutCanal = !!(req.query && req.query.canal === '1');", 'const veutCanal = true;'],
  ['app : extSait promet sans passer par le canal', 'src/App.jsx', "if (Object.prototype.hasOwnProperty.call(EXT_CAPACITES_EN_TEST, quoi) && !promesseExtEnTest(", "if (false && Object.prototype.hasOwnProperty.call(EXT_CAPACITES_EN_TEST, quoi) && !promesseExtEnTest("],
  ['capacité d’extension en test promise avec le paquet public', 'src/canal/enTest.js', "return canalDeVersion(versionExt) === 'test';", 'return true;'],
];

function copieArbre(dest) {
  const garder = ['src', 'api', 'vinted-sync-extension', 'scripts/zip-extension.cjs', 'public/VRM-extension.zip', 'public/VRM-extension-test.zip', 'public/extension-version.json', 'CLAUDE.md', 'docs/passation/2026-12-22-canal-test.md'];
  for (const g of garder) { const s = path.join(RACINE_DEPOT, g); if (!fs.existsSync(s)) continue; fs.mkdirSync(path.dirname(path.join(dest, g)), { recursive: true }); fs.cpSync(s, path.join(dest, g), { recursive: true }); }
  try { fs.symlinkSync(path.join(RACINE_DEPOT, 'node_modules'), path.join(dest, 'node_modules')); } catch (_) {}
  fs.writeFileSync(path.join(dest, 'package.json'), '{"type":"module"}');
}

(async () => {
  const iR = process.argv.indexOf('--racine');
  const R = iR > 0 ? path.resolve(process.argv[iR + 1]) : RACINE_DEPOT;
  console.log('AUDIT — le canal test' + (R !== RACINE_DEPOT ? ` (arbre ${R})` : ''));
  const { ok, ko } = await lancer(R);
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  let rateesMut = 0;
  if (process.argv.includes('--mutations')) {
    console.log('\nMUTATIONS (chacune DOIT rendre l’audit rouge)');
    for (const [nom, fichier, avant, apres] of MUTATIONS) {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-canal-mut-'));
      copieArbre(d);
      const p = path.join(d, fichier);
      const t = fs.readFileSync(p, 'utf8');
      if (!t.includes(avant)) { console.log(`  ❌ ${nom} — motif introuvable (la mutation ne s’applique pas)`); rateesMut++; continue; }
      fs.writeFileSync(p, t.replace(avant, apres));
      let r; try { r = await lancer(d, { bavard: false }); } catch (x) { r = { ko: 1, plante: String(x && x.message).slice(0, 80) }; }
      if (r.ko > 0) console.log(`  ✅ ${nom} ⇒ rouge (${r.ko})`); else { console.log(`  ❌ ${nom} ⇒ resté VERT`); rateesMut++; }
      fs.rmSync(d, { recursive: true, force: true });
    }
  }
  process.exit(ko || rateesMut ? 1 : 0);
})();
