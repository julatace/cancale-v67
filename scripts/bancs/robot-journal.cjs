// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE ROBOT DIT TOUT : « MAINTENANT », « POURQUOI ? », CE QU'IL A FAIT (16 déc., ext. 5.670 `robotjournal`)
//
//  Julien (16 déc.) : « on doit avoir beaucoup plus d'informations avec le robot. On doit tout comprendre parfaitement. »
//  Le VRAI vrm-capte.js sur une fausse page Vinted, relié au VRAI fond (background.js en vm, `_pont-panneau.cjs`) ; base,
//  Vinted et serveur d'authentification inventés (dépôt public). Chaque fait est posé par la VRAIE fonction qui le pose :
//   R1  rien en cours : son toucher ⇒ la fiche « Maintenant · Rien en cours · tout va bien » ; « Pourquoi ? » ⇒ les chiffres
//       (« Actions cette heure : 0/50 », « Dressing lu en entier : … », « File d'actions : vide », « Version … ») ;
//   R2  Vinted répond 429 (`poserPauseVinted`) ⇒ il le DIT une fois (« Vinted : trop de requêtes · pause jusqu'à HH:MM »),
//       la fiche dit « En pause jusqu'à HH:MM · trop de requêtes · rien à faire, ça reprend seul », l'heure est celle POSÉE ;
//       le même refus ne se redit pas ;
//   R3  une action de la file refusée PENDANT la pause 429 (`dansFile`) ⇒ « Refusé : Republier · N° B12 · pause Vinted » (jamais
//       « limite de l'heure » : le compteur est à 0/50, revue #2128), jamais dit à voix haute ; hors pause, le compteur
//       VRAIMENT plein (`compterActionUn`, 50 places) ⇒ « limite de l'heure » ET « Actions cette heure : 50/50 » (R3b) ;
//   R9  l'anneau de focus : « Pourquoi ? » touché au doigt/à la souris ⇒ aucun anneau (`:focus-visible` faux) ; au clavier
//       (Entrée) ⇒ l'anneau (revue #2128) ;
//   R4  « Tout arrêter » (`poserToutArrete`) ⇒ dit, et « Tout est arrêté : touche Reprendre » ;
//   R5  PAS SU : la santé du compte illisible ⇒ « Ce que je fais : pas su » et « Actions cette heure : pas su » (jamais « tout
//       va bien », jamais « 0/50 ») ; le journal illisible ⇒ « Journal : pas su » ;
//   R6  « Seulement les ventes » ⇒ il se tait (la fiche reste) ;
//   R7  une écriture ACCEPTÉE par VRM ⇒ « Envoyé à VRM · Ventes : 3 » ; une écriture refusée ⇒ jamais « Envoyé », le refus noté ;
//   R8  la langue de la page (anglais) ⇒ la fiche en anglais ;
//   R10 (5.684) une visite d'Orion entière dite : envois acceptés (nombre), « rien de neuf », envoi raté (raison + geste),
//       « Relu sur Vinted · Ventes : 3 » ; jamais « Rien envoyé » après des envois.
//   R11 (5.707) compte restreint par Vinted ⇒ « Compte restreint par Vinted jusqu'au jj/mm/aaaa · rien d'automatique, répondre
//       reste possible » (la date de fin, jamais une heure).
//  Images : --sortie=<dossier> (défaut scripts/bancs/captures/robot-journal) — 1512 clair, 390 Orion, 390 sombre.
//  `BANC_EXT=<arbre>/vinted-sync-extension` : le code d'avant (rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(__dirname, 'captures', 'robot-journal');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };

const PAGE = `<div style="max-width:980px;margin:24px auto;font:14px/1.4 -apple-system,Helvetica,Arial,sans-serif;color:#171717">
  <h1 style="font-size:22px">Mon dressing</h1>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:16px">${Array.from({ length: 8 }, (_, i) => `<div><div style="aspect-ratio:3/4;background:#e8e5df;border-radius:4px"></div><div style="margin-top:6px">Article ${i + 1}</div><b>${40 + i * 5},00 €</b></div>`).join('')}</div></div>`;

