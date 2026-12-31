'use strict';
// ════════════════════════════════════════════════════════════════════════
// BANC « RÉPONDRE AUX ACHETEURS » (22 déc., ia-reponses-22dec)
// ════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : « l'intelligence artificielle du navigateur doit pouvoir répondre aux acheteurs » ; « je vais tester ça tout à
// l'heure ». La vraie app (dist/), la démo v4 inventée, 390 tactile et 1512, clair ET sombre, `?tab=automatisations`, un FAUX modèle
// de Chrome (window.LanguageModel) qui écrit à partir du CONTEXTE que VRM lui donne :
//   Q1 « Répondre aux acheteurs » : groupe Offres, éteint par défaut ;
//   Q2 sa feuille : ESSAI par défaut, 5 profils, 3 exemples écrits, l'exemple des marches 60 € → … → 45 € strictement décroissant,
//      l'IA de Chrome sous « Pourquoi ? » (prête, avec le faux modèle) ;
//   Q3 « Essayer sur un message » : deux articles ⇒ deux réponses différentes écrites par l'IA, chacune avec SON article ; rien envoyé ;
//   Q4 « Vous faites un prix ? » ⇒ une contre-offre entre le plancher et le prix, le message dit EXACTEMENT ce montant ;
//   Q5 « Quelles sont les dimensions ? » (absentes) ⇒ « je vérifie », le sujet nommé, aucun chiffre inventé ;
//   Q6 « Apprendre ma version » ⇒ rangée dans SA mémoire, « Ce que l'IA a appris » la montre ; « Effacer » la vide ;
//   Q7 « Essayer sans envoyer » facultatif (son toucher l'écrit, rien d'allumé) ; Q8 aucun débordement, aucune erreur. Captures : SHOTS.
//   node scripts/bancs/ia-reponses.cjs        (dist/ ; LARGEURS=390,1512 ; SHOTS=<dossier>)
// Aucune donnée réelle : la démo v4 inventée (dépôt public).
const path = require('path');
const fs = require('fs');
process.env.VIGNETTES_V4 = '1';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));

