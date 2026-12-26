// ════════════════════════════════════════════════════════════════════════════
//  LES LECTURES QUI S'ADAPTENT SEULES (19 déc., extension 5.718.0, `routesadaptatives`)
//
//  Julien (19 déc.) : « l'extension doit être intelligente : à chaque fois que Vinted change une adresse, elle doit
//  juste tout capter » ; « sinon on va devoir changer toutes les semaines sur le Chrome Web Store ». On EXÉCUTE le
//  vrai `background.js` (`_fond-vm.cjs`) et les vraies règles du serveur et de l'app :
//   B1. la boîte : l'ancienne adresse répond 400, SA page demande maintenant une autre adresse (forme vue en passant) :
//       la boîte est relue À LA NOUVELLE dans la même lecture, rangée, sans rien demander au vendeur, aucun message ;
//       le changement noté « repris » pour le propriétaire ; la lecture suivante ne redemande pas l'ancienne ;
//   B2. rien d'appris : l'ancienne répond 400 ⇒ rien rangé (« pas su »), UN geste simple pour le vendeur (une fois),
//       le changement « pas repris » pour le propriétaire ;
//   A1. une TABLE SERVIE par vrm.center ajoute une route pour les annonces : elle est employée (alias `item_id`,
//       `name`, prix en nombre ⇒ `{ amount }`) ;
//   A2. un champ renommé (`id` → `itemId`) sur la route connue : compris par l'alias déclaré ;
//   A3. une forme imbriquée (la liste sous `data.listing.items`) : trouvée, comprise ;
//   A4. une forme inconnue (pas d'identité) : RIEN n'est écrit, « pas su » ;
//   A5. panne totale (toutes les routes 404) : « pas su », rien écrit, le changement au propriétaire, aucun message au vendeur ;
//   P.  l'apprentissage en passant : SON dressing (son n° ⇒ `{uid}`) oui ; le dressing d'un AUTRE membre, un catalogue,
//       une forme sans les champs requis, un canal douteux : jamais ;
//   M.  une table malveillante (une écriture, une méthode, un autre hôte, « .. », 20 Ko, une notion inconnue) est
//       refusée ; une table injoignable ⇒ la copie intégrée ; une table refusée n'est pas rangée ;
//   S.  la sonde des captures (serveur) : l'ancienne adresse ré-essayée pendant que les messages arrivent ⇒ aucune alerte
//       (la panne du 19 déc.) ; les « Changements de Vinted » au propriétaire seul, jamais dans la projection publique ;
//       l'e-mail ne dit plus « Tout va bien ? » ;
//   U.  le message du vendeur (src/lectureUtilisateur.js) : seulement la boîte sans reprise, une fois, jamais la nuit,
//       jamais un code ni une adresse ; un vendeur dont les données arrivent ne voit pas la panne des autres.
//  Données et adresses INVENTÉES (le dépôt est public).
//  Usage : node scripts/audit-routes-adaptatives.cjs [--src background.js] [--racine dossier] [--mutation nom]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const { pathToFileURL } = require('url');