const LIRE = () => {
  const h = document.querySelector('vrm-robot'); const r = h && h.shadowRoot;
  if (!r) return null;
  const q = (s) => r.querySelector(s);
  const f = q('[data-rj]');
  return { parle: q('[data-coin]').hasAttribute('data-parle'), dit: (q('[data-dit]') || {}).textContent || '', humeur: q('[data-coin]').getAttribute('data-humeur') || '',
    fiche: !!f && !f.hidden, maintenant: f && q('[data-rj-maintenant]') ? q('[data-rj-maintenant]').textContent : '', cle: f ? f.getAttribute('data-rj-cle') || '' : '',
    details: Array.from(r.querySelectorAll('[data-rj-detail]')).map((x) => x.textContent), journal: Array.from(r.querySelectorAll('[data-rj-fait]')).map((x) => x.textContent),
    journalEtat: (q('[data-rj-journal]') || { getAttribute: () => '' }).getAttribute('data-rj-journal'), pourquoi: (q('[data-rj-pourquoi]') || {}).textContent || '' };
};
async function attendre(pg, cond, max = 9000) {
  const fin = Date.now() + max; let e = null;
  while (Date.now() < fin) { e = await pg.evaluate(LIRE).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(60); }
  return e;
}
async function ecouter(pg, ms) {
  const vus = new Set(); const fin = Date.now() + ms;
  while (Date.now() < fin) { const e = await pg.evaluate(LIRE).catch(() => null); if (e && e.parle && e.dit) vus.add(e.dit); await pg.waitForTimeout(80); }
  return [...vus];
}
const photo = async (pg, n) => { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, n + '.png') }); };
const toucherRobot = (pg) => pg.evaluate(() => { const r = document.querySelector('vrm-robot').shadowRoot; r.querySelector('[data-bot]').click(); });
const toucherJs = (pg, sel) => pg.evaluate((s) => { const r = document.querySelector('vrm-robot').shadowRoot; const b = r.querySelector(s); if (b) b.click(); return !!b; }, sel);
// Un VRAI toucher (pointeur : mousedown/up au centre du bouton), comme son doigt — pas un `.click()` de script.
const toucher = async (pg, sel) => { try { await pg.locator('vrm-robot ' + sel).first().click({ timeout: 3000 }); return true; } catch (_) { return toucherJs(pg, sel); } };
const anneau = (pg) => pg.evaluate(() => { const r = document.querySelector('vrm-robot').shadowRoot; const a = r.activeElement; return { sur: a ? (a.getAttribute('data-rj-pourquoi') != null ? 'pourquoi' : a.hasAttribute('data-rj') ? 'fiche' : a.tagName) : '', visible: !!(a && a.matches(':focus-visible') && getComputedStyle(a).outlineStyle !== 'none') }; });
let VERSION = '';
// L'heure dite : « HH:MM » le même jour, « jeu. 00:10 » un autre jour (jamais rouge à minuit).
const { heureAttendue: hm, HEURE_DITE } = require('../_heure-attendue.cjs');

