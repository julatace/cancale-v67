// ════════════════════════════════════════════════════════════════════════════
//  « CAPTE ABSOLUMENT TOUT » (17 déc., extension 5.692.0, `captetout`)
//
//  Julien : « je veux vraiment que l'extension capte absolument tout… du simple favori, de l'évaluation d'un membre ».
//  Ce que la PAGE vinted.fr charge déjà et que l'extension laissait passer (adresses mesurées dans `seen_urls`) :
//  évaluations (toutes les pages vues + résumé), abonnés, ses favoris, restrictions du compte, badges vendeur.
//  On EXÉCUTE le vrai `inject.js` (vm, fausse page) et le vrai `background.js` (`_fond-vm.cjs`) :
//   P. inject.js : chaque adresse lue par la page (GET 2xx) part au fond avec sa sorte et l'identifiant du MEMBRE ;
//      un envoi (POST) ou un refus (403) ne part pas ;
//   F1. chaque sorte est RANGÉE dans sa ligne, aucune requête de plus à Vinted ;
//   F2. les évaluations de pages différentes se FUSIONNENT ; le résumé est gardé à côté ;
//   F3. la lecture active du jour (page 1) n'efface plus les pages vues ;
//   F4. un AUTRE membre (évaluations, abonnés, favoris) n'est jamais rangé sous son compte ; profil pas lu ⇒ rien ;
//   F5. une liste partielle n'écrase pas une liste complète ; une liste complète remplace ;
//   F6. une lecture ratée de la ligne n'écrit RIEN ; une forme inconnue ne range rien.
//  Données INVENTÉES (le dépôt est public).
//  Usage : node scripts/audit-capte-tout.cjs [--src background.js] [--inject inject.js] [--mutation nom]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // un autre membre serait rangé comme lui
  membre: ['background', [[`    if (!pid || id == null || String(id) !== pid) { noterDiag('capte_tout_autre_membre_' + type); return false; }`, ``]]],
  // la fusion des évaluations rétrécirait (la page vue écrase tout)
  fusion: ['background', [[`  for (const a of Array.isArray(avant) ? avant : []) { const p = avisPropre(a); if (p && p.id) par.set(p.id, p); }`, ``]]],
  // une lecture ratée écrirait quand même
  lecture: ['background', [[`    if (hr === null) { noterDiag('capte_tout_lecture_ratee_feedbacks'); return false; }`, ``]]],
  // une liste partielle remplacerait
  partielle: ['background', [[`  if (complete) return nouveaux.slice(0, max);`, `  return nouveaux.slice(0, max);`]]],
  // inject.js ne reconnaîtrait plus les restrictions du compte
  adresse: ['inject', [[`    { re: /\\/restrictions\\/api\\/v\\d+\\/user-restrictions\\/?(?:\\?|$)/, type: 'restrictions' },\n`, ``]]],
  // (décision de Julien, 17 déc.) la suite lue SANS passer par le budget de lecture
  budget: ['background', [[`        const refus = await gardeLecture(uid, acc, 'suivi');
        if (refus) { noterDiag('capte_suite_garde_' + s0.k); return faites; }`, ``]]],
  // pas d'espacement entre deux pages : une rafale
  espace: ['background', [[`      if (c.at && maintenant - Number(c.at) < SUITE_ESPACE_MS) continue;`, ``]]],
  // le curseur oublié : on relit toujours la même page
  curseur: ['background', [[`      const n = Math.max(s0.debut, (Number(c.page) || 0) + 1);`, `      const n = s0.debut;`]]],
  // un avis d'un autre auteur compté comme laissé par lui
  auteur: ['background', [[`.filter((f) => auteurAvis(f) === pid)`, `.filter((f) => auteurAvis(f) !== '')`]]],
  // inject.js laisserait passer un refus
  // (note de l'acheteur) l'extension ne poserait plus la carte légère `notes`
  notes: ['background', [[`payload: { m, notes } } }], 'id');`, `payload: { m } } }], 'id');`]]],
  // la vente trouverait son acheteur par son PSEUDO (un nom) au lieu de son identifiant
  nom: ['app', [[`opposite_user->>id\`;`, `opposite_user->>login\`;`], [`return v != null && ID_MEMBRE.test(String(v)) ? String(v) : null;`, `return v != null && String(v) ? String(v) : null;`]]],
  // un membre jamais vu afficherait quand même quelque chose
  jamaisvu: ['app', [[`  return index.get(k) || null;`, `  return index.get(k) || { rep: null, n: null };`]]],
  // la fiche de la vente ne serait pas câblée
  // la fiche v4 de Ventes ne serait pas câblée
  ventes: ['ventes', [[` sous={noteAcheteurVu(r)}`, ``]]],
  cablage: ['compta', [[` note={acc && o.conversation_id != null ? <NoteMembreVu uid={acc.vinted_user_id} conv={o.conversation_id} className="vv-fiche-note"/> : null}`, ``]]],
  refus: ['inject', [[`    if (CAPTE_TOUT.test(h.type) && (String(method).toUpperCase() !== 'GET' || !(Number(status) >= 200 && Number(status) < 300))) return;`, ``]]],
};
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
let SRC = cheminSource();
let INJ = arg('--inject') ? path.resolve(arg('--inject')) : path.join(path.dirname(SRC), 'inject.js');
const RACINE = path.join(__dirname, '..');
let APP_REGLE = path.join(RACINE, 'src', 'noteMembreVu.js');
let COMPTA = path.join(RACINE, 'src', 'ecrans', 'Comptabilite.jsx');
let VENTES_V4 = path.join(RACINE, 'src', 'natif', 'ecrans', 'Ventes.jsx');
const mutation = arg('--mutation') || '';
if (mutation) {
  const m = MUTATIONS[mutation];
  if (!m) { console.log(`mutation inconnue : ${mutation} (${Object.keys(MUTATIONS).join(', ')})`); process.exit(2); }
  const cible = m[0] === 'inject' ? INJ : m[0] === 'app' ? APP_REGLE : m[0] === 'compta' ? COMPTA : m[0] === 'ventes' ? VENTES_V4 : SRC;
  let s = fs.readFileSync(cible, 'utf8');
  for (const [de, vers] of m[1]) {
    const n = s.split(de).length - 1;
    if (n !== 1) { console.log(`❌ mutation ${mutation} : ancre trouvée ${n} fois — mets la mutation à jour`); process.exit(1); }
    s = s.replace(de, vers);
  }
  const f = path.join(os.tmpdir(), `vrm-mut-capte-${mutation}-${process.pid}.${m[0] === 'app' ? 'mjs' : (m[0] === 'compta' || m[0] === 'ventes') ? 'jsx' : 'js'}`);
  fs.writeFileSync(f, s);
  if (m[0] === 'inject') INJ = f; else if (m[0] === 'app') APP_REGLE = f; else if (m[0] === 'compta') COMPTA = f; else if (m[0] === 'ventes') VENTES_V4 = f; else SRC = f;
}
console.log(`source : ${SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}\ninject : ${INJ}`);

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };

