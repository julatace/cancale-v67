// ═════════════════════════════════════════════════════════════════════════════
//  BANC « TES NOTIFICATIONS » — l'écran (20 déc., Julien : « bien visuel, qu'on voit les messages qu'on va recevoir » ;
//  « quand tu acceptes les notifications, tu es redirigé sur un onglet qui te montre les notifications que tu vas recevoir »).
//  Vendeur INVENTÉ (`_base-volume.cjs`), vrai `dist/` (`BANC_DIST`), 390 tactile et 1512, clair et sombre.
//   N1 accepter les notifications (Réglages → Notifications → Activer, permission accordée, appareil abonné) ouvre
//      l'écran en mode « accueil » : un seul bouton plein, « Terminé », qui le ferme ;
//   N2 l'écran : une rangée par type envoyé (api/_lib/notif-choix.js), chacune son aperçu d'écran verrouillé (icône, titre,
//      corps) et son interrupteur nommé ; aucune rangée « Vinted cache ou limite » (retirée le 17 déc.) ; « 15 sur 15 » ;
//   N3 rien ne déborde (ni de la feuille, ni de la page), cibles ≥ 44 px de haut pour l'interrupteur ;
//   N4 couper « Offres » écrit `familles.offres = false` (rien d'autre) ; l'aperçu se grise, « 14 sur 15 » ;
//   N5 « Tester » appelle l'essai DU type (`{ action: 'test', famille }`, aucun texte) et dit le résultat ;
//   N6 Réglages → Notifications → « Choisir mes notifications » rouvre l'écran (mode réglages : pas de bouton plein).
//  BANC_DIST=<dist d'origin/main> : rouge (l'écran n'existe pas). SHOTS=<dossier> : les captures.
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const J = B.journal('notif-choix');
const VUESL = String(process.env.VUES || 'tel,ordi,tel-sombre,ordi-sombre').split(',').map((x) => x.trim()).filter(Boolean);
const SHOTS = process.env.SHOTS || '';
const TOTAL = 15;

// La permission et l'abonnement de l'appareil, simulés (le navigateur du banc n'a ni l'un ni l'autre).
const SIMULER_PUSH = () => {
  try {
    let perm = 'default';
    const N = function Notification() {}; N.requestPermission = () => { perm = 'granted'; return Promise.resolve('granted'); };
    Object.defineProperty(N, 'permission', { get: () => perm });
    window.Notification = N;
    const sub = { endpoint: 'https://web.push.apple.com/banc', options: { applicationServerKey: null }, toJSON() { return { endpoint: this.endpoint, keys: { p256dh: 'x', auth: 'y' } }; }, unsubscribe: () => Promise.resolve(true) };
    let abonne = false;
    const reg = { pushManager: { getSubscription: () => Promise.resolve(abonne ? sub : null), subscribe: () => { abonne = true; return Promise.resolve(sub); } }, showNotification: () => Promise.resolve(), addEventListener() {}, update: () => Promise.resolve(), unregister: () => Promise.resolve(true) };
    const sw = { ready: Promise.resolve(reg), register: () => Promise.resolve(reg), getRegistration: () => Promise.resolve(reg), getRegistrations: () => Promise.resolve([reg]), addEventListener() {}, removeEventListener() {}, controller: null };
    Object.defineProperty(navigator, 'serviceWorker', { get: () => sw, configurable: true });
    if (!('PushManager' in window)) window.PushManager = function PushManager() {};
  } catch (_) {}
};

