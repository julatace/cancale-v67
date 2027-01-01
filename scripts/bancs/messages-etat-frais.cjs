#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « L'ÉTAT D'UNE CONVERSATION EST LE PLUS FRAIS » (4 déc., audit-site-3 — Julien, Messages à l'ordinateur, la paire
//  N° 174 : l'en-tête disait « Prix accepté · Paiement pas encore confirmé » alors que le fil portait « Ton colis est arrivé !
//  — Le colis est arrivé au point relais » : vente payée et livrée).
//  La vraie app (dist/), un monde INVENTÉ (le monde de messages-accepter-offre) :
//    · C1 : offre de 70 € ACCEPTÉE il y a 3 jours, puis le message d'état de Vinted « Ton colis est arrivé ! » hier ⇒
//      l'en-tête dit « Ton colis est arrivé ! » (le point relais en dessous), JAMAIS « Prix accepté » ni « Paiement pas encore
//      confirmé » ;
//    · C3 (témoin) : offre acceptée, rien après ⇒ « Prix accepté » reste dit (sinon le banc ne prouverait rien).
//  À 390 (tactile) et 1512, clair et sombre. Rouge sur origin/main (`BANC_DIST=`). BANC_CAPTURE=/dossier. BANC_PORT=4866.
//  + le haut de Messages : rangée des sites entière, aucune barre vide au-dessus du titre (`BANC_MUTANT=barre|coupe|defile` ⇒ rouge) ;
//  + ordinateur 1440×900 : la page ne défile pas, le volet liste défilé de 40 px garde la rangée des sites entière.
//  La règle : src/suiviMessagerieVinted.js ; ses cas purs : scripts/tests/messages-etat-frais.test.mjs.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4866;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const COURT = process.argv.includes('--court');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
// Le détail d'un échec « la page déborde » : chaque enfant de `.vrm-main` et sa hauteur (nommer le bloc qui pousse).
let pgCourante = null;
const enfantsMain = () => (pgCourante ? pgCourante.evaluate(() => { const m = document.querySelector('.vrm-main'); return m ? [...m.children].map((e) => String(e.className || e.tagName).split(' ')[0] + ':' + Math.round(e.getBoundingClientRect().height)).join(',') : ''; }).catch(() => '') : Promise.resolve(''));
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 600) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-etatfrais-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', B = '41000002';
const C1 = '7300001', C2 = '7300002', C3 = '7300003', CB = '7300101', TX1 = '8800001', OID1 = '9900001', ITEM1 = 91010001;
const AV = (n) => `https://images1.vinted.net/t/av-${n}/f800/profil.jpeg?s=banc`;
const NUMEROS = { [String(ITEM1)]: { numero: '174', min: '80', buyPrice: '40' } };
let M;