const UID = '616161', PID = '880002', AUTRE = '990003';
const V = 'https://www.vinted.fr';
// Les FORMES de Vinted (noms de champs de l'API ; valeurs inventées).
const avis = (id, r, j) => ({ id, rating: r, feedback: 'Avis banc ' + id, created_at: `2026-12-${String(j).padStart(2, '0')}T10:00:00+01:00`, user: { id: 1, login: 'membre_banc' } });
const ADR = {
  fb1: `${V}/api/v2/user_feedbacks?user_id=${PID}&page=1&per_page=20&by=all`,
  fb2: `${V}/api/v2/user_feedbacks?user_id=${PID}&page=2&per_page=20&by=all`,
  fbAutre: `${V}/api/v2/user_feedbacks?user_id=${AUTRE}&page=1&per_page=20&by=all`,
  resume: `${V}/api/v2/user_feedbacks/summary?user_id=${PID}`,
  abonnes: `${V}/api/v2/users/${PID}/followers?page=1&per_page=20`,
  abonnesAutre: `${V}/api/v2/users/${AUTRE}/followers?page=1`,
  favoris: `${V}/api/v2/users/${PID}/items/favourites?page=1&per_page=20`,
  restrictions: `${V}/restrictions/api/v1/user-restrictions`,
  badges: `${V}/seller_insights/api/v1/seller_badges`,
  obtenus: `${V}/seller_insights/api/v1/seller_badges/achieved`,
  membre: `${V}/api/v2/users/${AUTRE}`,
};
const CORPS = {
  fb1: { user_feedbacks: [avis(11, 5, 16), avis(12, 4, 15)], pagination: { current_page: 1, total_pages: 2, total_entries: 3 } },
  fb2: { user_feedbacks: [avis(13, 2, 1)], pagination: { current_page: 2, total_pages: 2, total_entries: 3 } },
  resume: { feedback_reputation: 0.95, positive_count: 2, neutral_count: 0, negative_count: 1 },
  abonnes: { users: [{ id: 501, login: 'abonne_un', photo: null }, { id: 502, login: 'abonne_deux' }], pagination: { current_page: 1, total_entries: 2 } },
  favoris: { items: [{ id: 7001, title: 'Article aimé banc', price: { amount: '42.0', currency_code: 'EUR' }, url: `${V}/items/7001-banc`, photo: { url: 'https://images.example.invalid/7001.jpg' } }], pagination: { current_page: 1, total_entries: 1 } },
  restrictions: { restrictions: [{ type: 'listing_limit', reason: 'banc', ends_at: '2026-12-20T00:00:00Z' }] },
  badges: { badges: [{ type: 'fast_shipper', progress: 0.5 }, { type: 'active_lister', progress: 0.2 }] },
  obtenus: { badges: [{ type: 'fast_shipper' }] },
};

