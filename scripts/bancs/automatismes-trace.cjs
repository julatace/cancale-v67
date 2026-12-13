// ════════════════════════════════════════════════════════════════════════════
//  BANC — « Dernier geste » sur chaque rangée d'automatisation (13 déc., Julien : « clair, précis, simple et traçable »)
//  Le VRAI panneau relié au VRAI fond (scripts/bancs/_pont-panneau.cjs), un journal semé dans `chrome.storage.local`
//  (`vrmJournal`, la forme que `noterJournal` écrit), 1512 px et 390 px tactile, sombre et clair :
//    T1. chaque rangée qui fait des gestes porte sa ligne (`data-auto-trace`) ; filtres / dressing / réponses n'en ont pas ;
//    T2. offres : « Dernier : … · N°45 · Offre acceptée 52 € » (le N° et le prix LUS au journal) ;
//    T3. un automatisme sans rien noté dit « Rien fait encore » — jamais « 0 » ;
//    T4. la baisse ALLUMÉE dont l'arrêt est plus récent que son dernier geste dit « Arrêté · compte restreint » ;
//    T5. chaque ligne ≤ 8 mots ; T6. rien ne bouge (aucune animation / transition calculée sur la ligne).
//  Tout est inventé (dépôt public). `BANC_EXT=<arbre>/vinted-sync-extension` : la preuve sur le code d'avant (§6.1).
//  `BANC_CAPTURES=<dossier>` : garde les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const P = require(path.join(__dirname, '_pont-panneau.cjs'));

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };
const CAPT = process.env.BANC_CAPTURES || '';
if (CAPT) fs.mkdirSync(CAPT, { recursive: true });
const T0 = Date.now(), MIN = 60000;
const JOURNAL = [
  { t: T0 - 3 * 60 * MIN, s: 'auto_arret', auto: '*', raison: 'captcha' },
  { t: T0 - 26 * MIN, s: 'offre_acceptee', auto: 'offres_accepter', p: 52, num: '45', x: '7000001' },
  { t: T0 - 2 * 60 * MIN, s: 'auto_refus', auto: 'offres_paliers', raison: 'sous_plancher', p: 31 },
  { t: T0 - 5 * 60 * MIN, s: 'baisse_prix', auto: 'prix_baisse', de: 60, vers: 54, num: '12' },
  { t: T0 - 40 * MIN, s: 'auto_arret', auto: 'prix_baisse', raison: 'compte_restreint' },
  { t: T0 - 50 * MIN, s: 'message_acheteur', auto: 'av_msg_vente', x: '7000002' },
  { t: T0 - 70 * MIN, s: 'masquee', auto: 'masquer_ailleurs', a: '111001', num: '121' },
];
const LIGNE = () => Array.from(document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-auto-rangee]')).map((li) => {
  const t = li.querySelector('[data-auto-trace]');
  const cs = t ? getComputedStyle(t) : null;
  return { id: li.getAttribute('data-auto-rangee'), titre: (li.querySelector('.ti') || {}).textContent || '', trace: t ? t.getAttribute('data-auto-trace') : null, texte: t ? t.textContent.trim() : '', bouge: cs ? (cs.transitionDuration.split(',').some((x) => parseFloat(x) > 0) || cs.animationName !== 'none') : false };
});

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const vus = {}, ordres = {};
  const C = await import(require('url').pathToFileURL(path.join(P.RACINE, 'src', 'automatisations', 'cles.js')).href);
  const NOMS = (await import(require('url').pathToFileURL(path.join(P.RACINE, 'src', 'i18n', 'langues', 'fr', 'automatismesClairs.js')).href)).default;
  try {
    for (const [larg, scheme] of [[1512, 'dark'], [1512, 'light'], [390, 'dark'], [390, 'light']]) {
      const mob = larg < 700;
      const store = { vrmApparence: scheme === 'dark' ? 'sombre' : 'clair', vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } }, vrmJournal: { [P.UID]: JOURNAL } };
      const m = await P.monde({ store, lignes: { main: { vinted_annonce_numeros: {}, vinted_baisse_regle: { v: 1, comptes: { [P.UID]: { actif: true, pct: 10, jours: 14 } } } } } });
      const t = await P.ouvrir(nav, m, { scheme, largeur: larg, hauteur: mob ? 844 : 900, mobile: mob });
      try {
        await t.montrer(); await t.pg.waitForTimeout(1000);
        for (const g of ['offres', 'baisse', 'favoris', 'apresvente']) {
          await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; let b = Array.from(r.querySelectorAll('[data-onglet-b="parametres"]')).find((x) => x.getClientRects().length); if (!b) { const plus = r.querySelector('[data-vx-plus], [data-onglet-b="plus"]'); if (plus) plus.click(); b = Array.from(r.querySelectorAll('[data-onglet-b="parametres"]')).find((x) => x.getClientRects().length); } if (b) b.click(); const re = r.querySelector('[data-par-retour]'); if (re && re.getClientRects().length) re.click(); });
          await t.pg.waitForTimeout(700);
          const ouvert = await t.pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(`[data-auto-groupe="${s}"]`); if (!b) return false; b.click(); return true; }, g);
          await t.pg.waitForTimeout(1200);
          const l = ouvert ? await t.pg.evaluate(LIGNE) : [];
          for (const x of l) vus[`${larg}-${scheme}:${x.id}`] = x;
          ordres[`${larg}-${scheme}:${g}`] = l.map((x) => x.id);
          if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, `${larg}-${scheme}-automatismes-${g}.png`) });
          dit(ouvert && l.length > 0, `${larg} ${scheme} · le groupe « ${g} » s’ouvre et montre ses rangées`, l.length);
        }
        dit(t.erreurs.length === 0, `${larg} ${scheme} · aucune erreur de page`, t.erreurs.slice(0, 2));
      } finally { await t.fermer(); }
    }
    for (const cle of ['1512-dark', '1512-light', '390-dark', '390-light']) {
      const de = (id) => vus[`${cle}:${id}`] || {};
      const toutes = Object.keys(vus).filter((k) => k.startsWith(cle + ':')).map((k) => vus[k]);
      dit(toutes.filter((x) => !['favfiltres', 'dressing', 'reponses'].includes(x.id)).every((x) => x.trace) && toutes.filter((x) => ['favfiltres', 'dressing', 'reponses'].includes(x.id)).every((x) => !x.trace), `T1 ${cle} · chaque rangée qui agit a sa ligne, filtres / dressing / réponses non`, toutes.map((x) => x.id + ':' + x.trace));
      dit(de('offres').trace === 'geste' && /N°45/.test(de('offres').texte) && /52/.test(de('offres').texte) && /Offre acceptée/.test(de('offres').texte) && /^Dernier : 26 min/.test(de('offres').texte), `T2 ${cle} · offres : « ${de('offres').texte} »`, de('offres'));
      dit(de('favoris').trace === 'rien' && de('favoris').texte === 'Rien fait encore' && !/\b0\b/.test(de('favoris').texte), `T3 ${cle} · favoris : « Rien fait encore »`, de('favoris'));
      dit(de('baisse').trace === 'arret' && /^Arrêté · compte limité · 40 min$/.test(de('baisse').texte), `T4 ${cle} · baisse allumée, arrêt plus récent : « ${de('baisse').texte} »`, de('baisse'));
      dit(de('paliers').trace === 'geste' && /^Pas fait · sous ton prix mini · 2 h$/.test(de('paliers').texte), `T4b ${cle} · paliers : le refus et sa raison « ${de('paliers').texte} »`, de('paliers'));
      dit(toutes.every((x) => !x.texte || x.texte.split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length <= 8), `T5 ${cle} · chaque ligne ≤ 8 mots`, toutes.map((x) => x.texte));
      dit(de('retirer').trace === 'geste' && /N°121 · Annonce masquée/.test(de('retirer').texte), `T4c ${cle} · « Vendue ailleurs » montre aussi le masquage sur Vinted : « ${de('retirer').texte} »`, de('retirer'));
      // T7 : mêmes noms, même ordre que l'écran Automatismes de l'app (contrat src/automatisations/cles.js, noms fr de l'app).
      const attendu = {};
      for (const a of C.CLES_AUTO) if (a.regler && a.regler.ou === 'extension' && a.regler.page === 'automatisations') { const g = a.groupe === 'prix' ? 'baisse' : a.groupe === 'partout' ? 'apresvente' : a.groupe; (attendu[g] = attendu[g] || []).push(a); }
      const fautes = [];
      for (const [g, l] of Object.entries(attendu)) {
        const vu = (ordres[`${cle}:${g}`] || []).filter((id) => l.some((a) => a.regler.id === id));
        if (JSON.stringify(vu) !== JSON.stringify(l.map((a) => a.regler.id))) fautes.push(`${g} : ${vu.join(',')}`);
        for (const a of l) { const x = de(a.regler.id); if (x.titre !== NOMS['autoCle.' + a.cle]) fautes.push(`${a.regler.id} « ${x.titre} » ≠ « ${NOMS['autoCle.' + a.cle]} »`); }
      }
      dit(!fautes.length, `T7 ${cle} · mêmes noms, même ordre que l’écran Automatismes de l’app (${Object.keys(attendu).join(', ')})`, fautes);
      dit(toutes.every((x) => !x.bouge), `T6 ${cle} · rien ne bouge (ni transition ni animation sur la ligne)`, toutes.filter((x) => x.bouge).map((x) => x.id));
    }
  } finally { await nav.close(); }
  console.log(ko ? `\n❌ automatismes-trace : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ automatismes-trace : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
