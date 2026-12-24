require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  « CETTE SEMAINE » ET « MEMBRES EXCLUS » DANS L'APP (23 déc., ext. 5.779 `bilansemaine` / `exclumembre`)
//
//  L'app RENDUE (dist/), base INVENTÉE (dépôt public). Il juge (data-* et nombres rendus) :
//    S1  Mes comptes : la rangée « Cette semaine » additionne les lignes `vrm_semaine_{uid}` des comptes SÉLECTIONNÉS
//        (2 comptes : 3+1 republications, 6+2 messages, 11+1 ventes, 4+1 après) ; un 3e compte n'a pas de ligne de
//        cette semaine ⇒ « au moins », « sur 2 de 3 » sous « Pourquoi ? » ; la phrase n'est pas coupée ;
//    S2  aucune ligne de cette semaine ⇒ « — » et la raison, jamais 0 ;
//    S3  la lecture est projetée sur `vrm_semaine_*` (aucun `select=data` sur une autre famille) ;
//    E1  Réglages → Membres exclus : la liste (route `/api/ebay` crmexclus, servie inventée) montre chaque membre Vinted
//        et SA portée (« Tous les comptes » / « Compte shop… »), « Réintégrer » renvoie la portée de CETTE entrée.
//  Captures 1512 et 390, clair et sombre, à REGARDER : `SHOTS=<dossier>`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.TZ = 'Europe/Paris';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || path.join(__dirname, 'captures', 'bilan-semaine-app');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
const lundi = () => { const d = new Date(); const j = (d.getDay() + 6) % 7; return new Date(d.getFullYear(), d.getMonth(), d.getDate() - j).getTime(); };