const MUTATIONS = {
  // une adresse morte ne passerait plus la main à une autre route
  repli: [[`  for (const r of l.slice(0, 2)) {                         // la route en vigueur, puis UNE autre au plus`, `  for (const r of l.slice(0, 1)) {`]],
  // la table servie ne serait plus validée (une écriture passerait)
  schema: [[`  if (RE_ROUTE_ECRITURE.test(r.chemin) || RECETTE_INTERDIT.test(r.chemin.replace(/\\//g, '.'))) return null;`, ``]],
  // une forme dont un élément n'a pas d'identité deviendrait une liste amputée
  amputee: [[`  if (liste.some((x) => !x)) return null;`, `  if (!liste.some((x) => x)) return null; liste.splice(0, liste.length, ...liste.filter(Boolean));`]],
  // l'apprentissage accepterait le dressing d'un autre membre
  autre: [[`  for (const s of segs) { if (uid && s === String(uid)) out.push('{uid}'); else if (RE_ROUTE_SEG.test(s) && s !== '{uid}') out.push(s); else return null; }`, `  for (const s of segs) { if (uid && s === String(uid)) out.push('{uid}'); else if (/^\\d+$/.test(s)) out.push('{uid}'); else if (RE_ROUTE_SEG.test(s) && s !== '{uid}') out.push(s); else return null; }`]],
  // la boîte sans reprise ne dirait plus le geste
  geste: [[`    if (nom === 'boite') noterPanneLecture('boite', 'geste', '/inbox', 1).catch(() => {});`, `    if (false) noterPanneLecture('boite', 'geste', '/inbox', 1).catch(() => {});`]],
};
const MUTATIONS_SERVEUR = {
  // l'ancienne adresse ré-essayée rouvrirait l'incident (la panne du 19 déc.)
  premier: ['api/_lib/sonde-captures.js', `    return !(d > ms(a.premier || a.dernier));`, `    return !(d > ms(a.dernier));`],
  // le vendeur recevrait tout (codes compris), comme avant
  vendeur: ['src/lectureUtilisateur.js', `  const boite = pannes.filter((p) => p && p.cle === 'boite' && p.code === 'geste' && typeof p.signature === 'string');`, `  const boite = pannes.filter((p) => p && typeof p.signature === 'string');`],
};
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
let RACINE = arg('--racine') ? path.resolve(arg('--racine')) : path.join(__dirname, '..');
function sourceAJuger() {
  const src = arg('--src') ? path.resolve(arg('--src')) : (arg('--racine') ? path.join(RACINE, 'vinted-sync-extension', 'background.js') : cheminSource());
  const nom = arg('--mutation');
  if (!nom) return { src, mutation: '' };
  const remplacer = (s, de, vers) => { const n = s.split(de).length - 1; if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois — mets la mutation à jour`); process.exit(1); } return s.replace(de, vers); };
  if (MUTATIONS_SERVEUR[nom]) {
    const [f, de, vers] = MUTATIONS_SERVEUR[nom];
    const dos = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mut-routes-'));
    for (const d of ['api', 'src']) fs.cpSync(path.join(RACINE, d), path.join(dos, d), { recursive: true });
    fs.mkdirSync(path.join(dos, 'public'), { recursive: true }); fs.copyFileSync(path.join(RACINE, 'public', 'vinted-routes.json'), path.join(dos, 'public', 'vinted-routes.json'));
    fs.writeFileSync(path.join(dos, f), remplacer(fs.readFileSync(path.join(dos, f), 'utf8'), de, vers));
    try { fs.symlinkSync(path.join(__dirname, '..', 'node_modules'), path.join(dos, 'node_modules')); } catch (_) {}
    fs.writeFileSync(path.join(dos, 'package.json'), fs.readFileSync(path.join(__dirname, '..', 'package.json')));
    RACINE = dos;
    return { src, mutation: nom };
  }
  const regles = MUTATIONS[nom];
  if (!regles) { console.log(`mutation inconnue : ${nom} (${Object.keys(MUTATIONS).concat(Object.keys(MUTATIONS_SERVEUR)).join(', ')})`); process.exit(2); }
  let s = fs.readFileSync(src, 'utf8');
  for (const [de, vers] of regles) s = remplacer(s, de, vers);
  const f = path.join(os.tmpdir(), `vrm-mut-routes-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  return { src: f, mutation: nom };
}
const { src: SRC, mutation } = sourceAJuger();
console.log(`source : ${SRC}${mutation ? ` (mutation « ${mutation} »)` : ''} · racine : ${RACINE}`);

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det !== undefined ? ' — ' + (typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };

const UID = '616161', AUTRE = '727272';
const AVANT = '2026-12-13T09:00:00.000Z';
const NOUVELLE = '/messagerie-banc/v9/fils';
const ancienne = (id) => ({ id, description: 'Article ' + id, unread: false, updated_at: AVANT, opposite_user: { id: 1, login: 'acheteur_banc', photo: null } });
const fil = (core, quand) => ({ id: '0b7c1f9e-1111-4a2b-9c3d-00000000000' + (core % 10), core_id_deprecated: core, updated_at: quand, unread: true, description: 'Fil ' + core, opposite_user: { id: 2, login: 'acheteur_neuf', photo: null } });
const FORME_FILS = ['resultat.fils[].id:string', 'resultat.fils[].core_id_deprecated:number', 'resultat.fils[].updated_at:string', 'resultat.fils[].opposite_user.login:string', 'pagination.current_page:number'];
const SENDER = { tab: { id: 7, url: 'https://www.vinted.fr/inbox' }, url: 'https://www.vinted.fr/inbox', frameId: 0 };
const repJson = (status, body) => ({ ok: status >= 200 && status < 300, status, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? 'application/json' : null) }, json: async () => JSON.parse(typeof body === 'string' ? body : JSON.stringify(body)), text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) });