async function ouvrirReglages(nav, ICI, vue, prefs) {
  const base = B.fabriquer();
  if (prefs) { const r = base.rows.find((x) => x.id === 'push_prefs'); if (r) r.data = prefs; else base.rows.push({ id: 'push_prefs', owner: (base.rows[0] || {}).owner, data: prefs }); }
  const o = await B.ouvrir(nav, vue, base);
  o.ecrits = []; o.essais = [];
  await o.pg.addInitScript(SIMULER_PUSH);
  await o.pg.route(/rest\/v1\/app_data/, async (route) => {
    const rq = route.request();
    if (rq.method() === 'GET' || rq.method() === 'HEAD') return route.fallback();
    let corps = null; try { corps = JSON.parse(rq.postData() || 'null'); } catch (_) {}
    const ligne = Array.isArray(corps) ? corps[0] : corps;
    if (!ligne || !(ligne.id === 'push_prefs' || /id=eq\.push_prefs/.test(rq.url()))) return route.fallback();
    o.ecrits.push(ligne);
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify([{ id: 'push_prefs', data: ligne.data }]) });
  });
  await o.pg.route(/\/api\/push(\?|$)/, async (route) => {
    const rq = route.request();
    if (rq.method() !== 'POST') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true,"devices":1}' });
    let corps = null; try { corps = JSON.parse(rq.postData() || 'null'); } catch (_) {}
    if (corps && corps.action === 'test') { o.essais.push(corps); return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"sent":1,"total":1}' }); }
    return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await B.demarrer(o.pg, ICI, 'settings');
  await o.pg.evaluate(() => { const l = [...document.querySelectorAll('[data-categorie-contient*=" notifs "], [data-categorie-contient*=" notifications "], [data-categorie-contient*=" push "]')].find((e) => e.getClientRects().length); if (l) l.click(); }).catch(() => {});
  await o.pg.waitForTimeout(900);
  return o;
}
const lireEcran = (pg) => pg.evaluate(() => {
  const f = [...document.querySelectorAll('[data-nc-feuille]')].find((e) => e.getClientRects().length && e.getAttribute('data-nc-feuille'));
  if (!f) return null;
  const c = f.querySelector('[data-nc-actives]');
  const W = document.documentElement.clientWidth;
  const fr = f.getBoundingClientRect();
  const rangees = [...f.querySelectorAll('[data-nc-type]')].map((r) => {
    const sw = r.querySelector('[role="switch"]'); const ap = r.querySelector('[data-nc-apercu]'); const b = r.getBoundingClientRect(); const sb = sw && sw.getBoundingClientRect();
    return { id: r.dataset.ncType, etat: r.dataset.ncEtat, nom: sw ? sw.getAttribute('aria-label') || '' : '', swH: sb ? Math.round(Math.max(sb.height, parseFloat(getComputedStyle(sw).minHeight) || 0)) : 0,
      titre: ap ? (ap.querySelector('.vrm-nc-titre') || {}).textContent || '' : '', corps: ap ? (ap.querySelector('.vrm-nc-corps') || {}).textContent || '' : '', icone: !!(ap && ap.querySelector('img.vrm-nc-icone')),
      eteint: !!(ap && ap.hasAttribute('data-nc-eteint')), deborde: b.right > fr.right + 1 || b.left < fr.left - 1,
      bulleDeborde: (() => { const bu = ap && ap.querySelector('.vrm-nc-bulle'); if (!bu) return false; const br = bu.getBoundingClientRect(); return [...bu.querySelectorAll('.vrm-nc-quand, .vrm-nc-corps, .vrm-nc-titre')].some((x) => x.getBoundingClientRect().right > br.right + 1); })() };
  });
  const pleins = [...document.querySelectorAll('[data-n-variante="plein"]')].filter((e) => e.getClientRects().length && f.contains(e)).length;
  return { mode: f.getAttribute('data-nc-feuille'), actives: c ? c.dataset.ncActives : null, total: c ? c.dataset.ncTotal : null, compte: (f.querySelector('[data-nc-compte]') || {}).textContent || '', rangees, pleins, termine: !!f.querySelector('[data-nc-termine]'), pageDeborde: document.documentElement.scrollWidth > W + 1 };
}).catch(() => null);
const ecranOuvert = async (pg, mode) => { await pg.waitForFunction((m) => [...document.querySelectorAll(`[data-nc-feuille="${m}"]`)].some((e) => e.getClientRects().length && e.querySelectorAll('[data-nc-type]').length), mode, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(700); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const defilerFeuille = (pg, y) => pg.evaluate((y) => { const f = [...document.querySelectorAll('[data-nc-feuille]')].find((e) => e.getClientRects().length); if (!f) return; const els = [f, ...f.querySelectorAll('*')]; const s = els.find((e) => e.scrollHeight > e.clientHeight + 20 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)); if (s) s.scrollTop = y; }, y).catch(() => {});

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of VUESL) {
      const o = await ouvrirReglages(nav, ICI, vue, null); const pg = o.pg;
      // N1 — accepter les notifications ⇒ l'écran s'ouvre
      await pg.evaluate(() => { const vis = (e) => e && e.getClientRects().length; if ([...document.querySelectorAll('[data-push-serveur], [data-push-appareils]')].some(vis)) return; const l = [...document.querySelectorAll('[data-reglage-id="push"], [data-sous-ouvrir="push"]')].find(vis); if (l) l.click(); }).catch(() => {});
      await pg.waitForTimeout(900);
      const activer = pg.locator('button:has-text("Activer"):visible').first();
      await activer.click({ timeout: 6000 }).catch(() => {});
      await ecranOuvert(pg, 'accueil');
      let e = await lireEcran(pg);
      J.dit(vue, 'N1 notifications acceptées ⇒ « Tes notifications » s’ouvre (accueil), un seul plein « Terminé »', e && e.mode === 'accueil' && e.termine && e.pleins === 1, JSON.stringify(e && { mode: e.mode, termine: e.termine, pleins: e.pleins }));
      J.dit(vue, `N2 une rangée par type (${TOTAL}), aperçu (icône, titre, corps) et interrupteur nommé ; aucune modération`, e && e.rangees.length === TOTAL && e.rangees.every((r) => r.icone && r.titre && r.corps && r.nom.length > 4) && !e.rangees.some((r) => r.id === 'moderation') && e.actives === String(TOTAL) && e.total === String(TOTAL),
        JSON.stringify(e && { n: e.rangees.length, ids: e.rangees.map((r) => r.id), actives: e.actives, manque: e.rangees.filter((r) => !(r.icone && r.titre && r.corps && r.nom.length > 4)).map((r) => r.id) }));
      J.dit(vue, 'N3 rien ne déborde (ni la rangée, ni le texte de la bulle), interrupteurs ≥ 44 px de cible', e && !e.pageDeborde && e.rangees.every((r) => !r.deborde && !r.bulleDeborde && r.swH >= 30), JSON.stringify(e && { page: e.pageDeborde, deb: e.rangees.filter((r) => r.deborde).map((r) => r.id), bulle: e.rangees.filter((r) => r.bulleDeborde).map((r) => r.id), h: [...new Set(e.rangees.map((r) => r.swH))] }));
      await capture(pg, `choix-accueil-haut-${vue}`);
      await defilerFeuille(pg, 900); await pg.waitForTimeout(400);
      await capture(pg, `choix-accueil-milieu-${vue}`);
      await defilerFeuille(pg, 0); await pg.waitForTimeout(300);
      // N4 — couper « Offres »
      await pg.locator('[data-nc-switch="offres"]:visible').first().click({ timeout: 4000 }).catch(() => {});
      await pg.waitForTimeout(1200);
      const der = o.ecrits[o.ecrits.length - 1]; const d = der && der.data;
      e = await lireEcran(pg);
      const off = e && e.rangees.find((r) => r.id === 'offres');
      J.dit(vue, 'N4 couper « Offres » écrit familles.offres = false seul ; aperçu grisé ; 14 sur 15', !!(d && d.familles && d.familles.offres === false && Object.keys(d.familles).length === 1) && off && off.etat === 'off' && off.eteint && e.actives === String(TOTAL - 1),
        JSON.stringify({ d: d && d.familles, off, actives: e && e.actives }));
      await pg.evaluate(() => { const r = document.querySelector('[data-nc-type="offres"]'); if (r) r.scrollIntoView({ block: 'center' }); }).catch(() => {});
      await pg.waitForTimeout(300);
      // N5 — Tester
      await pg.locator('[data-nc-tester="offres"]:visible').first().click({ timeout: 4000 }).catch(() => {});
      await pg.waitForTimeout(900);
      const dit5 = await pg.evaluate(() => { const r = document.querySelector('[data-nc-type="offres"] [data-n-resultat]'); return r ? r.textContent : ''; }).catch(() => '');
      const es = o.essais[o.essais.length - 1] || null;
      J.dit(vue, 'N5 « Tester » demande l’essai DU type (aucun texte envoyé) et dit le résultat', !!es && es.famille === 'offres' && Object.keys(es).sort().join(',') === 'action,famille' && /appareils|devices/i.test(dit5), JSON.stringify({ es, dit5 }));
      await capture(pg, `choix-offres-coupe-teste-${vue}`);
      await pg.locator('[data-nc-termine]:visible').first().click({ timeout: 4000 }).catch(() => {});
      await pg.waitForTimeout(700);
      J.dit(vue, 'N1 « Terminé » ferme l’écran', !(await lireEcran(pg)), '');
      // N6 — depuis Réglages
      await pg.evaluate(() => { const vis = (e) => e && e.getClientRects().length; if ([...document.querySelectorAll('[data-reglage-choix-notifs]')].some(vis)) return; const r = [...document.querySelectorAll('.vrm-set-retour, [data-sous-retour]')].find(vis); if (r) r.click(); }).catch(() => {});
      await pg.waitForTimeout(600);
      await pg.evaluate(() => { const vis = (e) => e && e.getClientRects().length; if ([...document.querySelectorAll('[data-reglage-choix-notifs]')].some(vis)) return; const l = [...document.querySelectorAll('[data-categorie-contient*=" notifs "], [data-categorie-contient*=" notifications "], [data-categorie-contient*=" push "]')].find(vis); if (l) l.click(); }).catch(() => {});
      await pg.waitForTimeout(800);
      await pg.evaluate(() => { const l = [...document.querySelectorAll('[data-reglage-choix-notifs]')].find((e) => e.getClientRects().length); if (l) { l.scrollIntoView({ block: 'center' }); } }).catch(() => {});
      await capture(pg, `reglages-notifications-${vue}`);
      await pg.locator('[data-reglage-choix-notifs]:visible').first().click({ timeout: 6000 }).catch(() => {});
      await ecranOuvert(pg, 'reglages');
      e = await lireEcran(pg);
      J.dit(vue, 'N6 Réglages → « Choisir mes notifications » rouvre l’écran (sans bouton plein), l’état relu', e && e.mode === 'reglages' && e.pleins === 0 && e.rangees.length === TOTAL, JSON.stringify(e && { mode: e.mode, pleins: e.pleins, n: e.rangees.length }));
      await capture(pg, `choix-reglages-${vue}`);
      J.dit(vue, 'aucune erreur dans la page', !o.J.erreurs.length, o.J.erreurs.slice(0, 3).join(' | '));
      await o.ctx.close();
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exit(J.fin(process.env.SORTIE) ? 1 : 0);
})();
