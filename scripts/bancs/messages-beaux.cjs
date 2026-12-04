#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « MESSAGES BEAUX ET CLAIRS » (3 déc. 2026)
//  Julien : « les graphismes dans les messages sont moches et ce n'est pas clair quand un message est envoyé, quand on
//  refuse ou accepte une offre ». La vraie app (dist/), un monde INVENTÉ (offre de 70 € sur une paire affichée 85 €),
//  l'extension 5.518.0 avec boutique_a dans l'onglet ; l'extension n'est jouée que par la LIGNE `cmd_dist_*` que le banc
//  fait avancer (comme le ferait l'ordinateur : pris → fait, ou refusé avec SA raison).
//    E1 répondre ⇒ SA bulle à droite tout de suite, état « En file » (jamais « envoyé » au dépôt)
//    E2 la ligne passe à « fait » ⇒ « Envoyé » + l'heure, en vert (la nuit : à l'encre, R1)
//    E3 la ligne est refusée avec une raison ⇒ « Échec », la raison écrite, « Réessayer » ; le toucher dépose UNE nouvelle
//       commande avec le MÊME texte
//    E4 accepter l'offre (SA confirmation) ⇒ la ligne « fait » ⇒ « Offre acceptée · 70 € » + l'heure REMPLACE les boutons
//    E5 palette : (4 déc., R1) fond noir #000000, bulle reçue #151517 (sombre) ; aucune couleur bleue, violette, orange ou ambre
//       dans le fil ; le vert (#5BD68F) seulement sur un état fait
//    E6 aucune erreur de page, aucun débordement horizontal, cibles ≥ 44 px pour « Réessayer »
//  (3 déc., 2e passe — les défauts NETS vus sur les captures, chacun un contrôle rouge sur la 1re passe) :
//    F1 en-tête : UNE ligne de pseudo (« … » si long, jamais coupé au milieu du mot), le sous-titre sur une ligne, en-tête
//       ≤ 64 px au téléphone ; « Masquer » et l'actualisation en icônes rondes (aucun mot « Masquer » visible), 44 px
//    F2 la carte de l'article ne RECOUVRE aucune bulle (ni fixée par-dessus le fil, ni chevauchée)
//    F3 la miniature de l'article montre la PHOTO de l'annonce (par identité) ; sans photo, le glyphe « image » (cadre photo), jamais un objet dessiné ni un
//       carré vide
//    F4 après « Offre acceptée » (ligne « fait »), plus aucune ligne « En attente » pour CETTE offre dans le fil ; tant que le
//       geste n'est pas fait, rien n'est changé
//    F5 Accepter (plein clair), Contre-offre et Refuser (secondaires) : même hauteur ≥ 44 px, Contre-offre et Refuser dessinés
//       pareil (même fond, aucun trait ni ombre), aucun texte flottant
//    F6 la carte d'offre : au plus UNE ligne d'aide compacte (« −18 % · mini atteint »), le détail sous « Pourquoi ? »
//    F7 réponses rapides : une rangée qui défile (nowrap, overflow-x), chaque puce avec son icône, 44 px
//    F8 la bulle « En file » : opaque, texte contrasté (AA ≥ 4,5), une animation d'envoi
//    L1 la liste : avatar, nom et aperçu du dernier message sur UNE ligne chacun, l'heure, le point non lu, l'offre en badge ;
//       aucune vignette vide
//  (3 déc., 2e passe — les défauts NETS vus sur les captures, chacun un contrôle rouge sur la 1re passe) :
//    F1 en-tête : UNE ligne de pseudo (« … » si long, jamais coupé au milieu du mot), le sous-titre sur une ligne, en-tête
//       ≤ 64 px au téléphone ; « Masquer » et l'actualisation en icônes rondes (aucun mot « Masquer » visible), 44 px
//    F2 la carte de l'article ne RECOUVRE aucune bulle (ni fixée par-dessus le fil, ni chevauchée)
//    F3 la miniature de l'article montre la PHOTO de l'annonce (par identité) ; sans photo, le glyphe « image » (cadre photo), jamais un objet dessiné ni un
//       carré vide
//    F4 après « Offre acceptée » (ligne « fait »), plus aucune ligne « En attente » pour CETTE offre dans le fil ; tant que le
//       geste n'est pas fait, rien n'est changé
//    F5 Accepter (plein clair), Contre-offre et Refuser (secondaires) : même hauteur ≥ 44 px, Contre-offre et Refuser dessinés
//       pareil (même fond, aucun trait ni ombre), aucun texte flottant
//    F6 la carte d'offre : au plus UNE ligne d'aide compacte (« −18 % · mini atteint »), le détail sous « Pourquoi ? »
//    F7 réponses rapides : une rangée qui défile (nowrap, overflow-x), chaque puce avec son icône, 44 px
//    F8 la bulle « En file » : opaque, texte contrasté (AA ≥ 4,5), une animation d'envoi
//    L1 la liste : avatar, nom et aperçu du dernier message sur UNE ligne chacun, l'heure, le point non lu, l'offre en badge ;
//       aucune vignette vide
//  390 tactile (deviceScaleFactor 2) et 1512, sombre (l'apparence par défaut) et clair. BANC_CAPTURE=/dossier pour les
//  captures, BANC_DIST pour un autre build (la preuve sur le code d'avant), BANC_PORT=4871. --court : 390 sombre.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4871;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const COURT = process.argv.includes('--court');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 600) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mbeaux-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001';
const C1 = '7300001', TX1 = '8800001', OID1 = '9900001', ITEM1 = 91010001;
const C3 = '7300003', TX3 = '8800003', ITEM3 = 91010003;   // (2e passe) un article SANS photo : le glyphe « image » du jeu commun, jamais un carré vide ni un objet dessiné
const AV = (n) => `https://images1.vinted.net/t/av-${n}/f800/profil.jpeg?s=banc`;
const NUMEROS = { [String(ITEM1)]: { numero: '124', min: '60', buyPrice: '40' } };
const VERSION = '5.518.0';
let M;

