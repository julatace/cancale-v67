require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES GESTES DE L'EXTENSION, DE BOUT EN BOUT » (19 déc.)
//
//  Julien, 19 déc. : « quand tu fais une republication, ça doit marcher […] sauf si tu fais ça » — chaque cas finit comme
//  attendu, chaque exception dit pourquoi et quoi faire. Un VRAI Chromium, la VRAIE extension MV3, un onglet vinted.fr
//  réel (faux site servi en local par `_e2e-monde.cjs`, rien ne sort). Les écritures de Vinted sont servies À LA FORME
//  RÉELLE (reprise de audit-repub-requetes-vintex, mesurée chez Vintex) : lecture de l'annonce, attributs, photos
//  (multipart), brouillon, suppression, completion, relecture du dressing ; modification en place (PUT) ; bordereau.
//  Le geste part par la MÊME entrée que la commande de l'app (`executerCommande`, cf. src/agir) — c'est l'extension
//  qui choisit l'onglet, la garde, le plafond, les pauses.
//
//  Ce qui est jugé, sur les REQUÊTES REÇUES par le faux Vinted :
//    · le bon compte (cookie de l'onglet), aucun `Authorization`, tout depuis la page ;
//    · l'ordre coffre → brouillon → suppression → mise en ligne (le coffre écrit AVANT la première écriture chez Vinted) ;
//    · le N° porté par la republication ;
//    · les pauses tirées au hasard, jamais fixes (deux republications ⇒ des écarts différents) ;
//    · les trois modes : en ligne → en ligne, en ligne → brouillon (rien supprimé), valider un brouillon ;
//    · les exceptions : pas d'onglet vinted.fr, autre compte dans l'onglet, brouillon refusé (422, 429, 403), photo refusée,
//      captcha (DataDome), plafond plein, fond tué en pleine republication — rien supprimé, la raison dite.
//    · modifier le prix (PUT en place, relu) ; le bordereau (PDF) ; aucune erreur non rattrapée.
//
//  Usage : node scripts/bancs/extension-gestes.cjs [--seul R,P] — port 4941 (`BANC_PORT`), `BANC_EXT` : une autre extension.
//  Données INVENTÉES (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4941;
const EXT0 = path.resolve(process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension'));
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const SEULS = arg('--seul') ? arg('--seul').split(',') : null;
const veut = (n) => !SEULS || SEULS.includes(n);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ko = 0, ok = 0; const constats = []; const matrice = [];
const dit = (bon, quoi, det) => { matrice.push([bon ? 'ok' : 'KO', quoi]); if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 600) : ''}`); } };
const constat = (bon, quoi, det) => { if (process.env.BANC_STRICT) return dit(bon, quoi, det); matrice.push([bon ? 'ok' : 'constat', quoi]); if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { constats.push(quoi); console.log(`  ⚠️  CONSTAT ${quoi} — ${String(det || '').slice(0, 500)}`); } };
const attendreQue = async (fn, ms, pas = 300) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn().catch(() => null); if (v) return v; await attendre(pas); } return null; };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ext-gestes-'));
const extId = (dir) => crypto.createHash('sha256').update(path.resolve(dir)).digest('hex').slice(0, 32).split('').map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');

// ── Données inventées ───────────────────────────────────────────────────────
const U = { id: 'cccccccc-0000-4000-8000-000000000003', email: 'gestes@exemple.test', mdp: 'mot-de-passe-gestes' };
const ilYa = (j) => Math.floor((Date.now() - j * 86400e3) / 1000);
const BASE = 94010000;
const COMPTES = {
  401: { login: 'gestes_a', annonces: Array.from({ length: 16 }, (_, i) => ({ id: BASE + i, titre: `Nike Air Max 1 (gestes ${i + 1})`, prix: 60 + i, cree: ilYa(40 + i) })), ventes: [{ tx: 9401001, titre: 'Adidas Samba vendue', prix: 70, itemId: BASE + 900 }] },
  402: { login: 'gestes_b', annonces: [{ id: BASE + 500, titre: 'Puma Suede (autre compte)', prix: 40, cree: ilYa(10) }], ventes: [] },
};
const NUM = (i) => String(41 + i);
// Ses photos, à la forme des adresses de Vinted (un dossier par photo) — les mêmes dans le dressing, la fiche et le coffre.
const photosDe = (a) => [1, 2, 3].map((k) => `https://images1.vinted.net/t/0${k}_00${(a.id % 4096).toString(16)}_Banc${a.id}${k}/f800/17000000${k}.jpeg?s=banc`);
for (const c of Object.values(COMPTES)) for (const a of c.annonces) a.photos = photosDe(a);   // le N° écrit sur le carton de l'annonce BASE+i