// ── P. inject.js dans une fausse page ──
function pageInject() {
  const src = fs.readFileSync(INJ, 'utf8');
  const posts = [], reponses = {};
  const noop = () => {};
  const doc = { getElementById: () => null, addEventListener: noop, removeEventListener: noop, querySelectorAll: () => [], querySelector: () => null, documentElement: {}, hidden: false, readyState: 'complete', createElement: () => ({ style: {}, setAttribute: noop, appendChild: noop }), head: { appendChild: noop }, body: { appendChild: noop } };
  const fetchFaux = async (u) => { const r = reponses[u] || { status: 404, body: '{}' }; const mk = () => ({ status: r.status, ok: r.status < 300, headers: { get: (k) => (k === 'content-type' ? 'application/json' : null) }, text: async () => r.body, clone: () => mk(), arrayBuffer: async () => new ArrayBuffer(0) }); return mk(); };
  const ctx = { console: { log: noop, warn: noop, error: noop }, setTimeout: () => 0, setInterval: () => 0, clearTimeout: noop, clearInterval: noop, URL, URLSearchParams, Promise, JSON, Date, Math, TextDecoder, Headers: class {},
    document: doc, location: { origin: V, href: `${V}/member/${PID}`, pathname: `/member/${PID}`, hostname: 'www.vinted.fr', protocol: 'https:' },
    fetch: fetchFaux, addEventListener: noop, removeEventListener: noop, postMessage: (m) => posts.push(m), XMLHttpRequest: function () {}, navigator: { userAgent: 'banc' }, getComputedStyle: () => ({}) };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; ctx.top = ctx;
  vm.createContext(ctx); vm.runInContext(src, ctx);
  const attendre = () => new Promise((r) => setImmediate(r));
  return { posts, reponses, async lire(url, status = 200, corps = {}, method = 'GET') { reponses[url] = { status, body: JSON.stringify(corps) }; await ctx.window.fetch(url, { method }); for (let i = 0; i < 4; i++) await attendre(); return posts.filter((p) => p.kind === 'harvest' && p.url === url); } };
}

function monter({ lectureKO = () => false } = {}) {
  const lignes = { [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: '2026-12-17T08:00:00.000Z', payload: { user: { id: Number(PID), login: 'compte_banc', followers_count: 2 } } } };
  const f = faireFond({ src: SRC, lignes, connecte: UID, lectureKO, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' }],
    onglets: [{ id: 7, url: `${V}/member/${PID}`, status: 'complete' }],
    vinted: (r) => (/user_feedbacks\?/.test(r.chemin) ? { status: 200, body: { user_feedbacks: [avis(11, 5, 16), avis(14, 5, 17)], pagination: { total_entries: 4, total_pages: 1 } } } : { status: 404, body: {} }) });
  f.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
  const ligne = (s) => f.lignes[`harvest_${UID}_${s}`] || null;
  const ranger = (type, id, cle, st = 200) => f.ctx.storeHarvest('www.vinted.fr', type, id, JSON.stringify(CORPS[cle]), ADR[cle], 7, 'GET', st);
  return { f, ligne, ranger };
}