function monter(etat) {
  const lignes = {
    [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: AVANT, payload: { user: { id: Number(UID), login: 'compte_banc' } } },
    [`harvest_${UID}_inbox`]: { type: 'inbox', uid: UID, domain: 'www.vinted.fr', capturedAt: AVANT, nItems: 2, payload: { conversations: [ancienne(4001), ancienne(4002)] } },
  };
  const f = faireFond({ src: SRC, lignes, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' }],
    onglets: [{ id: 7, url: 'https://www.vinted.fr/member/' + UID, status: 'complete' }],
    vinted: (r) => {
      const ch = r.chemin;
      if (/\/api\/v2\/users\/current/.test(ch)) return { status: 200, body: { user: { id: Number(UID), login: 'compte_banc' } } };
      if (/\/api\/v2\/inbox/.test(ch)) return { status: etat.ancienneSt || 400, body: { code: 400, message: 'Bad request' } };
      if (ch.startsWith(NOUVELLE)) return { status: 200, body: { resultat: { fils: [fil(4003, '2026-12-19T08:00:00.000Z'), fil(4001, '2026-12-18T08:00:00.000Z')] }, pagination: { current_page: 1 } } };
      if (/\/api\/v2\/wardrobe\//.test(ch)) {
        if (etat.wardrobe === 'renomme') return { status: 200, body: { items: [{ itemId: 9001, title: 'A', price: { amount: '30.0', currency_code: 'EUR' } }, { itemId: '9002', title: 'B', price: { amount: '31.0', currency_code: 'EUR' } }], pagination: { total_pages: 1 } } };
        if (etat.wardrobe === 'imbrique') return { status: 200, body: { data: { listing: { items: [{ id: 9101, title: 'C' }, { id: 9102, title: 'D' }] } } } };
        if (etat.wardrobe === 'inconnue') return { status: 200, body: { items: [{ ref: 'x', name: 'E' }] } };
        return { status: 404, body: { code: 404 } };
      }
      if (/^\/api\/v9\/banc\/membres\//.test(ch)) {
        if (etat.servie === 'panne') return { status: 404, body: {} };
        return { status: 200, body: { resultats: [{ item_id: 7001, name: 'Article servi', price: 12.5 }, { item_id: 7002, name: 'Article deux', price: '20' }], pagination: { total_pages: 1 } } };
      }
      return { status: 404, body: {} };
    } });
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', f.ctx);
  f.ctx.__decalage = 0;
  f.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
  // La table servie par vrm.center (`etat.table` : objet · texte · 'injoignable' · absent ⇒ 404).
  const fetch0 = f.ctx.fetch;
  f.j.tables = 0;
  f.ctx.fetch = (u, o) => {
    if (/^https:\/\/vrm\.center\/vinted-routes\.json/.test(String(u))) {
      f.j.tables++;
      if (etat.table === 'injoignable') return Promise.reject(new TypeError('Failed to fetch'));
      if (etat.table === undefined) return Promise.resolve(repJson(404, '{}'));
      return Promise.resolve(repJson(200, typeof etat.table === 'string' ? etat.table : JSON.stringify(etat.table)));
    }
    return fetch0(u, o);
  };
  const avance = (ms) => { f.ctx.__decalage += ms; };
  const req = (re) => f.j.vinted.filter((x) => re.test(x.chemin)).length;
  const boite = () => (((f.lignes[`harvest_${UID}_inbox`] || {}).payload || {}).conversations || []);
  const ids = () => boite().map((c) => String(c.id)).sort().join(',');
  const pannes = () => Object.values(f.store.vrmPannesLecture || {});
  const geste = () => pannes().some((p) => p && p.c === 'boite' && p.s === 'geste' && p.d > 0);
  return { f, avance, req, ids, pannes, geste };
}
const formeVue = (m, brut, f, q) => m.f.envoyer({ kind: 'formeLecture', from: 'cancale-content', canal: 'sur', domain: 'www.vinted.fr', h: 'www.vinted.fr', brut, q: q || { page: '', limit: '' }, f, st: 200 }, SENDER);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const lireBoite = (m) => m.f.ctx.lireBoitePourApp({ vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' }, '/api/v2/inbox?page=1&per_page=20', UID);
const lireAnnonces = (m, suivi = {}) => m.f.ctx.fetchAllWardrobe((p) => m.f.ctx.vintedGetCookie('www.vinted.fr', p), Number(UID), 3, suivi, 'www.vinted.fr');
const TABLE_ANNONCES = { v: 1, version: 2, notions: { annonces: { routes: [
  { id: 'wardrobe-v2', hote: 'www', chemin: '/api/v2/wardrobe/{uid}/items', page: 'page', parPage: 'per_page' },
  { id: 'membres-v9', hote: 'www', chemin: '/api/v9/banc/membres/{uid}/articles', page: 'page', parPage: 'per_page' }],
  liste: ['items', 'resultats'], requis: { id: ['id', 'item_id'], title: ['title', 'name'] }, champs: { price: ['price'] }, mots: ['wardrobe', 'membres'] } } };

(async () => {
  console.log('\n── B1. La boîte : l’ancienne adresse répond 400, SA page en demande une autre');
  await essaie('B1', async () => {
    const m = monter({});
    await formeVue(m, NOUVELLE, FORME_FILS, { page: '', limit: '' });
    await pause(30);
    const st = (m.f.store.vrmRoutesEtat || {})[UID] || {};
    dit(!!(st.boite && st.boite.apprise && st.boite.apprise.chemin === NOUVELLE), 'B1. l’adresse que la page a demandée est APPRISE pour ce compte (chemin, noms des paramètres)', st);
    dit(!/4003|acheteur|Fil /.test(JSON.stringify(st)), 'B1. aucune valeur dans ce qui est appris', JSON.stringify(st).slice(0, 200));
    // Vinted rend encore l'ancienne une fois (promue), qui répond 400 : la couche passe à l'apprise DANS la même lecture.
    vm.runInContext(`chrome.storage.local.set({ vrmRoutesEtat: Object.assign({}, ${JSON.stringify(m.f.store.vrmRoutesEtat || {})}, { ['${UID}']: Object.assign({}, ${JSON.stringify(st)}, { at: Date.now(), boite: Object.assign({}, ${JSON.stringify(st.boite || {})}, { promue: 'www /api/v2/inbox' }) }) }) })`, m.f.ctx);
    await pause(10);
    const r = await lireBoite(m);
    const nv = m.req(/^\/messagerie-banc\/v9\/fils/), an = m.req(/\/api\/v2\/inbox/);
    dit(an === 1 && nv === 1, 'B1. une lecture : l’ancienne (400) puis UNE autre, l’apprise', { an, nv });
    dit(!!(r && r.ok && r.json && r.json.conversations && r.json.conversations.some((c) => String(c.id) === '4003')), 'B1. les messages sont LUS à la nouvelle adresse, sans rien demander', r);
    await m.f.ctx.storeHarvestRow(UID, 'inbox', r.json, 'www.vinted.fr');
    dit(m.ids() === '4001,4002,4003', 'B1. rangés (fusionnés par identité)', m.ids());
    dit(!m.geste(), 'B1. aucun message pour le vendeur (la reprise a réussi)', m.pannes());
    const d = (m.f.store.vrmDerives || [])[0] || {};
    dit(d.n === 'boite' && d.de === '/api/v2/inbox' && d.vers === NOUVELLE && d.ok === true && String(d.st) === '400', 'B1. le changement est noté « repris » (notion, ancienne → nouvelle, code)', m.f.store.vrmDerives);
    const fiche = m.f.ctx.derivesPourFiche(m.f.store.vrmDerives || []);
    dit(fiche.length === 1 && !/\d{4,}/.test(JSON.stringify(fiche.map((x) => [x.n, x.de, x.vers, x.st]))), 'B1. ce qui part dans la fiche du navigateur : des chemins faits de mots, aucune valeur', fiche);
    m.avance(26 * 3600e3);
    const a0 = m.req(/\/api\/v2\/inbox/);
    const r2 = await lireBoite(m);
    dit(r2 && r2.ok && m.req(/\/api\/v2\/inbox/) === a0, 'B1. le lendemain : l’ancienne n’est plus redemandée (repli tenu 7 jours), la nouvelle lue', { r2: !!(r2 && r2.ok), de_plus: m.req(/\/api\/v2\/inbox/) - a0 });
  });

  console.log('\n── B2. La boîte : l’ancienne répond 400, rien d’appris');
  await essaie('B2', async () => {
    const m = monter({});
    const avant = m.ids();
    const r = await lireBoite(m);
    dit(!!(r && r.ok === false && !r.json), 'B2. rien compris : « pas su » (jamais une boîte vide)', r);
    dit(m.ids() === avant, 'B2. rien rangé : la boîte d’avant reste entière', m.ids());
    dit(m.geste(), 'B2. UN geste simple pour le vendeur (la boîte, « geste ») — dit dès la 1re fois', m.pannes());
    const d = (m.f.store.vrmDerives || [])[0] || {};
    dit(d.n === 'boite' && d.ok === false && !d.vers, 'B2. le changement « pas repris » est noté pour le propriétaire', m.f.store.vrmDerives);
    const n0 = m.f.j.vinted.length;
    const r2 = await lireBoite(m);
    dit(m.f.j.vinted.length === n0 && r2 && r2.ok === false && /Ta boîte Vinted n’a pas répondu : VRM réessaie seul/.test(String(r2.raison || '')), 'B2. ensuite : rien ne part (aucune adresse devinée), la raison est le geste', { de_plus: m.f.j.vinted.length - n0, r2 });
  });

  console.log('\n── A1. Une table servie par vrm.center ajoute une route pour les annonces');
  await essaie('A1', async () => {
    const m = monter({ table: TABLE_ANNONCES });
    const t = await m.f.ctx.tableRoutes({ attendre: true });
    dit(t && t.source === 'servie' && t.notions.annonces.routes.length === 2, 'A1. la table servie est lue, validée, employée', t && { source: t.source, n: t.notions.annonces.routes.length });
    dit(!!(m.f.store.vrmRoutesTable && m.f.store.vrmRoutesTable.version === 2), 'A1. rangée dans chrome.storage.local (§4.9)', m.f.store.vrmRoutesTable);
    const w = await lireAnnonces(m);
    const lus = m.f.j.vinted.filter((x) => /^\/api\/v9\/banc\/membres\//.test(x.chemin)).map((x) => x.chemin);
    dit(lus.length === 1 && lus[0].startsWith(`/api/v9/banc/membres/${UID}/articles?`) && /page=1/.test(lus[0]) && /per_page=100/.test(lus[0]), 'A1. la route servie est demandée, avec SON n° et les paramètres de page', lus);
    const it = (w && w.items) || [];
    dit(it.length === 2 && it[0].id === 7001 && it[0].title === 'Article servi' && it[0].price && it[0].price.amount === '12.5' && it[1].price.amount === '20', 'A1. compris par les alias déclarés (`item_id`, `name`, prix en nombre ⇒ `{ amount }`)', it);
    const d = (m.f.store.vrmDerives || [])[0] || {};
    dit(d.n === 'annonces' && d.ok === true && /membres/.test(d.vers || ''), 'A1. le changement est noté « repris » pour le propriétaire', m.f.store.vrmDerives);
  });

  console.log('\n── A2. Un champ renommé (`id` → `itemId`)');
  await essaie('A2', async () => {
    const tab = JSON.parse(JSON.stringify(TABLE_ANNONCES)); tab.notions.annonces.requis.id.push('itemId');
    const m = monter({ wardrobe: 'renomme', table: tab });
    await m.f.ctx.tableRoutes({ attendre: true });
    const w = await lireAnnonces(m);
    const it = (w && w.items) || [];
    dit(it.length === 2 && it[0].id === 9001 && it[1].id === 9002 && it[0].price.currency_code === 'EUR', 'A2. lu par l’alias (`itemId`), l’identité posée sous `id`, le prix d’origine gardé', it);
  });

  console.log('\n── A3. Une forme imbriquée (la liste sous `data.listing.items`)');
  await essaie('A3', async () => {
    const m = monter({ wardrobe: 'imbrique' });
    const w = await lireAnnonces(m);
    const it = (w && w.items) || [];
    dit(it.length === 2 && it[0].id === 9101 && it[1].title === 'D', 'A3. la liste trouvée (chaque élément porte `id` et `title`), comprise', w);
  });

  console.log('\n── A4. Une forme inconnue (aucune identité)');
  await essaie('A4', async () => {
    const m = monter({ wardrobe: 'inconnue' });
    const avant = JSON.stringify(m.f.lignes[`harvest_${UID}_listings`] || null);
    const w = await lireAnnonces(m);
    dit(w === null, 'A4. « pas su » : null, jamais une liste (ni vide, ni amputée)', w);
    dit(JSON.stringify(m.f.lignes[`harvest_${UID}_listings`] || null) === avant, 'A4. rien n’est écrit');
    let n = 'pas appelé'; try { n = m.f.ctx.formeNotion('annonces', { items: [{ id: 1, title: 'a' }, { ref: 2, title: 'b' }] }, await m.f.ctx.tableRoutes()); } catch (e) { n = String(e); }
    dit(n === null, 'A4. une liste dont UN élément n’a pas d’identité n’est pas comprise (jamais amputée)', n);
  });

  console.log('\n── A5. Panne totale');
  await essaie('A5', async () => {
    const m = monter({ table: TABLE_ANNONCES, servie: 'panne' });
    await m.f.ctx.tableRoutes({ attendre: true });
    const w = await lireAnnonces(m);
    dit(w === null, 'A5. toutes les routes 404 : « pas su », rien écrit', w);
    const n = m.req(/wardrobe|membres/);
    dit(n === 2, 'A5. deux essais au plus (la route en vigueur, puis UNE autre) — jamais une adresse devinée', n);
    const d = (m.f.store.vrmDerives || [])[0] || {};
    dit(d.n === 'annonces' && d.ok === false, 'A5. le changement « pas repris » au propriétaire', m.f.store.vrmDerives);
    dit(!m.geste(), 'A5. aucun message au vendeur pour ses annonces (le propriétaire s’en occupe)', m.pannes());
  });

  console.log('\n── P. L’apprentissage en passant');
  await essaie('P', async () => {
    const m = monter({});
    const F = ['items[].id:number', 'items[].title:string', 'items[].price.amount:string'];
    await formeVue(m, `/api/v7/closet/${AUTRE}/items`, F); await pause(20);
    await formeVue(m, '/api/v7/catalog/items', F); await pause(20);
    await formeVue(m, `/api/v7/closet/${UID}/listings`, ['items[].id:number']); await pause(20);
    const st0 = JSON.stringify(((m.f.store.vrmRoutesEtat || {})[UID] || {}).annonces || null);
    dit(st0 === 'null' || !/closet|catalog/.test(st0), 'P. le dressing d’un AUTRE membre, un catalogue, une forme sans `title` : rien appris', st0);
    await m.f.envoyer({ kind: 'formeLecture', from: 'cancale-content', canal: 'douteux', domain: 'www.vinted.fr', h: 'www.vinted.fr', brut: `/api/v7/closet/${UID}/items`, q: { page: '' }, f: F, st: 200 }, SENDER); await pause(20);
    dit(!/closet/.test(JSON.stringify(((m.f.store.vrmRoutesEtat || {})[UID] || {}).annonces || null)), 'P. un canal douteux n’apprend rien');
    await formeVue(m, `/api/v7/closet/${UID}/items`, F, { page: '', per_page: '' }); await pause(20);
    const a = (((m.f.store.vrmRoutesEtat || {})[UID] || {}).annonces || {}).apprise || {};
    dit(a.chemin === '/api/v7/closet/{uid}/items' && a.page === 'page' && a.parPage === 'per_page', 'P. SON dressing : appris, son n° remplacé par `{uid}`', a);
    dit(!JSON.stringify(a).includes(UID), 'P. son n° n’est pas gardé dans la route');
  });

  console.log('\n── M. Les tables refusées');
  await essaie('M', async () => {
    const m = monter({});
    const V = (t) => { try { const x = m.f.ctx.validerTableRoutes(t, JSON.stringify(t).length); return x.table ? 'acceptee' : x.raison; } catch (e) { return String(e); } };
    const base = () => JSON.parse(JSON.stringify(TABLE_ANNONCES));
    const avec = (fn) => { const t = base(); fn(t.notions.annonces.routes[1], t); return t; };
    dit(V(base()) === 'acceptee', 'M. la table de A1 est acceptée');
    dit(V(avec((r) => { r.methode = 'POST'; })) !== 'acceptee', 'M. une MÉTHODE (POST) : refusée (une lecture est un GET écrit dans le code)');
    dit(V(avec((r) => { r.chemin = '/api/v2/items/{uid}/delete'; })) !== 'acceptee' && V(avec((r) => { r.chemin = '/api/v2/conversations/replies'; })) !== 'acceptee', 'M. un chemin d’écriture (delete, replies) : refusé');
    dit(V(avec((r) => { r.hote = 'evil.example.com'; })) !== 'acceptee' && V(avec((r) => { r.chemin = 'https://evil.example.com/x'; })) !== 'acceptee', 'M. un autre hôte : refusé');
    dit(V(avec((r) => { r.chemin = '/api/../admin'; })) !== 'acceptee' && V(avec((r) => { r.chemin = '/api/v2/{id}/items'; })) !== 'acceptee', 'M. « .. » ou une case inconnue : refusé');
    dit(V(avec((r, t) => { t.notions.ecritures = t.notions.annonces; })) !== 'acceptee', 'M. une notion inconnue : refusée');
    dit(V(avec((r, t) => { t.notions.annonces.requis = { title: ['title'] }; })) !== 'acceptee', 'M. une notion sans identité requise : refusée');
    dit(V(avec((r, t) => { t.garde = false; })) !== 'acceptee', 'M. une clé inconnue (un garde-fou) : refusée');
    const gros = base(); gros.notions.annonces.routes[1].fixes = { a: 'b' }; const t20 = JSON.stringify(gros) + ' '.repeat(20000);
    let x = null; try { x = m.f.ctx.validerTableRoutes(gros, t20.length); } catch (e) { x = { raison: String(e) }; }
    dit(!!(x && !x.table && x.raison === 'taille'), 'M. 20 Ko : refusée', x);
    // Servies pour de vrai : une écriture, puis 20 Ko, puis injoignable ⇒ la copie intégrée, rien rangé.
    for (const [quoi, table] of [['une écriture', avec((r) => { r.chemin = '/api/v2/items/{uid}/delete'; })], ['20 Ko', t20], ['du code', 'fetch("/x")'], ['injoignable', 'injoignable']]) {
      const m2 = monter({ table });
      const t = await m2.f.ctx.tableRoutes({ attendre: true });
      dit(t && t.source === 'integree' && t.notions.annonces.routes.length === 1 && !m2.f.store.vrmRoutesTable?.table && m2.f.j.tables === 1, `M. servie (${quoi}) : la copie intégrée, rien rangé`, t && { source: t.source, rangee: m2.f.store.vrmRoutesTable });
    }
    const pub = JSON.parse(fs.readFileSync(path.join(RACINE, 'public', 'vinted-routes.json'), 'utf8'));
    dit(V(pub) === 'acceptee', 'M. public/vinted-routes.json (servi par vrm.center) passe le schéma de l’extension', V(pub));
    const src = fs.readFileSync(SRC, 'utf8');
    const appels = src.split('\n').filter((l) => /\blireNotion\(|lireBoiteAdaptee\(/.test(l) && !/^\s*(async )?function/.test(l) && !/^\s*\/\//.test(l));
    dit(appels.length >= 4 && appels.every((l) => !/POST|PUT|DELETE|PATCH|vintedPage\(/.test(l)), 'M. la couche ne sert que des lectures (GET : vintedGet, vintedGetCookie, lire) — aucune écriture', appels.map((l) => l.trim().slice(0, 120)));
  });

  console.log('\n── S. La sonde des captures (serveur)');
  await essaie('S', async () => {
    const sc = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'sonde-captures.js')).href);
    const T0 = Date.parse('2026-12-19T18:00:00.000Z'), H = 3600e3;
    const lignes = [], reponses = [], diags = [];
    for (const [i, uid] of ['101', '102', '103'].entries()) {
      for (const suf of ['profile', 'listings', 'inbox']) lignes.push({ id: `harvest_${uid}_${suf}`, owner: 'o' + i, cap: new Date(T0 - (suf === 'inbox' ? (i === 0 ? 15 * 60e3 : 3 * H) : 20 * 60e3)).toISOString() });
      // L'ancienne adresse ré-essayée UNE fois par jour et par compte (17, 18, 19 déc.), la dernière à 17 h 58.
      reponses.push({ id: `harvest_${uid}_seen_urls`, owner: 'o' + i, rep: { 'GET /api/v2/inbox': { st: 404, at: new Date(T0 - (2 - i) * 24 * H - 2 * 60e3).toISOString() } } });
    }
    diags.push({ id: 'ext_appareil_aaaa', owner: 'o0', diag: {}, dv: [{ n: 'boite', de: '/api/v2/inbox', vers: NOUVELLE, st: '404', ok: true, at: T0 - H }, { n: 'annonces', de: '/api/v2/wardrobe/{n}/items', vers: null, st: '404', ok: false, at: T0 - 2 * H }] });
    const j = sc.jugerCaptures({ lignes, reponses, diags, maintenant: T0 });
    dit(j && j.types.boite.etat === 'ok' && !j.problemes.some((p) => (p.types || []).includes('boite') || p.type === 'boite'), 'S. l’ancienne boîte ré-essayée (404 sur 3 comptes) pendant que les messages arrivent : AUCUNE alerte (la panne du 19 déc.)', j && j.problemes);
    dit(j && j.adresses.some((a) => a.cle === 'GET /api/v2/inbox'), 'S. l’adresse morte reste visible au propriétaire', j && j.adresses);
    const etat = sc.etatApres({}, j, [], '2026-12-19');
    const pro = sc.capturesProprietaire(etat, T0);
    dit(pro && Array.isArray(pro.changements) && pro.changements.some((c) => c.notion === 'boite' && c.repris && c.vers === NOUVELLE) && pro.changements.some((c) => c.notion === 'annonces' && !c.repris), 'S. « Changements de Vinted » : au propriétaire, repris ou non', pro && pro.changements);
    const pub = sc.capturesPubliques(etat, T0);
    dit(pub && !JSON.stringify(pub).match(/inbox|wardrobe|messagerie|404|changements/), 'S. la projection publique (/api/sante, TOUS les vendeurs) : ni adresse, ni code, ni changement', pub);
    const t = sc.texteProblemes([{ sorte: 'adresse', adresse: 'GET /api/v2/inbox', st: 404, comptes: 3, types: ['boite'] }]);
    const mail = sc.mailSonde(t);
    dit(!/tout va bien/i.test(mail.texte) && /Lectures de Vinted/.test(mail.texte), 'S. l’e-mail ne dit plus « Tout va bien ? » à côté d’une alerte', mail.texte.slice(-300));
    // L'alerte du propriétaire part UNE fois quand la boîte est vraiment muette, et jamais à un vendeur : `alerter` reçoit
    // le signal, `ship-reminders` le remet au propriétaire de l'installation seul (vérifié dans son code).
    const sr = fs.readFileSync(path.join(RACINE, 'api', 'ship-reminders.js'), 'utf8');
    dit(/alerter: \(signal\) => \(_bancSondeCaptures\.alerter \? _bancSondeCaptures\.alerter\(signal, proprietaire\) : alerterProduction\(proprietaire,/.test(sr), 'S. l’alerte technique ne part qu’au propriétaire de l’installation (`alerterProduction(proprietaire, …)`)');
    const lignes2 = lignes.map((l) => (/_inbox$/.test(l.id) ? { ...l, cap: new Date(T0 - 30 * H).toISOString() } : l));
    const j2 = sc.jugerCaptures({ lignes: lignes2, reponses, diags, maintenant: T0 });
    const pousses = [];
    const passe = (prec) => sc.passageSondeCaptures({ maintenant: T0, jourDe: () => '2026-12-19', lireLignes: async () => lignes2, lireReponses: async () => reponses, lireDiags: async () => diags, lireEtat: async () => prec, ecrireEtat: async (p, e) => { passe.dernier = e; return true; }, alerter: async (s) => { pousses.push(s); return { notifiees: 1 }; }, courriel: async () => null });
    await passe(null); await passe(passe.dernier);
    dit(j2 && j2.types.boite.etat === 'panne' && pousses.length === 1, 'S. la boîte vraiment muette (30 h) : UNE alerte au propriétaire, pas deux', { etat: j2 && j2.types.boite.etat, pousses: pousses.length });
  });

  console.log('\n── U. Le message du vendeur (src/lectureUtilisateur.js) et la panne des autres');
  await essaie('U', async () => {
    const u = await import(pathToFileURL(path.join(RACINE, 'src', 'lectureUtilisateur.js')).href);
    const P = (cle, code, chemin) => ({ cle, code, chemin, signature: `${cle}|${code}|${chemin}` });
    const tech = [P('boite', '404', '/api/v2/inbox'), P('commandes_sold', '404', '/api/v2/my_orders'), P('lecture_annonces', '404', '/api/v2/wardrobe/{n}/items')];
    dit(u.messageLectureUtilisateur(tech, { heure: 12, dites: [] }).message === null, 'U1. un code, une adresse, une autre notion : RIEN pour le vendeur (au propriétaire seul)');
    const g = [P('boite', 'geste', '/inbox')];
    const r1 = u.messageLectureUtilisateur(g, { heure: 12, dites: [] });
    dit(!!(r1.message && r1.message.cle === 'fraicheur.boiteGeste'), 'U2. la boîte sans reprise : UN message', r1);
    const texteFr = (fs.readFileSync(path.join(RACINE, 'src', 'i18n', 'langues', 'fr-accueil.js'), 'utf8').match(/"fraicheur\.boiteGeste": "([^"]+)"/) || [])[1] || '';
    dit(/Ouvre Vinted : VRM relit tes messages seul/.test(texteFr) && !/\d{3}|\/api|code/i.test(texteFr), 'U2. en mots simples, le geste, aucun code ni adresse', texteFr);
    dit(u.messageLectureUtilisateur(g, { heure: 12, dites: r1.dites }).message === null, 'U3. une fois par incident (pas redit)');
    const nuit = u.messageLectureUtilisateur(g, { heure: 23, dites: [] });
    dit(nuit.message === null && !nuit.dites.length && u.messageLectureUtilisateur(g, { heure: 3, dites: [] }).message === null, 'U4. jamais la nuit (et rien marqué « dit » : il l’aura le matin)', nuit);
    const fini = u.messageLectureUtilisateur([], { heure: 12, dites: r1.dites });
    dit(fini.message === null && fini.dites.length === 0 && !!u.messageLectureUtilisateur(g, { heure: 12, dites: fini.dites }).message, 'U5. reparti ⇒ oublié (silence) ; une nouvelle panne plus tard est redite une fois', fini);
    const el = await import(pathToFileURL(path.join(RACINE, 'src', 'etatLecture.js')).href);
    const T0 = Date.parse('2026-12-19T18:00:00.000Z');
    const captures = { perime: false, pannes: [{ type: 'favoris', depuis: '2026-12-17T21:00:00.000Z' }] };
    const frais = el.etatLecture({ type: 'favoris', comptes: [{ uid: '101', nom: 'a' }], lus: { 101: T0 - 3600e3 }, captures, maintenant: T0 });
    const muet = el.etatLecture({ type: 'favoris', comptes: [{ uid: '101', nom: 'a' }], lus: { 101: T0 - 50 * 3600e3 }, captures, maintenant: T0 });
    dit(frais === null && muet && muet.cle === 'panne', 'U6. la panne vue sur tous les comptes n’est dite qu’au vendeur dont les données ne sont plus lues', { frais, muet });
  });

  console.log(`\n${ko ? '❌' : '✅'} ${ok} contrôle(s) bon(s), ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