function semer() {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString(), ts = (min) => Math.round((t - min * 60000) / 1000);
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|harvest_|ext_appareil_|lbc_)/.test(r.id));
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }];
  // La configuration de départ déjà faite (sinon « Tu vends quoi ? » couvre l'écran au premier passage).
  { const at = iso(t - 30 * 864e5); const fait = { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 } };
    const mr = app.find((r) => r.id === 'main'); if (mr) Object.assign(mr.data = mr.data || {}, fait); else app.push({ id: 'main', owner: U.id, updated_at: iso(t), data: fait }); }
  const J = 24 * 60;
  app.push({ id: `harvest_${A}_inbox`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'inbox', domain: 'www.vinted.fr', nItems: 43, capturedAt: iso(t - 60000), payload: { conversations: [
    { id: Number(C1), unread: false, updated_at: iso(t - J * 60000), description: 'Ton colis est arrivé !', opposite_user: { id: 5001, login: 'acheteuse_lea' }, item_photos: [] },
    { id: Number(C2), unread: false, updated_at: iso(t - 50 * 60000), description: 'Merci !', opposite_user: { id: 5002, login: 'marc_92' }, item_photos: [] },
    { id: Number(C3), unread: false, updated_at: iso(t - 2 * J * 60000), description: 'Offre acceptée', opposite_user: { id: 5003, login: 'zoe.k' }, item_photos: [] },
    // (4 déc.) Beaucoup de conversations : le volet liste DÉFILE (capture de Julien, 318 non lues).
    ...Array.from({ length: 40 }, (_, i) => ({ id: 7400000 + i, unread: i % 3 === 0, updated_at: iso(t - (3 * J + i * 60) * 60000), description: 'Toujours disponible ?', opposite_user: { id: 6000 + i, login: 'acheteur_' + (i + 1) }, item_photos: [] })),
  ], pagination: {} } } });
  const fil = (conv, opp, messages, tx, item) => app.push({ id: `harvest_${A}_conv_${conv}`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'conv', capturedAt: iso(t - 60000),
    payload: { conversation: { id: Number(conv), allow_reply: true, opposite_user: opp, transaction: tx ? { id: Number(tx), item_id: item, current_user_side: 'seller' } : null, messages } } } });
  fil(C1, { id: 5001, login: 'acheteuse_lea' }, [
    { entity_type: 'message', created_at_ts: ts(4 * J), entity: { id: 1, body: 'Bonjour, vous feriez 70 € ?', user_id: 5001 } },
    { entity_type: 'offer_request_message', created_at_ts: ts(3 * J), entity: { offer_request_id: Number(OID1), transaction_id: Number(TX1), status: 20, current: true, price: { amount: '70.0', currency_code: 'EUR' }, user_id: 5001, status_title: 'Offre acceptée' } },
    { entity_type: 'action_message', created_at_ts: ts(J), entity: { title: 'Ton colis est arrivé !', subtitle: 'Le colis est arrivé au <a class="msg-status__link">point relais</a>' } },
  ], TX1, ITEM1);
  fil(C2, { id: 5002, login: 'marc_92' }, [{ entity_type: 'message', created_at_ts: ts(50), entity: { id: 4, body: 'Merci !', user_id: 5002 } }]);
  fil(C3, { id: 5003, login: 'zoe.k' }, [
    { entity_type: 'message', created_at_ts: ts(2 * J + 10), entity: { id: 5, body: '30 € ?', user_id: 5003 } },
    { entity_type: 'offer_request_message', created_at_ts: ts(2 * J), entity: { offer_request_id: 9900003, transaction_id: 8800003, status: 20, current: true, price: { amount: '30.0', currency_code: 'EUR' }, user_id: 5003, status_title: 'Offre acceptée' } },
  ], '8800003', 91010003);
  // (31 déc.) Le second site est eBay (ouvert le 24 déc.) : Leboncoin, qui tenait ce rôle, est caché à l'écran depuis le 30 déc. eBay PROUVÉ
  // (compte au registre, une lecture rangée) et un échange rendu par sa route (`contexte`) : la rangée des sites a ses deux sites.
  app.push({ id: 'ebay_comptes', owner: U.id, updated_at: iso(t), data: { comptes: [{ principal: true, cle: 'fedcba9876543210', pseudo: 'boutique_ebay' }] } });
  app.push({ id: 'ebay_orders', owner: U.id, updated_at: iso(t), data: { capturedAt: iso(t - 2 * 60000), orders: [] } });
}
// La fausse extension : `ping` ⇒ ready, `etat` ⇒ son état (compte de l'onglet), `exec GET` d'une conversation ⇒ la conversation
// (600 ms : l'aller-retour à vinted.fr), toute écriture refusée (l'app n'en envoie aucune : elle dépose des commandes).
const PONT = ({ version, uid, login, convs }) => {
  window.__pont = { exec: [], etats: 0 };
  if (!version) return;
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version });
    if (d.__vmr === 'etat') { window.__pont.etats++; post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, vrm: { ok: true, connecte: true, email: '' }, vinted: uid ? { uid, login } : null, cmds: {} } }); }
    if (d.__vmr === 'exec') {
      window.__pont.exec.push(d.method + ' ' + d.endpoint);
      const m = /^\/api\/v2\/conversations\/(\d+)$/.exec(String(d.endpoint || ''));
      const c = d.method === 'GET' && m ? convs[m[1]] : null;
      setTimeout(() => post(c ? { __vmr: 'result', reqId: d.reqId, ok: true, status: 200, data: { conversation: c } } : { __vmr: 'result', reqId: d.reqId, ok: false, status: 0, data: null }), 600);
    }
  });
  post({ __vmr: 'ready', version });
};
// Les temps, mesurés DANS la page depuis le début de la navigation.
const TEMPS = () => {
  window.__t = {};
  const voir = () => {
    const t = Math.round(performance.now()), T = window.__t;
    if (T.copie == null && document.querySelector('[data-copie-ecran="messages"]')) T.copie = t;
    if (T.liste == null && document.querySelector('[data-fils-tous] button[data-fil]')) T.liste = t;
    if (T.clic != null && T.apercu == null && document.querySelector('.vrm-chat-panel [data-fil-apercu], .vrm-chat-panel .vrm-bulle')) T.apercu = t;
    if (T.clic != null && T.bulle == null && document.querySelector('.vrm-chat-panel .vrm-chat-history .vrm-bulle')) T.bulle = t;
    // (10 déc., budget de vitesse) La feuille v4 d'une conversation est chargée à son ouverture : au PREMIER instant où le fil
    // existe, son style v4 doit déjà s'appliquer — sinon la conversation s'est dessinée sans style puis a bougé.
    // (24 déc., finitions-offres) La marge attendue est 14 px au téléphone depuis le redesign « écran plus clair » du 23 déc.
    // (src/messages/messages-clair-conv.css, feuille `chargerCssConversationV4`, protégée par messages-design.cjs) : la
    // conversation y pose `padding: 8px 14px 12px`. Sans cette feuille, src/natif/v4-conversation.css l'emporte (22 px) : 14 px
    // prouve donc toujours que la feuille clair-conv est appliquée avant le premier rendu — le témoin anti-éclair tient.
    if (T.clic != null && T.marge == null) { const h = document.querySelector('.vrm-chat-panel .vrm-chat-history'); if (h) T.marge = getComputedStyle(h).paddingLeft; }
  };
  new MutationObserver(voir).observe(document, { subtree: true, childList: true, attributes: true });
};

