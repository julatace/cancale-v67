// ════════════════════════════════════════════════════════════════════════════
//  BANC « E-MAILS PROPRES » (30 nov., Julien, deux captures iPhone sombre : « Améliore ces design c'est de la merde »)
//  Récit : docs/passation/2026-11-30-emails-design.md.
//  L'app RENDUE (dist/), le harnais de nouveau-vendeur (sa fausse base), données INVENTÉES (aucun pseudo réel) :
//  quatre comptes Vinted dont TROIS ont vendu sans aucun e-mail (à relier), une boîte servie dans la vraie forme de
//  `/api/email-rattacher?mode=journal` (messages, évaluation, colis, vente), et le journal de l'extension
//  (`capte_journal_*`) pour la feuille « Depuis ta dernière visite ». 390 tactile (×2) et 1512, clair et sombre.
//  Il MESURE (data-*, boîtes rendues, styles calculés — jamais un libellé exact) :
//   M1  aucun libellé de bouton ne passe à la ligne ni n'est coupé au milieu d'un mot (le « Reli / er » de la capture) ;
//   M2  les comptes à relier : UNE rangée compacte (≤ 64 px), jamais la même phrase longue répétée par compte ;
//       la touchée ⇒ une feuille, une rangée par compte (le pseudo, un chiffre court) qui ouvre SON pas-à-pas ;
//   M3  chaque e-mail d'un site porte la VRAIE marque du site (tuile à la couleur du site, jamais le rond gris) ;
//       le nom du site n'est pas répété en texte sur la rangée ; le titre = l'article lu (sinon le sujet) ; la nature
//       en petite pastille ; l'heure à droite ;
//   M4  le « ? » du titre est discret (disque ≤ 30 px, sans aplat) — sa cible reste ≥ 44 ;
//   V1  la feuille d'arrivée : aucun violet nulle part, aucun bouton plein vert, aucune pastille « Nouveau » redondante,
//       aucune médaille géante, aucune photo de profil posée sur la photo de l'article, pas de liseré clair en haut ;
//   V2  un message entier sur deux lignes au plus (jamais coupé à la 1re ligne) ;
//   M5  (3 déc., lot emails-premium) la SORTE de chaque e-mail en badge d'icône neutre ; le n° de suivi ou de commande LU
//       en évidence, en entier ; les sortes (ventes, achats, retraits, offres) filtrables d'un toucher (cible ≥ 44) ;
//   X   aucune erreur de page, rien ne déborde de côté, cibles ≥ 44 au doigt.
//  `BANC_DIST=<dist d'avant>` : les mêmes mesures sur le code d'avant (rouge voulu). Captures : SHOTS.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || '10623';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const NV = require('./nouveau-vendeur.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const PORT = NV.PORT;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-emails-propre');
fs.mkdirSync(SHOTS, { recursive: true });
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '  ✅ ' : '  ❌ '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };

// ── LE JEU INVENTÉ ──────────────────────────────────────────────────────────
const now = Date.now(), iso = (j) => new Date(now - j * 86400000).toISOString(), MIN = 60000;
const vente = (tx, titre, j) => ({ transaction_id: tx, title: titre, price: { amount: '70', currency_code: 'EUR' }, status: 'Commande finalisée', transaction_user_status: 'completed', date: iso(j), photo: null });
const COMPTES = [
  ...NV.JEU_COMPTES,
  { id: 3, vinted_user_id: '333', login: 'atelier_paire_33', domain: 'www.vinted.fr', owner: NV.JEU_COMPTES[0].owner, updated_at: iso(0), created_at: iso(40) },
  { id: 4, vinted_user_id: '444', login: 'boutique_quarante4', domain: 'www.vinted.fr', owner: NV.JEU_COMPTES[0].owner, updated_at: iso(0), created_at: iso(50) },
];
const EX = (n) => `https://images1.vinted.net/t/banc/${n}-120.webp`;
const conv = (id, login, desc, unread, photo, avatar) => ({ id, unread, updated_at: iso(0.01), description: desc, opposite_user: { id: 5000 + id, login, photo: avatar ? { url: avatar } : null }, item_photos: photo ? [{ url: photo }] : null });
const jeu = () => {
  const l = JSON.parse(JSON.stringify(NV.JEU_LIGNES));
  const main = l.find((x) => x.id === 'main').data;
  main.vinted_account_emails = { 111: 'vendeuse.a@exemple.test', 222: 'vendeuse.b@exemple.test', 333: 'atelier@exemple.test', 444: 'boutique@exemple.test' };
  main.vrm_capte_vu = { at: now - 120 * MIN };
  l.find((x) => x.id === 'harvest_222_orders_sold').data.payload.my_orders.push(vente(62011, 'Asics Gel-1130 argent taille 42', 12), vente(62012, 'Asics Gel-1130 noire taille 43', 30));
  l.push({ id: 'harvest_333_orders_sold', data: { capturedAt: iso(0.02), payload: { my_orders: Array.from({ length: 6 }, (_, i) => vente(63000 + i, 'Salomon XT-6 grise taille ' + (40 + i), 3 + i * 9)) } } });
  l.push({ id: 'harvest_444_orders_sold', data: { capturedAt: iso(0.02), payload: { my_orders: Array.from({ length: 3 }, (_, i) => vente(64000 + i, 'New Balance 550 crème taille ' + (39 + i), 5 + i * 20)) } } });
  // Le début de la réception (le plus ancien e-mail lu, compte 111) : les ventes d'après sans e-mail accusent leur compte.
  l.push({ id: 'email_track_chronopost_XA000000002FR', data: { carrier: 'chronopost', status: 'delivered', suivi: 'XA000000002FR', subject: 'Votre colis a été livré', account: 'vendeuse_a', receivedAt: iso(60) } });
  // La boîte du compte 111 (conversations captées) : une offre en montant, un message entier long, un message lu.
  l.find((x) => x.id === 'harvest_111_inbox').data.payload.conversations = [
    conv(301, 'lea_montreuil', 'Bonjour, est-ce que la paire taille bien grand ? Je fais du 41 et demi, je peux prendre le 42 ?', true, EX('nike-air-max-90-blanche'), EX('adidas-forum-low-blanche')),
    conv(302, 'tom.r', '45 €', true, EX('adidas-handball-spezial-noire'), EX('adidas-campus-00s-marron')),
    conv(303, 'sam_92', 'Merci, bien reçu !', false, EX('adidas-campus-00s-marron'), null),
  ];
  // Le journal de l'extension : trois nouveautés depuis la dernière visite.
  l.push({ id: 'capte_journal_aaaaaaaaaaaaaaaa', data: { e: [
    { p: 'vinted', c: '111', s: 'messages', id: '301@1', t: now - 16 * MIN },
    { p: 'vinted', c: '111', s: 'offres', id: '302:o1', t: now - 22 * MIN },
    { p: 'vinted', c: '111', s: 'messages', id: '303@1', t: now - 40 * MIN },
  ] } });
  return l;
};
// La boîte servie par la route `/api/email-rattacher?mode=journal` (forme réelle de `lireJournalEmail`).
const H = (m) => new Date(now - m * MIN).toISOString();
const eid = (i) => 'email_reception_' + String(i).padStart(4, '0') + 'f'.repeat(60);
const A = { adresses: ['vendeuse.a@exemple.test'], compte: { id: '111', nom: 'vendeuse_a' }, compteAmbigu: false, sourceDate: null, pj: 0 };
const EMAILS = [
  { ...A, id: eid(1), at: H(12), etat: 'integre', type: 'message', subject: 'Nouveau message à propos de Blouson en jean délavé', from: 'Vinted <no-reply@vinted.fr>', resume: { v: 1, t: 'message', de: 'lea_montreuil', a: 'Blouson en jean délavé' }, lu: false },
  { ...A, id: eid(2), at: H(12), etat: 'integre', type: 'message', subject: 'Nouveau message à propos de Blouson en jean délavé', from: 'Vinted <no-reply@vinted.fr>', resume: { v: 1, t: 'message', de: 'lea_montreuil', a: 'Blouson en jean délavé' }, lu: false },
  { ...A, id: eid(3), at: H(35), etat: 'integre', type: 'connu-sans-action', subject: 'Tu as reçu une nouvelle évaluation', from: 'Vinted <no-reply@vinted.fr>', resume: { v: 1, t: 'connu-sans-action', f: 'Évaluation' }, lu: true },
  { ...A, id: eid(4), at: H(50), etat: 'integre', type: 'offre', subject: 'Nouvelle offre sur Nike Air Max 90 blanche', from: 'Vinted <no-reply@vinted.fr>', resume: { v: 1, t: 'offre', mt: '45', a: 'Nike Air Max 90 blanche', de: 'tom.r' }, lu: false },
  { ...A, id: eid(5), at: H(80), etat: 'integre', type: 'suivi', subject: 'Votre colis 40817263 est disponible dans votre Point Relais®', from: 'Mondial Relay <noreply@mondialrelay.fr>', resume: { v: 1, t: 'suivi', tr: 'mondialrelay', s: '40817263', st: 'available', code: '582913', lieu: 'Le Fournil, 8 rue de la Paix 35000 Rennes', lim: new Date(now + 3 * 864e5).toISOString().slice(0, 10) }, lu: true },
  { ...A, id: eid(6), at: H(140), etat: 'integre', type: 'vente', subject: 'Ton article est vendu !', from: 'Vinted <no-reply@vinted.fr>', resume: { v: 1, t: 'vente', tx: '7700112233', a: 'Adidas Samba OG noire', px: '55', n: '17' }, lu: true },
  { ...A, id: eid(7), at: H(1500), etat: 'integre', type: 'vente-vestiaire', subject: 'Votre article a été vendu', from: 'Vestiaire Collective <no-reply@vestiairecollective.com>', resume: { v: 1, t: 'vente-vestiaire', a: 'Jordan 1 Mid Chicago', mt: '182,40' }, lu: true },
  // (3 déc., lot emails-premium) un colis en route SANS code de retrait : son n° de suivi en évidence.
  { ...A, id: eid(9), at: H(1550), etat: 'integre', type: 'suivi', subject: 'Votre colis est en route', from: 'Colissimo <noreply@colissimo.fr>', resume: { v: 1, t: 'suivi', tr: 'colissimo', s: '6A12345678901', st: 'transit' }, lu: true },
  { ...A, id: eid(8), at: H(1600), etat: 'integre', type: 'message', subject: 'Nouveau message', from: 'Vinted <no-reply@vinted.fr>', resume: { v: 1, t: 'message', de: 'sam_92' }, lu: true },
];
const reponseBoite = (q) => {
  let e = EMAILS.slice();
  if (q.get('etat') === 'a-verifier') e = e.filter((x) => x.etat === 'a-verifier');
  // (3 déc.) le filtre par sorte (`boite=`), comme la route : la rubrique du classement.
  const RUB = { vente: 'ventes', 'vente-vestiaire': 'ventes', finalisation: 'ventes', achat: 'achats', offre: 'offres', bordereau: 'colis' };
  const rub = (x) => (x.type === 'suivi' ? (x.resume && x.resume.code ? 'codes' : 'colis') : RUB[x.type] || 'autres');
  if (q.get('boite')) e = e.filter((x) => (q.get('boite') === 'colis' ? ['colis', 'codes'].includes(rub(x)) : rub(x) === q.get('boite')));
  return { ok: true, page: 0, parPage: 50, suite: false, emails: e, lus: 'lu', dernierAt: e[0] ? e[0].at : null,
    compteurs: { sur: e.length, plus: false, integre: e.length, aVerifier: 0, erreur: 0, incompris: 0, nonLus: e.filter((x) => x.lu === false).length, parRubrique: { ventes: 2, achats: 0, codes: 1, colis: 1, offres: 1, autres: 4 } },
    adresses: [{ adresse: 'vendeuse.a@exemple.test', nom: 'vendeuse_a' }] };
};