// ── Le faux Vinted des écritures (forme réelle) ─────────────────────────────
// Les conversations d'offres (inventées) : une offre EN ATTENTE de l'acheteuse 9901 sur CET article.
const CONVS = {
  7001: { uid: '401', tx: 8801, oid: 6601, item: BASE + 12, prix: 50, etat: 10 },   // accepter
  7002: { uid: '401', tx: 8802, oid: 6602, item: BASE + 13, prix: 30, etat: 10 },   // refuser
  7003: { uid: '401', tx: 8803, oid: 6603, item: BASE + 15, prix: 40, etat: 10 },   // contre-offre
  7004: { uid: '401', tx: 8804, oid: 6604, item: BASE + 14, prix: 55, etat: 10 },   // vendue ailleurs : jamais acceptée
};
// La vente du compte 401 (sa conversation : n° de transaction + 1, comme la liste des ventes le dit).
const VENTE = { tx: 9401001, conv: 9401002, item: BASE + 900, ship: 5501 };
const V = { expedie: false, commandes: 0, photosN: 500, brouillons: {}, prochainBrouillon: 88001, refus: {}, masquees: {}, bordereaux: 0 };
const modele = (a, uid) => ({ item: { id: a.id, title: a.titre, description: 'Très bon état, boîte d’origine, portées deux fois.', price: String(Number(a.prix).toFixed(1)), currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: (a.photos || [1]).map((_, k) => ({ id: a.id * 10 + k, orientation: 0 })), user_id: Number(uid), is_draft: false } });
function vintedPlus({ m, p, corps, uid, c }) {
  const annonce = (id) => (c.annonces || []).find((x) => String(x.id) === String(id));
  let mm;
  if (m === 'GET' && (mm = /^\/api\/v2\/item_upload\/items\/(\d+)$/.exec(p))) {
    const a = annonce(mm[1]);
    if (a) return { status: 200, body: modele({ ...a, prix: M.st.prix[a.id] }, uid) };
    const b = V.brouillons[mm[1]];
    if (b && b.uid === uid) return { status: 200, body: { item: { id: Number(mm[1]), is_draft: !b.publie, title: b.titre } } };
    return { status: 404, body: { code: 404, message: 'not found' } };
  }
  if (m === 'GET' && (mm = /^\/api\/v2\/conversations\/(\d+)$/.exec(p))) {
    const cv = CONVS[mm[1]];
    if (!cv || cv.uid !== uid) return { status: 404, body: { code: 404 } };
    const msgs = [{ id: Number(mm[1]) * 10, entity_type: 'offer_request_message', created_at_ts: new Date(Date.now() - 3600e3).toISOString(),
      entity: { user_id: 9901, status: cv.etat, status_title: cv.etat === 10 ? '' : cv.etat === 20 ? 'Offre acceptée' : 'Offre refusée', price: { amount: cv.prix.toFixed(1), currency_code: 'EUR' }, transaction_id: cv.tx, offer_request_id: cv.oid, current: true } }]
      .concat((cv.contre || []).map((x, k) => ({ id: Number(mm[1]) * 10 + 1 + k, entity_type: 'offer_message', created_at_ts: new Date().toISOString(), entity: { user_id: Number(uid), price: { amount: x.toFixed(1), currency_code: 'EUR' }, transaction_id: cv.tx } })));
    return { status: 200, body: { conversation: { id: Number(mm[1]), opposite_user: { id: 9901, login: 'acheteuse_banc' }, transaction: { id: cv.tx, item_id: cv.item, status: 0 }, messages: msgs } } };
  }
  if (m === 'PUT' && (mm = /^\/api\/v2\/transactions\/(\d+)\/offer_requests\/(\d+)\/(accept|reject)$/.exec(p))) {
    const cv = Object.values(CONVS).find((x) => String(x.tx) === mm[1] && String(x.oid) === mm[2]);
    if (!cv || cv.uid !== uid || cv.etat !== 10) return { status: 422, body: { code: 422, message: 'offre plus en attente' } };
    cv.etat = mm[3] === 'accept' ? 20 : 30; cv.repondu = (cv.repondu || 0) + 1;
    return { status: 200, body: { offer_request: { id: cv.oid, status: cv.etat } } };
  }
  if (m === 'POST' && (mm = /^\/api\/v2\/transactions\/(\d+)\/offers$/.exec(p))) {
    const cv = Object.values(CONVS).find((x) => String(x.tx) === mm[1]);
    if (!cv || cv.uid !== uid) return { status: 404, body: { code: 404 } };
    let px = null; try { const b = JSON.parse(corps); px = Number(b.offer && b.offer.price); } catch (_) {}
    cv.contre = (cv.contre || []).concat([px]);
    return { status: 200, body: { offer: { id: 7700 + cv.contre.length, price: { amount: String(px), currency_code: 'EUR' } } } };
  }
  if (m === 'PUT' && (mm = /^\/api\/v2\/items\/(\d+)\/is_hidden$/.exec(p))) {
    const a = annonce(mm[1]);
    if (!a) return { status: 404, body: { code: 404 } };
    let h = null; try { h = JSON.parse(corps).is_hidden; } catch (_) {}
    V.masquees[mm[1]] = h === true;
    return { status: 200, body: { item: { id: a.id, is_hidden: h === true } } };
  }
  if (m === 'GET' && p === `/api/v2/transactions/${VENTE.tx}`) {
    if (uid !== '401') return { status: 404, body: { code: 404 } };
    return { status: 200, body: { transaction: { id: VENTE.tx, item_id: VENTE.item, /* un NOMBRE, comme Vinted (la vigie de forme, 5.774, met les bordereaux en pause sinon) */ status: 230, status_title: V.expedie ? 'Bordereau envoyé au vendeur' : 'Paiement validé', conversation_id: VENTE.conv, user_side: 'seller', shipment: V.expedie ? { id: VENTE.ship, status: 10 } : null, order: { items: [{ id: VENTE.item }] } } } };
  }
  if (m === 'PUT' && p === `/api/v2/transactions/${VENTE.tx}/shipment/order`) {
    if (uid !== '401') return { status: 403, body: { code: 403 } };
    V.commandes++; if (V.expedie) return { status: 409, body: { code: 409, message: 'déjà commandé' } };
    V.expedie = true; return { status: 200, body: { shipment: { id: VENTE.ship } } };
  }
  if (m === 'GET' && p === `/api/v2/shipments/${VENTE.ship}/label_url`) {
    if (uid !== '401' || !V.expedie) return { status: 404, body: { code: 404 } };
    return { status: 200, body: { label_url: `https://images1.vinted.net/shipment_labels/${VENTE.ship}/label.pdf?s=banc` } };
  }
  if (m === 'POST' && p === '/api/v2/item_upload/attributes') return { status: 200, body: { attributes: [] } };
  if (m === 'POST' && p === '/api/v2/photos') {
    V.photosN++;
    if (V.refus.photo && V.photosN % 2 === 0) return { status: V.refus.photo, body: { code: 99, message: 'photo refusée' } };
    return { status: 200, body: { id: V.photosN, orientation: 0, ai_detected: false, c2pa_read_error: 'other', digital_source_type: [] } };
  }
  if (m === 'POST' && p === '/api/v2/item_upload/drafts') {
    if (V.refus.brouillon) return { status: V.refus.brouillon, body: { code: V.refus.brouillon, message: V.refus.brouillon === 422 ? 'Description trop courte' : 'Too Many Requests' } };
    let d = {}; try { d = JSON.parse(corps).draft || {}; } catch (_) {}
    const id = String(V.prochainBrouillon++);
    V.brouillons[id] = { t: Date.now(), uid, titre: d.title, prix: d.price && typeof d.price === 'object' ? d.price.amount : d.price, photos: (d.assigned_photos || []).length, publie: false };
    return { status: 200, body: { draft: { id: Number(id) } } };
  }
  if (m === 'POST' && (mm = /^\/api\/v2\/items\/(\d+)\/delete$/.exec(p))) {
    const i = (c.annonces || []).findIndex((x) => String(x.id) === mm[1]);
    if (i < 0) return { status: 404, body: { code: 404 } };
    c.annonces.splice(i, 1);
    return { status: 200, body: {} };
  }
  if (m === 'POST' && (mm = /^\/api\/v2\/item_upload\/drafts\/(\d+)\/completion$/.exec(p))) {
    const b = V.brouillons[mm[1]];
    if (!b || b.uid !== uid) return { status: 404, body: { code: 404 } };
    b.publie = true;
    c.annonces.unshift({ id: Number(mm[1]), titre: b.titre, prix: Number(b.prix), cree: Math.floor(Date.now() / 1000), photos: b.urls });
    M.st.prix[Number(mm[1])] = Number(b.prix);
    return { status: 200, body: { item: { id: Number(mm[1]) } } };
  }
  return null;
}
// Les PAGES de Vinted que l'extension touche (forme minimale, libellés réels) : la conversation d'une offre (« Accepter »,
//   « Refuser », « Faire une offre » → sa fenêtre, « Proposer »), la page d'une annonce (« Masquer » / « Afficher »). C'est la
//   PAGE qui envoie la requête quand VRM touche le bouton (comme vinted.fr), avec son jeton ; VRM lit la réponse.
function pagePlus(p, req, url, uid) {
  let mm = /^\/inbox\/(\d+)\/?$/.exec(p);
  if (mm && CONVS[mm[1]] && CONVS[mm[1]].uid === uid) {
    const cv = CONVS[mm[1]];
    const attente = cv.etat === 10;
    return { titre: 'Messages', corps: `<section id="fil" data-conv="${mm[1]}"><p>acheteuse_banc t'a fait une offre : ${cv.prix},00 €</p>${cv.etat === 20 ? '<p>Offre acceptée</p>' : cv.etat === 30 ? '<p>Offre refusée</p>' : ''}${(cv.contre || []).map((x) => `<p>Ton offre : ${x},00 €</p>`).join('')}</section>
${attente ? '<div id="boutons"><button data-testid="offer-accept">Accepter</button> <button data-testid="offer-decline">Refuser</button></div>' : ''}<button data-testid="make-offer">Faire une offre</button>
<script>(function(){
  const C = ${JSON.stringify({ conv: Number(mm[1]), tx: cv.tx, oid: cv.oid })};
  const jeton = () => (document.querySelector('meta[name="csrf-token"]') || {}).content || '';
  const ecrire = (m, u, b) => window.fetch(u, { method: m, credentials: 'include', headers: { 'content-type': 'application/json', 'x-csrf-token': jeton() }, body: b ? JSON.stringify(b) : undefined });
  const fil = document.getElementById('fil'), dire = (t) => { const x = document.createElement('p'); x.textContent = t; fil.appendChild(x); };
  const rep = (quoi) => async () => { const r = await ecrire('PUT', '/api/v2/transactions/' + C.tx + '/offer_requests/' + C.oid + '/' + quoi); if (r.ok) { const b = document.getElementById('boutons'); if (b) b.remove(); dire(quoi === 'accept' ? 'Offre acceptée' : 'Offre refusée'); } };
  const a = document.querySelector('[data-testid=offer-accept]'), d = document.querySelector('[data-testid=offer-decline]');
  if (a) a.onclick = rep('accept'); if (d) d.onclick = rep('reject');
  document.querySelector('[data-testid=make-offer]').onclick = () => {
    const dl = document.createElement('div'); dl.setAttribute('role', 'dialog'); dl.setAttribute('aria-modal', 'true');
    dl.innerHTML = '<label>Prix <input name="price" inputmode="decimal"></label> <button data-testid="offer-submit">Proposer</button> <button data-testid="offer-close">Fermer</button>';
    document.body.appendChild(dl);
    dl.querySelector('[data-testid=offer-close]').onclick = () => dl.remove();
    dl.querySelector('[data-testid=offer-submit]').onclick = async () => { const v = String(dl.querySelector('input').value || '').replace(',', '.'); const r = await ecrire('POST', '/api/v2/transactions/' + C.tx + '/offers', { offer: { price: v, currency: 'EUR' } }); if (r.ok) { dl.remove(); dire('Ton offre : ' + Number(v).toFixed(2).replace('.', ',') + ' €'); } };
  };
})();</script>` };
  }
  if (p === `/inbox/${VENTE.conv}` && uid === '401') {
    return { titre: 'Messages', corps: `<section id="fil"><p>Adidas Samba vendue — ${V.expedie ? 'Bordereau envoyé au vendeur' : 'Paiement validé'}</p></section>${V.expedie ? '' : '<button data-testid="shipping-label">Obtenir le bordereau</button>'}
<script>(function(){ const b = document.querySelector('[data-testid=shipping-label]'); if (!b) return;
  b.onclick = async () => { const r = await window.fetch('/api/v2/transactions/${VENTE.tx}/shipment/order', { method: 'PUT', credentials: 'include', headers: { 'content-type': 'application/json', 'x-csrf-token': (document.querySelector('meta[name="csrf-token"]') || {}).content || '' }, body: JSON.stringify({ seller_address_id: 777 }) }); if (r.ok) b.remove(); };
})();</script>` };
  }
  mm = /^\/items\/(\d+)(?:-[^/]*)?\/?$/.exec(p);
  const c = uid && COMPTES[uid], a = c && mm && c.annonces.find((x) => String(x.id) === mm[1]);
  if (a) {
    const h = V.masquees[mm[1]] === true;
    return { titre: a.titre, corps: `<h1>${a.titre}</h1><p>${M.st.prix[a.id]},00 €</p><button id="vis" data-testid="${h ? 'item-show' : 'item-hide'}">${h ? 'Afficher' : 'Masquer'}</button>
<script>(function(){
  const b = document.getElementById('vis'); let cache = ${h};
  b.onclick = async () => { const r = await window.fetch('/api/v2/items/${a.id}/is_hidden', { method: 'PUT', credentials: 'include', headers: { 'content-type': 'application/json', 'x-csrf-token': (document.querySelector('meta[name="csrf-token"]') || {}).content || '' }, body: JSON.stringify({ is_hidden: !cache }) });
    if (r.ok) { cache = !cache; b.textContent = cache ? 'Afficher' : 'Masquer'; b.setAttribute('data-testid', cache ? 'item-show' : 'item-hide'); } };
})();</script>` };
  }
  return null;
}
let M = null;