async function contexte(nav, { mobile, sombre, ext }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block', colorScheme: sombre ? 'dark' : 'light' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  // Les photos de profil : deux images de couleur (la photo de Léa, celle d'Hugo) ; le reste, le gris du monde.
  await ctx.route(/images1\.vinted\.net\/t\/av-/, (r) => { const lea = /av-lea/.test(r.request().url());
    r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="${lea ? '#7FA7C9' : '#9DBF8E'}"/><circle cx="48" cy="38" r="18" fill="#fff" opacity=".85"/><rect x="18" y="62" width="60" height="34" rx="17" fill="#fff" opacity=".85"/></svg>` }); });
  await ctx.route('https://vrm.center/api/ebay**', (r) => { let a = ''; try { a = JSON.parse(r.request().postData() || '{}').action || ''; } catch (_) {}
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(a === 'messages' ? { ok: true, page: 1, totalPages: 1, messages: [{ id: '5550001', itemId: '110000000044', titre: 'Veste en jean', sender: 'acheteur_x', subject: 'Question', body: 'Elle taille grand ?', responses: [], status: 'Unanswered', date: new Date(Date.now() - 90 * 60000).toISOString(), type: 'AskSellerQuestion' }] } : { ok: true }) }); });
  const s = M.ouvrir(M.USERS.get(U.email));
  const convs = {};
  for (const r of M.st.tables.app_data) { const m = /^harvest_(\d+)_conv_(\d+)$/.exec(r.id); if (m) convs[m[2]] = r.data.payload.conversation; }
  await ctx.addInitScript(({ s, uid, sombre, numeros }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(numeros)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre, numeros: NUMEROS });
  await ctx.addInitScript(TEMPS);
  const V = { 'a-jour': { version: '5.463.0', uid: A, login: 'boutique_a' }, ancienne: { version: '5.460.0', uid: A, login: 'boutique_a' }, absente: { version: '' } }[ext];
  await ctx.addInitScript(PONT, { ...V, convs });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(300); } return null; };

// (1er janv. 2027, CI : {"txt":null,"lu":true,"fil":""}) À la réouverture, la COPIE de l'écran montre déjà la conversation d'avant : le banc y lisait une
// bulle et y cliquait dans le vide (un clic de script, jamais refait). Seul l'écran VRAI compte ici.
async function ouvrirFil(pg, conv) {
  // (19 déc., train) Sous une CI chargée, la liste pouvait ne pas être encore là au moment du toucher (rien n'était touché, le fil
  // restait vide 20 s). On attend LA rangée de CETTE conversation (un état, jamais un délai fixe, §6.5), et un second toucher au
  // plus si le fil ne s'est pas ouvert. La règle jugée ensuite est la même.
  await attendreQue(pg, (c) => [...document.querySelectorAll('[data-fils-tous] button[data-fil]:not([data-copie-ecran] *, #vrm-apercu *, #vrm-demarrage *)')].some((x) => x.getAttribute('data-fil').endsWith(':' + c)) ? true : null, conv);
  for (let essai = 0; essai < 2; essai++) {
    await pg.evaluate((c) => { window.__t.clic = Math.round(performance.now()); window.__t.apercu = null; window.__t.bulle = null; window.__t.marge = null; const b = [...document.querySelectorAll('[data-fils-tous] button[data-fil]:not([data-copie-ecran] *, #vrm-apercu *, #vrm-demarrage *)')].find((x) => x.getAttribute('data-fil').endsWith(':' + c)); if (b) b.click(); }, conv);
    const ok = await attendreQue(pg, () => document.querySelector('.vrm-chat-panel .vrm-chat-history .vrm-bulle:not([data-copie-ecran] *, #vrm-apercu *, #vrm-demarrage *)') ? true : null, null, 20000);
    if (ok) return ok;
  }
  return null;
}



const lireEtat = (pg) => pg.evaluate(() => { const e = document.querySelector('.vrm-chat-negociation-etat:not([data-copie-ecran] *, #vrm-apercu *, #vrm-demarrage *)');
  return { txt: e ? e.innerText.replace(/\s+/g, ' ').trim() : null, source: e ? e.getAttribute('data-fil-etat-source') : null, fil: (document.querySelector('.vrm-chat-panel .vrm-chat-history:not([data-copie-ecran] *, #vrm-apercu *, #vrm-demarrage *)') || {}).innerText || '' }; });

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST}`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST}`);
  try {
    const formes = COURT ? [[false, false]] : process.env.BANC_TEL ? [[true, false], [true, true]] : [[true, false], [true, true], [false, false], [false, true]];
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${nom}`);
      semer();
      const ctx = await contexte(nav, { mobile, sombre, ext: 'absente' }); const pg = await ctx.newPage();
      const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
      await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
      await attendreQue(pg, () => document.querySelectorAll('[data-fils-tous] button[data-fil]').length >= 3 ? true : null);
      await attendre(1500);
      // (4 déc., capture de Julien) Le haut de Messages : la rangée des sites ENTIÈRE (aucune puce rognée par un parent qui
      // coupe) et aucune barre VIDE (un bloc peint, sans texte ni contrôle) au-dessus du titre.
      // BANC_MUTANT=barre|coupe : le défaut posé dans la page ⇒ le contrôle doit rougir (il sait échouer).
      if (process.env.BANC_MUTANT === 'barre') await pg.evaluate(() => { const h = [...document.querySelectorAll('h1')].find((x) => /Messages/.test(x.textContent)); if (h) { const d = document.createElement('div'); d.style.cssText = 'height:28px;width:300px;background:#D0D2D6;border-radius:10px'; const bloc = h.parentElement; bloc.parentElement.insertBefore(d, bloc); } });
      const lireHaut = () => pg.evaluate(() => {
        const vis = (e) => { const r = e.getBoundingClientRect(); const st = getComputedStyle(e); return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none'; };
        const puces = [...document.querySelectorAll('[data-fp="messages"] [data-fp-site]')].filter(vis);
        const rognees = puces.filter((pu) => { const r = pu.getBoundingClientRect(); for (let a = pu.parentElement; a && a !== document.body; a = a.parentElement) { const st = getComputedStyle(a); if (!/(hidden|clip|auto|scroll)/.test(st.overflowX + st.overflowY + st.overflow)) continue; const b = a.getBoundingClientRect(); if (r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 1 || r.bottom > b.bottom + 1) return true; } return r.top < 0; }).map((pu) => pu.getAttribute('data-fp-site'));
        const titre = [...document.querySelectorAll('h1')].find((h) => vis(h) && /Messages/.test(h.textContent));
        const yT = titre ? titre.getBoundingClientRect().top : 0;
        const vides = [...document.querySelectorAll('main *, .vrm-main *')].filter((e) => { if (!vis(e)) return false; const r = e.getBoundingClientRect(); if (r.bottom > yT || r.height < 16 || r.width < 120) return false; const st = getComputedStyle(e); const peint = (st.backgroundColor && !/rgba\(0, 0, 0, 0\)|transparent/.test(st.backgroundColor)) || parseFloat(st.borderTopWidth) > 0; if (!peint) return false; return !(e.innerText || '').trim() && !e.querySelector('button, a, input, svg, img'); }).map((e) => (e.className || e.tagName).toString().slice(0, 60) + ':' + Math.round(e.getBoundingClientRect().height));
        const pourquoi = puces.slice(0, 1).map((pu) => { const r = pu.getBoundingClientRect(); for (let a = pu.parentElement; a && a !== document.body; a = a.parentElement) { const st = getComputedStyle(a); if (!/(hidden|clip|auto|scroll)/.test(st.overflowX + st.overflowY + st.overflow)) continue; const b = a.getBoundingClientRect(); if (r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 1 || r.bottom > b.bottom + 1) return `${a.className} [${Math.round(b.top)},${Math.round(b.bottom)}] puce [${Math.round(r.top)},${Math.round(r.bottom)}]`; } return `haut ${Math.round(r.top)}`; });
        return { puces: puces.map((pu) => pu.getAttribute('data-fp-site')), rognees, titre: !!titre, vides, pourquoi: rognees.length ? pourquoi : undefined };
      });
      // (1er janv.) La rangée se complète quand les comptes du site sont lus (rouge une fois en CI : lue avec « Vinted » seul) : on attend l'état,
      // jamais un délai (§6.5) ; une rangée qui ne se complète pas reste rouge.
      if (!mobile) await attendreQue(pg, () => (document.querySelectorAll('[data-fp="messages"] [data-fp-site], [data-fp-site]').length >= 2 ? true : null));
      let haut = await lireHaut();
      // (9 déc., v4 maquette 19) Au téléphone, la rangée « Plateformes · Comptes » est rangée dans la feuille du rond « ⋯ » de la barre
      // (`data-v4-plus`) : la barre vide se juge sur l'écran, la rangée entière se juge LÀ où elle est (feuille ouverte).
      let feuilleV4 = false;
      if (mobile && !haut.puces.length && await pg.locator('[data-v4-plus="messages"]:visible').count()) {
        await pg.locator('[data-v4-plus="messages"]:visible').first().click(); feuilleV4 = true;
        await attendreQue(pg, () => document.querySelectorAll('[data-fp="messages"] [data-fp-site]').length >= 2 ? true : null); await attendre(700);
      }
      if (process.env.BANC_MUTANT === 'coupe') await pg.evaluate(() => { const r = document.querySelector('[data-fp="messages"]'); if (r) { r.style.flexWrap = 'nowrap'; r.style.overflow = 'hidden'; r.style.maxWidth = '140px'; } });
      if (feuilleV4 || process.env.BANC_MUTANT === 'coupe') { const h2 = await lireHaut(); haut = { ...h2, titre: haut.titre, vides: haut.vides }; }
      dit(haut.puces.length >= 2 && haut.rognees.length === 0, `${nom} : la rangée des sites est entière (${haut.puces.join(', ')})`, JSON.stringify(haut));
      dit(haut.titre && haut.vides.length === 0, `${nom} : aucune barre vide au-dessus du titre « Messages »`, JSON.stringify(haut.vides));
      // La feuille mesurée, l'écran repart propre (rechargé, comme avant la feuille) : la suite juge les fils, pas la feuille.
      if (feuilleV4) { await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' }); await attendreQue(pg, () => document.querySelectorAll('[data-fils-tous] button[data-fil]').length >= 3 ? true : null); await attendre(1500); }
      // (4 déc., capture de Julien : Safari ≈1440 × 900, sombre, beaucoup de conversations, volet liste défilé) — ordinateur seulement.
      if (!mobile) {
        pgCourante = pg; await pg.setViewportSize({ width: 1440, height: 900 }); await attendre(900);
        if (process.env.BANC_MUTANT === 'defile') await pg.evaluate(() => { const c = document.querySelector('.vrm-ms-colonne'); if (c) c.classList.remove('vrm-ms-colonne'); });
        // (5 déc.) L'ÉTAT, compté en images (≤ 10 après le changement de taille), pas un délai fixe : sous un processeur saturé (CI),
        // le recalage arrive plus tard en millisecondes, jamais en images. Une page qui ne se cale jamais reste rouge.
        const page = await pg.evaluate(async () => { const m = document.querySelector('.vrm-main'); if (!m) return null; let images = 0; while (m.scrollHeight > m.clientHeight + 2 && images < 10) { await new Promise((ok) => requestAnimationFrame(ok)); images++; } return { sh: m.scrollHeight, ch: m.clientHeight, images, msgh: (document.querySelector('.vrm-message-workspace') || { style: { getPropertyValue: () => '' } }).style.getPropertyValue('--vrm-msg-h') }; });
        dit(page && page.sh <= page.ch + 2, `${nom} 1440×900 : la page Messages tient dans l'écran (rien ne glisse sous la barre du haut)`, JSON.stringify(page) + ' ' + await enfantsMain());
        // (5 déc., CI rouge « 950 / 900 » sur main, la même valeur sur deux PR) Un bandeau de la coque qui arrive TARD — après les
        // recalages à 0,5 / 1,5 / 4 s — est un NOUVEL enfant de `.vrm-main` : la page doit se recaler quand même. Le bloc posé ici a la
        // hauteur et la place d'un bandeau (enfant de `.vrm-main`, avant l'écran), puis il repart.
        const tardif = await pg.evaluate(async () => {
          const m = document.querySelector('.vrm-main'); if (!m) return null;
          const b = document.createElement('div'); b.setAttribute('data-banc-bandeau-tardif', ''); b.style.cssText = 'height:50px;flex:none';
          m.insertBefore(b, m.querySelector(':scope > .vrm-attente') || m.lastElementChild);
          // (5 déc., CI sous charge) L'ÉTAT, pas un délai fixe (règle de preuve n° 5) : la page doit se recaler, 5 s au plus. Sans
          // recalage (le code d'avant), elle reste à 950 / 900 pour toujours : le contrôle reste rouge.
          // Compté en IMAGES (requestAnimationFrame), pas en millisecondes : un processeur saturé ralentit les images, pas leur nombre.
          // Mesuré : recalé en 2 à 3 images ; le code d'avant le 5 déc. attendait ses minuteries (≈ 80 images, 1,3 s).
          const t0 = performance.now(); let images = 0;
          while (m.scrollHeight > m.clientHeight + 2 && performance.now() - t0 < 8000) { await new Promise((ok) => requestAnimationFrame(ok)); images++; }
          const r = { sh: m.scrollHeight, ch: m.clientHeight, images, ms: Math.round(performance.now() - t0) };
          b.remove(); await new Promise((ok) => setTimeout(ok, 400));
          return r;
        });
        dit(tardif && tardif.sh <= tardif.ch + 2 && tardif.images <= 10, `${nom} 1440×900 : un bandeau arrivé tard au-dessus de l'écran ⇒ la page se recale aussitôt (10 images au plus) et tient dans l'écran`, JSON.stringify(tardif));
        const apres = await pg.evaluate(() => {
          const vol = document.querySelector('.vrm-message-workspace .vrm-inbox-column'); if (!vol) return null;
          // Ce qui défile VRAIMENT dans le volet (le volet lui-même avant le 4 déc., sa liste depuis).
          const col = [vol, ...vol.querySelectorAll('*')].find((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4) || vol;
          col.scrollTop = 200;
          return new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => {
            // (5 déc.) La rangée est passée AU-DESSUS du volet (`BarreSitesComptes`, en haut de l'écran) : après le défilement de la
            // liste, elle doit rester entière DANS LA FENÊTRE, sous la barre du haut (et non plus dans le volet).
            const zone = (() => { const m = document.querySelector('.vrm-main'); const b = document.querySelector('.vrm-barre-haut'); const r = m ? m.getBoundingClientRect() : { top: 0, bottom: innerHeight }; return { top: Math.max(r.top, b ? b.getBoundingClientRect().bottom : 0), bottom: Math.min(r.bottom, innerHeight) }; })();
            const dedans = !!document.querySelector('.vrm-inbox-column [data-fp="messages"]');
            const cb = dedans ? vol.getBoundingClientRect() : zone; const defile = col.scrollTop;
            // (27 déc., capture regardée) À l'ordinateur, la rangée est maintenant SUR la ligne du titre, dans la barre du haut : elle est « entière »
            // si elle tient dans la FENÊTRE et si rien ne la recouvre — son centre et ses quatre coins (3 px dedans) la touchent, elle.
            const puces = [...document.querySelectorAll('[data-fp="messages"] [data-fp-site]')].map((pu) => { const r = pu.getBoundingClientRect(); const barre = document.querySelector('.vrm-barre-haut'); const surBarre = !dedans && !!barre && r.top < barre.getBoundingClientRect().bottom;
              const haut0 = surBarre ? 0 : cb.top; const touche = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && (pu.contains(e) || e.contains(pu)); };
              const vue = [[(r.left + r.right) / 2, (r.top + r.bottom) / 2], [r.left + 9, r.top + 3], [r.right - 9, r.top + 3], [r.left + 9, r.bottom - 3], [r.right - 9, r.bottom - 3]].every(([x, y]) => touche(x, y)) && pu.contains(document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2));
              return { site: pu.getAttribute('data-fp-site'), haut: Math.round(r.top - haut0), bas: Math.round(cb.bottom - r.bottom), vue }; });
            ok({ defile, puces, coupees: puces.filter((x) => x.haut < 0 || x.bas < 0 || !x.vue).map((x) => x.site) });
          })));
        });
        dit(apres && apres.defile >= 30 && apres.puces.length >= 2 && apres.coupees.length === 0, `${nom} 1440×900 : volet liste défilé (200 px) ⇒ la rangée des sites reste entière en haut (du volet, ou de l'écran au-dessus)`, JSON.stringify(apres));
        await photo(pg, `defile-${nom}`);
        await pg.evaluate(() => { const v = document.querySelector('.vrm-message-workspace .vrm-inbox-column'); if (v) for (const e of [v, ...v.querySelectorAll('*')]) if (e.scrollTop) e.scrollTop = 0; });
      }
      // C1 : acceptée, puis le colis au point relais.
      let lu = await ouvrirFil(pg, C1); await attendre(1800);
      let e = await lireEtat(pg);
      await photo(pg, `etat-frais-livre-${nom}`);
      if (mobile) { const m = await pg.evaluate(() => window.__t.marge); dit(m === '14px', `${nom} : la conversation se dessine d'emblée au style v4 (feuille chargée avant, aucun éclair)`, m); }
      dit(lu && /arriv/i.test(e.fil), `${nom} : le fil de C1 montre « Ton colis est arrivé ! » (le banc sert la bonne forme)`, JSON.stringify(e).slice(0, 300));
      dit(e.txt && /Ton colis est arrivé/i.test(e.txt) && /point relais/i.test(e.txt), `${nom} : l'en-tête dit « Ton colis est arrivé ! · point relais »`, JSON.stringify({ txt: e.txt, source: e.source }));
      dit(!e.txt || (!/Prix accepté/i.test(e.txt) && !/Paiement pas encore confirmé/i.test(e.txt)), `${nom} : plus jamais « Prix accepté · Paiement pas encore confirmé » sur une vente livrée`, e.txt);
      // C3 (témoin) : acceptée, rien après.
      await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
      await attendreQue(pg, () => document.querySelectorAll('[data-fils-tous] button[data-fil]:not([data-copie-ecran] *, #vrm-apercu *, #vrm-demarrage *)').length >= 3 ? true : null);
      await attendre(1200);
      lu = await ouvrirFil(pg, C3); await attendre(1800);
      // (9 déc.) L'ÉTAT, pas un délai fixe (règle de preuve n° 5) : l'en-tête de la négociation, 10 s au plus (sous une machine chargée).
      await attendreQue(pg, () => document.querySelector('.vrm-chat-negociation-etat:not([data-copie-ecran] *, #vrm-apercu *, #vrm-demarrage *)') ? true : null, undefined, 10000);
      if (mobile) { const m = await pg.evaluate(() => window.__t.marge); dit(m === '14px', `${nom} : après un rechargement, la conversation se dessine d'emblée au style v4`, m); }
      e = await lireEtat(pg);
      dit(lu && e.txt && /Prix accepté/.test(e.txt), `${nom} : témoin — une offre acceptée sans rien après reste « Prix accepté »`, JSON.stringify({ txt: e.txt, lu, fil: (e.fil || '').slice(0, 160) }));
      // (1er janv. 2027) UN VRAI TOUCHER SUR LA COPIE, sur une conversation dont l'aperçu dit « accepté » : ce mot la faisait prendre pour un geste
      // qui engage, le toucher n'était jamais refait. On attend que la copie de Messages soit rangée (un état), puis qu'elle soit peinte.
      const copieRangee = await attendreQue(pg, () => Object.keys(localStorage).some((k) => k.startsWith('vrm_copie_index:') && /messages/.test(localStorage.getItem(k) || '')) ? true : null);
      await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'commit' });
      const cible = await attendreQue(pg, (c) => { const b = [...document.querySelectorAll('[data-copie-ecran] [data-fil]')].find((x) => x.getAttribute('data-fil').endsWith(':' + c) && x.getClientRects().length); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + Math.min(60, r.width / 2), r.top + r.height / 2]; }, C3, 20000);
      if (cible) { if (mobile) await pg.touchscreen.tap(cible[0], cible[1]); else await pg.mouse.click(cible[0], cible[1]); }
      const ouvertApres = cible && await attendreQue(pg, () => document.querySelector('.vrm-chat-panel .vrm-chat-history .vrm-bulle:not([data-copie-ecran] *, #vrm-apercu *, #vrm-demarrage *)') ? true : null, null, 20000);
      dit(copieRangee && cible && ouvertApres, `${nom} : un toucher posé sur la copie ouvre la conversation (« accepté » n'est pas un geste qui engage)`, JSON.stringify({ copieRangee, cible, ouvertApres }));
      dit(erreurs.length === 0, `${nom} : aucune erreur de page`, erreurs.join(' | '));
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
