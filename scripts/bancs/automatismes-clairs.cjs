'use strict';
// ═══════════════════════════════════════════════════════════════════════════
// BANC « AUTOMATISMES, CLAIRS ET ACCOMPAGNÉS » (17 déc., automatismes-clairs-17dec)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (17 déc.) : « Les automatisations doivent être beaucoup plus claires, mieux, beaucoup plus accompagnées » ; « de beaux
// interrupteurs, un bel accompagnement, pas trop de texte, pouvoir tout contrôler soi-même ». La vraie app (dist/), la démo v4,
// 390 tactile et 1512, clair ET sombre, `?tab=automatisations` :
//   A1 les groupes du panneau de l'extension, dans SON ordre (favoris, offres, baisse, après-vente) + « Vendu ailleurs » ;
//      chaque automatisme réglable a SON interrupteur (role switch, nommé, cible ≥ 44 px), tout ÉTEINT par défaut (sauf
//      le retrait eBay, allumé par défaut depuis le 9 déc. ; 28 déc. : Leboncoin et Vestiaire, fermés, ne sont plus montrés) ; « masquer ailleurs » sans interrupteur ;
//   A2 allumer « Offres auto » ⇒ la feuille guidée (ce qu'il fait, « Si tu l'allumes maintenant », ses gardes), RIEN d'écrit ;
//      fermer ⇒ toujours éteint ; « Allumer » ⇒ allumé, écrit ;
//   A3 éteindre ⇒ tout de suite, sans feuille ni question ;
//   A4 la baisse par règle : la feuille montre l'aperçu (lu dans le dressing, la règle du moteur) et « 0 sous le plancher » ;
//   A5 le journal : les faits du robot (présence `presence_*`, `robot.j`) — l'heure, l'automatisme ; aucun journal ⇒ « pas encore lu » ;
//   A6 aucun débordement, aucune erreur de page.
// Chaque contrôle lit des data-* et des nombres (§6.4).
//   node scripts/bancs/automatismes-clairs.cjs        (dist/ ; LARGEURS=390,1512 ; SHOTS=<dossier des captures>)
//   BANC_DIST=<dist d'origin/main> ⇒ ROUGE (l'écran d'avant n'a ni interrupteur ni feuille).
// Aucune donnée réelle : la démo v4 inventée (dépôt public).
const path = require('path');
const fs = require('fs');
process.env.VIGNETTES_V4 = '1';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));

