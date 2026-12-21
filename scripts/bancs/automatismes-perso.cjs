'use strict';
// ════════════════════════════════════════════════════════════════════════
// BANC « AUTOMATISMES PERSONNALISABLES DANS L'APP » (21 déc., automatismes-perso-21dec)
// ════════════════════════════════════════════════════════════════════════
// Julien (21 déc.) : « une vente où on a accepté l'offre… au moins 12 heures » ; « c'est une règle que la personne peut mettre
// dans VRM… beaucoup plus personnalisable ». La vraie app (dist/), la démo v4 + trois conversations inventées, 390 tactile et 1512,
// clair ET sombre, `?tab=automatisations` :
//   P1 « Offre acceptée, pas payée » : une rangée du groupe Offres, SON interrupteur, éteinte par défaut ;
//   P2 toucher la rangée ⇒ SA feuille : le délai (12 h par défaut, 5 choix), SES messages (versions, variables, aperçu),
//      SES conditions (note, compte précieux, contre-offre), « Ce qui partira » (la conversation prête, celle qui attend) ;
//   P3 un toucher sur « 24 h » ⇒ écrit (vinted_bleam … relances.delais.offre = 24), RIEN d'allumé ;
//   P4 insérer {prix} dans une version ⇒ écrit dans SES versions, l'aperçu le remplit ;
//   P5 « Relancer les offres ratées » : délai en jours, remise, messages ; un seul bouton plein par feuille ;
//   P6 aucun débordement, aucune erreur de page. Captures : SHOTS.
//   node scripts/bancs/automatismes-perso.cjs        (dist/ ; LARGEURS=390,1512 ; SHOTS=<dossier>)
// Aucune donnée réelle : la démo v4 inventée et trois conversations inventées (dépôt public).
const path = require('path');
const fs = require('fs');
process.env.VIGNETTES_V4 = '1';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));