async function monde({ store = {}, ecritureKO } = {}) {
  const T0 = Date.now();
  const st = Object.assign({ vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } }, vrmSession: { access_token: 'jeton.banc', refresh_token: 'r', user_id: P.OWNER, email: 'banc@vrm.test', expires_at: T0 + 3600e3 },
    vrmCapteAllume: { vinted: T0, leboncoin: T0, vestiaire: T0, ebay: T0 }, vrmCaptureComplete: { [P.UID]: T0 - 25 * 60000 } }, store);
  const m = await P.monde({ url: 'https://www.vinted.fr/member/111', store: st });
  // La version servie = celle de l'arbre essayé (le banc ne juge pas la mise à jour, sauf là où il la pose).
  VERSION = String(m.f.ctx.chrome.runtime.getManifest().version || '');
  await m.f.ctx.chrome.storage.local.set({ vrmVersionServie: { v: VERSION, at: T0 } });
  const fe = m.f.ctx.fetch;
  m.f.ctx.fetch = (u, o) => {
    if (/\/auth\/v1\/token/.test(String(u))) return Promise.resolve({ ok: true, status: 200, headers: { get: () => 'application/json' }, text: async () => '{}', json: async () => ({ access_token: 'jeton.neuf', refresh_token: 'r2', expires_in: 3600, user: { id: P.OWNER } }) });
    if (/extension-version\.json/.test(String(u))) return Promise.resolve({ ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ version: VERSION }) });
    if (ecritureKO && /\/rest\/v1\/app_data/.test(String(u)) && o && o.method === 'POST' && ecritureKO(String(o.body || ''))) return Promise.resolve({ ok: false, status: 503, headers: { get: () => 'application/json' }, text: async () => '{}', json: async () => ({}) });
    return fe(u, o);
  };
  return m;
}
const commande = (i) => ({ transaction_id: 5100 + i, title: 'Article ' + i, status: 'Colis en route', transaction_user_status: 'waiting', date: new Date(Date.now() - i * 3600e3).toISOString(), price: { amount: '45.0', currency_code: 'EUR' }, photo: { url: 'https://images1.vinted.net/t/v/' + i } });
const VENTES3 = { my_orders: [1, 2, 3].map(commande), pagination: { current_page: 1, per_page: 20, total_pages: 1, total_entries: 3 } };
const ACHATS_FEN = { my_orders: [7, 8].map(commande), pagination: { current_page: 1, per_page: 20, total_pages: 3, total_entries: 50 } };
const BOITE3 = { conversations: [1, 2, 3].map((i) => ({ id: 900 + i, unread: false, updated_at: new Date().toISOString(), description: 'x', opposite_user: { id: 70 + i, login: 'acheteur' + i } })), pagination: { current_page: 1, total_pages: 1, total_entries: 3 } };
const CFG = { largeur: 1512, hauteur: 900, robot: true, corps: PAGE, url: 'https://www.vinted.fr/member/111' };
const VUES = [{ nom: '1512', largeur: 1512, hauteur: 900 }, { nom: '390-orion', largeur: 390, hauteur: 844, mobile: true, orion: true }, { nom: '390-sombre', largeur: 390, hauteur: 844, mobile: true, scheme: 'dark' }];

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const V of VUES) {
      console.log(`\n── ${V.nom}`);
      // ── R1 rien en cours
      { const m = await monde(); const t = await P.ouvrir(nav, m, Object.assign({}, CFG, V));
        try {
          await attendre(t.pg, (x) => x.dit === 'Allumé sur Vinted · shop_sophie', 9000);
          await attendre(t.pg, (x) => !x.parle, 9000);
          await toucherRobot(t.pg);
          const e = await attendre(t.pg, (x) => x.fiche && !!x.maintenant, 8000);
          dit(!!e && e.maintenant === 'Rien en cours · tout va bien', `R1 ${V.nom} : son toucher ⇒ « Maintenant · Rien en cours · tout va bien »`, e && JSON.stringify(e));
          await t.pg.waitForTimeout(350); await photo(t.pg, `r1-${V.nom}-maintenant`);
          await toucher(t.pg, '[data-rj-pourquoi]');
          const e2 = await attendre(t.pg, (x) => x.details.length > 0, 4000);
          const d = e2 ? e2.details : [];
          dit(d.includes('Actions cette heure : 0/50'), `R1 ${V.nom} : « Pourquoi ? » ⇒ « Actions cette heure : 0/50 »`, JSON.stringify(d));
          dit(d.some((x) => new RegExp(`^Dressing lu en entier : ${HEURE_DITE}$`).test(x)), `R1 ${V.nom} : « Dressing lu en entier : HH:MM » (l'heure rangée)`, JSON.stringify(d));
          dit(d.includes('File d’actions : vide') && d.includes(`Version ${VERSION} · à jour`), `R1 ${V.nom} : file vide, version à jour`, JSON.stringify(d));
          dit(e2 && e2.journalEtat === 'vide', `R1 ${V.nom} : journal vide ⇒ « Rien noté depuis 48 h »`, e2 && e2.journalEtat);
          await t.pg.waitForTimeout(250); await photo(t.pg, `r1-${V.nom}-pourquoi`);
          dit(t.erreurs.length === 0, `R1 ${V.nom} : aucune erreur de page`, t.erreurs.join(' | '));
        } finally { await t.fermer(); } }
      // ── R2 pause 429, R3 action refusée, R4 tout arrêter
      { const m = await monde(); const t = await P.ouvrir(nav, m, Object.assign({}, CFG, V));
        try {
          await attendre(t.pg, (x) => x.dit === 'Allumé sur Vinted · shop_sophie', 9000); await attendre(t.pg, (x) => !x.parle, 9000);
          await m.f.ctx.poserPauseVinted(429, 'api');
          const p = (await m.f.ctx.chrome.storage.local.get('vrmPauseVinted')).vrmPauseVinted || {};
          const attendu = `Vinted : trop de requêtes · pause jusqu’à ${hm(p.jusqua)} · rien à faire, ça reprend seul`;
          const e = await attendre(t.pg, (x) => x.dit === attendu, 8000);
          dit(!!e && e.dit === attendu, `R2 ${V.nom} : 429 ⇒ il le dit : « ${attendu} »`, e && e.dit);
          await t.pg.waitForTimeout(250); await photo(t.pg, `r2-${V.nom}-pause-dite`);
          await attendre(t.pg, (x) => !x.parle, 9000);
          // Le même refus : la pause est déjà posée (rien ne monte), et rien ne se redit.
          await m.f.ctx.poserPauseVinted(429, 'api');
          const vus = await ecouter(t.pg, 2500);
          dit(!vus.some((x) => /trop de requêtes/.test(x)), `R2 ${V.nom} : le même refus ne se redit pas`, JSON.stringify(vus));
          // R3 une action de la file refusée PENDANT la pause (la porte répond « plafond » : la raison dite est la pause)
          await m.f.ctx.dansFile({ sorte: 'republier', site: 'vinted', uid: P.UID, num: 'B12' }, async () => ({ ok: false, code: 'plafond', error: '50 actions sur ce compte dans l’heure' }));
          const vus3 = await ecouter(t.pg, 2000);
          dit(!vus3.some((x) => /Refusé/.test(x)), `R3 ${V.nom} : une action refusée n'est pas dite à voix haute`, JSON.stringify(vus3));
          await toucherRobot(t.pg);
          const f = await attendre(t.pg, (x) => x.fiche && !!x.maintenant, 8000);
          const mt = `En pause jusqu’à ${hm(p.jusqua)} · trop de requêtes · rien à faire, ça reprend seul`;
          dit(!!f && f.maintenant === mt, `R2 ${V.nom} : la fiche ⇒ « ${mt} »`, f && f.maintenant);
          await toucher(t.pg, '[data-rj-pourquoi]');
          const f2 = await attendre(t.pg, (x) => x.journal.length >= 2, 4000);
          const j = f2 ? f2.journal : [];
          dit(j.some((x) => /Refusé : Republier · N° B12 · pause Vinted/.test(x)), `R3 ${V.nom} : refus pendant la pause 429 ⇒ « Refusé : Republier · N° B12 · pause Vinted »`, JSON.stringify(j));
          dit(!j.some((x) => /limite de l’heure/.test(x)) && f2 && f2.details.includes('Actions cette heure : 0/50'), `R3 ${V.nom} : jamais « limite de l'heure » à côté de « Actions cette heure : 0/50 »`, f2 && JSON.stringify([j, f2.details]));
          const an = await anneau(t.pg);
          dit(!an.visible, `R9 ${V.nom} : « Pourquoi ? » touché ⇒ aucun anneau de focus`, JSON.stringify(an));
          dit(j.some((x) => x.includes(attendu)), `R2 ${V.nom} : la pause est dans « Ce qu'il a fait », avec son heure`, JSON.stringify(j));
          dit(f2 && f2.details.includes(`Pause Vinted (trop de requêtes) jusqu’à ${hm(p.jusqua)}`), `R2 ${V.nom} : « Pourquoi ? » ⇒ la pause et son heure`, f2 && JSON.stringify(f2.details));
          await t.pg.waitForTimeout(250); await photo(t.pg, `r2-${V.nom}-pourquoi`);
          await toucher(t.pg, '[data-rj-fermer]'); await t.pg.waitForTimeout(300);
          // R4 Tout arrêter
          await m.f.ctx.poserToutArrete(true);
          const e4 = await attendre(t.pg, (x) => x.dit === 'Tout arrêté (ton choix)', 8000);
          dit(!!e4, `R4 ${V.nom} : « Tout arrêter » ⇒ il le dit`, e4 && e4.dit);
          await attendre(t.pg, (x) => !x.parle, 9000);
          await toucherRobot(t.pg);
          const f4 = await attendre(t.pg, (x) => x.fiche && x.cle === 'm_arrete', 8000);
          dit(!!f4 && f4.maintenant === 'Tout est arrêté : touche Reprendre', `R4 ${V.nom} : la fiche ⇒ « Tout est arrêté : touche Reprendre »`, f4 && f4.maintenant);
          await t.pg.waitForTimeout(250); await photo(t.pg, `r4-${V.nom}-tout-arrete`);
          dit(t.erreurs.length === 0, `R2–R4 ${V.nom} : aucune erreur de page`, t.erreurs.join(' | '));
        } finally { await t.fermer(); } }
    }
    // ── R5 pas su
    { const m = await monde(); m.f.ctx.santeComptes = async () => null;
      const t = await P.ouvrir(nav, m, Object.assign({}, CFG));
      try {
        await attendre(t.pg, (x) => x.dit === 'Allumé sur Vinted · shop_sophie', 9000); await attendre(t.pg, (x) => !x.parle, 9000);
        await toucherRobot(t.pg);
        const e = await attendre(t.pg, (x) => x.fiche && !!x.maintenant, 8000);
        dit(!!e && e.maintenant === 'Ce que je fais : pas su', 'R5 santé illisible ⇒ « Ce que je fais : pas su » (jamais « tout va bien »)', e && e.maintenant);
        await toucher(t.pg, '[data-rj-pourquoi]');
        const e2 = await attendre(t.pg, (x) => x.details.length > 0, 4000);
        dit(e2 && e2.details.includes('Actions cette heure : pas su') && !e2.details.some((x) => /0\/50/.test(x)), 'R5 « Actions cette heure : pas su » (jamais « 0/50 »)', e2 && JSON.stringify(e2.details));
        await photo(t.pg, 'r5-1512-pas-su');
      } finally { await t.fermer(); } }
    { const m = await monde(); const g0 = m.f.ctx.chrome.storage.local.get;
      m.f.ctx.chrome.storage.local.get = (k, cb) => { const ks = [].concat(k); if (ks.includes('vrmRobotJournal')) { const e = new Error('stockage'); if (typeof cb === 'function') { cb({}); return; } return Promise.reject(e); } return g0(k, cb); };
      const t = await P.ouvrir(nav, m, Object.assign({}, CFG));
      try {
        await attendre(t.pg, (x) => x.dit === 'Allumé sur Vinted · shop_sophie', 9000); await attendre(t.pg, (x) => !x.parle, 9000);
        await toucherRobot(t.pg); await attendre(t.pg, (x) => x.fiche, 8000); await toucher(t.pg, '[data-rj-pourquoi]');
        const e = await attendre(t.pg, (x) => x.journalEtat === 'passu', 4000);
        dit(!!e && e.journalEtat === 'passu', 'R5 journal illisible ⇒ « Journal : pas su » (jamais « Rien noté »)', e && e.journalEtat);
      } finally { await t.fermer(); } }
    // ── R11 (5.707) compte RESTREINT par Vinted (la règle `santeCompte` du fond) ⇒ « Maintenant » dit la date de fin et ce que ça fait
    { const m = await monde(); const fin = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
      m.f.ctx.santeComptes = async () => ({ ok: true, comptes: [{ uid: P.UID, nom: 'shop_sophie', h: 0, maxH: 50, j: 0, maxJ: 200, complet: true,
        sante: { etat: 'pause', raison: 'restreint', geste: 'restreint', date: fin } }] });
      const t = await P.ouvrir(nav, m, Object.assign({}, CFG));
      try {
        await attendre(t.pg, (x) => !!x.dit, 9000); await attendre(t.pg, (x) => !x.parle, 9000);
        await toucher(t.pg, '[data-bot]');
        const e = await attendre(t.pg, (x) => x.fiche && !!x.maintenant, 8000);
        const jj = `${fin.slice(8, 10)}/${fin.slice(5, 7)}/${fin.slice(0, 4)}`;
        const att = `Compte restreint par Vinted jusqu’au ${jj} · rien d’automatique, répondre reste possible`;
        dit(!!e && e.maintenant === att && e.cle === 'm_restreint', `R11 compte restreint ⇒ « ${att} »`, e && JSON.stringify([e.maintenant, e.cle]));
        await photo(t.pg, 'r10-1512-restreint');
      } finally { await t.fermer(); } }
    // ── R3b hors pause, le compteur VRAIMENT plein ⇒ « limite de l'heure » et « 50/50 » ; R9 l'anneau au clavier seulement
    { const m = await monde(); const t = await P.ouvrir(nav, m, Object.assign({}, CFG));
      try {
        await attendre(t.pg, (x) => x.dit === 'Allumé sur Vinted · shop_sophie', 9000); await attendre(t.pg, (x) => !x.parle, 9000);
        const c = await m.f.ctx.compterActionUn(P.UID, 50, 50);
        dit(!!c && c.ok === true, 'R3b le compteur de l’heure rempli par la VRAIE porte (50 places)', JSON.stringify(c));
        await m.f.ctx.dansFile({ sorte: 'republier', site: 'vinted', uid: P.UID, num: 'B12' }, async () => ({ ok: false, code: 'plafond', error: '50 actions sur ce compte dans l’heure' }));
        await toucher(t.pg, '[data-bot]');
        await attendre(t.pg, (x) => x.fiche && !!x.maintenant, 8000);
        const a0 = await anneau(t.pg);
        dit(!a0.visible, 'R9 la fiche ouverte d’un toucher ⇒ aucun anneau de focus', JSON.stringify(a0));
        await toucher(t.pg, '[data-rj-pourquoi]');
        const f = await attendre(t.pg, (x) => x.journal.length >= 1 && x.details.length > 0, 4000);
        dit(!!f && f.journal.some((x) => /Refusé : Republier · N° B12 · limite de l’heure/.test(x)), 'R3b hors pause ⇒ « Refusé : Republier · N° B12 · limite de l’heure »', f && JSON.stringify(f.journal));
        dit(!!f && f.details.includes('Actions cette heure : 50/50'), 'R3b … et « Actions cette heure : 50/50 » (la même source)', f && JSON.stringify(f.details));
        const a1 = await anneau(t.pg);
        dit(!a1.visible, 'R9 « Pourquoi ? » touché ⇒ aucun anneau de focus', JSON.stringify(a1));
        await photo(t.pg, 'r3b-1512-limite');
        // Au clavier : « Pourquoi ? » pris au clavier et Entrée ⇒ l'anneau est là (et le focus reste sur « Pourquoi ? »).
        await t.pg.evaluate(() => { document.querySelector('vrm-robot').shadowRoot.querySelector('[data-rj-pourquoi]').focus(); });
        await t.pg.keyboard.press('Enter');
        await t.pg.waitForTimeout(700);   // après le redessin de la fiche (relecture) : le focus et l'anneau restent
        const a2 = await anneau(t.pg);
        dit(a2.sur === 'pourquoi' && a2.visible, 'R9 au clavier (Entrée) ⇒ l’anneau de focus sur « Pourquoi ? »', JSON.stringify(a2));
        await photo(t.pg, 'r9-1512-clavier');
      } finally { await t.fermer(); } }
    // ── R6 « Seulement les ventes » ⇒ il se tait
    { const m = await monde({ store: { vrmRobot: 'ventes' } }); const t = await P.ouvrir(nav, m, Object.assign({}, CFG));
      try {
        await t.pg.waitForTimeout(2500);
        await m.f.ctx.poserPauseVinted(429, 'api');
        const vus = await ecouter(t.pg, 3000);
        dit(!vus.some((x) => /trop de requêtes/.test(x)), 'R6 « Seulement les ventes » ⇒ la pause n’est pas dite', JSON.stringify(vus));
        await toucherRobot(t.pg);
        const f = await attendre(t.pg, (x) => x.fiche && /En pause/.test(x.maintenant), 8000);
        dit(!!f, 'R6 la fiche reste (« En pause jusqu’à … »)', f && f.maintenant);
      } finally { await t.fermer(); } }
    // ── R7 écriture acceptée / refusée
    { const m = await monde(); const t = await P.ouvrir(nav, m, Object.assign({}, CFG));
      try {
        await t.pg.waitForTimeout(1500);
        // 5.684 : le fait « envoi » est posé par l'écriture elle-même (`noterEnvoiVrm`, depuis `supabaseUpsert`), plus par la trace.
        await m.f.ctx.storeHarvestRow(P.UID, 'orders_sold', VENTES3, 'www.vinted.fr');
        let j = null; for (let i = 0; i < 40; i++) { j = await (typeof m.f.ctx.lireJournalRobot === "function" ? m.f.ctx.lireJournalRobot() : null); if (Array.isArray(j) && j.length) break; await t.pg.waitForTimeout(50); }
        dit(Array.isArray(j) && j.some((x) => x.k === 'envoi' && x.v.s === 'ventes' && x.v.q === 3), 'R7 écriture acceptée ⇒ le fait « envoi » (ventes, 3)', JSON.stringify(j));
        await toucherRobot(t.pg); await attendre(t.pg, (x) => x.fiche, 8000); await toucher(t.pg, '[data-rj-pourquoi]');
        const e = await attendre(t.pg, (x) => x.journal.some((y) => /Envoyé à VRM · Ventes : 3/.test(y)), 4000);
        dit(!!e, 'R7 « Envoyé à VRM · Ventes : 3 » dans « Ce qu’il a fait »', e && JSON.stringify(e.journal));
        dit(!!e && e.details.some((x) => new RegExp(`^Dernier envoi à VRM : ${HEURE_DITE}$`).test(x)), 'R7 « Dernier envoi à VRM : HH:MM »', e && JSON.stringify(e.details));
      } finally { await t.fermer(); } }
    // 5.684 : une écriture REFUSÉE par VRM ⇒ jamais « Envoyé », le refus est noté avec sa raison et son geste.
    { const m = await monde({ ecritureKO: (b) => /orders_sold/.test(b) });
      await m.f.ctx.storeHarvestRow(P.UID, 'orders_sold', VENTES3, 'www.vinted.fr');
      await new Promise((r) => setTimeout(r, 600));
      const j = await (typeof m.f.ctx.lireJournalRobot === "function" ? m.f.ctx.lireJournalRobot() : null);
      dit(Array.isArray(j) && !j.some((x) => x.k === 'envoi') && j.some((x) => x.k === 'envoi_ko' && x.v.s === 'ventes'), 'R7 écriture refusée ⇒ jamais « Envoyé », le refus noté (ventes)', JSON.stringify(j)); }
    // ── R8 anglais
    { const m = await monde(); const t = await P.ouvrir(nav, m, Object.assign({}, CFG, { langue: 'en' }));
      try {
        await t.pg.waitForTimeout(2500); await attendre(t.pg, (x) => !x.parle, 9000);
        await toucherRobot(t.pg);
        const e = await attendre(t.pg, (x) => x.fiche && !!x.maintenant, 8000);
        dit(!!e && e.maintenant === 'Nothing running · all good' && e.pourquoi.startsWith('Why?'), 'R8 anglais ⇒ « Nothing running · all good », « Why? »', e && JSON.stringify(e));
        await photo(t.pg, 'r8-1512-anglais');
      } finally { await t.fermer(); } }
    // ── R10 (5.684, Orion) : une visite entière dite — chaque envoi accepté, l'écriture identique (« rien de neuf »), l'envoi
    //    refusé avec son geste, la liste des commandes relue ; « Pourquoi ? » ⇒ le dernier envoi raté et son heure.
    for (const V of VUES.slice(0, 2)) {
      let ko1 = true;
      const m = await monde({ ecritureKO: (b) => ko1 && /_billing/.test(b) });
      const t = await P.ouvrir(nav, m, Object.assign({}, CFG, V));
      try {
        await attendre(t.pg, (x) => x.dit === 'Allumé sur Vinted · shop_sophie', 9000); await attendre(t.pg, (x) => !x.parle, 9000);
        await m.f.ctx.storeHarvestRow(P.UID, 'orders_sold', VENTES3, 'www.vinted.fr');
        await m.f.ctx.noterRobot('commandes', { i: 'lues', s: 'ventes', q: 3 }, 'vinted', P.UID);
        await m.f.ctx.storeHarvestRow(P.UID, 'inbox', BOITE3, 'www.vinted.fr');
        // une fenêtre d'achats (1re page sur 3) relue identique : « rien de neuf » (l'issue `inchange` de l'écriture)
        await m.f.ctx.storeHarvestRow(P.UID, 'orders_purchased', ACHATS_FEN, 'www.vinted.fr');
        await m.f.ctx.storeHarvestRow(P.UID, 'orders_purchased', ACHATS_FEN, 'www.vinted.fr');
        await m.f.ctx.supabaseUpsert('app_data', [{ id: `harvest_${P.UID}_billing`, data: { type: 'billing', capturedAt: new Date().toISOString(), payload: { user_balance: { available_amount: { amount: '12.0' } } } } }], 'id');
        await toucherRobot(t.pg); await attendre(t.pg, (x) => x.fiche, 8000); await toucher(t.pg, '[data-rj-pourquoi]');
        const e = await attendre(t.pg, (x) => x.journal.some((y) => /Pas envoyé à VRM/.test(y)), 5000);
        const j = e ? e.journal : [];
        dit(j.some((y) => /Relu sur Vinted · Ventes : 3$/.test(y)), `R10 ${V.nom} : « Relu sur Vinted · Ventes : 3 »`, JSON.stringify(j));
        dit(j.some((y) => /Envoyé à VRM · Ventes : 3/.test(y)) && j.some((y) => /Envoyé à VRM · Messages : \d+/.test(y)), `R10 ${V.nom} : ventes et messages envoyés, avec leur nombre`, JSON.stringify(j));
        dit(j.some((y) => /Lu · Achats · rien de neuf/.test(y)), `R10 ${V.nom} : la même fenêtre d’achats ⇒ « rien de neuf »`, JSON.stringify(j));
        dit(j.some((y) => /Pas envoyé à VRM · Argent reçu · VRM ne répond pas · réessai seul/.test(y)), `R10 ${V.nom} : l'envoi raté dit sa raison et son geste`, JSON.stringify(j));
        dit(!!e && !e.details.some((x) => /Rien envoyé à VRM/.test(x)), `R10 ${V.nom} : jamais « Rien envoyé » après des envois`, e && JSON.stringify(e.details));
        await t.pg.waitForTimeout(300); await photo(t.pg, `r10-${V.nom}-visite-dite`);
        dit(t.erreurs.length === 0, `R10 ${V.nom} : aucune erreur de page`, t.erreurs.join(' | '));
      } finally { await t.fermer(); }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} robot-journal : ${ok} vert(s), ${ko} rouge(s) — images : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