async function ouvrir(nav, { W, theme, tab, visite = false }) {
  const base = { lignes: jeu(), comptes: COMPTES, ecritures: 0 };
  if (!visite) base.lignes = base.lignes.filter((x) => !/^capte_journal_/.test(x.id));
  const o = await NV.ouvrir(nav, { W, sombre: theme === 'sombre', base, tab });
  o.base = base;
  await o.pg.route(/\/rest\/v1\/app_data\?.*meta(->>|-%3E%3E)account=eq\./, (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }));
  await o.pg.route(/^https:\/\/images1\.vinted\.net\//, (route) => { const f = path.join(__dirname, '..', '..', 'public', 'exemple', route.request().url().split('/').pop());
    return fs.existsSync(f) ? route.fulfill({ status: 200, contentType: 'image/webp', body: fs.readFileSync(f) }) : route.fulfill({ status: 404, body: '' }); });
  await o.pg.route('**/api/email-rattacher**', (route) => {
    const q = new URL(route.request().url()).searchParams;
    if (q.get('lire')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, id: q.get('lire'), email: null }) });
    if (q.get('mode') === 'adresse-unique') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, pret: true, adresse: 'vendeuse-k7p2@recu-vrm.exemple', actif: true, dernier: null, essai: null, code: null }) });
    if (q.get('mode') !== 'journal') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, emails: [] }) });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reponseBoite(q)) });
  });
  await o.pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 20000 }).catch(() => {});
  return o;
}