const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-automatismes-perso');
fs.mkdirSync(SHOTS, { recursive: true });
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);
let verts = 0, rouges = 0;
const dit = (ok, quoi, detail) => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${detail !== undefined && !ok ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 700) : ''}`); };
const UID = '3150000000', OPP = 555;

function base() {
  const b = fabriquerDemo();
  b.garderEcritures = true;
  b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: '2026-11-01T10:00:00.000Z' };
  const lst = b.rows.find((r) => r.id === `harvest_${UID}_listings`);
  const items = lst && lst.data && lst.data.payload && Array.isArray(lst.data.payload.items) ? lst.data.payload.items.filter((i) => i && !i.is_closed && !i.is_hidden && !i.is_draft) : [];
  const t = Date.now(), H = 3600000, iso = (x) => new Date(x).toISOString();
  const conv = (id, item, accAt, login) => ({ id: `harvest_${UID}_conv_${id}`, data: { capturedAt: iso(t - 10 * 60000), payload: { conversation: {
    id, opposite_user: { id: OPP + id, login, feedback_reputation: 0.96, review_count: 12 },
    transaction: { id: 9000 + id, item_id: item ? item.id : 1, status: 1, item_title: item ? item.title : 'Article' },
    messages: [{ id: 7000 + id, entity_type: 'offer_request_message', created_at_ts: iso(accAt - 2 * H),
      entity: Object.assign({ user_id: OPP + id, current: true, status: 20, status_title: '- Offre acceptée', price: { amount: '35.0' } }, accAt ? { status_updated_at_ts: Math.floor(accAt / 1000) } : {}) }] } } } });
  b.rows.push(conv(801, items[0], t - 14 * H, 'lea_75'), conv(802, items[1], t - 3 * H, 'tom.b'));
  return b;
}
async function ouvrir(nav, W, sombre) {
  const o = await P.ouvrir(nav, { W, sombre, b: base(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: W < 600 ? 2 : 1,
    ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
  await o.pg.goto(`http://localhost:${P.PORT}/?tab=automatisations`, { waitUntil: 'domcontentloaded' });
  await P.pret(o.pg);
  await o.pg.waitForSelector('[data-ecran-automatismes] [data-auto-groupe]', { timeout: 30000 }).catch(() => {});
  await o.pg.waitForTimeout(2500);
  return o;
}
const capt = async (o, nom, plein = false) => { await o.pg.screenshot({ path: path.join(SHOTS, `${nom}.png`), fullPage: plein }).catch(() => {}); };
const bleam = (pg) => pg.evaluate((u) => { try { const v = JSON.parse(localStorage.getItem('vinted_bleam') || 'null'); return v && v.comptes && v.comptes[u] ? v.comptes[u] : null; } catch (_) { return null; } }, UID).catch(() => null);
const attendre = async (pg, f, arg, ms = 15000) => { const t0 = Date.now(); let r = null; while (Date.now() - t0 < ms) { r = await pg.evaluate(f, arg).catch(() => null); if (r) return r; await pg.waitForTimeout(300); } return r; };
// La feuille : on la fait défiler jusqu'en bas pour la capture entière (le contenu de la feuille défile, pas la page).
async function captFeuille(o, nom) {
  await capt(o, nom + '-haut');
  await o.pg.evaluate(() => { const s = document.querySelector('[data-auto-feuille]'); if (!s) return; const d = [s, ...s.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (d) d.scrollTop = d.scrollHeight / 2; }).catch(() => {});
  await o.pg.waitForTimeout(400); await capt(o, nom + '-milieu');
  await o.pg.evaluate(() => { const s = document.querySelector('[data-auto-feuille]'); if (!s) return; const d = [s, ...s.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (d) d.scrollTop = d.scrollHeight; }).catch(() => {});
  await o.pg.waitForTimeout(400); await capt(o, nom + '-bas');
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const lancer = () => pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--use-angle=swiftshader'] });
  let nav = await lancer();
  for (const W of LARGEURS) for (const sombre of [false, true]) {
    const nom = `${W}-${sombre ? 'sombre' : 'clair'}`;
    if (!nav.isConnected()) nav = await lancer();
    try {
      const o = await ouvrir(nav, W, sombre);
      const erreurs = []; o.pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 160)));
      await capt(o, `perso-liste-${nom}`);
      // P1
      const r1 = await o.pg.evaluate(() => { const r = document.querySelector('[data-auto-cle="offreAcceptee"]'); if (!r) return null; const sw = r.querySelector('[role="switch"]');
        return { groupe: r.closest('[data-auto-groupe]') && r.closest('[data-auto-groupe]').getAttribute('data-auto-groupe'), etat: r.getAttribute('data-auto-etat-a'), sw: !!sw, coche: sw ? sw.getAttribute('aria-checked') : null }; }).catch(() => null);
      dit(r1 && r1.groupe === 'offres' && r1.etat === 'off' && r1.sw && r1.coche !== 'true', `[${nom}] P1 « Offre acceptée, pas payée » : groupe Offres, son interrupteur, éteinte par défaut`, r1);
      // P2 toucher la rangée (pas l'interrupteur)
      await o.pg.evaluate(() => { const r = document.querySelector('[data-auto-cle="offreAcceptee"] .n-rangee-titre') || document.querySelector('[data-auto-cle="offreAcceptee"]'); if (r) r.click(); }).catch(() => {});
      const f = await attendre(o.pg, () => { const s = document.querySelector('[data-auto-feuille="offreAcceptee"]'); if (!s) return null; const p = s.querySelector('[data-acr-partira]');
        if (!p || p.getAttribute('data-acr-partira') === 'lecture') return null;
        return { delai: (s.querySelector('[data-acr-bloc="delai"]') || { getAttribute: () => null }).getAttribute('data-acr-delai'), choix: s.querySelectorAll('[data-acr-delai-choix]').length,
          versions: s.querySelectorAll('[data-acr-version]').length, vars: [...s.querySelectorAll('[data-acr-var]')].map((x) => x.getAttribute('data-acr-var')), apercu: !!s.querySelector('[data-acr-apercu]'),
          notes: s.querySelectorAll('[data-acr-note-choix]').length, precieux: (() => { const x = s.querySelector('[data-acr-precieux]'); return x ? (x.getAttribute('aria-checked') || String(!!x.checked)) : null; })(),
          contre: (() => { const x = s.querySelector('[data-acr-contre]'); return x ? (x.getAttribute('aria-checked') || String(!!x.checked)) : null; })(),
          partira: p.getAttribute('data-acr-partira'), lignes: [...s.querySelectorAll('[data-acr-ligne]')].map((x) => [x.getAttribute('data-acr-ligne'), x.getAttribute('data-acr-etat')]),
          pleins: [...document.querySelectorAll('[data-n-variante="plein"]')].filter((x) => x.getClientRects().length).length, gardes: s.querySelectorAll('[data-auto-garde]').length }; });
      await captFeuille(o, `perso-feuille-offre-${nom}`);
      dit(f && f.delai === '12' && f.choix === 5 && f.versions >= 1 && f.vars.join(',') === 'pseudo,prix,article' && f.apercu && f.notes === 4 && f.precieux === 'true' && f.contre === 'false' && f.gardes === 3,
        `[${nom}] P2 la feuille : délai 12 h (5 choix), SES versions + variables + aperçu, note / précieux / contre-offre, 3 gardes`, f);
      const lg = f ? Object.fromEntries(f.lignes) : {};
      dit(f && lg['801'] === 'pret' && lg['802'] === 'attente' && f.pleins <= 1, `[${nom}] P2 « Ce qui partira » : acceptée il y a 14 h ⇒ prête, il y a 3 h ⇒ attend ; un seul bouton plein`, f && { lignes: f.lignes, pleins: f.pleins });
      // P3 un toucher sur 24 h
      await o.pg.evaluate(() => { const b = document.querySelector('[data-acr-delai-choix="24"]'); if (b) b.click(); }).catch(() => {});
      await o.pg.waitForTimeout(800);
      const b3 = await bleam(o.pg);
      dit(b3 && b3.relances && b3.relances.delais && b3.relances.delais.offre === 24 && b3.relances.auto.offre === false, `[${nom}] P3 « 24 h » ⇒ écrit (24), rien d’allumé`, b3 && b3.relances);
      // P4 {prix} inséré dans la 1re version
      await o.pg.evaluate(() => { const t = document.querySelector('[data-acr-version="1"] textarea'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }).catch(() => {});
      await o.pg.evaluate(() => { const b = document.querySelector('[data-acr-var="prix"]'); if (b) b.click(); }).catch(() => {});
      await o.pg.waitForTimeout(800);
      const b4 = await bleam(o.pg);
      const ap = await o.pg.evaluate(() => { const a = document.querySelector('[data-acr-apercu] p'); return a ? a.textContent : null; }).catch(() => null);
      const v1 = b4 && b4.relances && b4.relances.modeles && b4.relances.modeles.offre && b4.relances.modeles.offre.fr ? b4.relances.modeles.offre.fr[0] : '';
      dit(/\{prix\}$/.test(v1 || '') && ap && /35/.test(ap) && !/\{prix\}/.test(ap), `[${nom}] P4 {prix} inséré ⇒ écrit dans SES versions, l’aperçu le remplit`, { v1, ap });
      await captFeuille(o, `perso-feuille-offre-apres-${nom}`);
      await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(700);
      // P5 la relance des offres ratées
      await o.pg.evaluate(() => { const r = document.querySelector('[data-auto-cle="relanceOffres"] .n-rangee-titre') || document.querySelector('[data-auto-cle="relanceOffres"]'); if (r) r.click(); }).catch(() => {});
      const f5 = await attendre(o.pg, () => { const s = document.querySelector('[data-auto-feuille="relanceOffres"]'); if (!s) return null;
        return { jours: s.querySelectorAll('[data-acr-delai-choix]').length, taux: s.querySelectorAll('[data-acr-taux-choix]').length, msgs: !!s.querySelector('[data-acr-bloc="messages"]'), partira: !!s.querySelector('[data-acr-partira]'),
          pleins: [...document.querySelectorAll('[data-n-variante="plein"]')].filter((x) => x.getClientRects().length).length }; });
      await captFeuille(o, `perso-feuille-ratees-${nom}`);
      dit(f5 && f5.jours === 5 && f5.taux === 5 && f5.msgs && !f5.partira && f5.pleins <= 1, `[${nom}] P5 « offres ratées » : délai en jours, remise, messages ; un seul bouton plein`, f5);
      await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(500);
      // P7 le bordereau tout seul : en tête de « Après la vente », éteint, SA feuille (compte, Colissimo, ventes sans bordereau)
      const r7 = await o.pg.evaluate(() => { const g = document.querySelector('[data-auto-groupe="apresvente"]'); const p = g && g.querySelector('[data-auto-cle]');
        const r = document.querySelector('[data-auto-cle="bordereau"]'); return { premier: p && p.getAttribute('data-auto-cle'), etat: r && r.getAttribute('data-auto-etat-a') }; }).catch(() => null);
      await o.pg.evaluate(() => { const r = document.querySelector('[data-auto-cle="bordereau"] .n-rangee-titre') || document.querySelector('[data-auto-cle="bordereau"]'); if (r) r.click(); }).catch(() => {});
      const f7 = await attendre(o.pg, () => { const s = document.querySelector('[data-auto-feuille="bordereau"]'); if (!s) return null; const b = s.querySelector('[data-acr-bord]'); if (!b) return null;
        return { bord: b.getAttribute('data-acr-bord'), colissimo: s.querySelectorAll('[data-acr-colissimo-choix]').length, comptes: s.querySelectorAll('[data-auto-compte]').length, pq: !!s.querySelector('[data-auto-feuille-pourquoi]') }; });
      await captFeuille(o, `perso-feuille-bordereau-${nom}`);
      dit(r7 && r7.premier === 'bordereau' && r7.etat === 'off' && f7 && f7.colissimo === 2 && f7.comptes >= 1 && f7.pq && (f7.bord === 'passu' || /^\d+$/.test(f7.bord)),
        `[${nom}] P7 bordereau tout seul : en tête d’« Après la vente », éteint, sa feuille (compte, Colissimo, ventes sans bordereau ou « pas su »)`, { r7, f7 });
      await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(500);
      const deb = await o.pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => 99);
      dit(deb <= 0 && !erreurs.length, `[${nom}] P6 aucun débordement, aucune erreur de page`, { deb, erreurs });
      await o.ctx.close();
    } catch (e) { dit(false, `[${nom}] le banc a planté`, String(e && e.message || e).slice(0, 200)); }
  }
  await nav.close().catch(() => {}); P.srv.close();
  console.log(`\n${verts} verts, ${rouges} rouges. Captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