function baseAvec(avecLignes = true) {
  const b = P.base({ comptes: 3 });
  const ids = b.accounts.map((a) => String(a.vinted_user_id));
  const at = new Date(Date.now() - 3600000).toISOString();
  if (avecLignes) {
    b.rows.push({ id: 'vrm_semaine_' + ids[0], data: { uid: ids[0], de: lundi(), at, jours: 14, messages: 6, republications: 3, ventes: 11, apres: 4, aVerifier: 1, auMoins: false, apresAuMoins: true } });
    b.rows.push({ id: 'vrm_semaine_' + ids[1], data: { uid: ids[1], de: lundi(), at, jours: 14, messages: 2, republications: 1, ventes: 1, apres: 1, aVerifier: 0, auMoins: false, apresAuMoins: false } });
    b.rows.push({ id: 'vrm_semaine_' + ids[2], data: { uid: ids[2], de: lundi() - 7 * 864e5, at, jours: 14, messages: 99, republications: 99, ventes: 99, apres: 99 } });   // la semaine d'avant : jamais
  }
  b.ids = ids;
  return b;
}
const LIRE = () => {
  const r = [...document.querySelectorAll('[data-bilan-semaine]')].find((e) => e.getClientRects().length > 0) || null;
  const g = (k) => (r ? r.getAttribute(k) : null);
  const titre = r ? (r.querySelector('.n-rangee-titre') || {}).innerText || '' : '';
  const sous = r ? (r.querySelector('.n-rangee-sous, .n-rangee-sous-titre') || {}).innerText || r.innerText : '';
  return { la: !!r, etat: g('data-bilan-semaine'), r: g('data-bs-r'), m: g('data-bs-m'), v: g('data-bs-v'), x: g('data-bs-x'), comptes: g('data-bs-comptes'), sur: g('data-bs-sur'), titre, texte: r ? r.innerText.replace(/\s+/g, ' ').trim() : '',
    coupe: !!r && [...r.querySelectorAll('.n-rangee-titre')].some((t) => t.scrollWidth > t.clientWidth + 1), entiere: !!r && [...r.querySelectorAll('.n-rangee-note, .n-rangee-sous-texte')].every((t) => t.scrollWidth <= t.clientWidth + 1 && t.scrollHeight <= t.clientHeight + 1), debord: document.documentElement.scrollWidth > window.innerWidth + 1, sous };
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  fs.mkdirSync(SHOTS, { recursive: true });
  try {
    for (const [W, sombre] of [[1512, false], [1512, true], [390, false], [390, true]]) {
      const nom = `${W}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n▶ ${nom}`);
      const b = baseAvec(true);
      const lectures = [];
      const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, b, url: '/?tab=vintedaccounts' });
      pg.on('request', (q) => { const u = decodeURIComponent(q.url()); if (/vrm_semaine_/.test(u)) lectures.push(u); });
      try {
        await pg.waitForSelector('[data-ecran-adistance]', { timeout: 45000 }).catch(() => {});
        await pg.waitForSelector('[data-bilan-semaine]', { timeout: 15000 }).catch(() => {});
        await pg.locator('[data-bilan-semaine]').first().scrollIntoViewIfNeeded().catch(() => {});
        await pg.waitForTimeout(600);
        const e = await pg.evaluate(LIRE);
        dit(e.la && e.etat === 'lu' && e.r === '4' && e.m === '8' && e.v === '12' && e.x === '5' && e.comptes === '2' && e.sur === '3', `S1 ${nom} : 4 republications, 8 messages, 12 ventes, dont 5 (deux comptes ; la ligne de la semaine d’avant écartée)`, e);
        dit(/Au moins : 4 republications, 8 messages aux favoris, 12 ventes, dont 5 après un message ou une republication/.test(e.texte) && (e.texte.match(/au moins/gi) || []).length === 1 && /Cette semaine/.test(e.texte), `S1 ${nom} : « Au moins » (un compte sans bilan) dit UNE fois, la phrase entière`, e.texte);
        dit(e.entiere, `S1 ${nom} : la phrase se lit en entier (aucune coupe « … »)`, e);
        dit(!e.coupe && !e.debord && !erreurs.length, `S1 ${nom} : rien de coupé, aucun défilement de côté, aucune erreur`, { e, erreurs });
        await pg.screenshot({ path: path.join(SHOTS, `s1-${nom}.png`) });
        const pq = pg.locator('[data-bs-pourquoi] summary, [data-bs-pourquoi] button').first();
        await pq.click().catch(() => {});
        await pg.waitForTimeout(300);
        const t = await pg.evaluate(() => (document.querySelector('[data-bs-pourquoi]') || {}).innerText || '');
        dit(/14 jours/.test(t) && /2 de 3 comptes/.test(t) && /1 vente sans acheteur lu/.test(t), `S1 ${nom} : « Pourquoi ? » dit la règle (14 jours), « sur 2 de 3 » et l’acheteur pas lu`, t);
        if (W === 1512 && !sombre) {
          dit(lectures.length > 0 && lectures.every((u) => /id=like\.vrm_semaine_/.test(u)), 'S3 lecture limitée à `vrm_semaine_*`', lectures.slice(0, 2));
        }
      } catch (x) { dit(false, 'mesure ' + nom, String(x && x.stack || x).slice(0, 400)); }
      await ctx.close();
    }
    console.log('\n▶ S2 rien cette semaine');
    { const { ctx, pg } = await P.ouvrir(nav, { W: 390, sombre: false, b: baseAvec(false), url: '/?tab=vintedaccounts' });
      await pg.waitForSelector('[data-bilan-semaine]', { timeout: 45000 }).catch(() => {});
      const e = await pg.evaluate(LIRE);
      dit(e.la && e.etat === 'passu' && /—/.test(e.texte) && !/\b0 vente/.test(e.texte), 'S2 aucune ligne de cette semaine ⇒ « — » et la raison, jamais 0', e);
      await ctx.close(); }
    console.log('\n▶ E1 Réglages → Membres exclus');
    for (const [W, sombre] of [[1512, false], [390, true]]) {
      const b = baseAvec(true);
      const demandes = [];
      const exclus = [{ site: 'vinted', id: '4242', le: '2026-12-20T10:00:00.000Z' }, { site: 'vinted', id: '777', compte: b.ids[0], le: '2026-12-21T10:00:00.000Z' }, { site: 'ebay', id: 'bob', le: '2026-12-01T10:00:00.000Z' }];
      const api = (u, req) => {
        if (!/\/api\/ebay/.test(u)) return null;
        let corps = {}; try { corps = JSON.parse(req.postData() || '{}'); } catch (_) {}
        demandes.push(corps);
        if (corps.action === 'crmexclus') return { ok: true, exclus };
        if (corps.action === 'crmreintegrer') return { ok: true, exclus: exclus.filter((e) => !(e.site === corps.site && e.id === corps.id && String(e.compte || '') === String(corps.portee || ''))) };
        return null;
      };
      const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, b, api, url: '/?tab=settings&reglage=membresexclus' });
      await pg.waitForSelector('[data-membres-exclus]', { timeout: 45000 }).catch(() => {});
      await pg.waitForTimeout(600);
      const e = await pg.evaluate(() => ({ n: (document.querySelector('[data-membres-exclus]') || {}).getAttribute?.('data-membres-exclus'), lignes: [...document.querySelectorAll('[data-membre-exclu]')].map((x) => [x.getAttribute('data-membre-exclu'), x.innerText.replace(/\s+/g, ' ').trim()]) }));
      const login0 = (b.accounts[0] && b.accounts[0].login) || '';
      dit(e.n === '2' && e.lignes.length === 2 && e.lignes.some((l) => l[0] === '4242:tous' && /Tous les comptes/.test(l[1])) && e.lignes.some((l) => l[0] === `777:${b.ids[0]}` && l[1].includes(login0)), `E1 ${W}${sombre ? ' sombre' : ''} : deux membres Vinted, leur portée (« Tous les comptes », « Compte ${login0} ») ; l’exclu eBay n’est pas ici`, e);
      await pg.screenshot({ path: path.join(SHOTS, `e1-${W}-${sombre ? 'sombre' : 'clair'}.png`) });
      const ligne = pg.locator(`[data-membre-exclu="777:${b.ids[0]}"]`).first();
      const bouton = ligne.locator('[data-exclu-reintegrer]').first();
      dit(await bouton.isVisible().catch(() => false), `E1 ${W} : « Réintégrer » est un bouton VISIBLE (pas un balayage caché)`);
      await bouton.click().catch(() => {});
      await pg.waitForTimeout(800);
      const r = demandes.find((d) => d.action === 'crmreintegrer');
      dit(r && r.site === 'vinted' && r.id === '777' && r.portee === b.ids[0], `E1 ${W} : « Réintégrer » renvoie SA portée (ce compte), rien d’autre`, demandes);
      dit(!erreurs.length, `E1 ${W} : aucune erreur`, erreurs);
      await ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} bilan-semaine-app : ${ok} vert(s), ${ko} rouge(s) — images : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