// Les mesures, dans la page.
const MESURES = () => {
  const vis = (e) => !!(e && e.getClientRects().length && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden');
  const rgb = (c) => { const m = String(c || '').match(/[\d.]+/g); return m ? m.map(Number) : null; };
  const teinte = (c) => { const x = rgb(c); if (!x || (x.length > 3 && x[3] < 0.35)) return null; const [r, g, b] = x.slice(0, 3).map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.12) return null; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; return { h, s: d / (1 - Math.abs(mx + mn - 1) || 1), l: (mx + mn) / 2 }; };
  // M1 · libellés de bouton sur plusieurs lignes (ou un mot coupé)
  const coupes = [];
  for (const b of document.querySelectorAll('button, [role="button"], a.n-bouton')) {
    if (!vis(b)) continue;
    const zone = b.querySelector('.n-bouton-libelle') || (b.classList.contains('n-bouton') ? b : null);
    if (!zone) continue;
    const t = (zone.innerText || '').trim(); if (!t || t.length > 24) continue;
    const r = document.createRange(); r.selectNodeContents(zone);
    const tops = new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top / 4)));
    if (tops.size > 1) coupes.push(t + ':' + tops.size);
  }
  // M2 · comptes à relier
  const ar = document.querySelector('[data-boite-a-relier]');
  const arH = ar && vis(ar) ? Math.round(ar.getBoundingClientRect().height) : 0;
  const phrasesLongues = [...document.querySelectorAll('.n-mail-boite *')].filter((n) => vis(n) && [...n.childNodes].some((c) => c.nodeType === 3 && /aucun e-mail depuis .* · .* sans/.test(c.textContent))).length;
  // M3 · rangées
  const rangs = [...document.querySelectorAll('.n-mail-ligne[data-boite-email]')].filter(vis).map((b) => {
    const tuile = b.querySelector('[data-logo-tuile]');
    const st = tuile ? getComputedStyle(tuile) : null;
    const t = (b.innerText || '').split('\n').map((x) => x.trim()).filter(Boolean);
    return { site: (b.querySelector('[data-marque]') || { getAttribute: () => '' }).getAttribute('data-marque'), tuile: tuile ? tuile.getAttribute('data-logo-tuile') : null,
      fond: st ? st.backgroundColor : null, premiere: t[0] || '', texte: t.join(' | '), type: !!b.querySelector('[data-boite-type]'), h: Math.round(b.getBoundingClientRect().height) };
  });
  // M4 · le « ? » du titre
  const aide = document.querySelector('.vrm-main[data-ecran="emails"] :is([data-v2-mail-titre], .vrm-tache-tete) [data-aide-ouvrir]');
  let aideM = null;
  if (aide && vis(aide)) { const r = aide.getBoundingClientRect(); const s = getComputedStyle(aide); const svg = aide.querySelector('svg'); const rs = svg ? svg.getBoundingClientRect() : r;
    const aplat = rgb(s.backgroundColor); aideM = { w: Math.round(r.width), h: Math.round(r.height), disque: Math.round(Math.max(rs.width, rs.height)), aplat: !!(aplat && (aplat.length < 4 || aplat[3] > 0.05)) }; }
  // V1 · feuille d'arrivée
  const f = document.querySelector('[data-capte-arrivee]');
  let visite = null;
  if (f && vis(f)) {
    const violets = [], vertsPleins = [];
    for (const n of f.querySelectorAll('*')) {
      if (!vis(n)) continue; const s = getComputedStyle(n);
      for (const c of [s.backgroundColor, s.color]) { const h = teinte(c); if (h && h.h >= 255 && h.h <= 320 && h.s > 0.25) violets.push((n.className || n.tagName) + ':' + c); }
      if (/^(BUTTON|A)$/.test(n.tagName)) { const h = teinte(s.backgroundColor); if (h && h.h >= 90 && h.h <= 170 && h.s > 0.3) vertsPleins.push((n.innerText || '').trim().slice(0, 20) + ':' + s.backgroundColor); }
    }
    const feuille = f.closest('.n-feuille') || f;
    const sf = getComputedStyle(feuille);
    const cartes = [...f.querySelectorAll('[data-capte-ligne], [data-capte-lot]')].filter(vis);
    const second = [...f.querySelectorAll('[data-capte-second]')].filter(vis).map((x) => { const lh = parseFloat(getComputedStyle(x).lineHeight) || 19; return { t: x.textContent, lignes: Math.round(x.getBoundingClientRect().height / lh), coupe: x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 2 }; });
    visite = { violets: violets.slice(0, 6), vertsPleins, nouveau: f.querySelectorAll('.vrm-arr-nouveau').length, medaille: !!f.querySelector('.vrm-arr-medaille'),
      avatarSurPhoto: [...f.querySelectorAll('[data-capte-avatar-img]')].filter(vis).length, cartes: cartes.length, second,
      liseré: (parseFloat(sf.borderTopWidth) > 0 && (teinte(sf.borderTopColor) === null && (rgb(sf.borderTopColor) || [0])[0] > 200))
        || (sf.outlineStyle !== 'none' && parseFloat(sf.outlineWidth) > 0) || /rgba?\(2[0-5]\d, 2[0-5]\d, 2[0-5]\d(, 0\.[3-9]\d*|, 1)?\) 0px 0px 0px [1-9]/.test(sf.boxShadow),
      debugFeuille: [sf.outlineStyle, sf.outlineWidth, sf.outlineColor, sf.boxShadow, sf.borderTop, document.activeElement && document.activeElement.className].join(' ¦ '),
      pleins: [...f.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length };
  }
  const petits = [...document.querySelectorAll('.n-mail-boite button, .n-mail-boite a[href], [data-capte-arrivee] button, [data-v2-mail-arelier-feuille] button')].filter(vis)
    .filter((n) => !n.closest('.n-mail-ligne') || n.classList.contains('n-mail-ligne')).map((n) => { const r = n.getBoundingClientRect(); return { k: (n.innerText || n.getAttribute('aria-label') || '').trim().slice(0, 18), h: Math.round(r.height), w: Math.round(r.width) }; })
    .filter((x) => x.h < 44 || x.w < 44);
  // M5 (3 déc., lot emails-premium) · la sorte en badge, le n° en évidence, les sortes d'un toucher
  const typees = [...document.querySelectorAll('.n-mail-ligne[data-boite-email]')].filter(vis).filter((b) => ['ventes', 'achats', 'colis', 'codes', 'offres'].includes(b.getAttribute('data-rubrique')))
    .map((b) => { const ic = b.querySelector('[data-boite-type-ic] .n-mail-type-ic'); const st = ic ? getComputedStyle(ic) : null; return { r: b.getAttribute('data-rubrique'), badge: !!(ic && vis(ic)), ic: ic ? (ic.closest('[data-boite-type-ic]') || {}).getAttribute('data-boite-type-ic') : null, teinte: st ? teinte(st.backgroundColor) : null }; });
  const refs = [...document.querySelectorAll('[data-boite-ref]')].filter(vis).map((x) => { const n = x.querySelector('.n-mail-ref-n'); return { k: x.getAttribute('data-boite-ref'), t: n ? n.textContent : '', entier: !!n && n.scrollWidth <= n.clientWidth + 1 }; });
  const types = [...document.querySelectorAll('[data-v2-mail-type]')].filter(vis).map((x) => ({ k: x.getAttribute('data-v2-mail-type'), h: Math.round(x.getBoundingClientRect().height), on: x.getAttribute('aria-pressed') }));
  return { coupes, arH, phrasesLongues, rangs, aideM, visite, petits, typees, refs, types, cote: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
};

async function ecranEmails(nav, { W, theme }) {
  const T = `[${W} ${theme}]`;
  console.log('\n' + T + ' E-mails');
  const o = await ouvrir(nav, { W, theme, tab: 'emails' });
  const { pg } = o;
  await pg.waitForSelector('[data-boite-email]', { timeout: 15000 }).catch(() => {});
  await pg.waitForSelector('[data-boite-a-relier]', { timeout: 15000 }).catch(() => {});
  await attendre(700);
  await pg.screenshot({ path: path.join(SHOTS, `emails-${W}-${theme}.png`) });
  const m = await pg.evaluate(MESURES);
  dit(m.coupes.length === 0, `${T} M1 aucun libellé de bouton sur deux lignes ni coupé dans un mot`, JSON.stringify(m.coupes));
  dit(m.arH > 0 && m.arH <= 64, `${T} M2 les comptes à relier tiennent en UNE rangée compacte (≤ 64 px)`, String(m.arH));
  dit(m.phrasesLongues === 0, `${T} M2 la phrase longue « aucun e-mail depuis … · … sans leur e-mail » n'est pas répétée sur l'écran`, String(m.phrasesLongues));
  const sites = m.rangs.filter((r) => r.site && r.site !== 'monogramme' && r.site !== 'transporteur');
  dit(sites.length >= 3 && sites.every((r) => r.tuile && r.fond && !/^rgba?\((\d+), \1, \1/.test(r.fond.replace(/\s/g, '').replace(/rgba?\(/, 'rgb(').replace(/,(\d)/g, ', $1'))), `${T} M3 chaque e-mail d'un site porte la marque du site (tuile à SA couleur, pas un rond gris)`, JSON.stringify(sites.map((r) => [r.site, r.tuile, r.fond])));
  dit(m.rangs.length > 0 && m.rangs.every((r) => !/^(Vinted|Vestiaire Collective|Leboncoin|eBay)$/.test(r.premiere)), `${T} M3 le nom du site n'est pas le titre de la rangée (la marque le dit)`, JSON.stringify(m.rangs.map((r) => r.premiere)));
  dit(m.rangs.some((r) => /^Blouson en jean délavé/.test(r.premiere)) && m.rangs.every((r) => r.type), `${T} M3 le titre = l'article lu ; la nature en pastille sur chaque rangée`, JSON.stringify(m.rangs.map((r) => r.texte)));
  dit(!!m.aideM && m.aideM.disque <= 30 && !m.aideM.aplat && m.aideM.h >= 44, `${T} M4 le « ? » du titre est discret (≤ 30 px dessiné, sans aplat), cible ≥ 44`, JSON.stringify(m.aideM));
  dit(!m.cote, `${T} X rien ne déborde de côté`);
  if (W < 600) dit(m.petits.length === 0, `${T} X cibles ≥ 44 au doigt`, JSON.stringify(m.petits));
  dit(!o.journal.erreurs.length, `${T} X aucune erreur de page`, o.journal.erreurs.join(' ¦ '));
  // M5 · la sorte de chaque e-mail en badge (neutre), le n° de suivi / de commande lu en entier, les sortes d'un toucher.
  dit(m.typees.length >= 4 && m.typees.every((x) => x.badge && x.ic === x.r && !x.teinte), `${T} M5 chaque e-mail d'une sorte porte SON badge d'icône (neutre)`, JSON.stringify(m.typees));
  dit(m.refs.some((x) => x.k === 'suivi' && x.t === '6A12345678901' && x.entier) && m.refs.some((x) => x.k === 'commande' && x.t === '7700112233' && x.entier), `${T} M5 le n° de suivi et le n° de commande en évidence, en entier`, JSON.stringify(m.refs));
  dit(['ventes', 'achats', 'codes', 'offres'].every((k) => m.types.some((x) => x.k === k && x.h >= 44)), `${T} M5 les sortes (ventes, achats, retraits, offres) filtrables d'un toucher, cible ≥ 44`, JSON.stringify(m.types));
  await pg.locator('[data-v2-mail-type="ventes"]').first().click().catch(() => {});
  await pg.waitForFunction(() => { const l = [...document.querySelectorAll('.n-mail-ligne[data-boite-email]')]; return l.length && l.every((b) => b.getAttribute('data-rubrique') === 'ventes'); }, null, { timeout: 8000 }).catch(() => {});
  const filtre = await pg.evaluate(() => ({ on: (document.querySelector('[data-v2-mail-type="ventes"]') || { getAttribute: () => null }).getAttribute('aria-pressed'), r: [...document.querySelectorAll('.n-mail-ligne[data-boite-email]')].map((b) => b.getAttribute('data-rubrique')) }));
  dit(filtre.on === 'true' && filtre.r.length >= 1 && filtre.r.every((x) => x === 'ventes'), `${T} M5 « Ventes » touché ⇒ seulement les ventes, la capsule enfoncée`, JSON.stringify(filtre));
  await pg.screenshot({ path: path.join(SHOTS, `emails-ventes-${W}-${theme}.png`) });
  await pg.locator('[data-v2-mail-type="ventes"]').first().click().catch(() => {});
  await attendre(400);
  // M2 · la rangée ⇒ la feuille des comptes ⇒ SON pas-à-pas.
  await pg.locator('[data-boite-a-relier]').first().click().catch(() => {});
  await pg.waitForSelector('[data-v2-mail-arelier-feuille] [data-boite-relier-compte]', { timeout: 5000 }).catch(() => {});
  await attendre(450);
  await pg.screenshot({ path: path.join(SHOTS, `emails-arelier-${W}-${theme}.png`) });
  const fe = await pg.evaluate(() => {
    const f = document.querySelector('[data-v2-mail-arelier-feuille]');
    const l = f ? [...f.querySelectorAll('[data-boite-relier-compte]')] : [];
    return { n: l.length, uids: l.map((x) => x.getAttribute('data-boite-relier-compte')), h: l.map((x) => Math.round(x.getBoundingClientRect().height)), txt: l.map((x) => x.innerText.replace(/\s+/g, ' ').trim()) };
  });
  const m2 = await pg.evaluate(MESURES);
  dit(fe.n === 3 && fe.h.every((h) => h >= 44 && h <= 76) && fe.txt.every((t) => t.length <= 60), `${T} M2 la feuille : une rangée par compte (pseudo + chiffre court), ≥ 44 px`, JSON.stringify(fe));
  dit(m2.coupes.length === 0, `${T} M1 dans la feuille : aucun libellé coupé`, JSON.stringify(m2.coupes));
  await pg.locator(`[data-v2-mail-arelier-feuille] [data-boite-relier-compte="${fe.uids[0] || '333'}"]`).first().click().catch(() => {});
  await pg.waitForSelector(`[data-relier-compte="${fe.uids[0] || '333'}"]`, { timeout: 8000 }).catch(() => {});
  dit(!!(await pg.$(`[data-relier-compte="${fe.uids[0] || '333'}"]`)), `${T} M2 un compte touché ⇒ SON pas-à-pas`);
  try { await o.ctx.close(); } catch (_) {}
}

async function feuilleVisite(nav, { W, theme }) {
  const T = `[${W} ${theme}]`;
  console.log('\n' + T + ' Depuis ta dernière visite');
  const o = await ouvrir(nav, { W, theme, tab: 'journee', visite: true });
  const { pg } = o;
  await pg.waitForSelector('[data-capte-arrivee]', { timeout: 15000 }).catch(() => {});
  await attendre(1300);
  await pg.screenshot({ path: path.join(SHOTS, `visite-${W}-${theme}.png`) });
  const m = await pg.evaluate(MESURES);
  const v = m.visite;
  dit(!!v, `${T} la feuille s'ouvre (3 nouveautés)`);
  if (v) {
    dit(v.violets.length === 0, `${T} V1 aucun violet`, JSON.stringify(v.violets));
    dit(v.vertsPleins.length === 0, `${T} V1 aucun bouton plein vert`, JSON.stringify(v.vertsPleins));
    dit(v.nouveau === 0, `${T} V1 aucune pastille « Nouveau » (la feuille entière est nouvelle)`, String(v.nouveau));
    dit(!v.medaille, `${T} V1 en-tête sobre (pas de médaille géante)`);
    dit(v.avatarSurPhoto === 0, `${T} V1 aucune photo de profil posée sur la photo de l'article`, String(v.avatarSurPhoto));
    dit(!v.liseré, `${T} V1 pas de liseré clair en haut de la feuille`, v.debugFeuille);
    const long = v.second.find((s) => /taille bien grand/.test(s.t));
    dit(!!long && long.lignes === 2, `${T} V2 le message se lit sur deux lignes (jamais coupé dès la première)`, JSON.stringify(v.second));
    dit(v.second.some((s) => /45/.test(s.t) && /Offre/i.test(s.t)), `${T} V2 l'offre dit son montant`, JSON.stringify(v.second));
  }
  dit(!m.cote, `${T} X rien ne déborde de côté`);
  dit(!o.journal.erreurs.length, `${T} X aucune erreur de page`, o.journal.erreurs.join(' ¦ '));
  try { await o.ctx.close(); } catch (_) {}
}

(async () => {
  await new Promise((r) => NV.srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const theme of THEMES) for (const W of LARGEURS) {
      if (!process.env.SEUL || process.env.SEUL === 'emails') await ecranEmails(nav, { W, theme }).catch((e) => dit(false, `[${W} ${theme}] E-mails au bout`, String(e && e.message).slice(0, 300)));
      if (!process.env.SEUL || process.env.SEUL === 'visite') await feuilleVisite(nav, { W, theme }).catch((e) => dit(false, `[${W} ${theme}] visite au bout`, String(e && e.message).slice(0, 300)));
    }
  } finally { await nav.close(); NV.srv.close(); }
  console.log(ko ? `\n❌ emails-propre : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ emails-propre : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