// ── Chromium + extension ────────────────────────────────────────────────────
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
function lancer(udd, ext) {
  const args = ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader',
    '--enable-unsafe-extension-debugging', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`];
  return pw.chromium.launchPersistentContext(udd, { executablePath: CHROME, headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport: { width: 1512, height: 950 }, args });
}
let ID = '';
async function sw(ctx, ms = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    for (const s of ctx.serviceWorkers().filter((x) => x.url().startsWith(`chrome-extension://${ID}/`)).reverse()) {
      const pret = await Promise.race([s.evaluate(() => {
        if (typeof chrome === 'undefined' || !chrome.storage || typeof authToken !== 'function') return false;
        if (!self.__erreursBanc) { self.__erreursBanc = []; self.addEventListener('unhandledrejection', (e) => self.__erreursBanc.push('rejet: ' + String((e && e.reason && (e.reason.stack || e.reason.message || e.reason)) || e).slice(0, 300))); self.addEventListener('error', (e) => self.__erreursBanc.push('error: ' + String(e && e.message).slice(0, 200))); }
        return true;
      }).catch(() => false), attendre(1500).then(() => false)]);
      if (pret) return s;
    }
    await attendre(200);
  }
  return null;
}
const dansSW = async (ctx, fn, a) => { const s = await sw(ctx, 10000); if (!s) return { erreur: 'pas de service worker' }; return s.evaluate(fn, a).catch((e) => ({ erreur: String(e.message || e).slice(0, 300) })); };
const erreursSW = [], erreursPages = [];
const releverErreursSW = async (ctx) => { const l = await dansSW(ctx, () => { const l = self.__erreursBanc || []; self.__erreursBanc = []; return l; }); if (Array.isArray(l)) erreursSW.push(...l); };
// « Le temps a passé » pour la DISCRÉTION seulement (l'attente après l'ouverture de Vinted, l'espace entre deux gestes) :
// les gardes (pause, prudence, plafond, compte de l'onglet) ne sont jamais touchées ici.
const tempsPasse = (ctx) => dansSW(ctx, async () => {
  const m = (await chrome.storage.local.get('vrmOuverture')).vrmOuverture || {};
  for (const k of Object.keys(m)) { m[k].depuis = Date.now() - 3600000; m[k].vu = Date.now(); }
  await chrome.storage.local.set({ vrmOuverture: m });
  await chrome.storage.local.remove(['vrmPrixAttSuivant', 'vrmRepubDernier', 'vrmGesteDernier']);
});
// La mémoire des LECTURES seulement (budget de lecture, dernière visite) : « une heure plus tard », pour qu'une relecture ait lieu.
const oublierLectures = (ctx) => dansSW(ctx, async () => { const k = Object.keys(await chrome.storage.local.get(null)).filter((x) => /moisson|harvest|budget|Lecture|lastActiveFetch|RetourVinted|CaptureComplete|DerniereVisite|CmdConnus/i.test(x)); await chrome.storage.local.remove(k); return k; });
// Entre deux cas : « le lendemain » — les arrêts posés par le cas d'avant (pause, frein, prudence, vérification, plafond) levés,
//   pour que chaque cas se juge SEUL. Le code de l'extension n'est pas touché : chaque cas pose et vérifie SA garde lui-même.
const lendemain = (ctx) => dansSW(ctx, async () => {
  const s = (await chrome.storage.local.get('vrmSecu')).vrmSecu;
  if (s && s.comptes) { for (const k of Object.keys(s.comptes)) if (s.comptes[k]) { s.comptes[k].robot = null; s.comptes[k].prudence = null; } await chrome.storage.local.set({ vrmSecu: s }); }
  const k = Object.keys(await chrome.storage.local.get(null)).filter((x) => /^vrm(PauseVinted|Captcha|FreinRepub|Actions|Prudence)/i.test(x));
  // (27 déc.) L'empreinte « déjà écrit à l'identique » (`vrmEcritsEmpreintes`, <ecriture-si-change>) ne vaut qu'UNE heure : le lendemain,
  //   elle est périmée — un bordereau dont la ligne a disparu de la base (B2) se range de nouveau.
  await chrome.storage.local.remove([...k, 'vrmEcritsEmpreintes']);
});
// Les pauses que l'extension TIRE elle-même avant chaque requête d'une republication (`__vrmPausesVues`, son propre relevé).
const pausesDebut = (ctx) => dansSW(ctx, () => { self.__vrmPausesVues = []; return true; });
const pausesLues = (ctx) => dansSW(ctx, () => (Array.isArray(self.__vrmPausesVues) ? self.__vrmPausesVues.filter((x) => /^repubpage_/.test(x[0])) : null));
const ecritsVinted = (depuis) => M.st.vinted.filter((e) => !e.site && e.t >= depuis && e.m !== 'GET');
const lettre = (e) => (e.m === 'GET' && /item_upload\/items\/\d+$/.test(e.p) ? 'L' : /attributes$/.test(e.p) ? 'A' : /\/photos$/.test(e.p) ? 'P' : /completion$/.test(e.p) ? 'M' : /drafts$/.test(e.p) ? 'B' : /delete$/.test(e.p) ? 'S' : /wardrobe/.test(e.p) ? 'W' : '?');
const seqDepuis = (depuis) => M.st.vinted.filter((e) => !e.site && e.t >= depuis && (e.m !== 'GET' || /item_upload\/items\/\d+$/.test(e.p))).map(lettre).join('');
const ligne = (id) => M.ligne(id);
const coffreEcritA = (uid, id, depuis) => { const l = M.st.ecritures.filter((e) => e.id === `coffre_${uid}_${id}` && e.at >= depuis); return l.length ? l[0].at : null; };
// La commande de l'app, par SON entrée (`commandeRepubMode`, le même objet que l'app envoie).
const republier = (ctx, uid, id, mode, extra = {}) => dansSW(ctx, async (a) => {
  const cmd = Object.assign(commandeRepubMode(a.uid, { id: a.id, mode: a.mode || undefined }, { num: a.num }), a.extra || {});
  try { return await executerCommande(cmd); } catch (e) { return { erreur: String(e && e.message || e) }; }
}, { uid, id: String(id), mode, num: extra.num, extra: extra.cmd });
// La mise en ligne planifiée (SON délai, 2 min par défaut depuis le 31 déc.) : l'heure avancée, puis le minuteur de l'extension lui-même.
const publierMaintenant = (ctx) => dansSW(ctx, async () => {
  const a = (await chrome.storage.local.get('vrmRepubAttente')).vrmRepubAttente || {};
  const delais = Object.values(a).map((x) => Number(x.du) - Number(x.at || x.lance || 0)).filter((x) => x > 0);
  for (const k of Object.keys(a)) a[k].du = Date.now() - 1;
  await chrome.storage.local.set({ vrmRepubAttente: a });
  try { await miseEnLigneTick(); } catch (e) { return { erreur: String(e.message || e) }; }
  return { n: Object.keys(a).length, delais, attente: a };
});

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  const tls = certificat(TMP);
  M = monde({ tls, port: PORT, dist: TMP, comptes: COMPTES, journal: [], vintedPlus, pagePlus, bearer: true });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  // Ce que la base du vendeur porte déjà (la visite de son dressing l'aurait rangé) : les N° de ses cartons.
  const numeros = {}; COMPTES[401].annonces.forEach((a, i) => { numeros[String(a.id)] = { numero: NUM(i), accountId: '401' }; });
  // La garde anti double-vente que l'app publie (`vinted_offres_garde`) : l'annonce BASE+14 est vendue sur un autre site.
  M.st.tables.app_data.push({ id: 'main', owner: U.id, data: { capturedAt: new Date().toISOString(), vinted_annonce_numeros: numeros, vinted_offres_garde: { v: 1, at: Date.now(), complet: true, items: [String(BASE + 14)] } } });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris`); process.exit(1); }
  const EXT = path.join(TMP, 'ext'); fs.cpSync(EXT0, EXT, { recursive: true });
  // (23 déc., 5.793 `lbcvcoptionnel`) Leboncoin et Vestiaire sont des accès FACULTATIFS (scripts enregistrés à la demande) : ce banc
  // juge la CAPTURE, pas l'autorisation — la copie porte le manifeste « accès donné » (déclaré + `SCRIPTS_SITES`, la même liste,
  // audit-lbcvc-optionnel A5). L'autorisation et la mise à jour dans un vrai Chromium : bancs lbcvc-mise-a-jour, extension-leboncoin-installee.
  // (1er janv. 2027) BANC_EXT = le paquet du Chrome Web Store décompressé : SON manifeste, tel quel (ces accès n'y existent pas).
  const BOUTIQUE = /^const PAQUET_BOUTIQUE = true;/m.test(fs.readFileSync(path.join(EXT0, 'background.js'), 'utf8'));
  if (!BOUTIQUE) fs.writeFileSync(path.join(EXT, 'manifest.json'), JSON.stringify(require('../_sites-facultatifs.cjs').manifesteComplet(EXT0), null, 2));
  ID = extId(EXT);
  console.log(`extension ${JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')).version} · ${EXT0}`);
  const ctxs = [];
  try {
    const ctx = await lancer(path.join(TMP, 'profil'), EXT); ctxs.push(ctx);
    ctx.on('page', (p) => p.on('pageerror', (e) => erreursPages.push(`${(p.url() || '').slice(0, 60)} : ${String(e.message).slice(0, 200)}`)));
    dit(!!(await sw(ctx)), 'le service worker démarre');
    // Une vraie photo JPEG (la republication la relit, la règle, l'envoie) : dessinée par Chromium, servie par images1.vinted.net.
    { const pg = await ctx.newPage(); await pg.goto('about:blank').catch(() => {});
      const d = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 800; c.height = 800; const x = c.getContext('2d'); x.fillStyle = '#d8d2c4'; x.fillRect(0, 0, 800, 800); x.fillStyle = '#334'; x.fillRect(150, 300, 500, 200); return c.toDataURL('image/jpeg', 0.8); });
      M.st.photo = Buffer.from(d.split(',')[1], 'base64'); await pg.close(); }
    const s = M.ouvrir(M.USERS.get(U.email));
    await dansSW(ctx, async (s) => { await saveSession({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user_id: s.user.id, email: s.user.email, user: s.user }); if (typeof noterAccordJetons === 'function') await noterAccordJetons(s.accord || 'oui'); if (s.boutique) for (const u of ['401', '402']) await noterChoixCompte(u, 'oui', ''); }, { boutique: BOUTIQUE, access_token: s.access_token, refresh_token: s.refresh_token, user: s.user, accord: process.env.BANC_ACCORD === 'non' ? 'non' : 'oui' });
    // Il ouvre son dressing (la visite range le compte, le dressing et apprend la page), répond « Oui » à la question.
    let vt = await ctx.newPage();
    await vt.goto('https://www.vinted.fr/banc/connexion?uid=401');
    await vt.goto('https://www.vinted.fr/member/401-gestes_a');
    await attendreQue(async () => M.ligne('harvest_401_listings') && M.lignes('vinted_accounts').some((x) => String(x.vinted_user_id) === '401'), 60000, 800);
    dit(!!M.ligne('harvest_401_listings'), 'la visite range le dressing du compte 401');
    // Le coffre de chaque annonce (photos, description), comme la visite de l'annonce le range.
    // (une ligne déjà rangée par la visite est REMPLACÉE, jamais doublée : la base n'a qu'une ligne par id et par vendeur)
    const poser = (id, data) => { const l = M.st.tables.app_data; const i = l.findIndex((r) => r.id === id && r.owner === U.id); const r = { id, owner: U.id, data }; if (i >= 0) l[i] = r; else l.push(r); };
    for (const a of COMPTES[401].annonces) poser(`coffre_401_${a.id}`, { id: String(a.id), uid: '401', title: a.titre, price: a.prix, desc: 'Très bon état, boîte d’origine, portées deux fois.', photos: photosDe(a) });
    poser('vrm_vinted_modele', Object.fromEntries(COMPTES[401].annonces.map((a) => [String(a.id), { corps: JSON.stringify(modele(a, '401')), at: new Date().toISOString(), uid: '401' }])));
    poser('vinted_item_details', Object.fromEntries(COMPTES[401].annonces.map((a) => [String(a.id), { photos: photosDe(a), title: a.titre }])));

    const cas = async (nom, fn) => { console.log(`\n── ${nom}`); try { await fn(); } catch (e) { dit(false, `${nom} : le banc a levé`, String(e && e.stack || e).slice(0, 400)); } await releverErreursSW(ctx); };
    const a = (i) => COMPTES[401].annonces.find((x) => x.id === BASE + i) ? BASE + i : null;
    const ecarts = [], pausesR = [];

    // ══ R1. EN LIGNE → EN LIGNE ═════════════════════════════════════════════════
    if (veut('R')) await cas('R1. republier en ligne → en ligne (le défaut)', async () => {
      await tempsPasse(ctx);
      const id = a(0), t0 = Date.now(); const n0 = M.st.vinted.length;
      const titre0 = COMPTES[401].annonces.find((x) => x.id === id).titre, prix0 = M.st.prix[id];
      await pausesDebut(ctx);
      const r = await republier(ctx, '401', id, '', { num: NUM(0) }); const tR = Date.now();
      if (process.env.BANC_DEBUG) console.log('     R1 →', JSON.stringify(r).slice(0, 500));
      dit(r && r.accepte === true, 'R1 : la republication est acceptée', JSON.stringify(r).slice(0, 300));
      const seq1 = seqDepuis(t0);
      dit(/^LAP+BS$/.test(seq1), `R1 : l'ordre chez Vinted avant la mise en ligne : lecture → attributs → photos → brouillon → suppression (${seq1})`, seq1);
      const ecr = ecritsVinted(t0);
      dit(ecr.length > 0 && ecr.every((e) => e.uid === '401' && !e.auth), 'R1 : chaque écriture au nom du compte de l’onglet (cookie 401), aucun Authorization', JSON.stringify(ecr.map((e) => [e.p, e.uid, e.auth])).slice(0, 300));
      const tc = coffreEcritA('401', id, t0), tb = (ecr.find((e) => /drafts$/.test(e.p)) || {}).t, ts = (ecr.find((e) => /delete$/.test(e.p)) || {}).t;
      dit(tc && tb && tc < ecr[0].t && tb < ts, 'R1 : coffre écrit AVANT la première écriture chez Vinted, brouillon AVANT la suppression', JSON.stringify({ tc, premiere: ecr[0] && ecr[0].t, tb, ts }));
      const cof = ligne(`coffre_401_${id}`);
      dit(cof && cof.data.versBrouillon && String(cof.data.versBrouillon.num) === NUM(0), `R1 : le coffre porte le N° ${NUM(0)} de la republication`, JSON.stringify(cof && cof.data.versBrouillon && cof.data.versBrouillon.num));
      const g = [];
      for (let i = 1; i < ecr.length; i++) g.push(ecr[i].t - ecr[i - 1].t);
      ecarts.push(g);
      pausesR.push(await pausesLues(ctx));
      const brR1 = V.brouillons[Object.keys(V.brouillons).slice(-1)[0]] || {};
      dit((seq1.match(/P/g) || []).length === 3 && brR1.photos === 3, `R1 : ses 3 photos envoyées, une par une, et posées sur le brouillon (${(seq1.match(/P/g) || []).length} / ${brR1.photos})`);
      dit(brR1.titre === titre0 && Number(brR1.prix) === Number(prix0), `R1 : le brouillon porte SON titre et SON prix (${brR1.titre} · ${brR1.prix})`);
      const d = r && r.jusqua ? r.jusqua - tR : 0;
      const pub = await publierMaintenant(ctx);
      dit(d > 0 && d >= 0.8 * 2 * 60000 - 5000 && d <= 1.2 * 2 * 60000 + 5000, `R1 : la mise en ligne planifiée à SON délai (2 min ± 20 %, décision du 31 déc.) : ${Math.round((d || 0) / 1000)} s`, JSON.stringify(pub).slice(0, 300));
      const enLigne = await attendreQue(async () => { const x = Object.keys(V.brouillons).find((k) => V.brouillons[k].publie && V.brouillons[k].uid === '401'); return x || null; }, 60000, 500);
      const seq2 = seqDepuis(t0);
      dit(!!enLigne && /^LAP+BS.*M/.test(seq2) && !/M.*M/.test(seq2), `R1 : puis la mise en ligne (completion), une fois (${seq2})`, seq2);
      dit(!COMPTES[401].annonces.some((x) => x.id === id) && COMPTES[401].annonces.some((x) => String(x.id) === enLigne), 'R1 : chez Vinted, l’ancienne est partie et la nouvelle est en ligne');
      const fin = await attendreQue(async () => { const r2 = await dansSW(ctx, async (i) => ((await chrome.storage.local.get('vrmRepubFins')).vrmRepubFins || {})[i] || null, String(id)); return r2 && !r2.erreur ? r2 : null; }, 60000, 1000);
      constat(!!fin && /fait|republiee|ok/i.test(JSON.stringify(fin)), 'R1 : l’extension note la fin (« fait » après relecture du dressing)', JSON.stringify(fin).slice(0, 300));
      const nNum = M.lignes().filter((x) => JSON.stringify(x.data || {}).includes(String(enLigne)) && JSON.stringify(x.data || {}).includes(`"${NUM(0)}"`)).map((x) => x.id);
      constat(nNum.length > 0, `R1 : le N° ${NUM(0)} suit la nouvelle annonce ${enLigne} dans la base`, nNum.join(','));
      void n0;
    });

    // ══ R2. EN LIGNE → BROUILLON (rien supprimé) puis R3. VALIDER ════════════════
    let brouillonR2 = null;
    if (veut('R')) await cas('R2. republier en ligne → brouillon (aucune suppression)', async () => {
      await tempsPasse(ctx);
      const id = a(1), t0 = Date.now();
      const r = await republier(ctx, '401', id, 'brouillon', { num: NUM(1) });
      dit(r && r.accepte === true, 'R2 : acceptée', JSON.stringify(r).slice(0, 300));
      const seq = seqDepuis(t0);
      dit(/^LAP+B$/.test(seq), `R2 : lecture → attributs → photos → brouillon, et AUCUNE suppression (${seq})`, seq);
      dit(COMPTES[401].annonces.some((x) => x.id === id), 'R2 : l’ancienne est toujours en ligne');
      brouillonR2 = Object.keys(V.brouillons).find((k) => !V.brouillons[k].publie);
      const g = []; const ecr = ecritsVinted(t0); for (let i = 1; i < ecr.length; i++) g.push(ecr[i].t - ecr[i - 1].t); ecarts.push(g);
      const cof = ligne(`coffre_401_${id}`);
      dit(cof && cof.data.versBrouillon && String(cof.data.versBrouillon.num) === NUM(1), `R2 : le N° ${NUM(1)} porté`, JSON.stringify(cof && cof.data.versBrouillon && cof.data.versBrouillon.num));
    });
    if (veut('R')) await cas('R3. valider le brouillon (l’ancienne relue, retirée, PUIS le brouillon en ligne)', async () => {
      await tempsPasse(ctx);
      const id = a(1), t0 = Date.now();
      const r = await republier(ctx, '401', id, 'valider', { num: NUM(1) });
      dit(r && r.accepte !== false, 'R3 : acceptée', JSON.stringify(r).slice(0, 300));
      await attendreQue(async () => brouillonR2 && V.brouillons[brouillonR2].publie, 30000, 500);
      const ecr = ecritsVinted(t0).map(lettre).join('');
      dit(/^SM$/.test(ecr), `R3 : suppression de l’ancienne PUIS mise en ligne du brouillon, aucun second brouillon (${ecr})`, ecr);
      dit(!COMPTES[401].annonces.some((x) => x.id === id) && brouillonR2 && V.brouillons[brouillonR2].publie, 'R3 : l’ancienne partie, le brouillon en ligne');
    });

    // ══ R4. LES PAUSES AU HASARD ════════════════════════════════════════════════
    if (veut('R')) await cas('R4. les pauses sont tirées au hasard, jamais fixes', async () => {
      await tempsPasse(ctx);
      const t0 = Date.now();
      await pausesDebut(ctx);
      const r = await republier(ctx, '401', a(2), '', { num: NUM(2) });
      pausesR.push(await pausesLues(ctx));
      const g = []; const ecr = ecritsVinted(t0); for (let i = 1; i < ecr.length; i++) g.push(ecr[i].t - ecr[i - 1].t); ecarts.push(g);
      dit(r && r.accepte === true, 'R4 : une seconde republication en ligne → en ligne acceptée');
      const diffs = ecarts[0] && ecarts[2] ? ecarts[0].map((x, i) => Math.abs(x - (ecarts[2][i] || 0))) : [];
      dit(diffs.length >= 3 && diffs.filter((d) => d > 60).length >= 2, `R4 : deux republications, des écarts différents entre les mêmes requêtes (${JSON.stringify(ecarts[0])} / ${JSON.stringify(ecarts[2])})`);
      dit(ecarts.every((l) => l.length && l.every((x) => x >= 150)), 'R4 : jamais deux écritures collées (une pause entre chaque)', JSON.stringify(ecarts));
      // La règle elle-même : chaque pause est TIRÉE (au hasard, dans SA plage) — deux republications ne tirent pas les mêmes.
      const [p1, p2] = pausesR;
      const par = (l) => Object.fromEntries((l || []).map((x) => [x[0], x[1]]));
      const a1 = par(p1), a2 = par(p2), etapes = Object.keys(a1).filter((k) => k in a2);
      dit(Array.isArray(p1) && Array.isArray(p2) && etapes.length >= 3 && etapes.filter((k) => a1[k] !== a2[k]).length >= etapes.length - 1, `R4 : les pauses de l’extension tirées au hasard, différentes d’une republication à l’autre (${etapes.map((k) => k.replace('repubpage_', '') + ' ' + a1[k] + '/' + a2[k]).join(', ')})`, JSON.stringify(pausesR));
      dit(etapes.length >= 3 && new Set(etapes.map((k) => a1[k])).size >= Math.min(3, etapes.length), 'R4 : et jamais une même durée pour toutes les étapes', JSON.stringify(a1));
      await publierMaintenant(ctx);
      await attendre(3000);
    });

    // ══ EXCEPTIONS ══════════════════════════════════════════════════════════════
    const rienSupprime = (id, t0) => COMPTES[401].annonces.some((x) => x.id === id) && !ecritsVinted(t0).some((e) => /delete$/.test(e.p));
    const ditRaison = (r, re, quoi) => dit(r && r.accepte !== true && typeof r.raison === 'string' && r.raison.length > 15 && (!re || re.test(r.raison + ' ' + (r.code || ''))), quoi, JSON.stringify(r).slice(0, 400));
    const ditEchec = (r, re, quoi) => dit(r && (r.accepte === false || r.etape === 'echec' || r.etape === 'a-finir') && typeof r.raison === 'string' && r.raison.length > 15 && (!re || re.test(r.raison + ' ' + (r.code || ''))), quoi, JSON.stringify(r).slice(0, 400));

    if (veut('X')) await cas('X1. brouillon refusé par Vinted (422, 429, 403)', async () => {
      for (const st of [422, 429, 403]) {
        await tempsPasse(ctx);
        await lendemain(ctx);
        V.refus.brouillon = st;
        const id = a(3), t0 = Date.now();
        const r = await republier(ctx, '401', id, '', { num: NUM(3) });
        V.refus.brouillon = 0;
        ditEchec(r, st === 422 ? /brouillon|refus|description/i : /ralentir|pause|refus|brouillon|attend|vinted/i, `X1 ${st} : refus dit, avec la raison`);
        dit(rienSupprime(id, t0), `X1 ${st} : rien n’est supprimé, l’annonce reste en ligne`);
        if (st !== 422) { const p = (await dansSW(ctx, async () => (await chrome.storage.local.get('vrmPauseVinted')).vrmPauseVinted || null)); dit(p && Number(p.jusqua) > Date.now(), `X1 ${st} : la pause est posée`, JSON.stringify(p)); }
      }
      await lendemain(ctx);
    });
    if (veut('X')) await cas('X2. une photo refusée', async () => {
      await tempsPasse(ctx);
      V.refus.photo = 422;
      const id = a(4), t0 = Date.now();
      const r = await republier(ctx, '401', id, '', { num: NUM(4) });
      V.refus.photo = 0;
      ditEchec(r, /photo/i, 'X2 : refus dit (la photo)');
      dit(rienSupprime(id, t0) && !ecritsVinted(t0).some((e) => /drafts$/.test(e.p)), 'X2 : ni brouillon ni suppression');
      await lendemain(ctx);
    });
    if (veut('X')) await cas('X3. captcha (DataDome) sur le brouillon', async () => {
      await tempsPasse(ctx);
      // La forme du défi DataDome sur une requête de la page : 403, `x-datadome: protected`, l'adresse du défi dans le JSON
      //   (`geo.captcha…`, sous un nom `.invalid` qui ne mène nulle part : rien ne sort, même si une page la suivait).
      M.st.forcer.push({ m: 'POST', re: /item_upload\/drafts$/, status: 403, fois: 1, json: { url: 'https://geo.captcha-banc.invalid/captcha/?initialCid=banc-invente&cid=banc' }, entetes: { 'x-datadome': 'protected', 'x-dd-b': '1' } });
      const id = a(5), t0 = Date.now();
      const r = await republier(ctx, '401', id, '', { num: NUM(5) });
      M.st.forcer = [];
      ditEchec(r, /captcha|v[ée]rification|robot|pause|ralentir/i, 'X3 : refus dit, avec le geste (résoudre puis reprendre)');
      dit(rienSupprime(id, t0), 'X3 : rien n’est supprimé');
      const g = await dansSW(ctx, async () => garde('401', { domain: 'www.vinted.fr' }));
      dit(g && g.ok === false, 'X3 : ensuite, la garde refuse tout geste', JSON.stringify(g));
      // Il fait la vérification lui-même, puis VRM relit SA page normalement : l'arrêt se lève tout seul (jamais un clic de VRM).
      await dansSW(ctx, async () => chrome.storage.local.remove(['vrmPauseVinted', 'vrmFreinRepub']));
      await oublierLectures(ctx);
      await attendre(16000);   // le temps qu'il fasse la vérification (une réponse arrivée juste après le défi ne prouve rien : 15 s de marge)
      await vt.goto('https://www.vinted.fr/member/401-gestes_a').catch(() => {});
      const leve = await attendreQue(async () => { const x = await dansSW(ctx, async () => garde('401', { domain: 'www.vinted.fr' })); return x && x.code !== 'verification' && x.code !== 'secu-robot' ? 'ok' : null; }, 60000, 1500);
      const g2 = await dansSW(ctx, async () => garde('401', { domain: 'www.vinted.fr' }));
      dit(!!leve || (g2 && g2.code !== 'verification' && g2.code !== 'secu-robot'), 'X3 : après une lecture normale de sa page, la vérification se lève seule', JSON.stringify(g2));
      constat(g2 && (g2.ok !== false || g2.code === 'trop-d-actions'), 'X3 : et la prudence de 24 h reste (VRM ralentit, 20 actions/h)', JSON.stringify(g2));
      await lendemain(ctx);
    });
    if (veut('X')) await cas('X4. autre compte dans l’onglet', async () => {
      await tempsPasse(ctx);
      await vt.goto('https://www.vinted.fr/banc/connexion?uid=402'); await attendre(2500);
      const id = a(6), t0 = Date.now();
      const r = await republier(ctx, '401', id, '', { num: NUM(6) });
      ditRaison(r, /compte|autre/i, 'X4 : refusée, la raison dit le compte de l’onglet');
      dit(ecritsVinted(t0).length === 0, 'X4 : RIEN n’est écrit chez Vinted', JSON.stringify(ecritsVinted(t0).map((e) => e.p + ' ' + e.uid)));
      await vt.goto('https://www.vinted.fr/banc/connexion?uid=401'); await attendre(2500);
    });
    if (veut('X')) await cas('X5. l’onglet est parti ailleurs, puis aucun onglet vinted.fr', async () => {
      // a) SON onglet vinted.fr (adopté comme onglet de travail) parti ailleurs : VRM le ramène (5.568, `travailtenu`), sous SON compte.
      await tempsPasse(ctx);
      await vt.goto('about:blank').catch(() => {}); await attendre(1000);
      const ida = a(7), ta = Date.now();
      const ra = await republier(ctx, '401', ida, 'brouillon', { num: NUM(7) });
      const ea = ecritsVinted(ta);
      dit(ea.every((e) => e.uid === '401' && !e.auth), 'X5a : onglet ramené par VRM, chaque écriture au nom du compte 401', JSON.stringify(ea.map((e) => e.p + ' ' + e.uid)));
      constat(ra && ra.accepte === true && /vinted\.fr/.test(vt.url()), `X5a : la republication part de l’onglet ramené (${vt.url().slice(0, 50)})`, JSON.stringify(ra).slice(0, 200));
      // b) il ferme TOUS ses onglets vinted.fr : rien ne part, la raison dit d'ouvrir vinted.fr.
      await tempsPasse(ctx);
      for (const pg of ctx.pages()) if (/vinted\./.test(pg.url())) await pg.close().catch(() => {});
      await attendre(1500);
      const id = a(8), t0 = Date.now();
      const r = await republier(ctx, '401', id, '', { num: NUM(8) });
      dit(ecritsVinted(t0).length === 0, 'X5b : aucun onglet ⇒ RIEN n’est écrit chez Vinted', JSON.stringify(ecritsVinted(t0).map((e) => e.p)));
      ditRaison(r, /onglet|vinted\.fr|ouvre/i, 'X5b : refusée, la raison dit d’ouvrir vinted.fr');
      dit(COMPTES[401].annonces.some((x) => x.id === id), 'X5b : l’annonce est intacte');
      const nb = ctx.pages().filter((pg) => /vinted\./.test(pg.url())).length;
      dit(nb === 0, `X5b : VRM n’a ouvert aucun onglet tout seul (${nb})`);
      vt = await ctx.newPage(); await vt.goto('https://www.vinted.fr/member/401-gestes_a').catch(() => {}); await attendre(2500);
    });
    if (veut('X')) await cas('X6. plafond d’actions plein', async () => {
      await tempsPasse(ctx);
      await dansSW(ctx, async () => { const t = Date.now(); const l = Array.from({ length: 50 }, (_, i) => t - 1000 * (i + 1)); await chrome.storage.local.set({ vrmActions: { '401': l } }); });
      const id = a(8), t0 = Date.now();
      const r = await republier(ctx, '401', id, '', { num: NUM(8) });
      ditRaison(r, /plafond|actions|heure|attend/i, 'X6 : refusée, la raison dit le plafond');
      dit(ecritsVinted(t0).length === 0, 'X6 : RIEN n’est écrit chez Vinted');
      await lendemain(ctx);
    });
    if (veut('X')) await cas('X7. fond tué en pleine republication, puis « Reprendre »', async () => {
      await tempsPasse(ctx);
      const id = a(9), t0 = Date.now();
      const bcdp = await ctx.newCDPSession(vt);
      const p = republier(ctx, '401', id, '', { num: NUM(9) }).catch(() => null);
      await attendreQue(async () => ecritsVinted(t0).some((e) => /drafts$/.test(e.p)), 40000, 50);
      const t = (await bcdp.send('Target.getTargets')).targetInfos.find((x) => x.type === 'service_worker' && x.url.startsWith(`chrome-extension://${ID}/`));
      let tue = false; if (t) { try { await bcdp.send('Target.closeTarget', { targetId: t.targetId }); tue = true; } catch (_) {} }
      await p;
      const avant = seqDepuis(t0);
      dit(tue, `X7 : le fond est tué juste après le brouillon (${avant})`);
      await vt.reload().catch(() => {});
      dit(!!(await sw(ctx, 20000)), 'X7 : il redémarre');
      await tempsPasse(ctx);
      const r = await dansSW(ctx, async (a) => { try { return await executerCommande({ cmd: 'reprendreRepub', uid: '401', id: a.id, confirme: true, num: a.num }); } catch (e) { return { erreur: String(e.message || e) }; } }, { id: String(id), num: NUM(9) });
      await publierMaintenant(ctx); await attendre(4000);
      const seq = seqDepuis(t0);
      if (/M/.test(seq)) console.log('     X7 mise en ligne :', JSON.stringify(M.st.vinted.filter((e) => e.t >= t0 && /completion/.test(e.p)).map((e) => e.p)), Object.keys(V.brouillons).map((k) => k + ':' + V.brouillons[k].titre + ':' + V.brouillons[k].publie).join(' '));
      const siens = Object.keys(V.brouillons).filter((k) => V.brouillons[k].t >= t0);
      const nB = (seq.match(/B/g) || []).length, nS = (seq.match(/S/g) || []).length;
      const nM = M.st.vinted.filter((e) => e.t >= t0 && /completion$/.test(e.p) && siens.some((k) => e.p.includes('/' + k + '/'))).length;
      dit(nB === 1 && nS === 0 && nM === 0, `X7 : « Reprendre » ne refait ni un second brouillon ni une suppression à l’aveugle (${seq})`, JSON.stringify(r).slice(0, 300));
      dit(COMPTES[401].annonces.some((x) => x.id === id), 'X7 : l’ancienne est toujours en ligne (jamais deux fois le même article en ligne)');
      dit(r && /brouillon/i.test(String(r.raison || '')) && /en ligne|rien n.a été supprimé/i.test(String(r.raison || '')), 'X7 : la raison dit de regarder ses brouillons Vinted, rien supprimé', JSON.stringify(r).slice(0, 300));
    });

    // ══ P. MODIFIER LE PRIX ═════════════════════════════════════════════════════
    if (veut('P')) await cas('P. modifier le prix (requêtes de la page, en place)', async () => {
      await tempsPasse(ctx);
      const id = a(10), t0 = Date.now();
      const r = await dansSW(ctx, async (a) => { try { return await executerCommande({ cmd: 'modifierAnnonceVinted', uid: '401', id: a.id, prix: 55, prixAvant: a.avant, confirme: true, num: a.num }); } catch (e) { return { erreur: String(e.message || e) }; } }, { id: String(id), avant: M.st.prix[id], num: NUM(10) });
      const ecr = ecritsVinted(t0);
      dit(r && r.accepte !== false, 'P : la modification est acceptée', JSON.stringify(r).slice(0, 300));
      const puts = ecr.filter((e) => e.m === 'PUT');
      dit(ecr.map((e) => e.m + ' ' + e.p).join(' | ') === `POST /api/v2/item_upload/attributes | PUT /api/v2/item_upload/items/${id}` && ecr.every((e) => e.uid === '401' && !e.auth), 'P : les attributs (comme la page), puis UN PUT en place, au nom du compte de l’onglet, rien d’autre', JSON.stringify(ecr.map((e) => [e.m, e.p, e.uid])));
      let corps = null; try { corps = JSON.parse(puts[0].corps); } catch (_) {}
      if (process.env.BANC_DEBUG) console.log('     PUT →', String(puts[0] && puts[0].corps).slice(0, 600));
      dit(corps && corps.item && String(corps.item.price && (corps.item.price.amount || corps.item.price)) .startsWith('55') && corps.item.title === COMPTES[401].annonces.find((x) => x.id === id).titre, 'P : le corps porte SON prix, le reste de l’annonce inchangé', JSON.stringify(corps).slice(0, 300));
      const ph = corps && corps.item && (corps.item.assigned_photos || []).map((x) => x.id).join(',');
      dit(ph === [0, 1, 2].map((k) => id * 10 + k).join(','), `P : ses 3 photos gardées, dans l’ordre (${ph})`);
      dit(corps && corps.item && corps.item.catalog_id === 1234 && corps.item.brand_id === 53 && JSON.stringify(corps.item.item_attributes) === JSON.stringify([{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }]), 'P : catégorie, marque, taille, état inchangés');
      dit(Number(M.st.prix[id]) === 55, 'P : le prix est arrivé chez Vinted');
      const relu = M.st.vinted.filter((e) => !e.site && e.t >= (ecr[0] ? ecr[0].t : t0) && e.m === 'GET' && new RegExp(`item_upload/items/${id}$`).test(e.p));
      dit(relu.length >= 1, 'P : puis relu chez Vinted');
      // sous le compte d'un autre dans l'onglet : rien
      await vt.goto('https://www.vinted.fr/banc/connexion?uid=402'); await attendre(2000);
      const t1 = Date.now();
      const r2 = await dansSW(ctx, async (a) => { try { return await executerCommande({ cmd: 'modifierAnnonceVinted', uid: '401', id: a.id, prix: 50, prixAvant: 55, confirme: true }); } catch (e) { return { erreur: String(e.message || e) }; } }, { id: String(id) });
      ditRaison(r2, /compte|autre/i, 'P : onglet sur un autre compte ⇒ refusé, dit');
      dit(ecritsVinted(t1).length === 0, 'P : rien n’est écrit');
      await vt.goto('https://www.vinted.fr/banc/connexion?uid=401'); await attendre(2000);
    });

    // ══ O. LES OFFRES : accepter, refuser, contre-offre (par la page, comme l'app le commande « à distance ») ═══════════
    const geste = (ctx, g, args) => dansSW(ctx, async (x) => { try { return await distanceExecuter({ site: 'vinted', geste: x.g, compte: '401', args: x.args }, {}); } catch (e) { return { erreur: String(e && e.message || e) }; } }, { g, args });
    const ecritsPage = (t0) => M.st.vinted.filter((e) => e.t >= t0 && e.m !== 'GET');
    if (veut('O')) await cas('O1. accepter une offre (garde anti double-vente, prix vu)', async () => {
      await lendemain(ctx); await tempsPasse(ctx);
      const cv = CONVS[7001], t0 = Date.now();
      const r = await geste(ctx, 'accepter', { tx: String(cv.tx), oid: String(cv.oid), conv: '7001', prix: 50, item: String(cv.item) });
      const ecr = ecritsPage(t0);
      dit(cv.etat === 20 && cv.repondu === 1, 'O1 : l’offre est acceptée chez Vinted, une fois', JSON.stringify({ r, etat: cv.etat, n: cv.repondu }).slice(0, 300));
      dit(ecr.length === 1 && /offer_requests\/6601\/accept$/.test(ecr[0].p) && ecr[0].uid === '401' && !ecr[0].auth, 'O1 : UNE écriture, envoyée par la page, au nom du compte de l’onglet', JSON.stringify(ecr.map((e) => [e.m, e.p, e.uid, e.auth])));
      dit(r && (r.etat === 'fait' || r.accepte === true || r.ok === true), 'O1 : la commande dit « fait »', JSON.stringify(r).slice(0, 300));
      const t1 = Date.now();
      const r2 = await geste(ctx, 'accepter', { tx: String(cv.tx), oid: String(cv.oid), conv: '7001', prix: 50, item: String(cv.item) });
      dit(ecritsPage(t1).length === 0 && cv.repondu === 1, 'O1 : relancée, elle ne repart pas (l’offre n’attend plus)', JSON.stringify(r2).slice(0, 300));
    });
    if (veut('O')) await cas('O2. accepter une offre sur un article VENDU AILLEURS : jamais', async () => {
      await tempsPasse(ctx);
      const cv = CONVS[7004], t0 = Date.now();
      const r = await geste(ctx, 'accepter', { tx: String(cv.tx), oid: String(cv.oid), conv: '7004', prix: 55, item: String(cv.item) });
      dit(cv.etat === 10 && ecritsPage(t0).length === 0, 'O2 : rien ne part', JSON.stringify(ecritsPage(t0).map((e) => e.p)));
      dit(r && /vendu|ailleurs/i.test(JSON.stringify(r)), 'O2 : la raison dit « déjà vendue sur un autre site »', JSON.stringify(r).slice(0, 300));
    });
    if (veut('O')) await cas('O3. refuser une offre', async () => {
      await tempsPasse(ctx);
      const cv = CONVS[7002], t0 = Date.now();
      const r = await geste(ctx, 'refuser', { tx: String(cv.tx), oid: String(cv.oid), conv: '7002' });
      const ecr = ecritsPage(t0);
      dit(cv.etat === 30 && ecr.length === 1 && /offer_requests\/6602\/reject$/.test(ecr[0].p) && ecr[0].uid === '401', 'O3 : refusée chez Vinted, une écriture, au bon compte', JSON.stringify({ r, ecr: ecr.map((e) => e.p) }).slice(0, 300));
    });
    if (veut('O')) await cas('O4. contre-offre (SON prix, au-dessus du plancher)', async () => {
      await tempsPasse(ctx);
      const cv = CONVS[7003], t0 = Date.now();
      const r = await geste(ctx, 'contreOffre', { tx: String(cv.tx), oid: String(cv.oid), conv: '7003', prix: 58, vuC: 4000, itemId: String(cv.item) });
      const ecr = ecritsPage(t0);
      dit(ecr.length === 1 && /transactions\/8803\/offers$/.test(ecr[0].p) && ecr[0].uid === '401' && (cv.contre || [])[0] === 58, 'O4 : SA contre-offre de 58 € envoyée par la page, une fois, au bon compte', JSON.stringify({ r, ecr: ecr.map((e) => e.p + ' ' + e.corps), contre: cv.contre }).slice(0, 400));
      dit(r && (r.etat === 'fait' || r.ok === true || r.accepte === true), 'O4 : « fait » (l’offre vue dans le fil)', JSON.stringify(r).slice(0, 300));
    });
    if (veut('O')) await cas('O5. une offre sous un autre compte dans l’onglet', async () => {
      await vt.goto('https://www.vinted.fr/banc/connexion?uid=402'); await attendre(2000);
      const cv = CONVS[7003], t0 = Date.now();
      const r = await geste(ctx, 'contreOffre', { tx: String(cv.tx), oid: String(cv.oid), conv: '7003', prix: 57, vuC: 4000, itemId: String(cv.item) });
      dit(ecritsPage(t0).length === 0, 'O5 : rien ne part', JSON.stringify(ecritsPage(t0).map((e) => e.p + ' ' + e.uid)));
      dit(r && /compte/i.test(JSON.stringify(r)), 'O5 : la raison dit le compte', JSON.stringify(r).slice(0, 300));
      await vt.goto('https://www.vinted.fr/banc/connexion?uid=401'); await attendre(2000);
    });

    // ══ M. MASQUER / AFFICHER (geste appris de SA main, par la page de l'annonce) ══════════════════════════════════
    if (veut('M')) await cas('M. masquer puis afficher une annonce', async () => {
      await lendemain(ctx); await tempsPasse(ctx);
      const id = BASE + 11;
      await dansSW(ctx, async () => { await chrome.storage.local.set({ vrmModifChemin: 'interface' }); });
      const t0c = Date.now();
      const r0c = await geste(ctx, 'masquer', { id: String(id) });
      dit(ecritsPage(t0c).length === 0 && /appris|toi-même|une fois/i.test(JSON.stringify(r0c)), 'M : réserve « interface », pas encore appris ⇒ rien ne part, la raison dit de le faire une fois à la main', JSON.stringify(r0c).slice(0, 300));
      await dansSW(ctx, async () => { await chrome.storage.local.remove('vrmModifChemin'); });
      await tempsPasse(ctx);
      // (26 déc., Julien : « corrige tout alors » — docs/passation/2026-12-26-promesses-tenues.md) la requête est PROUVÉE : « Masquer » part SANS
      //   geste appris, UNE écriture par la page, au bon compte, l'annonce lue AVANT et relue APRÈS. La réserve « interface » attend encore SON geste.
      const t0 = Date.now();
      const r0 = await geste(ctx, 'masquer', { id: String(id) });
      const e0 = ecritsPage(t0), lus0 = M.st.vinted.filter((e) => e.t >= t0 && e.m === 'GET' && e.p === `/api/v2/item_upload/items/${id}`);
      dit(V.masquees[id] === true && e0.length === 1 && e0[0].m === 'PUT' && e0[0].p === `/api/v2/items/${id}/is_hidden` && e0[0].corps === '{"is_hidden":true}' && e0[0].uid === '401' && !e0[0].auth, 'M : sans geste appris ⇒ masquée par UNE écriture de la page, au bon compte, sans jeton', JSON.stringify({ r0, e0: e0.map((e) => [e.m, e.p, e.corps, e.uid, e.auth]) }).slice(0, 400));
      dit(e0.length === 1 && lus0.some((e) => e.t <= e0[0].t), 'M : l’annonce est LUE chez Vinted avant d’écrire', JSON.stringify(lus0.map((e) => e.t - t0)));
      dit(r0 && r0.etat === 'fait' && !r0.code, 'M : « fait »', JSON.stringify(r0).slice(0, 300));
      await tempsPasse(ctx);
      const t0b = Date.now();
      const r0b = await geste(ctx, 'afficher', { id: String(id) });
      dit(V.masquees[id] === false && ecritsPage(t0b).length === 1, 'M : sans geste appris, ré-affichée (réversible)', JSON.stringify(r0b).slice(0, 300));
      // La réserve « interface », une fois SON geste appris (la forme rangée) : le bouton de la page de l'annonce.
      await dansSW(ctx, async () => { await chrome.storage.local.set({ vrmModifChemin: 'interface' }); });
      M.st.tables.app_data.push({ id: 'harvest_401_wreq_api_v2_items_id_is_hidden', owner: U.id, data: { method: 'PUT', path: '/api/v2/items/' + (BASE + 10) + '/is_hidden', body: '{"is_hidden":true}', capturedAt: new Date().toISOString() } });
      await tempsPasse(ctx);
      const t1 = Date.now();
      const r1 = await geste(ctx, 'masquer', { id: String(id) });
      const e1 = ecritsPage(t1);
      dit(V.masquees[id] === true && e1.length === 1 && e1[0].m === 'PUT' && e1[0].p === `/api/v2/items/${id}/is_hidden` && e1[0].uid === '401' && !e1[0].auth, 'M : masquée chez Vinted, UNE écriture par la page, au bon compte', JSON.stringify({ r1, e1: e1.map((e) => [e.m, e.p, e.uid]) }).slice(0, 300));
      await tempsPasse(ctx);
      const t2 = Date.now();
      const r2 = await geste(ctx, 'afficher', { id: String(id) });
      dit(V.masquees[id] === false && ecritsPage(t2).length === 1, 'M : puis ré-affichée (réversible)', JSON.stringify(r2).slice(0, 300));
      const t3 = Date.now();
      const r3 = await geste(ctx, 'masquer', { id: String(BASE + 500) });
      dit(ecritsPage(t3).length === 0, 'M : l’annonce d’un AUTRE compte ⇒ rien ne part', JSON.stringify(r3).slice(0, 300));
      await dansSW(ctx, async () => { await chrome.storage.local.remove('vrmModifChemin'); });
      await tempsPasse(ctx);
      const t4 = Date.now();
      const r4 = await geste(ctx, 'masquer', { id: String(BASE + 500) });
      dit(ecritsPage(t4).length === 0, 'M : l’annonce d’un AUTRE compte, par la requête ⇒ rien ne part', JSON.stringify(r4).slice(0, 300));
    });

    // ══ B. LE BORDEREAU (le bouton de SA vente, puis le PDF rangé dans VRM) ═════════════════════════════════════════
    if (veut('B')) await cas('B. bordereau : commandé par la page, PDF rangé pour CETTE vente', async () => {
      await lendemain(ctx); await tempsPasse(ctx);
      const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n% bordereau invente du banc\ntrailer<</Root 1 0 R>>\n%%EOF\n');
      M.st.fichiers = Object.assign(M.st.fichiers || {}, { [`/shipment_labels/${VENTE.ship}/label.pdf`]: { type: 'application/pdf', corps: PDF } });
      // Ce que SA commande à la main a appris (l'adresse d'envoi), et la liste de ses ventes (la conversation de CETTE vente).
      M.st.tables.app_data.push({ id: 'harvest_401_wreq_api_v2_transactions_id_shipment_order', owner: U.id, data: { method: 'PUT', path: `/api/v2/transactions/1/shipment/order`, body: '{"seller_address_id":777}', capturedAt: new Date().toISOString() } });
      const ventes = await attendreQue(async () => M.ligne('harvest_401_orders_sold'), 30000, 1000);
      dit(!!ventes, 'B : la liste des ventes du compte 401 est rangée (la conversation de la vente y est)');
      const t0 = Date.now();
      const r = await dansSW(ctx, async (tx) => { try { return await executerCommande({ cmd: 'bordereau', uid: '401', tx }); } catch (e) { return { erreur: String(e.message || e) }; } }, String(VENTE.tx));
      dit(r && r.accepte === true, 'B : la commande est acceptée', JSON.stringify(r).slice(0, 300));
      const job = await attendreQue(async () => { const j = await dansSW(ctx, async (id) => (await lireCmds())[id] || null, r && r.jobId); return j && ['fait', 'echec', 'genere_sans_pdf'].includes(j.etape) ? j : null; }, 90000, 1000);
      dit(job && job.etape === 'fait', `B : la commande finit « fait » (${job && job.etape})`, JSON.stringify(job).slice(0, 300));
      if (process.env.BANC_DEBUG) console.log('     B requêtes :', JSON.stringify(M.st.vinted.filter((e) => e.t >= t0).map((e) => [e.m, e.p, e.uid, e.status])));
      const ecr = ecritsPage(t0);
      dit(V.commandes === 1 && ecr.length === 1 && ecr[0].m === 'PUT' && ecr[0].p === `/api/v2/transactions/${VENTE.tx}/shipment/order` && ecr[0].uid === '401' && !ecr[0].auth, 'B : UNE commande de bordereau, envoyée par la page, au nom du compte de l’onglet', JSON.stringify(ecr.map((e) => [e.m, e.p, e.uid])));
      const l = M.lignes().find((x) => x.id === `harvest_401_label_${VENTE.tx}` && x.owner === U.id);
      const pdf = l && l.data && l.data.pdfB64 ? Buffer.from(l.data.pdfB64, 'base64') : null;
      dit(pdf && pdf.equals(PDF) && String(l.data.tx) === String(VENTE.tx) && String(l.data.item) === String(VENTE.item), 'B : le PDF exact est rangé dans VRM, sous CETTE vente et CET article, chez CE vendeur', l ? JSON.stringify({ tx: l.data.tx, item: l.data.item, n: pdf && pdf.length }) : 'absent');
      const t1 = Date.now();
      const r2 = await dansSW(ctx, async (tx) => executerCommande({ cmd: 'bordereau', uid: '401', tx }), String(VENTE.tx));
      dit(r2 && r2.deja === true && ecritsPage(t1).length === 0 && V.commandes === 1, 'B : redemandé, il est déjà rangé : rien ne repart chez Vinted', JSON.stringify(r2).slice(0, 200));
      // B2 — il a répondu « Non » aux jetons (5.706 `accordjetons`) : la base ne garde AUCUN jeton Vinted de ses comptes.
      //   Le bordereau doit arriver quand même (les lectures partent de SA page) — rouge sur la 5.706 : le PDF n'arrivait jamais.
      const oublierBord = () => dansSW(ctx, async () => { const c = (await chrome.storage.local.get('vrmCmds')).vrmCmds || {}; for (const k of Object.keys(c)) if (/^bord:/.test(k)) delete c[k]; await chrome.storage.local.set({ vrmCmds: c }); });
      const jetons = ['access_token', 'refresh_token', 'anon_id', 'csrf_token'];
      for (const r0 of M.lignes('vinted_accounts')) if (r0.owner === U.id) for (const k of jetons) r0[k] = null;
      M.st.tables.app_data = M.st.tables.app_data.filter((x) => !/^harvest_401_label_/.test(x.id));
      V.expedie = false; V.commandes = 0; await oublierBord(); await lendemain(ctx); await tempsPasse(ctx);
      // (le monde « dé-expédie » la vente : aucun onglet ne doit garder l'ancienne page de la conversation, déjà sans bouton)
      for (const pg of ctx.pages()) if (/vinted\.fr\/inbox/.test(pg.url())) await pg.goto('https://www.vinted.fr/').catch(() => {});
      const tB = Date.now();
      const rB = await dansSW(ctx, async (tx) => executerCommande({ cmd: 'bordereau', uid: '401', tx }), String(VENTE.tx));
      const jB = await attendreQue(async () => { const j = await dansSW(ctx, async (id) => (await lireCmds())[id] || null, rB && rB.jobId); return j && ['fait', 'echec', 'genere_sans_pdf'].includes(j.etape) ? j : null; }, 90000, 1000);
      if (process.env.BANC_DEBUG) { const l = M.st.vinted.filter((e) => e.t >= tB); const jj = await dansSW(ctx, async (id) => (await lireCmds())[id] || null, rB && rB.jobId); const dg = await dansSW(ctx, async () => (await chrome.storage.local.get('vrmDiagRecents')).vrmDiagRecents || []); console.log('     B2 diag :', JSON.stringify(dg.slice(-20).map((d) => d.k))); console.log('     B2 lignes :', JSON.stringify(M.st.tables.app_data.filter((x) => /label/.test(x.id)).map((x) => [x.id, x.owner, Object.keys(x.data || {}), String((x.data || {}).pdfB64 || '').length]))); console.log('     B2 job :', JSON.stringify(rB), JSON.stringify(jj).slice(0,600)); console.log('     B2 :', l.length, 'requêtes', JSON.stringify(l.slice(0, 30).map((e) => [e.m, e.p, e.uid, e.status]))); }
      const lB = M.lignes().find((x) => x.id === `harvest_401_label_${VENTE.tx}` && x.owner === U.id);
      const pB = lB && lB.data && lB.data.pdfB64 ? Buffer.from(lB.data.pdfB64, 'base64') : null;
      dit(jB && jB.etape === 'fait' && pB && pB.equals(PDF), `B2 : « Non » aux jetons (aucun jeton en base) ⇒ le bordereau arrive quand même, le PDF exact rangé (${jB && jB.etape})`, JSON.stringify(jB).slice(0, 300));
      dit(M.st.vinted.filter((e) => e.t >= tB && e.auth).length === 0 && M.st.vinted.filter((e) => e.t >= tB && !e.site).every((e) => e.uid === '401'), 'B2 : aucune requête avec un jeton, toutes au nom du compte de l’onglet', JSON.stringify(M.st.vinted.filter((e) => e.t >= tB).map((e) => [e.m, e.p, e.uid, e.auth, e.status])).slice(0, 400));
      await vt.goto('https://www.vinted.fr/banc/connexion?uid=402'); await attendre(2000);
      await oublierBord();
      const t2 = Date.now();
      const r3 = await dansSW(ctx, async () => executerCommande({ cmd: 'bordereau', uid: '401', tx: '9401999' }));
      dit(r3 && r3.accepte === false && /compte/i.test(String(r3.raison || '')) && ecritsPage(t2).length === 0, 'B : un autre compte dans l’onglet ⇒ refusé, rien ne part', JSON.stringify(r3).slice(0, 200));
      await vt.goto('https://www.vinted.fr/banc/connexion?uid=401'); await attendre(2000);
    });

    // ══ L / C. UN VENDEUR LEBONCOIN SEUL, UN VENDEUR VESTIAIRE SEUL (Julien : « tout ce qui est fait pour moi doit aussi
    //    être fait pour les utilisateurs ») — un compte VRM NEUF chacun, son propre navigateur, aucun compte Vinted.
    //    Les pages des sites sont servies par le navigateur du banc (inventées, forme connue des bancs du dépôt) ; c'est la PAGE
    //    qui lit, l'extension range — chez CE vendeur, jamais chez un autre.
    const vendeurSeul = async (nom, u, routes, visites) => {
      M.USERS.set(u.email, { id: u.id, email: u.email, mdp: u.mdp });
      const ctx2 = await lancer(path.join(TMP, 'profil-' + nom), EXT); ctxs.push(ctx2);
      ctx2.on('page', (pg) => pg.on('pageerror', (e) => erreursPages.push(`${nom} ${(pg.url() || '').slice(0, 60)} : ${String(e.message).slice(0, 200)}`)));
      const s2 = M.ouvrir(M.USERS.get(u.email));
      await dansSW(ctx2, async (s) => { await saveSession({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user_id: s.user.id, email: s.user.email, user: s.user }); if (typeof noterAccordJetons === 'function') await noterAccordJetons('oui'); }, { access_token: s2.access_token, refresh_token: s2.refresh_token, user: s2.user });
      for (const [re, fn] of routes) await ctx2.route(re, fn);
      const pg = await ctx2.newPage();
      for (const v of visites) { await pg.goto(v.url).catch(() => {}); await attendre(1200); if (v.lire) await pg.evaluate(v.lire).catch((e) => erreursPages.push(nom + ' lire : ' + e.message)); await attendre(2500); }
      await releverErreursSW(ctx2);
      return ctx2;
    };
    const lignesDe = (owner) => M.lignes().filter((r) => r.owner === owner).map((r) => r.id);
    if (veut('L')) await cas('L. un vendeur Leboncoin SEUL (compte VRM neuf)', async () => {
      const U3 = { id: 'cccccccc-0000-4000-8000-000000000033', email: 'lbc-seul@exemple.test', mdp: 'mdp-lbc-seul' };
      const avantU = JSON.stringify(M.lignes().filter((r) => r.owner === U.id).map((r) => r.id).sort());
      const LBCID = 'bbbb3333-0000-4000-8000-000000000003';
      const json = (r, o) => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': 'https://www.leboncoin.fr', 'access-control-allow-credentials': 'true' }, body: JSON.stringify(o) });
      await vendeurSeul('lbc', U3, [
        ['https://www.leboncoin.fr/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="fr"><head><title>Mes annonces | leboncoin</title></head><body><h1>Mes annonces</h1><p>Faux leboncoin du banc.</p></body></html>' })],
        ['https://api.leboncoin.fr/**', (r) => { const u = r.request().url(); return json(r, u.includes('/counter') ? { unread: 1 } : /\/members\/me\/account/.test(u) ? { account: { account_id: LBCID, type: 'private' }, member: { account_id: LBCID, nickname: { value: 'Vendeuse LBC banc' } } } : u.includes('/myads') ? { ads: [
          { list_id: 2700000001, subject: 'Converse Chuck 70 (banc)', price: [45], images: { urls: ['https://img.leboncoin.fr/api/v1/lbcpb1/images/banc-1.jpg'] }, status: 'active' },
          { list_id: 2700000002, subject: 'Vans Old Skool (banc)', price: [35], images: { urls: ['https://img.leboncoin.fr/api/v1/lbcpb1/images/banc-2.jpg'] }, status: 'active' }] } : {}); }],
      ], [{ url: 'https://www.leboncoin.fr/mes-annonces', lire: async () => { await fetch(`https://api.leboncoin.fr/api/messaging/proxy/api/hal/bbbb3333-0000-4000-8000-000000000003/counter`); await fetch('https://api.leboncoin.fr/api/account/v1/members/me/account'); await fetch('https://api.leboncoin.fr/api/adfinder/v2/myads'); } }]);
      const siennes = await attendreQue(async () => { const l = lignesDe(U3.id); return l.some((x) => /lbc/i.test(x) && /listing|annonce/i.test(x)) ? l : null; }, 30000, 1000) || lignesDe(U3.id);
      if (BOUTIQUE) { dit(!siennes.some((x) => /lbc/i.test(x)) && siennes.length > 0, 'L : paquet de la boutique — Leboncoin est fermé, rien de ce site n’est rangé', siennes.join(', ')); return; }
      dit(siennes.some((x) => /lbc/i.test(x)), `L : ses annonces Leboncoin rangées chez ELLE (${siennes.filter((x) => /lbc/i.test(x)).join(', ')})`, siennes.join(', '));
      const ll = M.lignes().find((r) => r.owner === U3.id && /lbc_listings/.test(r.id));
      const ids = ll ? Object.keys((ll.data && (ll.data.items || ll.data)) || {}) : [];
      constat(ids.includes('2700000001') && ids.includes('2700000002'), `L : les 2 annonces, par leur n° Leboncoin (${ids.slice(0, 5).join(',')})`, ll ? JSON.stringify(ll.data).slice(0, 300) : 'pas de ligne lbc_listings');
      dit(!M.lignes('vinted_accounts').some((r) => r.owner === U3.id), 'L : aucun compte Vinted inventé pour elle');
      dit(!M.lignes().some((r) => r.owner !== U3.id && /^lbc_/.test(r.id)) && JSON.parse(avantU).every((id) => M.lignes().some((r) => r.owner === U.id && r.id === id)), 'L : rien de Leboncoin chez l’autre vendeur, rien de lui retiré', M.lignes().filter((r) => r.owner !== U3.id && /^lbc_/.test(r.id)).map((r) => r.owner + ':' + r.id).join(','));
      dit(!M.lignes().some((r) => r.owner === U3.id && /harvest_40[12]_|coffre_40/.test(r.id)), 'L : aucune ligne Vinted d’un autre chez elle');
    });
    if (veut('C')) await cas('C. un vendeur Vestiaire SEUL (compte VRM neuf)', async () => {
      const U4 = { id: 'cccccccc-0000-4000-8000-000000000044', email: 'vc-seul@exemple.test', mdp: 'mdp-vc-seul' };
      const avantU = JSON.stringify(M.lignes().filter((r) => r.owner === U.id).map((r) => r.id).sort());
      const API = 'https://apiv2.vestiairecollective.com';
      const json = (r, o) => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': 'https://fr.vestiairecollective.com', 'access-control-allow-credentials': 'true' }, body: JSON.stringify(o) });
      await vendeurSeul('vc', U4, [
        ['https://fr.vestiairecollective.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="fr"><head><title>Mes articles | Vestiaire Collective</title></head><body><h1>Mes articles</h1><p>Faux Vestiaire du banc.</p></body></html>' })],
        [API + '/**', (r) => { const u = new URL(r.request().url()); return json(r,
          /\/users\/me\/?$/.test(u.pathname) ? { data: { id: 'vcBanc44', type: 'user', attributes: { firstname: 'Inventee' } } }
          : /product-listings/.test(u.pathname) ? { meta: { count: 2, offset: 0 }, data: [
            { id: 'P4401', name: 'Baskets Nike Dunk Low (banc)', status: 'on_sale', price: { cents: 9900, currency: 'EUR' }, description: 'Réf. VRM-12', pictures: [{ path: 'https://images.vestiairecollective.com/produit/banc-P4401.jpg' }] },
            { id: 'P4402', name: 'Adidas Samba OG (banc)', status: 'on_sale', price: { cents: 7000, currency: 'EUR' }, description: 'Sans référence' }] }
          : /awaiting-shipping-items/.test(u.pathname) ? { meta: { count: 1, offset: 0 }, data: [{ id: 'V4501', product: { id: 'P4401', description: 'Réf. VRM-12' }, status: 'to_ship', shipByDate: new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10) }] }
          : /notification-feed-counter/.test(u.pathname) ? { data: { unseen: { messages: 2 } } } : { data: [] }); }],
      ], [{ url: 'https://fr.vestiairecollective.com/members/profile/', lire: async () => { const A = 'https://apiv2.vestiairecollective.com'; for (const x of ['/users/me', '/users/me/product-listings?offset=0&limit=48', '/users/me/awaiting-shipping-items', '/notification-feed-counter/v2']) await fetch(A + x, { credentials: 'include' }); } }]);
      const siennes = await attendreQue(async () => { const l = lignesDe(U4.id); return l.some((x) => /vc|vestiaire/i.test(x)) ? l : null; }, 30000, 1000) || lignesDe(U4.id);
      if (BOUTIQUE) { dit(!siennes.some((x) => /vc|vestiaire/i.test(x)) && siennes.length > 0, 'C : paquet de la boutique — Vestiaire est fermé, rien de ce site n’est rangé', siennes.join(', ')); return; }
      dit(siennes.some((x) => /vc|vestiaire/i.test(x)), `C : ses données Vestiaire rangées chez ELLE (${siennes.filter((x) => /vc|vestiaire/i.test(x)).join(', ')})`, siennes.join(', '));
      const txt = JSON.stringify(M.lignes().filter((r) => r.owner === U4.id).map((r) => r.data));
      constat(/P4401/.test(txt) && /P4402/.test(txt), 'C : ses 2 annonces par leur n° Vestiaire', txt.slice(0, 300));
      constat(/V4501/.test(txt), 'C : sa vente à expédier', txt.slice(0, 300));
      dit(!M.lignes('vinted_accounts').some((r) => r.owner === U4.id), 'C : aucun compte Vinted inventé pour elle');
      dit(!M.lignes().some((r) => r.owner !== U4.id && /^vc_/.test(r.id)) && JSON.parse(avantU).every((id) => M.lignes().some((r) => r.owner === U.id && r.id === id)), 'C : rien de Vestiaire chez les autres vendeurs, rien de lui retiré', M.lignes().filter((r) => r.owner !== U4.id && /^vc_/.test(r.id)).map((r) => r.owner + ':' + r.id).join(','));
    });

    // ══ Z. ERREURS ══════════════════════════════════════════════════════════════
    await releverErreursSW(ctx);
    console.log('\n── Z. erreurs');
    dit(erreursSW.length === 0, `Z : aucune erreur non rattrapée dans le service worker (${erreursSW.length})`, erreursSW.slice(0, 4).join(' || '));
    const vraies = erreursPages.filter((x) => !/about:blank/.test(x));   // une page vide (onglet ouvert par le banc), pas un site
    dit(vraies.length === 0, `Z : aucune erreur dans les pages des sites (${vraies.length})`, vraies.slice(0, 4).join(' || '));
    dit(!M.st.vinted.some((e) => e.uid && !COMPTES[e.uid]), 'Z : aucune requête Vinted sous un compte inconnu');
  } catch (e) {
    dit(false, 'le banc a levé', String(e && e.stack || e).slice(0, 600));
  } finally {
    for (const c of ctxs) await c.close().catch(() => {});
    await M.fermer();
    try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {}
  }
  if (process.env.BANC_MATRICE) fs.writeFileSync(process.env.BANC_MATRICE, JSON.stringify(matrice, null, 1));
  console.log(`\n${ko ? '❌' : '✅'} extension-gestes : ${ok} vert(s), ${ko} rouge(s)${constats.length ? `, ${constats.length} constat(s) : ${constats.join(' ; ')}` : ''}`);
  process.exit(ko ? 1 : 0);
})();