const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-automatismes-clairs');
fs.mkdirSync(SHOTS, { recursive: true });
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);
let verts = 0, rouges = 0;
const dit = (ok, quoi, detail) => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${detail !== undefined && !ok ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 700) : ''}`); };

function base({ journal = false } = {}) {
  const b = fabriquerDemo();
  b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: '2026-11-01T10:00:00.000Z' };
  if (journal) {
    const t = Date.now();
    b.rows.push({ id: 'presence_banc1', data: { robot: { v: 1, at: t - 60000, j: [
      { id: 'f1', k: 'action', at: t - 5 * 60000, p: 'vinted', c: '3150000000', v: { s: 'baisse', i: 'faite', n: '12' } },
      { id: 'f2', k: 'action', at: t - 40 * 60000, p: 'vinted', c: '3150000000', v: { s: 'offre', i: 'faite', n: '7' } },
      { id: 'f3', k: 'action', at: t - 90 * 60000, p: 'vinted', c: '3150000000', v: { s: 'bordereau', i: 'refusee', r: 'plafond' } },
    ] } } });
  }
  return b;
}
async function ouvrir(nav, W, sombre, opts = {}) {
  const o = await P.ouvrir(nav, { W, sombre, b: base(opts), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 1,
    ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
  // (29 déc.) Le risque des plateformes (api/_lib/risques.js) : les mêmes réponses que le vrai serveur, l'accord gardé pour la page.
  o.accords = [];
  await o.pg.route('**/api/compte?mode=risques*', (rt) => { const q = rt.request(); if (q.method() === 'POST') { const c = q.postDataJSON() || {}; if (c.accepte !== true) return rt.fulfill({ status: 400, json: { ok: false, message: 'Coche la case pour continuer.' } }); o.accords.push(c); }
    return rt.fulfill({ status: 200, json: { ok: true, accepte: o.accords.length > 0, version: (o.accords[0] || {}).version || null, le: null } }); });
  await o.pg.goto(`http://localhost:${P.PORT}/?tab=automatisations`, { waitUntil: 'domcontentloaded' });
  await P.pret(o.pg);
  await o.pg.waitForSelector('[data-ecran-automatismes] [data-auto-groupe]', { timeout: 30000 }).catch(() => {});
  await o.pg.waitForTimeout(2500);
  return o;
}
const capt = async (o, nom) => { await o.pg.screenshot({ path: path.join(SHOTS, `${nom}.png`) }).catch(() => {}); };
const LIRE = () => {
  const vis = (e) => !!e && e.getClientRects().length > 0;
  const groupes = [...document.querySelectorAll('[data-auto-groupe]')].filter(vis).map((g) => g.getAttribute('data-auto-groupe'));
  const types = [...document.querySelectorAll('[data-auto-type]')].filter(vis).map((g) => g.getAttribute('data-auto-type'));
  const rangs = {};
  for (const r of document.querySelectorAll('[data-auto-cle]')) {
    const sw = r.querySelector('[role="switch"]');
    const cible = sw ? (sw.closest('label') || sw).getBoundingClientRect() : null;
    rangs[r.getAttribute('data-auto-cle')] = { etat: r.getAttribute('data-auto-etat-a'), sorte: r.getAttribute('data-auto-sorte'), sw: !!sw,
      coche: sw ? sw.getAttribute('aria-checked') || String(!!sw.checked) : null, nom: sw ? (sw.getAttribute('aria-label') || '') : '', h: cible ? Math.round(cible.height) : 0, w: cible ? Math.round(cible.width) : 0 };
  }
  return { groupes, types, rangs, journal: (document.querySelector('[data-auto-journal]') || { getAttribute: () => null }).getAttribute('data-auto-journal'),
    faits: [...document.querySelectorAll('[data-auto-fait]')].map((e) => e.getAttribute('data-auto-fait')),
    // (26 déc., refonte de l'ordinateur) À 1512 la fiche tient dans le volet de droite, toujours là : seule une FEUILLE par-dessus doit se fermer.
    feuille: (document.querySelector('[data-auto-feuille]:not(.n-auto-volet)') || { getAttribute: () => null }).getAttribute('data-auto-feuille'),
    deb: document.documentElement.scrollWidth - document.documentElement.clientWidth };
};
const toucherSwitch = (pg, cle) => pg.evaluate((c) => { const s = document.querySelector(`[data-auto-cle="${c}"] [role="switch"]`); if (s) s.click(); }, cle).catch(() => {});

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const lancer = () => pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--use-angle=swiftshader'] });
  let nav = await lancer();
  for (const W of LARGEURS) for (const sombre of [false, true]) {
    const nom = `${W}-${sombre ? 'sombre' : 'clair'}`;
    if (!nav.isConnected()) nav = await lancer();
    try {
      const o = await ouvrir(nav, W, sombre, { journal: true });
      const erreurs = []; o.pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 160)));
      await capt(o, `auto-liste-${nom}`);
      let v = await o.pg.evaluate(LIRE);
      // A1
      const ordreOk = JSON.stringify(v.groupes) === JSON.stringify(['favoris', 'offres', 'prix', 'ailleurs', 'apresvente']) && JSON.stringify(v.types) === JSON.stringify(['favoris', 'offres', 'baisse', 'apresvente']);
      dit(ordreOk, `[${nom}] A1 les groupes du panneau, dans son ordre, + « Vendu ailleurs »`, { groupes: v.groupes, types: v.types });
      // (28 déc., Julien : « Enlève Le Bon Coin et Vestiaire Collective », « pourquoi j'ai pas eBay ? ») « Vendu ailleurs » montre les sites
      // OUVERTS : le retrait eBay (allumé par défaut depuis le 9 déc.) ; Leboncoin et Vestiaire, fermés, n'y sont plus.
      const reglables = ['offres', 'paliers', 'relanceOffres', 'baisse', 'retirerEbay', 'lotFavoris', 'bordereau', 'msgVente', 'msgEvaluation', 'eval5'];
      const sansSw = reglables.filter((k) => !v.rangs[k] || !v.rangs[k].sw);
      const petits = reglables.filter((k) => v.rangs[k] && v.rangs[k].sw && (v.rangs[k].h < 44 || v.rangs[k].w < 44 || !v.rangs[k].nom));
      dit(!sansSw.length && !petits.length, `[${nom}] A1 chaque automatisme réglable a SON interrupteur, nommé, cible ≥ 44 px`, { sansSw, petits: petits.map((k) => [k, v.rangs[k]]) });
      const allumes = Object.entries(v.rangs).filter(([k, r]) => r.etat === 'on' && !['masquer', 'retirerEbay'].includes(k)).map(([k]) => k);
      dit(!allumes.length && v.rangs.retirerEbay && v.rangs.retirerEbay.etat === 'on' && !v.rangs.retirerLbc && !v.rangs.retirerVc && v.rangs.masquer && !v.rangs.masquer.sw && v.rangs.masquer.sorte === 'fixe',
        `[${nom}] A1 tout éteint par défaut (sauf le retrait eBay, allumé depuis le 9 déc.) ; Leboncoin et Vestiaire absents ; « masquer ailleurs » fixe, sans interrupteur`, { allumes, ebay: v.rangs.retirerEbay, lbc: v.rangs.retirerLbc, vc: v.rangs.retirerVc, masquer: v.rangs.masquer });
      // A5 le journal
      dit(v.journal === '3' && v.faits.join(',') === 'baisse,offres,bordereau', `[${nom}] A5 le journal : 3 faits du robot, le plus récent d’abord, chacun à son automatisme`, { journal: v.journal, faits: v.faits });
      // A2 allumer ⇒ la feuille, rien d'écrit
      await toucherSwitch(o.pg, 'offres'); await o.pg.waitForTimeout(900);
      const f = await o.pg.evaluate(() => { const s = document.querySelector('[data-auto-feuille]'); if (!s) return null;
        return { cle: s.getAttribute('data-auto-feuille'), mode: s.getAttribute('data-auto-feuille-mode'), fait: !!s.querySelector('[data-auto-fait-texte]'), apercu: (s.querySelector('[data-auto-apercu]') || { getAttribute: () => null }).getAttribute('data-auto-apercu'),
          gardes: s.querySelectorAll('[data-auto-garde]').length, allumer: !!document.querySelector('[data-auto-allumer="offres"]'), ecrit: localStorage.getItem('vinted_offres_auto') }; }).catch(() => null);
      await capt(o, `auto-feuille-offres-${nom}`);
      dit(f && f.cle === 'offres' && f.mode === 'allumer' && f.fait && f.apercu === 'ok' && f.gardes === 3 && f.allumer && f.ecrit !== 'true',
        `[${nom}] A2 allumer « Offres » ⇒ la feuille (ce qu’il fait, maintenant, 3 gardes, « Allumer »), RIEN d’écrit`, f);
      await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(700);
      v = await o.pg.evaluate(LIRE);
      dit(!v.feuille && v.rangs.offres && v.rangs.offres.etat === 'off', `[${nom}] A2 fermer la feuille ⇒ toujours éteint`, { feuille: v.feuille, offres: v.rangs.offres });
      await toucherSwitch(o.pg, 'offres'); await o.pg.waitForTimeout(700);
      await o.pg.evaluate(() => { const b = document.querySelector('[data-auto-allumer="offres"]'); if (b) b.click(); }).catch(() => {});
      await o.pg.waitForSelector('[data-risques-feuille]', { timeout: 8000 }).catch(() => {}); await o.pg.waitForTimeout(500);
      // A2 (29 déc., CGV article 9) Le premier « Allumer » passe par « J'ai compris » : case vide ⇒ rien ne part ; cochée ⇒ l'accord, puis allumé.
      const oui = o.pg.locator('[data-risques-oui]').first();
      const risque = await o.pg.evaluate(() => { const f = document.querySelector('[data-risques-feuille]'); const b = f && document.querySelector('[data-risques-oui]'); if (b) b.click(); return { feuille: !!f, coche: !!(f && f.querySelector('[data-case-risques] input').checked), ecrit: localStorage.getItem('vinted_offres_auto') }; }).catch(() => null);
      await o.pg.waitForTimeout(400);
      dit(risque && risque.feuille && !risque.coche && risque.ecrit !== 'true' && !o.accords.length, `[${nom}] A2 « Allumer » demande d’abord l’accord sur le risque : case vide ⇒ rien d’écrit, rien d’envoyé`, { risque, accords: o.accords.length });
      await o.pg.locator('[data-case-risques] input').first().check({ timeout: 5000 }).catch(() => {}); await oui.click({ timeout: 5000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      v = await o.pg.evaluate(LIRE);
      const ecrit = await o.pg.evaluate(() => localStorage.getItem('vinted_offres_auto')).catch(() => null);
      dit(!v.feuille && v.rangs.offres && v.rangs.offres.etat === 'on' && ecrit === 'true', `[${nom}] A2 « Allumer » ⇒ allumé, écrit, la feuille fermée`, { feuille: v.feuille, offres: v.rangs.offres, ecrit });
      await capt(o, `auto-allume-${nom}`);
      // A3 éteindre ⇒ tout de suite
      await toucherSwitch(o.pg, 'offres'); await o.pg.waitForTimeout(900);
      v = await o.pg.evaluate(LIRE);
      const ecrit2 = await o.pg.evaluate(() => localStorage.getItem('vinted_offres_auto')).catch(() => null);
      dit(!v.feuille && v.rangs.offres.etat === 'off' && ecrit2 === 'false', `[${nom}] A3 éteindre ⇒ éteint tout de suite, sans feuille`, { feuille: v.feuille, offres: v.rangs.offres, ecrit2 });
      // A4 la baisse : l'aperçu, 0 sous le plancher
      await toucherSwitch(o.pg, 'baisse');
      const ap = await (async () => { const t0 = Date.now(); while (Date.now() - t0 < 15000) { const r = await o.pg.evaluate(() => { const s = document.querySelector('[data-auto-feuille="baisse"]'); if (!s) return null; const a = s.querySelector('[data-auto-apercu]');
        return a && a.getAttribute('data-auto-apercu') !== 'lecture' ? { apercu: a.getAttribute('data-auto-apercu'), n: a.getAttribute('data-auto-apercu-n'), sous: a.getAttribute('data-auto-sous-plancher'), pct: s.querySelectorAll('[data-auto-pct]').length, jours: s.querySelectorAll('[data-auto-jours]').length, comptes: s.querySelectorAll('[data-auto-compte]').length } : null; }).catch(() => null); if (r) return r; await o.pg.waitForTimeout(400); } return null; })();
      await o.pg.waitForTimeout(400);
      await capt(o, `auto-feuille-baisse-${nom}`);
      // A7 (revue du 17 déc.) une phrase entière par rangée (aucun titre coupé), deux réglages nommés « Baisse » et « Après »,
      //    « Garde-fous » ; l'état pas lu des messages auto se dit « — » (jamais « Pas encore lu » sous le nom).
      const a7 = await o.pg.evaluate(() => { const s = document.querySelector('[data-auto-feuille="baisse"]'); if (!s) return null;
        const coupes = [...s.querySelectorAll('.n-rangee-titre')].filter((t) => t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1).map((t) => t.innerText);
        const titres = [...s.querySelectorAll('.n-groupe-titre, [class*="groupe-titre"]')].map((t) => t.innerText.trim());
        const fav = document.querySelector('[data-auto-cle="favorisAuto"]');
        return { coupes, titres, favVal: fav ? ((fav.querySelector('.n-rangee-valeur') || {}).innerText || '').trim() : null, favEtat: fav && fav.getAttribute('data-auto-etat-a'), favTxt: fav ? fav.innerText : '' }; }).catch(() => null);
      dit(a7 && !a7.coupes.length && a7.titres.includes('Baisse') && a7.titres.includes('Après') && a7.titres.includes('Garde-fous')
        && (a7.favEtat !== 'passu' || (a7.favVal === '—' && !/Pas encore lu/.test(a7.favTxt))),
        `[${nom}] A7 feuille : phrases entières, « Baisse » et « Après » nommés, « Garde-fous » ; messages auto pas lus ⇒ « — »`, a7);
      // A8 (revue du 17 déc.) UN interrupteur : celui de src/natif/Interrupteur.jsx (`n-switch`, #2150), sur l'écran et dans la feuille.
      const a8 = await o.pg.evaluate(() => { const tous = [...document.querySelectorAll(':is([data-ecran-automatismes], [data-auto-feuille]) [role="switch"]')];
        return { n: tous.length, autres: tous.filter((x) => !x.classList.contains('n-switch')).map((x) => x.className), comptes: [...document.querySelectorAll('[data-auto-feuille] [data-auto-compte]')].map((x) => x.classList.contains('n-switch')) }; }).catch(() => null);
      dit(a8 && a8.n >= 10 && !a8.autres.length && a8.comptes.length >= 1 && a8.comptes.every(Boolean), `[${nom}] A8 un seul interrupteur, celui de l’app (n-switch), comptes compris`, a8);
      dit(ap && (ap.apercu === 'passu' || (ap.apercu === 'ok' && ap.sous === '0')) && ap.pct === 3 && ap.jours === 3 && ap.comptes >= 1,
        `[${nom}] A4 la baisse : l’aperçu lu (0 sous le plancher), −5/−10/−15 %, 7/14/30 j, les comptes`, ap);
      await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(500);
      v = await o.pg.evaluate(LIRE);
      dit(v.deb <= 0 && !erreurs.length, `[${nom}] A6 aucun débordement, aucune erreur de page`, { deb: v.deb, erreurs });
      await o.ctx.close();
      // A5 bis : aucun journal publié ⇒ « pas encore lu », jamais « rien fait »
      if (sombre) {
        const o2 = await ouvrir(nav, W, sombre, { journal: false });
        const j = await o2.pg.evaluate(() => (document.querySelector('[data-auto-journal]') || { getAttribute: () => null }).getAttribute('data-auto-journal')).catch(() => null);
        dit(j === 'passu', `[${nom}] A5 aucun journal publié ⇒ « pas encore lu » (jamais « rien »)`, j);
        await o2.ctx.close();
      }
    } catch (e) { dit(false, `[${nom}] le banc a planté`, String(e && e.message || e).slice(0, 200)); }
  }
  await nav.close().catch(() => {}); P.srv.close();
  console.log(`\n${verts} verts, ${rouges} rouges. Captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