function semer() {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString(), ts = (min) => Math.round((t - min * 60000) / 1000);
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|harvest_|ext_appareil_|lbc_)/.test(r.id));
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }];
  app.push({ id: `harvest_${A}_inbox`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'inbox', domain: 'www.vinted.fr', nItems: 2, capturedAt: iso(t - 60000), payload: { conversations: [
    { id: Number(C1), unread: true, updated_at: iso(t - 4 * 60000), description: 'Elle taille grand ? Je fais du 42', opposite_user: { id: 5001, login: 'acheteuse_lea', photo: { url: AV('lea') } }, item_photos: [] },
    { id: 7300002, unread: false, updated_at: iso(t - 50 * 60000), description: 'Merci, bien reçu !', opposite_user: { id: 5002, login: 'marc_92' }, item_photos: [] },
    { id: Number(C3), unread: false, updated_at: iso(t - 90 * 60000), description: 'Vous faites un prix ?', opposite_user: { id: 5003, login: 'paul_sans_photo' }, item_photos: [] },
  ], pagination: { total_entries: 3 } } } });
  const fil = (conv, opp, messages, tx, item, titre = 'Nike P-6000 noire') => app.push({ id: `harvest_${A}_conv_${conv}`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'conv', capturedAt: iso(t - 60000),
    payload: { conversation: { id: Number(conv), allow_reply: true, opposite_user: opp, transaction: tx ? { id: Number(tx), item_id: item, item_title: titre } : null, messages } } } });
  fil(C1, { id: 5001, login: 'acheteuse_lea', photo: { url: AV('lea') } }, [
    { entity_type: 'message', created_at_ts: ts(30), entity: { id: 1, body: 'Bonjour, la Nike P-6000 est toujours dispo ?', user_id: 5001 } },
    { entity_type: 'message', created_at_ts: ts(26), entity: { id: 2, body: 'Bonjour ! Oui, toujours disponible.', user_id: Number(A) } },
    { entity_type: 'offer_request_message', created_at_ts: ts(5), entity: { offer_request_id: Number(OID1), transaction_id: Number(TX1), status: 10, current: true, price: { amount: '70.0', currency_code: 'EUR' }, user_id: 5001, status_title: 'En attente' } },
    { entity_type: 'message', created_at_ts: ts(4), entity: { id: 3, body: 'Elle taille grand ? Je fais du 42', user_id: 5001 } },
  ], TX1, ITEM1);
  fil(C3, { id: 5003, login: 'paul_sans_photo' }, [{ entity_type: 'message', created_at_ts: ts(90), entity: { id: 5, body: 'Vous faites un prix ?', user_id: 5003 } }], TX3, ITEM3, 'Adidas Samba blanche');
  fil('7300002', { id: 5002, login: 'marc_92' }, [{ entity_type: 'message', created_at_ts: ts(50), entity: { id: 4, body: 'Merci, bien reçu !', user_id: 5002 } }]);
  const item = { id: ITEM1, title: 'Nike P-6000 noire', size: '42', price: { amount: '85', currency_code: 'EUR' }, is_hidden: false, is_closed: false, is_draft: false, is_reserved: false, photo: { url: 'https://images1.vinted.net/t/' + ITEM1 + '/f800/photo.jpeg' } };
  const item3 = { id: ITEM3, title: 'Adidas Samba blanche', size: '40', price: { amount: '70', currency_code: 'EUR' }, is_hidden: false, is_closed: false, is_draft: false, is_reserved: false };
  app.push({ id: `harvest_${A}_listings`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'listings', nItems: 2, capturedAt: iso(t - 2 * 60000), payload: { code: 0, pagination: {}, items: [item, item3] } } });
}
const lignesCmd = () => (M.st.tables.app_data || []).filter((r) => /^cmd_dist_/.test(r.id));
const commandes = () => lignesCmd().map((r) => r.data || {});
// L'ordinateur, joué : la DERNIÈRE commande de ce geste passe à l'état donné (comme `finirDist` de l'extension).
function finir(geste, etat, plus = {}) {
  const l = lignesCmd().filter((r) => r.data && r.data.geste === geste).sort((a, b) => (b.data.demandeLe || 0) - (a.data.demandeLe || 0))[0];
  if (!l) return false;
  l.data = Object.assign({}, l.data, { etat, prisLe: Date.now() - 4000, finiLe: Date.now(), appareil: 'nav-banc' }, plus);
  return true;
}

