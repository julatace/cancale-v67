// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC — « ERREURS DU JOUR » EN TÊTE DE L'ADMINISTRATION (24 déc., propositions 49 et 50)
//  La carte du propriétaire (src/admin/BlocErreursDuJour.jsx), RENDUE au téléphone (390 tactile) et à l'ordinateur (1512),
//  données inventées (design-passe), la route `quoi=erreurs-jour` servie dans la FORME de api/_lib/erreurs-du-jour.js :
//   A  des causes  ⇒ une carte par cause (vendeurs, fois, 1re et dernière fois, geste), les e-mails « 42 / 300 »,
//      l'identifiant court sous « Pourquoi ? », aucun UUID ni e-mail affiché, une source « pas su » nommée ;
//   B  rien sur 24 h, e-mails pas encore comptés ⇒ « Aucune erreur client en 24 h » et « — » avec la raison ;
//   C  la route répond 503 ⇒ « — Pas lu », jamais « aucune erreur ».
//  `SHOTS=dossier` : les captures à REGARDER. Rouge sur la branche d'avant (la carte n'existe pas).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || '';
const VUES = String(process.env.VUES || '390,1512').split(',').map(Number);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };
const attendre = async (f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: false }); };

const maintenant = Date.now();
const h = (n) => new Date(maintenant - n * 3600e3).toISOString();
const AVEC = {
  at: h(0), depuis: h(24),
  sources: { app: { etat: 'lu', n: 2 }, ext: { etat: 'pas-su', raison: 'migration-070' }, lecture: { etat: 'lu', n: 1 }, demandes: { etat: 'lu', n: 1 } },
  causes: [
    { source: 'app', cle: 'app:1x', titre: 'b is not a function', vendeurs: 1, fois: 1, premier: h(1), dernier: h(1), nouveau: true, ids: ['a1b2c3'], details: { ecrans: ['Colis'], appareils: ['iPhone'], versions: ['2026.12.24'] }, bloque: 1, geste: 'ouverture' },
    { source: 'app', cle: 'app:2y', titre: "Cannot read properties of undefined (reading '?')", vendeurs: 4, fois: 11, premier: h(100), dernier: h(2), nouveau: false, ids: ['0f9e8d', '1a2b3c', '4d5e6f', '7a8b9c'], details: { ecrans: ['Ventes'], appareils: ['iPhone', 'Windows'], versions: ['2026.12.24'] }, bloque: 0, geste: 'ecran' },
    { source: 'lecture', cle: 'lecture:annonces:410:/api/v2/wardrobe', titre: 'annonces · 410', vendeurs: 2, fois: 7, premier: h(20), dernier: h(3), nouveau: true, ids: ['aa11bb', 'cc22dd'], details: { chemin: '/api/v2/wardrobe', versions: ['5.799.0'] }, code: '410', geste: 'lecture' },
    { source: 'demandes', cle: 'demandes', titre: '', vendeurs: 1, fois: 2, premier: h(5), dernier: h(1), nouveau: true, ids: ['a1b2c3'], details: { attente: 1 }, geste: 'repondre' },
  ],
  resume: { causes: 3, nouvelles: 2, vendeurs: 7, idsTronques: false, demandes: 2, complet: false },
  emails: { etat: 'lu', n: 42, autres: 12, bilan: 30, plafond: 300, jour: '2026-12-24' },
};
const RIEN = {
  at: h(0), depuis: h(24),
  sources: { app: { etat: 'lu', n: 0 }, ext: { etat: 'lu', n: 0 }, lecture: { etat: 'lu', n: 0 }, demandes: { etat: 'lu', n: 0 } },
  causes: [], resume: { causes: 0, nouvelles: 0, vendeurs: 0, idsTronques: false, demandes: 0, complet: true },
  emails: { etat: 'pas-su', raison: 'pasEncore', plafond: 300 },
};
const SCENARIOS = { A: { corps: AVEC }, B: { corps: RIEN }, C: { status: 503 } };