(async () => {
  console.log('\n── P. inject.js : ce que la page lit part au fond (et rien d’autre)');
  const page = await essaie('P', async () => pageInject());
  if (page) {
    const attendu = { fb1: ['feedbacks_page', PID], fbAutre: ['feedbacks_page', AUTRE], resume: ['feedbacks_summary', PID], abonnes: ['followers', PID], favoris: ['mesfavoris', PID], restrictions: ['restrictions', null], badges: ['badges', null], obtenus: ['badges', 'achieved'], membre: ['membre', AUTRE] };
    for (const [cle, [type, id]] of Object.entries(attendu)) {
      const p = await page.lire(ADR[cle], 200, CORPS[cle] || { user_feedbacks: [] });
      dit(p.length === 1 && p[0].type === type && String(p[0].id) === String(id) && p[0].httpStatus === 200, `P. ${cle} ⇒ « ${type} » (membre ${id})`, JSON.stringify(p.map((x) => [x.type, x.id])));
    }
    const refus = await page.lire(ADR.restrictions + '?r=1', 403, { code: 403 });
    dit(refus.length === 0, 'P. un refus (403) de la page ne part pas comme une capture', JSON.stringify(refus.map((x) => x.type)));
    const post = await page.lire(ADR.abonnes + '&x=post', 200, { users: [] }, 'POST');
    dit(post.length === 0, 'P. un envoi (POST) ne part pas comme une capture', JSON.stringify(post.map((x) => x.type)));
  }

  console.log('\n── F1-F2. Chaque sorte est rangée, sans requête de plus');
  const m = monter();
  await essaie('F1', async () => {
    const avant = m.f.j.vinted.length;
    await m.ranger('feedbacks_page', PID, 'fb1');
    await m.ranger('feedbacks_page', PID, 'fb2');
    await m.ranger('feedbacks_summary', PID, 'resume');
    await m.ranger('followers', PID, 'abonnes');
    await m.ranger('mesfavoris', PID, 'favoris');
    await m.ranger('restrictions', null, 'restrictions');
    await m.ranger('badges', null, 'badges');
    await m.ranger('badges', 'achieved', 'obtenus');
    dit(m.f.j.vinted.length === avant, 'F1. aucune requête à Vinted (capture passive)', JSON.stringify(m.f.j.vinted.slice(avant).map((x) => x.chemin)));
    const fb = m.ligne('feedbacks');
    const ids = ((fb && fb.payload && fb.payload.user_feedbacks) || []).map((a) => a.id).sort().join(',');
    dit(ids === '11,12,13', 'F2. évaluations des pages 1 et 2 FUSIONNÉES', ids);
    dit(!JSON.stringify(fb || {}).includes('membre_banc'), 'F2. aucune personne gardée dans un avis (id, note, date, texte)', JSON.stringify(fb && fb.payload && fb.payload.user_feedbacks && fb.payload.user_feedbacks[0]));
    dit(!!(fb && fb.payload && fb.payload.summary && fb.payload.summary.negative_count === 1), 'F2. le résumé des évaluations est gardé', JSON.stringify(fb && fb.payload && fb.payload.summary));
    dit(!!(fb && fb.payload.pagination && fb.payload.pagination.total_entries === 3), 'F2. le total annoncé par Vinted est gardé', JSON.stringify(fb && fb.payload.pagination));
    const ab = m.ligne('abonnes');
    dit(!!(ab && ab.payload.users.length === 2 && ab.payload.total === 2 && ab.payload.users[0].login === 'abonne_un' && ab.payload.users[0].photo === undefined), 'F1. abonnés rangés (id + pseudo, total)', JSON.stringify(ab && ab.payload));
    const fv = m.ligne('mesfavoris');
    dit(!!(fv && fv.payload.items.length === 1 && fv.payload.items[0].price === 42 && fv.payload.items[0].id === '7001'), 'F1. ses favoris rangés (id, titre, prix, lien)', JSON.stringify(fv && fv.payload));
    const rs = m.ligne('restrictions');
    dit(!!(rs && rs.payload.n === 1 && rs.nItems === 1 && rs.payload.brut.restrictions[0].type === 'listing_limit'), 'F1. restrictions du compte rangées (nombre lu)', JSON.stringify(rs));
    dit(!!(m.ligne('badges') && m.ligne('badges').payload.n === 2 && m.ligne('badges_obtenus') && m.ligne('badges_obtenus').payload.n === 1), 'F1. badges et badges obtenus rangés à part', JSON.stringify([m.ligne('badges'), m.ligne('badges_obtenus')].map((x) => x && x.payload.n)));
  });

  console.log('\n── F3. La lecture active du jour n’efface plus les pages vues');
  await essaie('F3', async () => {
    m.f.ctx.gardeLecture = async () => null;
    try { await m.f.ctx.capterAvis(UID); } catch (_) {}
    const fb = m.ligne('feedbacks');
    const ids = ((fb && fb.payload && fb.payload.user_feedbacks) || []).map((a) => a.id).sort().join(',');
    dit(ids === '11,12,13,14', 'F3. page 1 relue ⇒ 11,12,13 gardés + 14 ajouté', ids);
    dit(!!(fb && fb.payload.summary), 'F3. le résumé survit à la lecture active', JSON.stringify(fb && fb.payload.summary));
  });

  console.log('\n── F4. Un autre membre n’est jamais rangé sous son compte');
  await essaie('F4', async () => {
    const avant = JSON.stringify(m.ligne('feedbacks'));
    await m.f.ctx.storeHarvest('www.vinted.fr', 'feedbacks_page', AUTRE, JSON.stringify({ user_feedbacks: [avis(99, 1, 2)] }), ADR.fbAutre, 7, 'GET', 200);
    dit(JSON.stringify(m.ligne('feedbacks')) === avant, 'F4. évaluations d’un autre membre : rien rangé', JSON.stringify((m.ligne('feedbacks') || {}).nItems));
    const ab = JSON.stringify(m.ligne('abonnes'));
    await m.f.ctx.storeHarvest('www.vinted.fr', 'followers', AUTRE, JSON.stringify({ users: [{ id: 777, login: 'etranger' }] }), ADR.abonnesAutre, 7, 'GET', 200);
    dit(JSON.stringify(m.ligne('abonnes')) === ab, 'F4. abonnés d’un autre membre : rien rangé', '');
    const sans = faireFond({ src: SRC, lignes: {}, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' }], onglets: [{ id: 7, url: V + '/', status: 'complete' }] });
    sans.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
    await sans.ctx.storeHarvest('www.vinted.fr', 'feedbacks_page', PID, JSON.stringify(CORPS.fb1), ADR.fb1, 7, 'GET', 200);
    dit(!sans.lignes[`harvest_${UID}_feedbacks`], 'F4. profil pas lu ⇒ rien rangé (rattrapé à la visite suivante)', '');
  });

  console.log('\n── F5. Partielle n’écrase pas, complète remplace');
  await essaie('F5', async () => {
    await m.f.ctx.storeHarvest('www.vinted.fr', 'followers', PID, JSON.stringify({ users: [{ id: 503, login: 'abonne_trois' }], pagination: { current_page: 2, total_entries: 3 } }), ADR.abonnes, 7, 'GET', 200);
    const ids = () => (((m.ligne('abonnes') || {}).payload || {}).users || []).map((u) => u.id).sort().join(',');
    dit(ids() === '501,502,503', 'F5. page 2 des abonnés : union (rien de perdu)', ids());
    await m.f.ctx.storeHarvest('www.vinted.fr', 'followers', PID, JSON.stringify({ users: [{ id: 501, login: 'abonne_un' }], pagination: { current_page: 1, total_entries: 1 } }), ADR.abonnes, 7, 'GET', 200);
    dit(ids() === '501', 'F5. réponse COMPLÈTE (page 1, tout le total) : elle remplace', ids());
  });

  console.log('\n── F6. Lecture ratée ⇒ rien écrit ; forme inconnue ⇒ rien rangé');
  await essaie('F6', async () => {
    let panne = false;
    const k = monter({ lectureKO: (u) => panne && /harvest_\d+_feedbacks/.test(u) });
    await k.ranger('feedbacks_page', PID, 'fb1');
    const avant = JSON.stringify(k.ligne('feedbacks'));
    panne = true;
    await k.ranger('feedbacks_page', PID, 'fb2');
    dit(JSON.stringify(k.ligne('feedbacks')) === avant, 'F6. lecture KO de la ligne : rien écrit (pas d’effacement)', ((k.ligne('feedbacks') || {}).payload || {}).user_feedbacks?.map((a) => a.id).join(','));
    panne = false;
    await k.f.ctx.storeHarvest('www.vinted.fr', 'followers', PID, JSON.stringify({ autre: { truc: 1 } }), ADR.abonnes, 7, 'GET', 200);
    dit(!k.ligne('abonnes') && k.f.j.diags.includes('capte_tout_forme_followers'), 'F6. forme inconnue : rien rangé, la diag le dit', JSON.stringify(k.ligne('abonnes')));
    await k.f.ctx.storeHarvest('www.vinted.fr', 'restrictions', null, JSON.stringify(CORPS.restrictions), ADR.restrictions, 7, 'GET', 403);
    dit(!k.ligne('restrictions'), 'F6. un refus 403 n’est jamais une capture', JSON.stringify(k.ligne('restrictions')));
  });

  console.log('\n── G. La suite de SES données, lue dans le budget (décision de Julien, 17 déc.)');
  await essaie('G', async () => {
    const etat = { st: 200 };
    const lignes = { [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: '2026-12-17T08:00:00.000Z', payload: { user: { id: Number(PID), login: 'compte_banc' } } } };
    const g = faireFond({ src: SRC, lignes, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' }],
      onglets: [{ id: 7, url: `${V}/member/${PID}`, status: 'complete' }],
      vinted: (r) => {
        if (etat.st !== 200) return { status: etat.st, body: { code: etat.st } };
        const pg = Number((/[?&]page=(\d+)/.exec(r.chemin) || [])[1] || 1);
        if (/\/api\/v2\/user_feedbacks\?/.test(r.chemin)) return { status: 200, body: { user_feedbacks: [avis(100 + pg * 2, 5, 3), avis(101 + pg * 2, 4, 4)], pagination: { current_page: pg, total_pages: 3, total_entries: 6 } } };
        if (new RegExp(`/api/v2/users/${PID}/followers`).test(r.chemin)) return { status: 200, body: { users: [{ id: 600 + pg, login: 'ab' + pg }], pagination: { current_page: pg, total_pages: 2, total_entries: 2 } } };
        return { status: 404, body: {} };
      } });
    vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', g.ctx);
    g.ctx.__decalage = 0;
    const avance = (ms) => { g.ctx.__decalage += ms; };
    const req = (re) => g.j.vinted.filter((x) => re.test(x.chemin));
    const ids = () => ((((g.lignes[`harvest_${UID}_feedbacks`] || {}).payload || {}).user_feedbacks) || []).map((a) => a.id).sort().join(',');
    const lect = () => ((g.store.vrmLectures || {})[UID] || []).length;
    const l0 = lect();
    await g.ctx.capterSuiteCompte(UID);
    dit(req(/user_feedbacks\?/).length === 1 && /page=2/.test(req(/user_feedbacks\?/)[0].chemin), 'G1. une seule page lue (la 2, la 1 est la lecture du jour)', JSON.stringify(req(/user_feedbacks/).map((x) => x.chemin)));
    dit(lect() === l0 + 1, 'G1. la page est COMPTÉE dans le budget de lecture', `${l0} → ${lect()}`);
    dit(ids() === '104,105', 'G1. la page est rangée (fusion)', ids());
    dit(req(/followers/).length === 0 && ((g.store.vrmCapteSuite || {})[UID] || {}).abonnes && g.store.vrmCapteSuite[UID].abonnes.raison === 'route', 'G1. abonnés : adresse pas apprise ⇒ aucune requête (raison « route »)', JSON.stringify((g.store.vrmCapteSuite || {})[UID]));
    await g.ctx.capterSuiteCompte(UID);
    dit(req(/user_feedbacks\?/).length === 1, 'G2. tout de suite après : rien (pages étalées, 15 min)', String(req(/user_feedbacks\?/).length));
    avance(16 * 60000);
    etat.st = 429;
    await g.ctx.capterSuiteCompte(UID);
    etat.st = 200;
    dit(req(/user_feedbacks\?/).length === 2 && ids() === '104,105', 'G3. un 429 : rien rangé, la visite s’arrête', ids());
    avance(16 * 60000);
    try { await g.ctx.chrome.storage.local.remove('vrmPauseVinted'); } catch (_) {}
    g.ctx.pauseVinted = async () => null; g.ctx.prudenceDe = async () => null;
    await g.ctx.capterSuiteCompte(UID);
    const der = req(/user_feedbacks\?/).slice(-1)[0];
    dit(!!der && /page=3/.test(der.chemin) && ids() === '104,105,106,107', 'G3. reprise OÙ ELLE S’ÉTAIT ARRÊTÉE (page 3, curseur gardé)', `${der && der.chemin} · ${ids()}`);
    dit(!!((g.store.vrmCapteSuite || {})[UID] || {}).avis && g.store.vrmCapteSuite[UID].avis.fini === true, 'G3. dernière page ⇒ liste finie (nouveau tour dans 24 h)', JSON.stringify(g.store.vrmCapteSuite[UID].avis));
    const fb = g.lignes[`harvest_${UID}_feedbacks`] || {};
    dit(!!(fb.payload && fb.payload.pagination && fb.payload.pagination.total_entries === 6), 'G3. le total de Vinted est gardé (l’app dit « 4 sur 6, la suite plus tard »)', JSON.stringify(fb.payload && fb.payload.pagination));
    // abonnés : la page les ouvre une fois ⇒ adresse apprise ⇒ la suite se lit
    await g.ctx.storeHarvest('www.vinted.fr', 'followers', PID, JSON.stringify({ users: [{ id: 601, login: 'ab1' }], pagination: { current_page: 1, total_pages: 2, total_entries: 2 } }), ADR.abonnes, 7, 'GET', 200);
    dit(!!(g.store.vrmRouteAbonnes && g.store.vrmRouteAbonnes.v === 'v2' && g.store.vrmRouteAbonnes.page === 'page'), 'G4. l’adresse des abonnés est APPRISE de sa page (noms, aucune valeur)', JSON.stringify(g.store.vrmRouteAbonnes));
    avance(16 * 60000);
    await g.ctx.capterSuiteCompte(UID);
    dit(req(/followers/).length === 1, 'G4. la suite des abonnés se lit à l’adresse apprise', JSON.stringify(req(/followers/).map((x) => x.chemin)));
    // budget plein : plus rien ne part
    avance(16 * 60000);
    const t = Date.now() + g.ctx.__decalage;
    g.store.vrmLectures = { [UID]: Array.from({ length: 40 }, (_, i) => t - i * 1000) };
    const avant = g.j.vinted.length;
    await g.ctx.capterSuiteCompte(UID);
    dit(g.j.vinted.length === avant, 'G5. budget de lecture plein ⇒ aucune requête', JSON.stringify(g.j.vinted.slice(avant).map((x) => x.chemin)));
    dit(!g.j.vinted.some((x) => x.chemin.includes(AUTRE)), 'G6. aucune requête pour un autre membre', '');
  });

  console.log('\n── H. Un autre membre qu’IL ouvre, et les évaluations qu’IL a laissées (passif)');
  await essaie('H', async () => {
    const h = monter();
    const avant = h.f.j.vinted.length;
    await h.f.ctx.storeHarvest('www.vinted.fr', 'membre', AUTRE, JSON.stringify({ user: { id: Number(AUTRE), login: 'pseudo_secret', photo: { url: 'https://x.invalid/p.jpg' }, feedback_reputation: 0.9, feedback_count: 12 } }), `${V}/api/v2/users/${AUTRE}`, 7, 'GET', 200);
    const laisse = Object.assign(avis(301, 5, 9), { feedback_user_id: Number(PID), user_id: Number(AUTRE) });
    const autreAuteur = Object.assign(avis(302, 1, 9), { feedback_user_id: 4242, user_id: Number(AUTRE) });
    await h.f.ctx.storeHarvest('www.vinted.fr', 'feedbacks_page', AUTRE, JSON.stringify({ user_feedbacks: [laisse, autreAuteur], pagination: { current_page: 1, total_entries: 12 } }), ADR.fbAutre, 7, 'GET', 200);
    const mb = ((h.ligne('membres') || {}).payload || {}).m || {};
    const x = mb[AUTRE] || {};
    dit(x.rep === 0.9 && x.n === 12 && Array.isArray(x.avis) && x.avis.length === 2, 'H1. le membre ouvert est rangé sous SON id : note, nombre, évaluations montrées', JSON.stringify(x));
    dit(!/pseudo_secret|x\.invalid/.test(JSON.stringify(h.ligne('membres') || {})), 'H1. jamais son nom ni sa photo', '');
    const ls = (((h.ligne('avis_laisses') || {}).payload || {}).user_feedbacks) || [];
    dit(ls.length === 1 && ls[0].id === '301' && ls[0].pour === AUTRE, 'H2. l’évaluation qu’IL a laissée est gardée (auteur = son profil), avec le membre évalué', JSON.stringify(ls));
    dit(!(((h.ligne('feedbacks') || {}).payload || {}).user_feedbacks || []).some((a) => a.id === '301' || a.id === '302'), 'H3. rien ne se mêle à SES évaluations reçues', '');
    dit(h.f.j.vinted.length === avant, 'H4. aucune requête (passif seulement)', '');
    const nt = ((h.ligne('membres') || {}).payload || {}).notes || {};
    dit(nt[AUTRE] && nt[AUTRE].rep === 0.9 && nt[AUTRE].n === 12 && !('avis' in nt[AUTRE]), 'H5. la carte légère `notes` porte la note du membre (sans ses évaluations)', JSON.stringify(nt));
  });

  console.log('\n── N. La note de l’acheteur dans la fiche d’une vente et l’en-tête d’une conversation (par SON identifiant)');
  await essaie('N', async () => {
    const R = await import('file://' + APP_REGLE);
    // la vraie forme : une ligne par compte, `notes` projeté (data->payload->notes)
    const rows = [{ id: `harvest_${UID}_membres`, notes: { [AUTRE]: { rep: 0.98, n: 120, at: '2026-12-17T10:00:00Z' }, '4242': { rep: 0.2, n: 3, at: '2026-12-16T10:00:00Z' } } },
      { id: 'harvest_717171_membres', notes: { [AUTRE]: { rep: 0.5, n: 100, at: '2026-12-01T10:00:00Z' } } }];
    const idx = R.indexNotesMembres(rows);
    const e = R.noteMembreVue(idx, AUTRE);
    dit(e && e.rep === 0.98 && e.n === 120, 'N1. la note du membre se trouve par SON identifiant (la plus fraîche de ses comptes)', JSON.stringify(e));
    dit(R.noteMembreVue(idx, '5555') === null, 'N2. membre jamais vu ⇒ rien (null)', JSON.stringify(R.noteMembreVue(idx, '5555')));
    dit(R.noteMembreVue(idx, 'pseudo_secret') === null && R.noteMembreVue(null, AUTRE) === null, 'N3. un pseudo n’est pas une identité ; notes pas lues ⇒ rien', '');
    const q = R.requeteMembreConv(UID, '12345678');
    dit(typeof q === 'string' && /opposite_user->>id$/.test(q) && !/select=data(&|$)/.test(q) && q.includes(`harvest_${UID}_conv_12345678`), 'N4. la vente trouve son acheteur par la conversation : l’identifiant seul, en scalaire', q);
    dit(R.membreDeLignes([{ ou: AUTRE }]) === AUTRE && R.membreDeLignes([{ ou: 'pseudo_secret' }]) === null && R.membreDeLignes(null) === null, 'N5. seul un identifiant (chiffres) est accepté ; lecture ratée ⇒ null', '');
    dit(R.requeteMembreConv('abc', '1') === null && /notes:data->payload->notes/.test(R.REQUETE_NOTES) && !/select=[^&]*\bdata(,|&|$)/.test(R.REQUETE_NOTES), 'N6. lecture légère : la carte `notes` seule, jamais select=data', R.REQUETE_NOTES);
    const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
    const c = sansCom(fs.readFileSync(COMPTA, 'utf8'));
    dit(/<FicheVenteBloc\b[^\n]*\bnote=\{[^\n]*<NoteMembreVu uid=\{acc\.vinted_user_id\} conv=\{o\.conversation_id\}/.test(c), 'N7. la fiche d’une vente porte la note de l’acheteur (compte + conversation de la vente)', '');
    const tete = (c.match(/<NoteAcheteurOuVu u=\{openConv\.conversation\.opposite_user\}/g) || []).length;
    dit(tete === 2, 'N8. l’en-tête de la conversation : la note portée, sinon celle du membre vu (téléphone et ordinateur)', String(tete));
    const comp = sansCom(fs.readFileSync(path.join(RACINE, 'src', 'NoteMembreVuApp.jsx'), 'utf8'));
    dit(/u && u\.id != null \? <NoteMembreVu membre=\{u\.id\}/.test(comp) && !/login/.test(comp) && /if \(!note\) return null;/.test(comp), 'N9. le composant : par u.id, jamais le pseudo ; jamais vu ⇒ rien rendu', '');
    const vv = sansCom(fs.readFileSync(path.join(RACINE, 'src', 'ventes', 'VentesVerre.jsx'), 'utf8'));
    dit(/note = null, vendu/.test(vv) && /\{note\}/.test(vv), 'N10. FicheVenteBloc rend la note sans l’habiller (rien quand elle se tait)', '');
    const vn = sansCom(fs.readFileSync(VENTES_V4, 'utf8'));
    dit((vn.match(/=\{noteAcheteurVu\(r\)\}/g) || []).length === 2 && /<NoteMembreVu uid=\{uid\} conv=\{r\.conv\}\/>/.test(vn) && /r\.site === 'vinted'/.test(vn), 'N11. la fiche v4 de Ventes (téléphone et ordinateur) : rangée « Acheteur » + note par la conversation de la vente', '');
    const mv = sansCom(fs.readFileSync(path.join(RACINE, 'src', 'ventes', 'modeleVentes.js'), 'utf8'));
    dit((mv.match(/conv: convDe\(f\.conv\)/g) || []).length === 2, 'N12. le modèle des rangées garde la conversation (à envoyer et en route)', '');
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-capte-tout : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
