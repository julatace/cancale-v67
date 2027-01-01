// Banc « Compta finitions » (28 novembre) — Julien : « fais tout le reste parfaitement ».
//
// Les points « À décider » des bancs compta (docs/passation/2026-11-27-bancs-compta.md), jugés sur l'écran que
// Julien VOIT (le design natif, `BANC_DESIGN_V2=defaut` : pas le DOM d'avant le 17 nov. que gardent les autres bancs
// compta), à 390 px tactile et 1512 px, en clair ET en sombre, sur des données INVENTÉES (dépôt public) :
//   D  « avant tes dépenses » (règle du 22 oct.) : aucune dépense jamais notée ⇒ la rangée Bénéfice d'Argent le dit, et
//      Aujourd'hui aussi (Net du mois) ; « Dépenses du mois » le dit en UNE phrase (jamais « 0 € de charges ») avec UN
//      bouton « Je n'ai pas de dépenses » (≥ 44 px au doigt). Son toucher ÉCRIT la réponse (`vrm_compta.sansDepenses`) ;
//      ensuite plus rien n'est redemandé, même après un rechargement (§2.10 : pas de carte de reproche récurrente).
//   U  Argent → Mois : chaque montant visible s'écrit UNE fois (la barre du mois en cours ne redit pas l'affiche) ;
//      les lignes d'une liste (versements, à venir) détaillent, elles ne redisent pas.
//   J  Argent → Déclarer : UN seul « J'ai déclaré » (ni « Noter ma déclaration » en double) ; le montant à recopier
//      et les cotisations de la période ouverte, une fois chacun.
//   R  « Rapport comptable » atteignable : une rangée dans Déclarer → Récap ; son toucher ouvre le rapport (Ventes) sur
//      le mois choisi, SANS le formulaire de déclaration.
//   O  Aucun orange / ambre RENDU (décision du 23 nov.) sur Argent (Mois, Déclarer), Aujourd'hui et Ventes : la couleur
//      CALCULÉE de chaque élément visible (texte, fond, bord), pas son orthographe.
//   E  L'aide d'« Exporter mes données » : 8 mots au plus, dans les cinq langues.
// Les captures (SHOTS=dossier) se regardent : elles font partie du test (§6.2).
//   node scripts/bancs/compta-finitions.cjs   (BANC_PORT, SHOTS, BANC_MODES=390c,390s,1512c,1512s)
'use strict';
const { toucherQuestion } = require('./_argent-question.cjs');
process.env.BANC_DESIGN_V2 = 'defaut';   // l'écran que voit Julien (scripts/bancs/_garde-reseau.cjs)
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const { metaVersData } = require('./_meta.cjs');
const { corpsEcrit } = require('./_ecriture-representee.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = path.join(__dirname, '..', '..', 'dist');
const RACINE = path.join(__dirname, '..', '..');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 9341;
const MAINTENANT = '2026-10-27T10:00:00+01:00';
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'atelier_test', domain: 'www.vinted.fr', updated_at: '2026-10-27T08:00:00Z' }];
// [tx, titre, prix, vendue le, versée le (null = en cours)]
const VENTES = [
  [9301, 'Nike Air Max inventée taille 42', 100, '2026-09-10T12:00:00+02:00', '2026-09-15T08:00:00+02:00'],
  [9302, 'Salomon XT-6 inventée taille 40', 80, '2026-09-12T12:00:00+02:00', '2026-09-20T08:00:00+02:00'],
  [9303, 'Adidas Samba inventée taille 41', 120, '2026-09-25T12:00:00+02:00', '2026-09-29T08:00:00+02:00'],
  [9304, 'Asics Gel inventée taille 43', 60, '2026-10-05T12:00:00+02:00', '2026-10-10T08:00:00+02:00'],
  [9305, 'New Balance 550 inventée taille 44', 75, '2026-10-24T12:00:00+02:00', null],
];
const LIGNE = { at: Date.parse('2026-10-27T07:00:00Z'), mois: [{ ym: '2026-10', ca: 60, n: 1, par: { Vinted: { n: 1, ca: 60 } } }, { ym: '2026-09', ca: 300, n: 3, par: { Vinted: { n: 3, ca: 300 } } }], aDater: { n: 0, ca: 0, par: {} }, sources: { Vinted: 'lu', Leboncoin: 'lu', eBay: 'lu', Vestiaire: 'lu' } };
const ROWS = [
  { id: 'harvest_111_orders_sold', data: { capturedAt: '2026-10-27T07:30:00Z', payload: { my_orders: VENTES.map(([tx, t, p, d, v]) => ({ transaction_id: tx, title: t, price: { amount: String(p), currency_code: 'EUR' }, status: v ? 'Commande finalisée' : 'Le paiement a été validé', date: d })) } } },
  ...VENTES.filter((x) => x[4]).map(([tx, , , , v]) => ({ id: `harvest_111_txn_${tx}`, data: { capturedAt: '2026-10-27T07:30:00Z', payload: { transaction: { id: tx, item_id: tx + 500000, status: 450, status_title: 'Commande finalisée', status_updated_at: v } } } })),
  { id: 'ebay_orders', data: { orders: [] } }, { id: 'lbc_ventes', data: { ventes: {} } },
];
// Aucune dépense JAMAIS notée, pas de réponse ; septembre fini et PAS encore noté déclaré (la déclaration est ouverte).
const main = (sombre) => ({
  vinted_dark: sombre, vinted_regime: 'micro', vinted_urssaf_taux: 12.4, vinted_urssaf_freq: 'mensuel', vinted_urssaf_mois: LIGNE,
  vinted_sale_overrides: { 9301: { buyPrice: '40' }, 9302: { buyPrice: '30' }, 9303: { buyPrice: '50' }, 9304: { buyPrice: '30' } },
  vrm_compta: { depenses: [], abonnements: [], fixes: [], packs: [] },
  vrm_urssaf_declare: {},
  vrm_micro_options: { liberatoire: 'non', acre: false, at: Date.parse('2026-10-20T09:00:00Z') },
});

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
srv.on('error', (e) => { console.log(e.code === 'EADDRINUSE' ? `KO le port ${PORT} est pris — relance-le seul (BANC_PORT=…)` : `KO serveur : ${e.message}`); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => { if (!sel || sel === '*') return row; const out = {}; for (const part of sel.split(',')) { const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue; const src = m[2], alias = m[1] || src.split(/->>|->/).pop(); if (src === 'id') { out[alias] = row.id; continue; } if (src === 'data') { out[alias] = row.data; continue; } let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg]; if (/->>/.test(src) && v != null && typeof v !== 'object') v = String(v); out[alias] = v == null ? null : v; } return out; };

let ko = 0, ok = 0;
const check = (cond, msg, detail) => { if (cond) { ok++; console.log('✅ ' + msg); } else { ko++; console.log('❌ ' + msg + (detail !== undefined ? ' — ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 400) : '')); } };
const essaie = async (msg, fn) => { try { await fn(); } catch (e) { ko++; console.log(`❌ ${msg} — ${String(e.message || e).split('\n').slice(0, 3).join(' | ').slice(0, 400)}`); } };

async function page(b, vp, sombre, errs) {
  const tel = vp.width < 600;
  const ctx = await b.newContext({ viewport: vp, timezoneId: 'Europe/Paris', ...(tel ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push('page : ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_/i.test(m.text())) errs.push('console : ' + m.text()); });
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', s ? 'true' : 'false'); } catch (_) {} }, sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  const etat = { m: main(sombre), ecritures: [] };
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') {
      // L'écriture de `main` (POST d'une ligne entière ou PATCH conditionnel) : la base du banc la GARDE (un rechargement la relit).
      try {
        const corps = JSON.parse(req.postData() || 'null');
        for (const x of [].concat(corps || [])) {
          if (x && x.data && typeof x.data === 'object' && (x.id === 'main' || /id=eq\.main(&|$)/.test(u))) { etat.m = x.data; etat.ecritures.push(x.data); }
        }
      } catch (_) {}
      return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: corpsEcrit(req) });
    }
    if (/select=owner&limit=1/.test(u)) return j([{ owner: 'x' }]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: '2026-10-27T08:00:00Z', cap: r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([forme({ id: 'main', data: etat.m })]);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const dans = /id=in\.\(([^)]*)\)/.exec(u);
    if (dans) { const ids = dans[1].split(','); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**',(r)=>/* (24 déc., train app 7) les calculs ne s'ouvrent que sur un abonnement LU (useCalculsEtat) : le banc joue le propriétaire sur mode=abonnement */ r.fulfill({status:200,contentType:'application/json',body:/[?&]mode=abonnement(&|$)/.test(r.request().url())?'{"ok":true,"proprietaire":true,"acces":true}':'{"pret":true}'}));
  return { ctx, pg, tel, etat };
}
const ouvrir = (pg, tab) => pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
const visible = (pg, sel) => pg.evaluate((sel) => [...document.querySelectorAll(sel)].some((e) => e.checkVisibility && e.checkVisibility()), sel);
async function captures(pg, vp, nom) {
  if (!process.env.SHOTS) return;
  await pg.evaluate(() => { for (const e of [document.scrollingElement, ...document.querySelectorAll('main, .vrm-main')]) if (e) e.scrollTop = 0; });
  for (let i = 0; i < 7; i++) {
    await pg.screenshot({ path: path.join(process.env.SHOTS, `compta-finitions-${nom}-${i}.png`) }).catch(() => {});
    const fin = await pg.evaluate((h) => { const els = [document.scrollingElement, ...document.querySelectorAll('main, .vrm-main')].filter((e) => e && e.scrollHeight > e.clientHeight + 4); const e = els.find((x) => getComputedStyle(x).overflowY !== 'visible' || x === document.scrollingElement); if (!e) return true; const a = e.scrollTop; e.scrollTop += h * 0.85; return e.scrollTop === a; }, vp.height);
    if (fin) break;
  }
  await pg.evaluate(() => { for (const e of [document.scrollingElement, ...document.querySelectorAll('main, .vrm-main')]) if (e) e.scrollTop = 0; });
}
async function segment(pg, seg) {
  // (8 déc., Argent v3) au téléphone, depuis « Mois », les pages sont la liste sous le panneau (`data-arg-pages-v3`).
  // (9 déc., v4) Les pilules de la v3 (dès 760 px, `data-arg-pilules`) et de la v4 au téléphone (Mois · Année · Déclarer) portent la même page.
  const sel = `[data-v2-argent-nav] [data-section="${seg}"]:visible, [data-arg-pages-v3] [data-section="${seg}"]:visible, [data-arg-pilules] [data-section="${seg}"]:visible`;
  // (9 déc., v4) la feuille de la question (« ⋯ ») reste ouverte après un toucher de question : on la ferme, comme Julien.
  if (await pg.locator('[data-arg-v4-feuille]:visible, [data-arg-v4-detail]:visible').count()) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForSelector('[data-arg-v4-feuille]', { state: 'hidden', timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(400); }
  await pg.waitForSelector(sel, { timeout: 40000 });
  await pg.locator(sel).first().click({ timeout: 20000 });
  await pg.waitForFunction((seg) => { const p = document.querySelector(`[data-argent-vue="${seg}"]`); return !!p && !p.hidden; }, seg, { timeout: 20000 });
  await pg.waitForTimeout(800);
}
// O — aucun orange RENDU : la couleur CALCULÉE (texte, fond, bords) de chaque élément visible de l'écran.
async function orangesRendus(pg) {
  return pg.evaluate(() => {
    const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); if (mx === r) h = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; } return { h, s, l }; };
    const orange = (c) => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c || ''); if (!m) return false; if (m[4] !== undefined && Number(m[4]) < 0.05) return false; const { h, s, l } = hsl(+m[1], +m[2], +m[3]); return h >= 18 && h <= 50 && s >= 0.55 && l >= 0.2 && l <= 0.97; };
    const out = [];
    for (const e of document.querySelectorAll('.vrm-main *, .vrm-app-shell *')) {
      if (!e.checkVisibility || !e.checkVisibility()) continue;
      if (e.closest('[data-marque], svg[data-logo], .n-logo-site, [data-logo-site]')) continue;   // un logo de marque garde ses couleurs
      const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      const cs = getComputedStyle(e);
      const props = [['color', (e.innerText || '').trim() ? cs.color : ''], ['background', cs.backgroundColor], ['fond-image', /gradient/.test(cs.backgroundImage) ? cs.backgroundImage : ''],
        ['bord', cs.borderTopWidth !== '0px' && cs.borderTopStyle !== 'none' ? cs.borderTopColor : ''], ['bord-g', cs.borderLeftWidth !== '0px' && cs.borderLeftStyle !== 'none' ? cs.borderLeftColor : ''],
        ['fill', e instanceof SVGElement ? cs.fill : ''], ['stroke', e instanceof SVGElement && cs.stroke !== 'none' ? cs.stroke : '']];
      for (const [k, v] of props) {
        const couleurs = (v || '').match(/rgba?\([^)]*\)/g) || [];
        if (couleurs.some(orange)) { out.push(`${(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className || e.tagName).toString().slice(0, 40)} ${k}=${couleurs.find(orange)} « ${(e.innerText || '').trim().slice(0, 24)} »`); break; }
      }
      if (out.length > 12) break;
    }
    return out;
  });
}
const MONTANT = /-?\d{1,3}(?:[\u202f\u00a0 ]\d{3})*(?:,\d{2})?[\u202f\u00a0 ]?€/g;
// Le texte VISIBLE d'un segment, les lignes de liste retirées (elles détaillent un total) et le texte « lecteur d'écran » seul.
const texteSegment = (pg, seg, retirer) => pg.evaluate(([seg, retirer]) => {
  // (9 déc., v4 au téléphone, maquette 14) Le parcours d'hier de Déclarer est dans SA feuille (portail, hors du segment) : ouverte,
  // c'est elle l'écran à l'avant — on y juge la même règle (chaque montant de la période ouverte écrit une fois).
  const f = seg === 'declarer' ? document.querySelector('[data-arg-v4-dec-detail]') : null;
  const e = f && f.checkVisibility() ? f : document.querySelector(`[data-argent-vue="${seg}"]`); if (!e) return '';
  const c = e.cloneNode(true); c.querySelectorAll(retirer + ', .n-lu-seul').forEach((x) => x.remove());
  c.style.cssText = 'position:absolute;left:-99999px;top:0;width:' + e.clientWidth + 'px'; document.body.appendChild(c); const t = c.innerText; c.remove(); return t;
}, [seg, retirer]);
// (10 déc., vue v4) « 0 € » de deux rangées différentes (frais nuls, rien en attente) n'est pas un nombre redit : il n'est pas jugé.
const montantsRedits = (t) => { const m = (t.match(MONTANT) || []).map((x) => x.replace(/[\u202f\u00a0 ]/g, ' ').replace(/\s?€/, ' €')).filter((x) => !/^0(,00)? €$/.test(x)); return { n: m.length, redits: [...new Set(m.filter((x, i) => m.indexOf(x) !== i))] }; };

async function mode(b, vp, sombre) {
  const nom = `${vp.width}${sombre ? '-sombre' : '-clair'}`;
  const errs = [];
  const { ctx, pg, tel, etat } = await page(b, vp, sombre, errs);
  try {
    // Ventes publie le bénéfice (`vrm_benefice_jours`) : on attend l'ÉTAT, pas un délai.
    await ouvrir(pg, 'cat_ventes');
    await pg.waitForFunction(() => !!localStorage.getItem('vrm_benefice_jours'), null, { timeout: 90000 });
    await pg.waitForTimeout(1500);
    await essaie(`${nom} O Ventes`, async () => { const o = await orangesRendus(pg); check(o.length === 0, `${nom} — O Ventes : aucun orange rendu`, o); });
    await captures(pg, vp, `ventes-${nom}`);

    // ── Aujourd'hui : Net du mois « avant tes dépenses » (aucune dépense jamais notée).
    await ouvrir(pg, 'journee');
    await essaie(`${nom} D Aujourd'hui`, async () => {
      // (9 déc., v4 au téléphone) Aujourd'hui n'a plus le bloc des Chiffres : AUCUN net n'y est écrit (la règle « un net dit
      // avant tes dépenses » est jugée là où il vit, Argent · Mois, en « D Argent »). Un net visible ici sans la phrase reste rouge.
      await pg.waitForSelector('[data-v4-journee], [data-v2-bloc="chiffres"]', { timeout: 40000 }).catch(() => {});
      // (14 déc., ordi-sobre) À l'ordinateur aussi Aujourd'hui est la v4 (maquette 50) : c'est l'ÉCRAN qui décide, plus la largeur.
      if (await pg.$('[data-v4-journee]') && !(await pg.locator('[data-v2-stat="net"]:visible').count())) {
        const nets = await pg.evaluate(() => [...document.querySelectorAll('[data-v2-stat="net"], [data-benef-notion="benefice"]')].filter((e) => e.checkVisibility() && !e.closest('[aria-hidden="true"]')).map((e) => e.innerText.replace(/\s+/g, ' ')));
        check(nets.every((t) => /avant tes dépenses/.test(t)), `${nom} — D Aujourd'hui (v4) : aucun net écrit sans « avant tes dépenses »`, nets);
        const o = await orangesRendus(pg); check(o.length === 0, `${nom} — O Aujourd'hui : aucun orange rendu`, o);
        // Le net du mois vit sur la rangée Bénéfice d'Argent · Mois (ListeChiffres) : elle DOIT dire « avant tes dépenses ».
        await ouvrir(pg, 'compta');
        await pg.waitForSelector('[data-arg-repartition]', { timeout: 40000 });
        await pg.waitForSelector('[data-arg-repartition] [data-v2-avant-depenses]', { timeout: 40000 }).catch(() => {});
        // (1er janv.) Deux phrases, chacune à sa place : le bénéfice dit « avant tes dépenses » sous LUI, la rangée Dépenses dit qu'aucune n'est notée.
        const r = await pg.evaluate(() => { const lire = (q) => { const e = document.querySelector(q); return e ? { vu: e.checkVisibility(), t: e.innerText.replace(/\s+/g, ' ') } : null; }; return { benef: lire('[data-arg-heros-avant-dep]'), dep: lire('[data-arg-repartition] [data-arg-sortie="depenses"]') }; });
        check(!!r.benef && r.benef.vu && /avant tes dépenses/.test(r.benef.t), `${nom} — D Argent · Mois (v4), sous le bénéfice : « avant tes dépenses » (aucune dépense jamais notée)`, r.benef);
        check(!!r.dep && r.dep.vu && /—/.test(r.dep.t) && /aucune notée/.test(r.dep.t) && !/\b0[\u202f\u00a0 ]?€/.test(r.dep.t), `${nom} — D Argent · Mois (v4), rangée Dépenses : « aucune notée », jamais « 0 € »`, r.dep);
        await pg.locator('[data-arg-heros-avant-dep]').first().scrollIntoViewIfNeeded().catch(() => {}); await captures(pg, vp, `argent-benefice-${nom}`);
        await ouvrir(pg, 'journee');
        return;
      }
      await pg.waitForSelector('[data-v2-bloc="chiffres"][data-v2-chiffres="lu"]', { timeout: 40000 });
      await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-v2-bloc="chiffres"] button, [data-v2-bloc="chiffres"] [role="radio"], [data-v2-bloc="chiffres"] [role="tab"], [data-v2-bloc="pilotage"] [role="radio"]')].find((x) => /^\s*Mois\s*$/.test(x.textContent)); if (b) b.click(); });
      await pg.waitForFunction(() => { const e = document.querySelector('[data-v2-bloc="chiffres"]'); return e && e.getAttribute('data-v2-periode') === 'mois'; }, null, { timeout: 10000 }).catch(() => {});
      const t = await pg.evaluate(() => { const e = document.querySelector('[data-v2-stat="net"]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
      check(/avant tes dépenses/.test(t), `${nom} — D Aujourd'hui, Net du mois : « avant tes dépenses » (aucune dépense jamais notée)`, t);
      const o = await orangesRendus(pg); check(o.length === 0, `${nom} — O Aujourd'hui : aucun orange rendu`, o);
    });
    await captures(pg, vp, `aujourdhui-${nom}`);

    // ── Argent → Mois.
    await ouvrir(pg, 'compta');
    await pg.waitForSelector('[data-v2-argent-mois]', { timeout: 40000 });
    await toucherQuestion(pg, 'gagne');   // (4 déc., F9) le bénéfice et les dépenses du mois vivent sous « Gagné »
    await pg.waitForSelector('[data-dep-mois="lu"]', { timeout: 40000 });
    await pg.waitForSelector('[data-v2-argent-fait="benefice"]:not([data-v2-pas-su])', { timeout: 40000 }).catch(() => {});
    await pg.waitForTimeout(1200);
    await captures(pg, vp, `argent-mois-${nom}`);
    await essaie(`${nom} D Argent`, async () => {
      const r = await pg.evaluate(() => { const e = document.querySelector('[data-v2-argent-fait="benefice"]'); return e ? { av: e.hasAttribute('data-v2-avant-depenses'), t: e.innerText.replace(/\s+/g, ' ') } : null; });
      check(!!r && r.av && /avant tes dépenses/.test(r.t), `${nom} — D Argent → Mois : la rangée Bénéfice dit « avant tes dépenses »`, r);
      const d = await pg.evaluate(() => { const c = document.querySelector('[data-dep-mois="lu"]'); const b = c && c.querySelector('[data-depenses-aucune]'); const r = b && b.getBoundingClientRect(); return c ? { jamais: c.hasAttribute('data-dep-jamais'), charges: c.getAttribute('data-dep-charges'), t: c.innerText.replace(/\s+/g, ' '), bouton: !!(b && b.checkVisibility()), h: r ? Math.round(r.height) : 0, n: c.querySelectorAll('[data-depenses-aucune]').length } : null; });
      check(!!d && d.jamais && /avant tes dépenses/.test(d.t) && !/\b0[\u202f\u00a0 ]?€/.test(d.t) && d.charges === '', `${nom} — D Dépenses du mois : une phrase « avant tes dépenses », jamais « 0 € de charges »`, d);
      check(!!d && d.bouton && d.n === 1 && (!tel || d.h >= 44), `${nom} — D le choix « Je n'ai pas de dépenses » est là, une fois, ${tel ? '≥ 44 px au doigt' : 'visible'}`, d);
    });
    await essaie(`${nom} U Argent → Mois`, async () => {
      // (4 déc., F9 argent-visuel) Un onglet = une question : chaque onglet est jugé (un build d'avant, une fois, tel qu'il était).
      const qs = (await pg.$('[data-v2-argent-mois] [data-arg-q]')) ? ['vendu', 'gagne', 'declare', 'attends'] : [null];
      let nTot = 0, murVu = false;
      for (const q of qs) {
        if (q) await toucherQuestion(pg, q);
        // (25 déc.) La section « Analyses » (`.argan`, src/argent/AnalysesArgent.jsx, lot argent-analyses du 23-24 déc.) a REJOINT le
        // Résumé du mois : ses constats détaillent, par mois, des montants (« 30,00 € sortis », « bénéfice brut », paniers…) qui
        // coïncident parfois avec le résumé du mois (ici « Ce qui sort · Achats −30,00 € » = le prix d'achat du seul article vendu en
        // octobre, le MÊME chiffre revu par le constat « ce qui est sorti du stock »). U jugeait le RÉSUMÉ DU MOIS (« la barre du mois
        // ne redit pas l'affiche ») : on écarte `.argan` pour garder cette portée — un vrai doublon du résumé reste rouge ; la
        // cohérence interne des Analyses est jugée par compta-claire (toute la page).
        // (27 déc.) LE MUR DE GRAPHIQUES (src/graphes/Graphes.jsx, `[data-gx-mur]` ; Julien, 26 déc. : « que des statistiques, que des graphiques, que
        // des données » ; docs/passation/2026-12-27-refonte-5806.md : « un grand graphique et sa liste, puis la grille ») : chaque donnée y est PAR
        // CONSTRUCTION une ligne de la liste ET un graphique — écarté comme les Analyses ; le résumé, lui, ne redit toujours rien. Le mur doit être là.
        // (29 déc.) Depuis les quatre carrés (27 déc., décision de Julien), le mur est derrière « Plus de graphiques » (`[data-arg-plus]`) : on l'ouvre.
        if (!murVu) { const p = await pg.$('[data-argent-vue="resume"] [data-arg-plus][aria-expanded="false"]'); if (p) { await p.evaluate((e) => e.click()).catch(() => {}); await pg.waitForSelector('[data-argent-vue="resume"] [data-gx-mur]', { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(600); } }
        if (!murVu) { murVu = true; check(await pg.evaluate(() => { const m = document.querySelector('[data-argent-vue="resume"] [data-gx-mur]'); return !!m && m.checkVisibility() && /\d\s?€/.test(m.innerText.replace(/[\u202f\u00a0]/g, ' ')); }), `${nom} — U Argent → Mois : le mur de graphiques est là, avec ses montants`); }
        const t = await texteSegment(pg, 'resume', '.argan, [data-gx-mur], [data-v2-argent-versements] .n-rangee, [data-v2-argent-versements] tr, [data-v2-argent-versements] [role="row"], [data-a-venir-ligne], [data-av-vente], .vg-av-groupe-eur');
        const { n, redits } = montantsRedits(t); nTot += n;
        check(redits.length === 0, `${nom} — U Argent → Mois${q ? ' · ' + q : ''} : chaque montant visible écrit une fois (${n} montants${redits.length ? ', redits : ' + redits.join(' · ') : ''})`);
      }
      check(nTot >= 4, `${nom} — U Argent → Mois : des montants sont jugés (${nTot})`);
      // Le grand chiffre écrit son montant en morceaux (« 60 » puis « € ») : la barre du mois en cours est jugée à part — son
      // texte VISIBLE (hors lecteur d'écran) ne porte aucun montant quand le grand chiffre est le sien (Vendu ; hier, le reçu).
      if (qs[0]) await toucherQuestion(pg, 'vendu');
      // (9 déc., v4) la barre du mois en cours de la v4 (`.n-v4-barres > div.on`, sa valeur ne paraît qu'au toucher) ; l'affiche : `data-arg-recu`.
      const b = await pg.evaluate(() => { const li = document.querySelector('.n-arg-m6[data-courant] .n-arg-m6-v') || document.querySelector('[data-v2-argent-mois] .n-v4-barres > div.on') || document.querySelector('[data-v2-argent-mois] [data-arg-graphe] .n-v4a-gr-plot .n-v4a-gr-barres > span.on'); if (!li) {
          // (29 déc.) LES QUATRE CARRÉS (27 déc., Julien : « pas de phrase, hyper clair, dans des carrés, avec des graphiques simples ») :
          // le grand chiffre est le carré « Vendu » (`[data-q4-cle="vendu"] .q4-n`), le graphique simple dessous (`.q4-g`, par jour) ne
          // dit un montant qu'au toucher. La règle reste : au repos, le graphique ne redit PAS le grand chiffre.
          const q = document.querySelector('[data-argent-vue="resume"] .q4-g'), v = document.querySelector('[data-argent-vue="resume"] [data-q4-cle="vendu"] .q4-n');
          if (!q || !v || !q.getClientRects().length) return null;
          return { forme: 'q4', t: q.innerText.trim(), affiche: v.innerText.trim() };
        }
        const c = li.cloneNode(true); c.querySelectorAll('.n-lu-seul').forEach((x) => x.remove());
        const g = [...document.querySelectorAll('[data-v2-argent-mois] [data-arg-grand]')].find((e) => e.getClientRects().length);
        // (14 déc., chiffres-coherents) reçu = vendu : la rangée « Reçu » s'efface, son montant reste sur la marque cachée `data-arg-recu-fondu`.
        const aff = document.querySelector('[data-v2-argent-recu]') || [...document.querySelectorAll('[data-v2-argent-mois] [data-arg-recu]')].find((e) => (e.getClientRects().length || e.hasAttribute('data-arg-recu-fondu')) && e.getAttribute('data-arg-recu'));
        return { t: c.textContent.trim(), affiche: g ? g.getAttribute('data-arg-grand-v') : aff ? aff.getAttribute('data-v2-argent-recu') || aff.getAttribute('data-arg-recu') : '' }; });
      check(!!b && !!b.affiche && (b.forme === 'q4' ? /\d/.test(b.affiche) && !b.t.replace(/[\s\u202f\u00a0]/g, '').includes(b.affiche.replace(/[\s\u202f\u00a0]/g, '')) : !/€/.test(b.t)), `${nom} — U la barre du mois en cours ne redit pas l'affiche (« ${b && b.t} »)`, b);
      const o = await orangesRendus(pg); check(o.length === 0, `${nom} — O Argent → Mois : aucun orange rendu`, o);
      // L'onglet choisi est gardé pour la session : « D réponse » revient sur Argent et y retrouve « Gagné » (ses dépenses).
      if (qs[0]) await toucherQuestion(pg, 'gagne');
    });

    // ── Argent → Déclarer : un seul « J'ai déclaré » ; montant et cotisations de la période ouverte, une fois.
    await essaie(`${nom} J Déclarer`, async () => {
      await segment(pg, 'declarer');
      // (9 déc., maquette v4 14) au téléphone, le parcours d'hier est dans la feuille « Détail » de Déclarer : le « ⋯ » l'ouvre.
      // (17 déc., urssaf-accompagne) le montant et les cotisations sont dans le guide, À L'AVANT du segment : la feuille ne s'ouvre plus.
      if (await pg.$('[data-arg-v4dec]') && !(await pg.$('[data-argent-vue="declarer"] [data-dg]')) && await pg.locator('[data-v4-rond="menu"]:visible').count()) { await pg.locator('[data-v4-rond="menu"]:visible').first().click(); await pg.waitForSelector('[data-arg-v4-dec-detail]', { timeout: 10000 }).catch(() => {}); }
      // (1er janv.) « Cotisations » (écran validé par Julien le 31 déc.) est devant : « Déclarer 300 € » ouvre le pas-à-pas jugé ici, comme lui.
      check(await require('./_cotisations.cjs').ouvrirPas(pg), `${nom} — J « Déclarer » ouvre le pas-à-pas`);
      await pg.waitForSelector('[data-urssaf-parcours]', { timeout: 30000 });
      await pg.waitForTimeout(800);
      await captures(pg, vp, `argent-declarer-${nom}`);
      const boutons = await pg.evaluate(() => [...document.querySelectorAll('[data-argent-vue="declarer"] :is(button, a, [role="button"])')].filter((e) => e.checkVisibility() && /J.ai déclaré|Noter ma déclaration|C.est déclaré/i.test(e.innerText)).map((e) => e.innerText.trim()));
      check(boutons.length === 1, `${nom} — J Déclarer : UN seul « J'ai déclaré » (${boutons.length} : ${JSON.stringify(boutons)})`);
      const t = await texteSegment(pg, 'declarer', '[data-revision-ligne], [data-v2-revision] .n-rangee, [data-revision] li');
      // (25 déc.) « Le montant à déclarer » est le GRAND chiffre : son « € » est un morceau à part (« 300,00 » puis « € » sur deux
      // nœuds), comme le reconnaît déjà U (« le montant en morceaux », ligne 233). On recolle tout « nombre € » (saut de ligne compris)
      // avant de compter, pour juger la RÈGLE (le montant et les cotisations une fois chacun), pas la coupe visuelle du grand chiffre.
      const norm = t.replace(/[\u202f\u00a0]/g, ' ').replace(/(\d)\s*€/g, '$1 €');
      const compte = (x) => (norm.match(new RegExp('(?<![\\d,])(?<!\\d )' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
      check(compte('300,00 €') === 1 && compte('37,20 €') === 1, `${nom} — J la période ouverte : « 300,00 € » et « 37,20 € » écrits une fois chacun (${compte('300,00 €')} · ${compte('37,20 €')})`);
      const o = await orangesRendus(pg); check(o.length === 0, `${nom} — O Argent → Déclarer : aucun orange rendu`, o);
    });
    // ── R : « Rapport comptable », depuis Déclarer → Récap du mois.
    await essaie(`${nom} R rapport`, async () => {
      // (9 déc., maquette v4 14) au téléphone, le récap du mois est dans la feuille « Détail » de Déclarer (ouverte en J) : la même rangée.
      const sel = ':is([data-argent-vue="declarer"], [data-arg-v4-dec-detail]) [data-recap-rapport]';
      // (17 déc., urssaf-accompagne) J ne l'ouvre plus (le montant est dans le guide) : « Documents, suivi, DAC7 » du guide l'ouvre, comme Julien.
      if (tel && await pg.locator('[data-dg-detail]:visible').count() && !(await pg.locator('[data-arg-v4-dec-detail]:visible').count())) { await pg.locator('[data-dg-detail]:visible').first().click(); await pg.waitForSelector('[data-arg-v4-dec-detail]', { state: 'visible', timeout: 10000 }).catch(() => {}); }
      await pg.waitForSelector(sel, { timeout: 20000 });
      const r = await pg.evaluate((sel) => { const e = document.querySelector(sel); const b = e.getBoundingClientRect(); return { vis: e.checkVisibility(), h: Math.round(b.height), ym: e.getAttribute('data-recap-rapport'), t: e.innerText.trim() }; }, sel);
      check(r.vis && /Rapport comptable/.test(r.t) && (!tel || r.h >= 44), `${nom} — R « Rapport comptable » est une rangée atteignable dans Déclarer (${r.h} px)`, r);
      // Le mois de septembre (FINI, PAS noté) : là où « J'ai déclaré » ouvrirait le formulaire — le rapport seul ne doit pas.
      await pg.selectOption(':is([data-argent-vue="declarer"], [data-arg-v4-dec-detail]) [data-recap-mois-choix]', '2026-09');
      await pg.waitForFunction((sel) => { const e = document.querySelector(sel); return e && e.getAttribute('data-recap-rapport') === '2026-09'; }, sel, { timeout: 10000 });
      await pg.locator(sel).scrollIntoViewIfNeeded();
      await pg.click(sel);
      await pg.waitForSelector('[data-rapport-vinted]', { timeout: 40000 });
      await pg.waitForTimeout(2500);
      const s = await pg.evaluate(() => { const e = document.querySelector('[data-rapport-vinted]'); let f = e; while (f && f.parentElement && !/fixed/.test(getComputedStyle(f).position)) f = f.parentElement; const t = f ? f.innerText : ''; return { form: !!document.querySelector('[data-decl-form]'), mois: /septembre 2026/i.test(t), t: t.replace(/\s+/g, ' ').slice(0, 160) }; });
      check(s.mois && !s.form, `${nom} — R son toucher ouvre le rapport comptable sur le mois choisi (septembre 2026, fini, pas noté), SANS le formulaire de déclaration`, s);
      await captures(pg, vp, `rapport-${nom}`);
    });

    // ── D (suite) : « Je n'ai pas de dépenses » ÉCRIT la réponse, et plus rien n'est redemandé, même rechargé.
    await essaie(`${nom} D réponse`, async () => {
      await ouvrir(pg, 'compta');
      await pg.waitForSelector('[data-v2-argent-mois]', { timeout: 40000 }).catch(() => {});
      await toucherQuestion(pg, 'gagne');   // (9 déc., v4) la feuille de la question ne survit pas au changement d'écran : on la rouvre
      // Pendant le passage d'un écran à l'autre, l'app pose l'écran vrai, encore CACHÉ (`.vrm-attente-cache`, aria-hidden), à
      // côté de ce qu'on voit (src/AttenteEcran.jsx) : ce qu'on VOIT est hors de tout aria-hidden.
      const vus = () => pg.evaluate(() => [...document.querySelectorAll('[data-dep-mois="lu"] [data-depenses-aucune]')].filter((e) => e.checkVisibility() && !e.closest('[aria-hidden="true"]')).length);
      await pg.waitForFunction(() => [...document.querySelectorAll('[data-dep-mois="lu"] [data-depenses-aucune]')].some((e) => e.checkVisibility() && !e.closest('[aria-hidden="true"]')), null, { timeout: 40000 });
      const nVus = await vus();
      check(nVus === 1, `${nom} — D revenu sur Argent : le choix est à l'écran UNE fois (${nVus})`);
      // L'écran vrai prend la place de sa copie (l'élément est REMPLACÉ) : on attend que l'écran soit posé, puis on touche à
      // l'endroit où on le voit (souris / doigt, comme Julien).
      await pg.waitForFunction(() => !document.querySelector('.vrm-attente-cache'), null, { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(1500);
      const pt = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-dep-mois="lu"] [data-depenses-aucune]')].find((x) => x.checkVisibility() && !x.closest('[aria-hidden="true"]')); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      if (!pt) throw new Error('le choix a disparu avant le toucher');
      await pg.waitForTimeout(300);
      if (tel) await pg.touchscreen.tap(pt.x, pt.y); else await pg.mouse.click(pt.x, pt.y);
      await pg.waitForFunction(() => ![...document.querySelectorAll('[data-depenses-aucune]')].some((e) => e.checkVisibility() && !e.closest('[aria-hidden="true"]')), null, { timeout: 10000 }).catch(() => {});
      await pg.waitForTimeout(1500);
      const ecrit = etat.ecritures.some((d) => d && d.vrm_compta && d.vrm_compta.sansDepenses && d.vrm_compta.sansDepenses.at);
      const apres = await pg.evaluate(() => { const vu = (sel) => [...document.querySelectorAll(sel)].some((e) => e.checkVisibility() && !e.closest('[aria-hidden="true"]')); return { choix: vu('[data-depenses-aucune]'), av: vu('[data-v2-avant-depenses]') }; });
      check(ecrit && !apres.choix && !apres.av, `${nom} — D son toucher ÉCRIT « pas de dépenses » (vrm_compta.sansDepenses) ; le choix et « avant tes dépenses » partent`, { ecrit, ...apres });
      await ouvrir(pg, 'compta');
      await pg.waitForSelector('[data-v2-argent-mois]', { timeout: 40000 }).catch(() => {});
      await toucherQuestion(pg, 'gagne');   // rouverte : le panneau des dépenses est À L'ÉCRAN quand on juge « rien n'est redemandé »
      await pg.waitForSelector('[data-dep-mois="lu"]', { timeout: 40000 });
      await pg.waitForTimeout(2000);
      const re = await pg.evaluate(() => { const vu = (sel) => [...document.querySelectorAll(sel)].some((e) => e.checkVisibility() && !e.closest('[aria-hidden="true"]')); return { choix: vu('[data-depenses-aucune]'), av: vu('[data-v2-avant-depenses]') }; });
      check(!re.choix && !re.av, `${nom} — D rechargé : rien n'est redemandé (§2.10)`, re);
    });
    check(!errs.length, `${nom} — aucune erreur de page`, errs[0]);
  } finally { await ctx.close(); }
}

// E — l'aide d'« Exporter mes données » (Paramètres) : 8 mots au plus, dans chaque langue (la règle du 23 nov.).
function aideExport() {
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const s = fs.readFileSync(path.join(RACINE, 'src', 'i18n', 'langues', l + '.js'), 'utf8');
    const m = /"reglages\.donnees\.desc":\s*"([^"]*)"/.exec(s);
    const mots = m ? m[1].split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length : 99;
    check(!!m && mots <= 8, `E « Exporter mes données » (${l}) : l'aide fait ${mots} mots (8 au plus)`, m && m[1]);
  }
}

(async () => {
  aideExport();
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const MODES = { '390c': [{ width: 390, height: 844 }, false], '390s': [{ width: 390, height: 844 }, true], '1512c': [{ width: 1512, height: 950 }, false], '1512s': [{ width: 1512, height: 950 }, true] };
  const voulus = (process.env.BANC_MODES || '390c,390s,1512c,1512s').split(',').filter((k) => MODES[k]);
  try { for (const k of voulus) await mode(b, ...MODES[k]); } finally { await b.close(); srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