async function scenario(nav, W, sc) {
  const o = await P.ouvrir(nav, { W, sombre: true, b: base(), url: '/?tab=administration' });
  const { pg } = o;
  const s = SCENARIOS[sc];
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/mode=(proprietaire|abonnement)\b/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: true, acces: true }) });
    if (/quoi=erreurs-jour/.test(u)) {
      if (s.status) return r.fulfill({ status: s.status, contentType: 'application/json', body: JSON.stringify({ ok: false, raison: 'base' }) });
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, erreurs: s.corps }) });
    }
    return r.fallback();
  });
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_admin_onglet', 'pilotage'); } catch (_) {} });
  await pg.reload({ waitUntil: 'domcontentloaded' });
  const nom = `${sc}-${W}`;
  // Au téléphone : la liste des sections d'abord ; « Pilotage » s'ouvre d'un toucher.
  if (W < 600) {
    await attendre(() => pg.evaluate(() => !!document.querySelector('[data-admin-onglet="pilotage"]')), 15000);
    await pg.evaluate(() => { const e = document.querySelector('[data-admin-onglet="pilotage"]'); if (e) (e.querySelector('button') || e).click(); });
  }
  const etatVoulu = sc === 'A' ? 'causes' : sc === 'B' ? 'rien' : 'pas-su';
  const vu = await attendre(() => pg.evaluate((v) => { const e = document.querySelector('[data-edj]'); return !!e && e.getAttribute('data-edj') === v; }, etatVoulu), 20000);
  dit(vu, `${nom} : la carte « Erreurs du jour » est montée, état « ${etatVoulu} »`);
  await pg.evaluate(() => { const e = document.querySelector('[data-edj]'); if (e) e.scrollIntoView({ block: 'start' }); });
  await pg.waitForTimeout(600);
  await capture(pg, `${nom}-carte`);
  const lu = await pg.evaluate(() => {
    const s = document.querySelector('[data-edj]');
    if (!s) return null;
    const cartes = [...s.querySelectorAll('[data-edj-cause]')].map((c) => ({ src: c.getAttribute('data-edj-source'), v: Number(c.getAttribute('data-edj-vendeurs')), geste: c.querySelector('[data-edj-geste-texte]') ? c.querySelector('[data-edj-geste-texte]').textContent.trim() : '' }));
    const em = s.querySelector('[data-edj-emails]');
    return { texte: s.innerText, cartes, emails: em ? { etat: em.getAttribute('data-edj-emails'), valeur: em.querySelector('[data-edj-emails-valeur]').textContent.trim() } : null,
      petits: [...s.querySelectorAll('summary, button')].filter((e) => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height < 44).length,
      deborde: document.documentElement.scrollWidth > window.innerWidth + 1 };
  });
  if (sc === 'A' && lu) {
    dit(lu.cartes.length === 4 && lu.cartes[0].src === 'app' && lu.cartes[1].v === 4, `${nom} : une carte par cause, vendeurs touchés en nombre`, JSON.stringify(lu.cartes));
    dit(lu.cartes.every((c) => c.geste && c.geste.split(/\s+/).length <= 9), `${nom} : chaque cause dit son geste en une phrase courte`, JSON.stringify(lu.cartes.map((c) => c.geste)));
    dit(lu.emails && lu.emails.etat === 'lu' && /42\s*\/\s*300/.test(lu.emails.valeur), `${nom} : e-mails du jour « 42 / 300 »`, JSON.stringify(lu.emails));
    dit(/3 causes/.test(lu.texte) && /au moins 7 vendeurs touchés/.test(lu.texte), `${nom} : résumé « 3 causes · au moins 7 vendeurs touchés » (une source pas lue)`, lu.texte.slice(0, 300));
    dit(/migration 070 pas appliquée/.test(lu.texte), `${nom} : la source pas lue est NOMMÉE avec sa raison`);
    dit(/1re fois/.test(lu.texte) && /dernière/.test(lu.texte), `${nom} : première et dernière fois affichées`);
    // L'identifiant court, sous « Pourquoi ? » : ouvert, il dit « #0f9e8d ».
    await pg.evaluate(() => { const d = document.querySelectorAll('[data-edj-cause] details')[1]; if (d) d.open = true; });
    const ids = await pg.evaluate(() => { const e = document.querySelectorAll('[data-edj-ids]')[1]; return e ? e.textContent : ''; });
    dit(/#0f9e8d/.test(ids), `${nom} : l'identifiant court du vendeur sous « Pourquoi ? »`, ids);
    const tout = await pg.evaluate(() => document.querySelector('[data-edj]').innerText);
    dit(!/[0-9a-f]{8}-[0-9a-f]{4}-/i.test(tout) && !/@/.test(tout), `${nom} : aucun UUID ni e-mail affiché`);
    dit(!/\bpaires?\b/i.test(tout), `${nom} : « article », jamais « paire »`);
    await pg.evaluate(() => { const e = document.querySelectorAll('[data-edj-cause]')[1]; if (e) e.scrollIntoView({ block: 'center' }); });
    await pg.waitForTimeout(300);
    await capture(pg, `${nom}-pourquoi`);
  }
  if (sc === 'B' && lu) {
    dit(/Aucune erreur client en 24 h/.test(lu.texte) && lu.cartes.length === 0, `${nom} : « Aucune erreur client en 24 h »`, lu.texte.slice(0, 200));
    dit(lu.emails && lu.emails.etat === 'pas-su' && lu.emails.valeur === '—' && /Pas encore compté aujourd’hui/.test(lu.texte), `${nom} : e-mails « — » avec la raison, jamais 0`, JSON.stringify(lu.emails));
  }
  if (sc === 'C' && lu) dit(/— Pas lu/.test(lu.texte) && !/Aucune erreur/.test(lu.texte), `${nom} : route en panne ⇒ « — Pas lu », jamais « aucune erreur »`, lu.texte.slice(0, 200));
  if (lu) {
    dit(!lu.petits, `${nom} : chaque bouton et « Pourquoi ? » fait au moins 44 px`, lu.petits);
    dit(!lu.deborde, `${nom} : rien ne déborde en largeur`);
  }
  const erreurs = o.erreurs.filter((e) => !/ResizeObserver/.test(e));
  dit(!erreurs.length, `${nom} : aucune erreur de page`, erreurs.join(' | '));
  await o.ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    for (const W of VUES) for (const sc of String(process.env.SCENARIOS || 'A,B,C').split(',')) {
      try { await scenario(nav, W, sc); } catch (e) { dit(false, `${sc}-${W} : le banc a planté`, e && e.stack); }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\nerreurs-du-jour : ${ok} OK, ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