const PONT = ({ version, uid, login, convs }) => {
  window.__pont = { exec: [] };
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, vrm: { ok: true, connecte: true, email: '' }, vinted: { uid, login }, cmds: {} } });
    if (d.__vmr === 'exec') {
      window.__pont.exec.push(d.method + ' ' + d.endpoint);
      const m = /^\/api\/v2\/conversations\/(\d+)$/.exec(String(d.endpoint || ''));
      const c = d.method === 'GET' && m ? convs[m[1]] : null;
      setTimeout(() => post(c ? { __vmr: 'result', reqId: d.reqId, ok: true, status: 200, data: { conversation: c } } : { __vmr: 'result', reqId: d.reqId, ok: false, status: 0, data: null }), 400);
    }
  });
  post({ __vmr: 'ready', version });
};

async function contexte(nav, { mobile, sombre }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block', colorScheme: sombre ? 'dark' : 'light', deviceScaleFactor: 2 },
    mobile ? { isMobile: true, hasTouch: true } : {}));
  await ctx.route(/images1\.vinted\.net\/t\/av-/, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' },
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#8E969F"/><circle cx="48" cy="38" r="18" fill="#fff" opacity=".85"/><rect x="18" y="62" width="60" height="30" rx="15" fill="#fff" opacity=".85"/></svg>' }));
  // F3 : la photo de l'annonce (inventée) — une forme colorée, pour prouver qu'elle s'affiche dans la carte de l'article.
  await ctx.route(new RegExp('images1\\.vinted\\.net/t/' + ITEM1 + '/'), (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' },
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><rect width="240" height="240" fill="#D9DDE2"/><rect x="40" y="40" width="160" height="160" rx="20" fill="#7A828C"/><circle cx="120" cy="120" r="42" fill="#C9CED4"/></svg>' }));
  // F3 : la photo de l'annonce (inventée) — une forme colorée, pour prouver qu'elle s'affiche dans la carte de l'article.
  await ctx.route(new RegExp('images1\\.vinted\\.net/t/' + ITEM1 + '/'), (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' },
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><rect width="240" height="240" fill="#D9DDE2"/><rect x="40" y="40" width="160" height="160" rx="20" fill="#7A828C"/><circle cx="120" cy="120" r="42" fill="#C9CED4"/></svg>' }));
  const s = M.ouvrir(M.USERS.get(U.email));
  const convs = {};
  for (const r of M.st.tables.app_data) { const m = /^harvest_(\d+)_conv_(\d+)$/.exec(r.id); if (m) convs[m[2]] = r.data.payload.conversation; }
  await ctx.addInitScript(({ s, uid, sombre, numeros }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(numeros)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre, numeros: NUMEROS });
  await ctx.addInitScript(PONT, { version: VERSION, uid: A, login: 'boutique_a', convs });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, arg, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(300); } return null; };
async function ouvrirFil(pg, conv) {
  await pg.evaluate((c) => { const b = [...document.querySelectorAll('[data-fils-tous] button[data-fil]')].find((x) => x.getAttribute('data-fil').endsWith(':' + c)); if (b) b.click(); }, conv);
  return attendreQue(pg, () => document.querySelector('.vrm-chat-panel .vrm-chat-history .vrm-bulle') ? true : null, null, 20000);
}
async function ecrire(pg, texte) {
  const ch = await pg.$('.vrm-chat-panel textarea.vrm-mp-champ');
  if (!ch) return false;
  await ch.fill(texte); await attendre(200);
  await pg.click('.vrm-chat-panel [data-agir-envoyer]').catch(() => {});
  return true;
}
const lireEnvoi = () => { const b = [...document.querySelectorAll('.vrm-chat-panel [data-mb-envoi]')].pop(); if (!b) return null;
  const e = b.querySelector('[data-mb-ton]:not([data-mb-envoi])') || b.querySelector('.vrm-mb-etat'); const r = b.querySelector('[data-mb-reessayer]');
  const bb = b.getBoundingClientRect(), pan = (document.querySelector('.vrm-chat-panel') || document.body).getBoundingClientRect();
  return { texte: (b.querySelector('.vrm-mb-envoi-b') || {}).textContent || '', ton: e && e.getAttribute('data-mb-ton'), mot: e && (e.querySelector('[data-mb-mot]') || {}).textContent, heure: !!(e && e.querySelector('time[data-mb-heure]')),
    raison: e && (e.querySelector('[data-mb-raison]') || {}).textContent || '', reessayer: r ? r.getBoundingClientRect().height : 0, couleur: e && getComputedStyle(e).color, droite: Math.round(pan.right - bb.right) }; };

// Les couleurs PEINTES dans le fil : teinte et saturation ; bleu, violet, orange, ambre interdits.
const couleurs = () => {
  const p = document.querySelector('.vrm-chat-panel'); if (!p) return null;
  const rgb = (s) => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(s || ''); return m && (m[4] == null || Number(m[4]) > 0.2) ? [Number(m[1]), Number(m[2]), Number(m[3])] : null; };
  const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return [h, s, l]; };
  const fautes = [], verts = [];
  for (const el of p.querySelectorAll('*')) {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    for (const [k, v] of [['fond', cs.backgroundColor], ['texte', el.childElementCount === 0 && el.textContent.trim() ? cs.color : '']]) {
      const c = rgb(v); if (!c) continue; const [h, s, l] = hsl(c); if (s < 0.3 || l < 0.12 || l > 0.95) continue;
      const nom = (el.className && String(el.className.baseVal != null ? el.className.baseVal : el.className)).slice(0, 60) + ' ' + k + ' ' + v;
      if ((h >= 15 && h < 55) || (h >= 185 && h < 330)) fautes.push(nom);
      else if (h >= 90 && h < 185) verts.push({ nom, fait: !!el.closest('[data-mb-ton="ok"]') });
    }
  }
  const bulle = document.querySelector('.vrm-chat-panel .vrm-bulle[data-bulle="acheteur"]');
  return { fond: getComputedStyle(p).backgroundColor, bulle: bulle && getComputedStyle(bulle).backgroundColor, fautes: fautes.slice(0, 8), verts: verts.filter((v) => !v.fait).map((v) => v.nom).slice(0, 8),
    deb: document.documentElement.scrollWidth - document.documentElement.clientWidth };
};

// ── (2e passe) LES MESURES DES DÉFAUTS NETS, dans la page ────────────────────────────────────────────────────────────────
// Outils communs (passés en texte à la page) : couleurs, contraste WCAG après composition de l'opacité, visibilité, lignes.
const MESURES_COMMUNES = () => {
  const rgb = (s) => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(s || ''); return m ? [Number(m[1]), Number(m[2]), Number(m[3]), m[4] == null ? 1 : Number(m[4])] : null; };
  const sur = (c, f, a) => [0, 1, 2].map((i) => c[i] * a + f[i] * (1 - a));
  const lum = (c) => { const k = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
  const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const opacite = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= Number(getComputedStyle(e).opacity || 1); return o; };
  const fondDe = (el) => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c && c[3] > 0.5) return c.slice(0, 3); } return [255, 255, 255]; };
  const visible = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const lignes = (el) => { if (!el) return 0; const cs = getComputedStyle(el); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.25; return Math.round(el.getBoundingClientRect().height / lh * 10) / 10; };
  return { rgb, sur, contraste, opacite, fondDe, visible, lignes };
};
const COMMUNES = MESURES_COMMUNES.toString();
const mesuresFil = (communes) => {
  const { visible, lignes } = (0, eval)('(' + communes + ')')();
  const p = document.querySelector('.vrm-chat-panel'); if (!p) return null;
  const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom) }; };
  // F1 l'en-tête
  const tete = p.querySelector('.vrm-chat-head'), nom = tete && tete.querySelector('.vrm-chat-head-n'), sous = tete && tete.querySelector('.vrm-chat-head-s');
  const boutons = tete ? [...tete.querySelectorAll('button')].filter(visible).map((b) => { const r = b.getBoundingClientRect(); return { txt: (b.innerText || '').trim(), w: Math.round(r.width), h: Math.round(r.height),
    rond: parseFloat(getComputedStyle(b).borderTopLeftRadius) >= Math.min(r.width, r.height) / 2 - 1, nomA: b.getAttribute('aria-label') || '',
    ico: [...b.querySelectorAll('svg')].some((g) => { const q = g.getBoundingClientRect(); return q.width >= 12 && q.height >= 12; }) }; }) : [];
  const f1 = tete ? { h: R(tete).h, nomL: lignes(nom), nomCoupe: nom ? getComputedStyle(nom).textOverflow : '', sousL: lignes(sous), boutons, avatar: !!tete.querySelector('[data-fil-avatar]') } : null;
  // F2 le recouvrement : la carte de l'article contre chaque bulle / carte visible du fil, à trois positions de défilement
  const paire = p.querySelector('.vrm-chat-paire'), hist = p.querySelector('.vrm-chat-history');
  const recouvre = [];
  if (paire && hist) {
    for (const pos of [0, 0.5, 1]) {
      hist.scrollTop = Math.round((hist.scrollHeight - hist.clientHeight) * pos);
      const P = paire.getBoundingClientRect(), H = hist.getBoundingClientRect();
      for (const b of hist.querySelectorAll('.vrm-bulle, .vrm-mp-offre, .vrm-chat-offer-event')) {
        if (!visible(b) || b.contains(paire) || paire.contains(b)) continue; const r = b.getBoundingClientRect();
        const haut = Math.max(r.top, H.top), bas = Math.min(r.bottom, H.bottom); if (bas <= haut) continue;   // hors de la fenêtre du fil
        const iy = Math.min(bas, P.bottom) - Math.max(haut, P.top), ix = Math.min(r.right, P.right) - Math.max(r.left, P.left);
        if (iy > 1 && ix > 1) recouvre.push(`${pos}:${(b.innerText || '').trim().slice(0, 24)} ${Math.round(iy)}px`);
      }
    }
    hist.scrollTop = hist.scrollHeight;
  }
  // F3 la miniature
  const ph = paire && paire.querySelector('.vrm-chat-paire-ph'), img = ph && ph.querySelector('img');
  const f3 = ph ? { img: !!img, charge: !!(img && img.complete && img.naturalWidth > 0), icone: !!ph.querySelector('svg'), taille: R(ph) } : null;
  // F5 les trois gestes
  const bt = (sel) => { const b = p.querySelector(sel); if (!b || !visible(b)) return null; const cs = getComputedStyle(b); return { h: Math.round(b.getBoundingClientRect().height), fond: cs.backgroundColor, bord: cs.borderTopWidth + ' ' + cs.borderTopStyle, ombre: cs.boxShadow, txt: (b.innerText || '').trim() }; };
  const f5 = { acc: bt('[data-agir-accepter]'), contre: bt('.vrm-mp-gestes [data-agir-autre-prix]'), ref: bt('[data-agir-refuser]') };
  // F6 la carte d'offre : ce qui est VISIBLE sous le montant (puces, lignes d'aide), hors « Pourquoi ? » replié
  const carte = p.querySelector('.vrm-mp-offre');
  const aide = carte ? [...carte.querySelectorAll('.vrm-mp-puce, .vrm-mp-offre-aide, .vrm-offre-repere')].filter((e) => visible(e) && !e.closest('details:not([open])')) : [];   // un « Pourquoi ? » fermé ne montre rien
  const f6 = carte ? { n: aide.length, textes: aide.map((e) => (e.innerText || '').trim()), lignes: aide.map((e) => lignes(e)), pourquoi: !!carte.querySelector('details[data-n-pourquoi]') } : null;
  // F7 les réponses rapides
  const rang = p.querySelector('.vrm-mp-puces');
  const puces = rang ? [...rang.querySelectorAll('.vrm-mp-rr')].filter(visible) : [];
  const f7 = rang ? { n: puces.length, wrap: getComputedStyle(rang).flexWrap, ox: getComputedStyle(rang).overflowX, icones: puces.filter((b) => b.querySelector('svg')).length, h: puces.map((b) => Math.round(b.getBoundingClientRect().height)) } : { n: 0 };
  const av = hist ? getComputedStyle(hist, '::before') : null;
  const fondu = !!(av && av.position === 'sticky' && /gradient/.test(av.backgroundImage) && parseFloat(av.height) >= 8);
  return { f1, recouvre, f3, f5, f6, f7, paire: R(paire), hist: R(hist), fondu, dansFil: !!(paire && hist && hist.contains(paire)) };
};
// F4 : les lignes d'offre du fil (évènements), leur texte
const lignesOffre = () => [...document.querySelectorAll('.vrm-chat-panel .vrm-chat-offer-event')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height; }).map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim());
// F8 : la bulle en file
const mesureEnFile = (communes) => {
  const { rgb, sur, contraste, opacite, fondDe } = (0, eval)('(' + communes + ')')();
  const e = [...document.querySelectorAll('.vrm-chat-panel [data-mb-envoi][data-mb-ton="file"]')].pop(); if (!e) return null;
  const b = e.querySelector('.vrm-mb-envoi-b'); if (!b) return null;
  const o = opacite(b), page = fondDe(e.parentElement), cs = getComputedStyle(b), cf = rgb(cs.backgroundColor);
  const fond = sur(cf.slice(0, 3), page, o * cf[3]), texte = sur(rgb(cs.color).slice(0, 3), fond, o);
  const anims = [cs.animationName, getComputedStyle(e).animationName].filter((n) => n && n !== 'none' && n !== 'vrm-mb-entre');
  return { opacite: Math.round(o * 100) / 100, contraste: Math.round(contraste(texte, fond) * 100) / 100, animBulle: anims };
};
// L1 : la liste
const mesuresListe = (communes) => {
  const { visible, lignes } = (0, eval)('(' + communes + ')')();
  return [...document.querySelectorAll('[data-fils-tous] button[data-fil]')].map((b) => {
    const nom = b.querySelector('.vg-fil-1 b'), ext = b.querySelector('.vg-fil-apercu') || b.querySelector('.vg-fil-extrait'), quand = b.querySelector('.vg-fil-quand');
    const vides = [...b.querySelectorAll('span, img')].filter((x) => { if (!visible(x)) return false; const r = x.getBoundingClientRect(); if (r.width < 12 || r.height < 12) return false;
      if (x.tagName === 'IMG') return !(x.complete && x.naturalWidth > 0); return x.childElementCount === 0 && !(x.textContent || '').trim() && getComputedStyle(x).backgroundImage === 'none'; }).map((x) => x.className || x.tagName);
    return { nom: (nom && nom.innerText) || '', nomL: lignes(nom), apercu: ext ? (ext.innerText || '').trim() : '', apercuL: lignes(ext), heure: !!(quand && /\d/.test(quand.innerText || '')),
      avatar: !!b.querySelector('[data-fil-tuile]'), nonlu: b.getAttribute('data-nonlu') === '1', point: !!b.querySelector('.vg-fil-nl'), offre: b.getAttribute('data-fil-offre'),
      badge: !!b.querySelector('[data-fil-badge-offre]'), vides, h: Math.round(b.getBoundingClientRect().height) };
  });
};

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST}`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST}`);
  try {
    const formes = COURT ? [[true, true]] : [[true, true], [true, false], [false, true], [false, false]];
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${nom}`);
      semer();
      const ctx = await contexte(nav, { mobile, sombre }); const pg = await ctx.newPage();
      const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
      await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
      await attendreQue(pg, () => document.querySelectorAll('[data-fils-tous] button[data-fil]').length >= 2 ? true : null);
      await attendre(1200);
      await photo(pg, `liste-${nom}`);
      const ls = await pg.evaluate(mesuresListe, COMMUNES);
      const lea = ls.find((x) => /acheteuse_lea/.test(x.nom)) || null;
      dit(ls.length >= 2 && ls.every((x) => x.avatar && x.nomL <= 1.3 && x.apercu && x.apercuL <= 1.3 && x.heure && x.vides.length === 0), `${nom} L1 chaque ligne : avatar, nom et aperçu sur UNE ligne, l'heure, aucune vignette vide`, JSON.stringify(ls.filter((x) => !(x.avatar && x.nomL <= 1.3 && x.apercu && x.apercuL <= 1.3 && x.heure && x.vides.length === 0))));
      dit(lea && lea.nonlu && lea.point && lea.offre === '70' && lea.badge && /taille grand/i.test(lea.apercu), `${nom} L1 non lu = point ; l'offre en BADGE, l'aperçu du dernier message gardé`, JSON.stringify(lea));
      await ouvrirFil(pg, C3);
      const sans = await attendreQue(pg, () => { const ph = document.querySelector('.vrm-chat-panel .vrm-chat-paire .vrm-chat-paire-ph'); if (!ph) return null;
        const r = ph.getBoundingClientRect(); return { glyphe: !!ph.querySelector('[data-n-glyphe="image"] svg'), objet: !!ph.querySelector('[data-paire-silhouette], .vrm-mb-silhouette'), fond: getComputedStyle(ph).backgroundColor, img: !!ph.querySelector('img'), w: Math.round(r.width), h: Math.round(r.height) }; }, null, 15000);
      dit(sans && sans.glyphe && !sans.objet && !sans.img && sans.w >= 40, `${nom} F3 sans photo : le glyphe « image » (cadre photo), jamais un carré vide ni une chaussure dessinée`, JSON.stringify(sans));
      await photo(pg, `sans-photo-${nom}`);
      await pg.click('.vrm-chat-panel .vrm-chat-back').catch(() => {});
      await attendre(800);
      await ouvrirFil(pg, C1);
      await attendreQue(pg, () => document.querySelector('[data-agir-accepter]') ? true : null, null, 20000);
      await attendre(1200);
      await photo(pg, `fil-${nom}`);
      const mf = await pg.evaluate(mesuresFil, COMMUNES);
      if (process.env.BANC_SONDE) console.log(await pg.evaluate(() => { const o = document.querySelector('.vrm-mp-offre'); const t = []; const vis = (e, d) => { for (const c of e.children) { const r = c.getBoundingClientRect(); t.push(`${'  '.repeat(d)}${c.tagName}.${String(c.className).slice(0, 50)} y=${Math.round(r.top)} h=${Math.round(r.height)} w=${Math.round(r.width)}`); if (d < 3) vis(c, d + 1); } }; if (o) vis(o, 0);
        const b = document.querySelector('.vrm-chat-back'); const cs = b && getComputedStyle(b); t.push('back ' + (cs && cs.backgroundColor + ' ' + cs.boxShadow));
        for (const r of document.querySelectorAll('[data-fils-tous] button[data-fil]')) t.push('ligne ' + r.getAttribute('data-fil') + ' ' + [...r.querySelectorAll('span, img')].filter((x) => { const q = x.getBoundingClientRect(); return q.width >= 12 && q.height >= 12 && (x.tagName === 'IMG' ? !(x.complete && x.naturalWidth > 0) : x.childElementCount === 0 && !(x.textContent || '').trim() && getComputedStyle(x).backgroundImage === 'none'); }).map((x) => x.className + ' ' + x.tagName).join(' | '));
        return t.join('\n'); }));
      const t1 = mf && mf.f1;
      dit(t1 && t1.nomL <= 1.3 && t1.sousL <= 1.3 && t1.nomCoupe === 'ellipsis' && t1.avatar && (!mobile || t1.h <= 64), `${nom} F1 en-tête sur une ligne : avatar, pseudo « … », sous-titre, ≤ 64 px`, JSON.stringify(t1 && { h: t1.h, nomL: t1.nomL, sousL: t1.sousL, coupe: t1.nomCoupe, av: t1.avatar }));
      dit(t1 && t1.boutons.length >= 2 && t1.boutons.every((b) => !b.txt && b.nomA && b.ico && b.rond && b.h >= 44 && b.w >= 44) && t1.boutons.some((b) => /masquer/i.test(b.nomA)), `${nom} F1 « Masquer » et l'actualisation en icônes rondes nommées (44 px, aucun mot)`, JSON.stringify(t1 && t1.boutons));
      dit(mf && mf.paire && mf.recouvre.length === 0 && (mf.dansFil || (mf.paire.b <= mf.hist.y + 1 && mf.fondu)), `${nom} F2 la carte de l'article ne recouvre aucune bulle ; le fil commence dessous avec un fondu (ou défile avec elle)`,
        JSON.stringify(mf && { recouvre: mf.recouvre, paire: mf.paire, hist: mf.hist, fondu: mf.fondu, dansFil: mf.dansFil }));
      dit(mf && mf.f3 && mf.f3.img && mf.f3.charge, `${nom} F3 la miniature montre la photo de l'annonce`, JSON.stringify(mf && mf.f3));
      const g5 = mf && mf.f5;
      dit(g5 && g5.acc && g5.contre && g5.ref && [g5.acc.h, g5.contre.h, g5.ref.h].every((h) => h >= 44) && Math.abs(g5.contre.h - g5.ref.h) <= 1 && Math.abs(g5.acc.h - g5.ref.h) <= 1
        && g5.contre.fond === g5.ref.fond && !/rgba\(0, 0, 0, 0\)|transparent/.test(g5.contre.fond) && g5.contre.ombre === 'none' && g5.ref.ombre === 'none' && /^0px/.test(g5.ref.bord) && /^0px/.test(g5.contre.bord) && g5.acc.fond !== g5.ref.fond,
        `${nom} F5 Accepter plein, Contre-offre et Refuser secondaires pareils (même hauteur ≥ 44, aucun trait ni ombre)`, JSON.stringify(g5));
      const g6 = mf && mf.f6;
      dit(g6 && g6.n <= 1 && g6.lignes.every((l) => l <= 1.3) && g6.textes.join('').length <= 32 && g6.pourquoi, `${nom} F6 la carte d'offre : une ligne d'aide compacte, le détail sous « Pourquoi ? »`, JSON.stringify(g6));
      const g7 = mf && mf.f7;
      dit(g7 && (g7.n === 0 || (g7.wrap === 'nowrap' && /auto|scroll/.test(g7.ox) && g7.icones === g7.n && g7.h.every((h) => h >= 44))), `${nom} F7 réponses rapides : une rangée qui défile, chaque puce avec son icône, 44 px`, JSON.stringify(g7));
      const coul = await pg.evaluate(couleurs);
      // (4 déc., R1 « noir partout ») la nuit est noire : page #000000, bulle reçue #151517 (avant : #22262B / #2E3339)
      if (sombre) dit(coul && coul.fond === 'rgb(0, 0, 0)' && coul.bulle === 'rgb(21, 21, 23)', `${nom} E5 fond noir #000000, bulle reçue #151517`, JSON.stringify(coul && { fond: coul.fond, bulle: coul.bulle }));
      dit(coul && coul.fautes.length === 0, `${nom} E5 ni bleu, ni violet, ni orange, ni ambre dans le fil`, JSON.stringify(coul && coul.fautes));

      // E1 · E2 : répondre, puis l'ordinateur le fait.
      await ecrire(pg, 'Elle taille normalement, prends ta taille.');
      const e1 = await attendreQue(pg, lireEnvoi, null, 8000);
      dit(e1 && /taille normalement/.test(e1.texte) && e1.ton === 'file' && !/envoy/i.test(e1.mot || '') && e1.droite <= 24, `${nom} E1 SA bulle à droite, « En file » (jamais « envoyé » au dépôt)`, JSON.stringify(e1));
      dit(commandes().filter((c) => c.geste === 'repondre').length === 1, `${nom} E1 UNE commande « repondre » déposée`, JSON.stringify(commandes().map((c) => c.geste)));
      await photo(pg, `envoi-file-${nom}`);
      const f8 = await attendreQue(pg, `(() => { const m = (${mesureEnFile.toString()})(${JSON.stringify(COMMUNES)}); return m && m.opacite > 0.99 ? m : null; })()`, null, 3000) || await pg.evaluate(mesureEnFile, COMMUNES);   // après l'entrée (180 ms)
      dit(f8 && f8.opacite === 1 && f8.contraste >= 4.5 && f8.animBulle.length >= 1, `${nom} F8 la bulle « En file » opaque, contrastée (AA), une animation d'envoi`, JSON.stringify(f8));
      finir('repondre', 'fait');
      const e2 = await attendreQue(pg, `(${lireEnvoi.toString()})()?.ton === 'ok' ? (${lireEnvoi.toString()})() : null`, null, 12000);
      dit(e2 && /Envoy/.test(e2.mot || '') && e2.heure && (sombre ? /\b243, 244, 246\b/ : /\b(91, 214, 143|30, 138, 80)\b/).test(e2.couleur || ''), `${nom} E2 la ligne « fait » ⇒ « Envoyé » + l'heure, ${sombre ? 'à l\'encre (R1 : le vert ne dit que l\'argent)' : 'en vert'}`, JSON.stringify(e2));
      await photo(pg, `envoi-fait-${nom}`);

      // E3 : un second message, refusé avec SA raison ; « Réessayer » dépose une nouvelle commande, même texte.
      await ecrire(pg, 'Je peux l’envoyer demain matin.');
      await attendreQue(pg, `(${lireEnvoi.toString()})()?.texte?.includes('demain') ? true : null`, null, 8000);
      finir('repondre', 'refuse', { code: 'onglet', raison: "l'ordinateur n'a pas pu ouvrir vinted.fr sur ce compte — ouvre Vinted dans Chrome sur l'ordinateur ; rien n'est parti" });
      const e3 = await attendreQue(pg, `(${lireEnvoi.toString()})()?.ton === 'echec' ? (${lireEnvoi.toString()})() : null`, null, 12000);
      dit(e3 && /Échec/.test(e3.mot || '') && /ouvre Vinted/.test(e3.raison) && e3.reessayer >= 44, `${nom} E3 refus ⇒ « Échec », la raison (quoi faire), « Réessayer » (44 px)`, JSON.stringify(e3));
      await photo(pg, `envoi-echec-${nom}`);
      const avant = commandes().filter((c) => c.geste === 'repondre').length;
      await pg.click('.vrm-chat-panel [data-mb-reessayer]').catch(() => {});
      await attendre(2500);
      const rep = commandes().filter((c) => c.geste === 'repondre');
      dit(rep.length === avant + 1 && rep.filter((c) => c.args && /demain matin/.test(c.args.texte || '')).length === 2, `${nom} E3 « Réessayer » ⇒ UNE nouvelle commande, le même texte`, JSON.stringify(rep.map((c) => [c.etat, c.args && c.args.texte])));

      // E4 : accepter l'offre, SA confirmation, puis la ligne « fait ».
      await pg.click('[data-agir-accepter]').catch(() => {});
      await attendreQue(pg, () => document.querySelector('[data-agir-accepter-confirmer]') ? true : null, null, 8000);
      await attendre(500);
      await pg.click('[data-agir-accepter-confirmer]').catch(() => {});
      await attendreQue(pg, () => true, null, 100); await attendre(2500);
      const f4avant = await pg.evaluate(lignesOffre);
      finir('accepter', 'fait');
      const e4 = await attendreQue(pg, () => { const g = document.querySelector('.vrm-chat-panel [data-mb-forme="geste"][data-mb-ton="ok"]'); return g ? { txt: g.innerText, heure: !!g.querySelector('time[data-mb-heure]'), boutons: document.querySelectorAll('.vrm-chat-panel [data-agir-accepter]').length, tranchee: (document.querySelector('[data-mb-tranchee]') || {}).getAttribute ? document.querySelector('[data-mb-tranchee]').getAttribute('data-mb-tranchee') : null } : null; }, null, 12000);
      dit(e4 && /Offre acceptée/.test(e4.txt) && /70/.test(e4.txt) && e4.heure && e4.boutons === 0 && e4.tranchee === 'accepter', `${nom} E4 « Offre acceptée · 70 € » + l'heure REMPLACE les boutons`, JSON.stringify(e4));
      await pg.evaluate(() => { const g = document.querySelector('[data-mb-tranchee]'); if (g) g.scrollIntoView({ block: 'center' }); });
      await attendre(400);
      await photo(pg, `offre-acceptee-${nom}`);
      const f4 = await pg.evaluate(lignesOffre);
      dit(!f4.some((t) => /En attente/.test(t)), `${nom} F4 « Offre acceptée » ⇒ plus aucune ligne « En attente » pour cette offre`, JSON.stringify(f4));
      dit(!f4avant.some((t) => /accept/i.test(t)), `${nom} F4 tant que le geste n'est pas fait, aucune ligne ne se dit acceptée`, JSON.stringify(f4avant));
      const coul2 = await pg.evaluate(couleurs);
      dit(coul2 && coul2.verts.length === 0 && coul2.fautes.length === 0 && coul2.deb <= 0, `${nom} E5 le vert seulement sur un état fait ; aucun débordement`, JSON.stringify(coul2 && { verts: coul2.verts, fautes: coul2.fautes, deb: coul2.deb }));
      dit(erreurs.length === 0, `${nom} E6 aucune erreur de page`, erreurs.join(' | '));
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} banc messages-beaux : ${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