const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-ia-reponses');
fs.mkdirSync(SHOTS, { recursive: true });
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);
let verts = 0, rouges = 0;
const dit = (ok, quoi, detail) => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${detail !== undefined && !ok ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 700) : ''}`); };
const UID = '3150000000';

// Le FAUX modèle : il lit les faits du contexte (« - titre [annonce]: … », consignes en anglais depuis le train ext 12) et le montant demandé (« … 54 € … »), et écrit.
const FAUX_MODELE = () => {
  const ecrire = (t) => {
    const champ = (k) => ((t.split('- ' + k + ' [annonce]: ')[1] || '').split('\n')[0]).trim();
    const faire = (t.split('What you must do: ')[1] || '').split('\n')[0];
    const m = /(\d+(?:,\d+)?) €/.exec(faire);
    if (m) return { texte: `Bonjour, pour ta ${champ('titre')} je peux faire un effort à ${m[1]} €, ce sera presque mon minimum.` };
    return { texte: `Bonjour, oui, la ${champ('titre')} est bien disponible.` };
  };
  window.LanguageModel = { availability: async () => 'available', create: async () => ({
    prompt: async (t, o) => JSON.stringify(o && o.responseConstraint && o.responseConstraint.properties && o.responseConstraint.properties.montant ? { montant: null } : ecrire(String(t))), destroy() {} }) };
};

function base() {
  const b = fabriquerDemo();
  b.garderEcritures = true;
  b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: '2026-11-01T10:00:00.000Z' };
  return b;
}
async function ouvrir(nav, W, sombre) {
  const o = await P.ouvrir(nav, { W, sombre, b: base(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: W < 600 ? 2 : 1,
    ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
  await o.ctx.addInitScript(FAUX_MODELE);
  await o.pg.goto(`http://localhost:${P.PORT}/?tab=automatisations`, { waitUntil: 'domcontentloaded' });
  await P.pret(o.pg);
  await o.pg.waitForSelector('[data-ecran-automatismes] [data-auto-groupe]', { timeout: 30000 }).catch(() => {});
  await o.pg.waitForTimeout(2500);
  return o;
}
const capt = async (o, nom) => { await o.pg.screenshot({ path: path.join(SHOTS, `${nom}.png`) }).catch(() => {}); };
const attendre = async (pg, f, arg, ms = 15000) => { const t0 = Date.now(); let r = null; while (Date.now() - t0 < ms) { r = await pg.evaluate(f, arg).catch(() => null); if (r) return r; await pg.waitForTimeout(300); } return r; };
const defiler = async (o, sel) => { await o.pg.evaluate((s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel).catch(() => {}); await o.pg.waitForTimeout(400); };
const bleam = (pg) => pg.evaluate((u) => { try { const v = JSON.parse(localStorage.getItem('vinted_bleam') || 'null'); return v && v.comptes && v.comptes[u] ? v.comptes[u] : null; } catch (_) { return null; } }, UID).catch(() => null);
async function essayer(o, message, article) {
  await o.pg.evaluate(({ message, article }) => {
    const t = document.querySelector('[data-rac-essai-message]'); const s = document.querySelector('[data-rac-essai-article]');
    const pose = (el, v) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); d.set.call(el, v); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
    if (s) { const opt = article === 'ex' ? s.options[0] : s.options[1]; if (opt) pose(s, opt.value); }
    if (t) pose(t, message);
  }, { message, article }).catch(() => {});
  await o.pg.waitForTimeout(300);
  // (29 déc., revue messages) l'essai garde le texte d'avant pendant qu'il recalcule : la réponse se lit quand ELLE a changé (une
  //    machine chargée lisait encore la précédente), jamais sur un délai fixe ; au bout de 15 s, ce qui est là.
  const avant = await o.pg.evaluate(() => { const r = document.querySelector('[data-rac-essai-res]'); return r ? r.textContent + '|' + r.getAttribute('data-rac-essai-offre') : ''; }).catch(() => '');
  await o.pg.evaluate(() => { const b = document.querySelector('[data-rac-essayer]'); if (b) b.click(); }).catch(() => {});
  await attendre(o.pg, (av) => { const r = document.querySelector('[data-rac-essai-res]'); return !!r && r.textContent + '|' + r.getAttribute('data-rac-essai-offre') !== av; }, avant);
  return attendre(o.pg, () => { const r = document.querySelector('[data-rac-essai-res]'); if (!r) return null;
    return { res: r.getAttribute('data-rac-essai-res'), source: r.getAttribute('data-rac-essai-source'), offre: r.getAttribute('data-rac-essai-offre'), manque: r.getAttribute('data-rac-essai-manque'), texte: r.textContent,
      article: (document.querySelector('[data-rac-essai-article]') || {}).selectedOptions ? document.querySelector('[data-rac-essai-article]').selectedOptions[0].textContent : '' }; });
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
      const r1 = await o.pg.evaluate(() => { const r = document.querySelector('[data-auto-cle="repondreAcheteurs"]'); if (!r) return null;
        return { groupe: r.closest('[data-auto-groupe]') && r.closest('[data-auto-groupe]').getAttribute('data-auto-groupe'), etat: r.getAttribute('data-auto-etat-a') }; }).catch(() => null);
      await defiler(o, '[data-auto-cle="repondreAcheteurs"]'); await capt(o, `iar-liste-${nom}`);
      dit(r1 && r1.groupe === 'offres' && r1.etat === 'off', `[${nom}] Q1 « Répondre aux acheteurs » : groupe Offres, éteint par défaut`, r1);
      await o.pg.evaluate(() => { const r = document.querySelector('[data-auto-cle="repondreAcheteurs"] .n-rangee-titre') || document.querySelector('[data-auto-cle="repondreAcheteurs"]'); if (r) r.click(); }).catch(() => {});
      const f = await attendre(o.pg, () => { const s = document.querySelector('[data-auto-feuille="repondreAcheteurs"] [data-rac]'); if (!s) return null;
        const ex = [...s.querySelectorAll('[data-rac-exemple]')].map((x) => x.textContent.trim());
        return { essai: s.getAttribute('data-rac-essai'), profils: s.querySelectorAll('[data-rac-profil-choix]').length, ex, marches: (s.querySelector('[data-rac-marches]') || { getAttribute: () => '' }).getAttribute('data-rac-marches'),
          pq: !!s.querySelector('[data-rac-pourquoi] [data-rac-ia]'), langue: (s.querySelector('[data-rac-langue-acheteur]') || { getAttribute: () => null }).getAttribute('data-rac-langue-acheteur'), eviter: (s.querySelector('[data-rac-eviter]') || { getAttribute: () => null }).getAttribute('data-rac-eviter'), ton: (s.querySelector('[data-rac-ton]') || { getAttribute: () => null }).getAttribute('data-rac-ton'), mem: (s.querySelector('[data-rac-mem]') || { getAttribute: () => null }).getAttribute('data-rac-mem') }; });
      await capt(o, `iar-feuille-${nom}`);
      const mc = f && f.marches ? f.marches.split(',').map(Number) : [];
      dit(f && f.langue === '0' && f.eviter === '1' && f.ton != null, `[${nom}] Q2 langue de l’acheteur éteinte, acheteurs à éviter ALLUMÉ, ton (neutre ou appris) montré`, f);
      dit(f && f.essai === '0' && f.profils === 5 && f.ex.length === 3 && f.ex.every((t) => t.length > 8 && t !== '—') && f.pq, `[${nom}] Q2 la feuille : allumée = elle agit (essai éteint par défaut), 5 profils, 3 exemples écrits, l’IA sous « Pourquoi ? »`, f);
      dit(mc[0] === 6000 && mc[mc.length - 1] === 4500 && mc.every((v, i) => i === 0 || v < mc[i - 1]), `[${nom}] Q2 les marches : 60 € → … → 45 €, strictement décroissantes`, mc);
      // l'état de l'IA (sous « Pourquoi ? »)
      await o.pg.evaluate(() => { const d = document.querySelector('[data-rac-pourquoi]'); if (d) d.open = true; }).catch(() => {});
      const ia = await attendre(o.pg, () => { const x = document.querySelector('[data-rac-ia]'); return x && x.getAttribute('data-rac-ia') !== 'lecture' ? x.getAttribute('data-rac-ia') : null; });
      dit(ia === 'disponible', `[${nom}] Q2 IA de Chrome : « prête » (faux modèle présent)`, ia);
      // Q3 deux articles ⇒ deux réponses
      await defiler(o, '[data-rac-essai-message]');
      const a1 = await essayer(o, 'Bonjour, toujours dispo ?', 'ex');
      const a2 = await essayer(o, 'Bonjour, toujours dispo ?', 'fiche');
      await capt(o, `iar-essai-${nom}`);
      dit(a1 && a2 && a1.source === 'ia' && a2.source === 'ia' && a1.texte !== a2.texte && /Veste en jean/.test(a1.texte),
        `[${nom}] Q3 deux articles ⇒ deux réponses différentes, écrites par l’IA avec SON article ; rien n’est envoyé`, { a1, a2 });
      // Q4 négociation — (29 déc., revue messages n° 32) l'essai n'invente plus de plancher : SANS règle générale, aucune offre (comme une
      //    vraie conversation) ; AVEC SA règle (75 %), la contre-offre entre le plancher (45 €) et le prix (60 €).
      const a4s = await essayer(o, 'Vous faites un prix ?', 'ex');
      dit(a4s && !Number(a4s.offre), `[${nom}] Q4a sans règle générale ni prix mini : aucune contre-offre inventée`, a4s);
      await o.pg.evaluate(() => { localStorage.setItem('vrm_regle_prix', JSON.stringify({ v: 1, pct: 75 })); }).catch(() => {});
      await essayer(o, 'Bonjour, toujours dispo ?', 'ex');
      const a4 = await essayer(o, 'Vous faites un prix ?', 'ex');
      const off = a4 ? Number(a4.offre) : 0;
      const euros = off ? (off % 100 ? (off / 100).toFixed(2).replace('.', ',') : String(off / 100)) + ' €' : '#';
      dit(a4 && off > 4500 && off < 6000 && a4.texte.includes(euros), `[${nom}] Q4 « vous faites un prix ? » ⇒ contre-offre entre plancher et prix (${euros}), le message dit EXACTEMENT ce montant`, a4);
      // Q5 dimensions absentes
      const a5 = await essayer(o, 'Quelles sont les dimensions ?', 'ex');
      await capt(o, `iar-verifier-${nom}`);
      dit(a5 && a5.manque === 'mesures' && !/\d\s?cm/.test(a5.texte), `[${nom}] Q5 dimensions absentes ⇒ « je vérifie », sujet nommé, aucun chiffre inventé`, a5);
      // Q6 apprendre puis effacer
      const a6 = await essayer(o, 'Toujours dispo ?', 'ex');
      await o.pg.evaluate(() => { const t = document.querySelector('[data-rac-ma-version]'); if (!t) return; const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(t), 'value'); d.set.call(t, 'Oui, toujours là ! MA-VERSION'); t.dispatchEvent(new Event('input', { bubbles: true })); }).catch(() => {});
      await o.pg.waitForTimeout(200);
      await o.pg.evaluate(() => { const b = document.querySelector('[data-rac-apprendre]'); if (b) b.click(); }).catch(() => {});
      const m6 = await attendre(o.pg, () => { const g = document.querySelector('[data-rac-mem]'); let v = null; try { v = JSON.parse(localStorage.getItem('vrm_ia_memoire') || 'null'); } catch (_) {}
        return g && g.getAttribute('data-rac-mem') === '1' ? { mem: g.getAttribute('data-rac-mem'), stock: v && v.exemples && v.exemples[0] } : null; }, null, 6000);
      await defiler(o, '[data-rac-mem]'); await capt(o, `iar-memoire-${nom}`);
      dit(a6 && m6 && m6.stock && m6.stock.sorte === 'correction' && /MA-VERSION/.test(m6.stock.final), `[${nom}] Q6 « Apprendre ma version » ⇒ une correction dans SA mémoire, montrée dans « Ce que l’IA a appris »`, { a6, m6 });
      await o.pg.evaluate(() => { const b = document.querySelector('[data-rac-effacer]'); if (b) b.click(); }).catch(() => {});
      await o.pg.waitForTimeout(300);
      await o.pg.evaluate(() => { const b = document.querySelector('[data-rac-effacer]'); if (b) b.click(); }).catch(() => {});   // le 2e toucher du destructif
      const m6b = await attendre(o.pg, () => { const g = document.querySelector('[data-rac-mem]'); return g && g.getAttribute('data-rac-mem') === '0' ? true : null; }, null, 6000);
      dit(m6b === true, `[${nom}] Q6 « Effacer la mémoire de l’IA » (deux touchers) ⇒ vide`);
      // Q7 (22 déc., autonomie) « Essayer sans envoyer » est FACULTATIF : l'interrupteur l'écrit, rien n'est allumé pour autant
      await defiler(o, '[data-rac-bloc="mode"]');
      await o.pg.evaluate(() => { const b = document.querySelector('[data-rac-essai-seul]'); if (b) b.click(); }).catch(() => {});
      await o.pg.waitForTimeout(600);
      const b7 = await bleam(o.pg);
      await capt(o, `iar-reel-${nom}`);
      await defiler(o, '[data-rac-bloc="eviter"]');
      await capt(o, `iar-eviter-${nom}`);
      dit(b7 && b7.repondreAcheteurs && b7.repondreAcheteurs.essai === true && b7.repondreAcheteurs.actif !== true,
        `[${nom}] Q7 « Essayer sans envoyer » s’allume sur SON toucher, rien d’autre n’est allumé`, b7 && b7.repondreAcheteurs);
      if (process.env.SONDE_STYLE) console.log('STYLE', nom, JSON.stringify(await o.pg.evaluate(() => ['[data-rac-essai-message]', '[data-rac-essai-article]', '[data-rac-apprendre]'].map((q) => { const e = document.querySelector(q); if (!e) return q + ' absent';
        const c = getComputedStyle(e); return [q, e.className, c.borderRadius, c.borderTopWidth + ' ' + c.borderTopColor, c.backgroundColor, c.minHeight, c.height]; })).catch(() => null)));
      const deb = await o.pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => 99);
      dit(deb <= 0 && !erreurs.length, `[${nom}] Q8 aucun débordement, aucune erreur de page`, { deb, erreurs });
      await o.ctx.close();
    } catch (e) { dit(false, `[${nom}] le banc a planté`, String(e && e.message || e).slice(0, 200)); }
  }
  await nav.close().catch(() => {}); P.srv.close();
  console.log(`\n${verts} verts, ${rouges} rouges. Captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
