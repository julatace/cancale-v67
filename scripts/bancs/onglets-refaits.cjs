#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES ONGLETS REFAITS » (26 déc.) — Stock, E-mails, Favoris, Semaine, Litiges, Automatisations, À distance, Brancher, Connexions,
//  Mes sites, Parrainage, Organisation, Performances eBay, Étiquetage, Menu ; 1440, 1280 et 390, sombre puis clair. Base INVENTÉE.
//    I  AUCUN GESTE PERDU : chaque bouton, champ et lien de l'inventaire d'avant (outils/onglets-inventaire.json) est encore à l'écran ;
//    P  AUCUNE PHRASE : aucun texte visible de plus de 8 mots, sauf la liste d'exceptions (données, consignes légales) ;
//    D  RIEN NE DÉBORDE : la page ne défile jamais de côté ;
//    S  LE STOCK : trois cadres ; toucher « Vendu, à envoyer » filtre (l'étagère estompe le reste), toucher une taille montre ses articles,
//       toucher un meuble l'ouvre ; « Voir les N autres » montre tout ; le total des tailles = les articles dont la taille est lue ;
//    F  LES FAVORIS : à écrire + écrits et « par jour » disent les mêmes nombres que la liste ;
//    E  LES PERFORMANCES : une barre par mesure qui a un seuil, le trait du seuil dans la barre.
//    T  AU TÉLÉPHONE : le titre et les gestes de la tête sur UNE ligne de 60 px ; tout cadre commence à 16 px du bord ; le meuble dessiné d'abord (27 déc.), puis « Photos » :
//       quatre par ligne, SON N° et SA case ; « À expédier » en cartes ≥ 150 px ; les codes de retrait avant la liste des e-mails, aucun
//       titre coupé ; la barre d'envoi des Favoris seulement quand quelqu'un est choisi.
//    node scripts/bancs/onglets-refaits.cjs                 (après npm run build ; BANC_DIST=… ou BANC_PORT=… d'un serveur déjà lancé)
//    node scripts/bancs/onglets-refaits.cjs --relever       (réécrit l'inventaire : seulement depuis l'arbre d'AVANT)
//    ECRANS=stock,menu LARGEURS=390 THEMES=sombre : une partie.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');   // (27 déc.) la garde réseau posée par le banc LUI-MÊME : rien ne joint la vraie base ni le vrai site
const fs = require('fs'), path = require('path');
const { ouvrirPage, serveur, chromium } = require('./outils/vue-onglets.cjs');
const LISTE = path.join(__dirname, 'outils', 'onglets-inventaire.json');
const RELEVER = process.argv.includes('--relever');
const v = (n, d) => String(process.env[n] || d).split(',').map((x) => x.trim()).filter(Boolean);
const TOUS = { stock: 'garage', emails: 'emails', favoris: 'favoris', semaine: 'semaine', litiges: 'litiges', automatisations: 'automatisations', adistance: 'adistance', extension: 'extension', connexions: 'connexions', messites: 'messites',
  parrainage: 'parrainage', organisation: 'organisation', performances: 'plat_ebay&section=sante', etiquetage: 'etiquetage', menu: 'menu' };
const ECRANS = v('ECRANS', Object.keys(TOUS)), LARGEURS = v('LARGEURS', '1440,1280,390').map(Number), THEMES = v('THEMES', 'sombre,clair');
// Une phrase admise, et pourquoi.
const PHRASES_ADMISES = [
  [/a ajouté ton article|à ses favoris/, 'la ligne du tableau des favoris (une donnée)'],
  [/\+[\d,]+ € par mois|après l’essai/, 'une ligne du parrainage (un montant, une offre, une date)'],
  [/Taille|taille|Votre colis|Bordereau d|colis .* est|e-mails? pareils/i, 'un titre d’article ou d’e-mail (une donnée)'],
];
// Un geste d'avant, remplacé : où il est.
const REMPLACES = {
  'stock@390': ['voir les autres ›'],   // « À ranger » en cartes : douze montrées au lieu de trois, le bouton ne vient qu'au-delà
  'favoris@390': ['envoyer le message'],   // la barre dit « Envoyer à 1 personne » dès le premier choix
  'emails@390': ['non lu mondial relay votre colis est disponible dans votre point relais® colis'],   // cet e-mail est la carte du code, en tête (toucher le bas l'ouvre)
};
const norme = (s) => s.replace(/[\d   .,€%:/~+−–—·×…-]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };
const RELEVE = () => {
  const vu = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; const m = document.querySelector('.vrm-main');
  const gestes = [...m.querySelectorAll('button,a,[role=button],[role=tab],[role=radio],[role=switch],summary,input,select,textarea')].filter(vu).map((e) => (e.getAttribute('aria-label') || e.innerText || e.placeholder || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 90)).filter(Boolean);
  const ph = new Set(); const w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const p = w.currentNode.parentElement; if (!p || !vu(p) || p.closest('details:not([open]) > :not(summary)')) continue; const t = (w.currentNode.textContent || '').trim().replace(/\s+/g, ' '); if (t.split(' ').filter((x) => /[a-zà-ÿ]/i.test(x)).length > 8) ph.add(t); }
  return { gestes: [...new Set(gestes)], phrases: [...ph], deborde: document.scrollingElement.scrollWidth - innerWidth, main: m.scrollWidth - m.clientWidth };
};
const clic = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return false; e.click(); return true; }, sel);
const nb = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length).length, sel);

const TETE = () => { const t = [...document.querySelectorAll('.vrm-main h1')].find((e) => e.getClientRects().length); const r = t && t.getBoundingClientRect();
  const cadres = [...document.querySelectorAll('.vrm-main :is(.ro-c, .n-groupe-carte, .ro-ep-grille, .vmf-groupe, .ro-mc)')].filter((e) => { const q = e.getBoundingClientRect(); return q.width > 200 && q.top < 1200 && !e.parentElement.closest('.n-groupe-carte, .ro-c, .ro-ts, .ro-rail, .n-br-details, .vrm-pr'); }).map((e) => Math.round(e.getBoundingClientRect().left));
  return { titre: t ? t.textContent.trim() : '', haut: r && Math.round(r.top), bas: r && Math.round(r.bottom), marges: [...new Set(cadres)] }; };
async function gestesTel(pg, e, nom) {
  if (e !== 'menu') { const t = await pg.evaluate(TETE); dit(t.titre && t.haut >= 0 && t.bas <= 60, `${nom} T. la tête sur une ligne`, JSON.stringify(t)); dit(t.marges.every((x) => x === 16), `${nom} T. les cadres à 16 px du bord`, JSON.stringify(t.marges)); }
  if (e === 'stock') {
    // (27 déc., Julien : « je veux vraiment qu'on voit visuellement le meuble, parce que là on ne le voit pas du tout ») D'abord LE MEUBLE : toutes
    // ses cases, à leur rangée et leur colonne, entre deux montants, au premier écran ; la grille de quatre par ligne est la vue « Photos ».
    const f = await pg.evaluate(() => { const m = document.querySelector('[data-mf]'); if (!m) return null; const c = Number(m.dataset.mfCols), r = Number(m.dataset.mfRows), L = [...m.querySelectorAll('[data-v4st-i]')], q = L.map((x) => x.getBoundingClientRect()); const s = getComputedStyle(m.querySelector('.mf-bati'));
      return { c, r, n: L.length, ligne: q.filter((x) => Math.abs(x.top - q[0].top) < 2).length, haut: q[0].top, bati: [parseFloat(s.borderLeftWidth), parseFloat(s.borderRightWidth)], large: m.getBoundingClientRect().right <= innerWidth + 1, dits: L.every((x) => x.querySelector('.ro-ep-case').textContent.trim()) }; });
    dit(!!f && f.n === f.c * f.r && f.ligne === f.c && f.haut < 480 && f.bati.every((x) => x >= 5) && f.large && f.dits, `${nom} T. le meuble dessiné : toutes ses cases à leur place, deux montants, au premier écran`, JSON.stringify(f));
    await clic(pg, '[data-mv-taille="photos"]'); await pg.waitForTimeout(400);
    const g = await pg.evaluate(() => { const L = [...document.querySelectorAll('.ro-ep-place')]; const r = L.map((x) => x.getBoundingClientRect()); return { n: L.length, ligne: r.filter((q) => Math.abs(q.top - r[0].top) < 2).length, haut: r[0] && r[0].top, dits: L.every((x) => x.querySelector('.ro-ep-case').textContent.trim() && (x.classList.contains('is-libre') || x.querySelector('.ro-ep-num').textContent.trim())), carte: (document.querySelector('[data-stx="aexpedier"] .ro-rc') || document.body).getBoundingClientRect().width }; });
    dit(g.ligne === 4 && g.dits && g.haut < 480, `${nom} T. l’étagère en photos : quatre par ligne, N° et case, au premier écran`, JSON.stringify(g));
    dit(g.carte >= 150 && g.carte < 200, `${nom} T. « À expédier » en grandes cartes`, String(g.carte));
    const p = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-ro-ep-meuble]')]; if (b.length < 2) return null; const a = document.querySelector('[data-ro-etagere]').getAttribute('data-ro-etagere'); const x = b.find((y) => y.getAttribute('data-ro-ep-meuble') !== a); x.click(); return x.getAttribute('data-ro-ep-meuble'); });
    await pg.waitForTimeout(300); dit(!p || await pg.evaluate((p) => document.querySelector('[data-ro-etagere]').getAttribute('data-ro-etagere') === p, p), `${nom} T. une pastille montre son meuble`);
  }
  if (e === 'emails') { const m = await pg.evaluate(() => { const c = document.querySelector('.ro-mc'), l = document.querySelector('[data-boite-liste]'); const cp = [...document.querySelectorAll('.n-mail-sujet')].filter((x) => x.getClientRects().length && (x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 4)).map((x) => x.textContent); return { code: !!c && c.getBoundingClientRect().top < l.getBoundingClientRect().top, taille: c ? parseFloat(getComputedStyle(c.querySelector('b')).fontSize) : 0, cp }; });
    dit(m.code && m.taille >= 22, `${nom} T. les codes de retrait d’abord, en gros`, JSON.stringify(m)); dit(!m.cp.length, `${nom} T. aucun titre coupé`, m.cp.join(' ⏎ ')); }
  if (e === 'favoris') { const v0 = await nb(pg, '[data-vmf-barre]'); await clic(pg, '[data-vfi-choisir="non"]'); await pg.waitForTimeout(300); await clic(pg, '[data-vfi-rangee][data-vmf-coche] input[type=checkbox]'); await pg.waitForTimeout(400); const v1 = await nb(pg, '[data-vmf-barre]'); dit(v0 === 0 && v1 === 1, `${nom} T. la barre d’envoi seulement quand quelqu’un est choisi`, v0 + ' → ' + v1); }
}
async function gestesStock(pg, ordi, nom) {
  if (!ordi) { dit(await nb(pg, '[data-ro-stock] .ro-c') === 3, `${nom} S. trois cadres`); const n0 = await nb(pg, '[data-stx-article]'); await clic(pg, '[data-stx-suite="aexpedier"]'); await pg.waitForTimeout(400); dit(await nb(pg, '[data-stx-article]') > n0, `${nom} S. « Voir les autres » montre tout`); return; }
  dit(await nb(pg, '[data-ro-stock] .ro-c') === 3, `${nom} S. trois cadres`);
  const total = await pg.evaluate(() => [...document.querySelectorAll('[data-ro-taille] b')].reduce((s, b) => s + Number(b.textContent.replace(/\D/g, '')), 0));
  const lu = await pg.evaluate(() => { const s = document.querySelector('.ro-ts-tai .ro-c-nom small'); return s ? Number(s.textContent.split('/')[0].replace(/\D/g, '')) : Number(document.querySelector('.ro-ts-art .ro-val').textContent.replace(/\D/g, '')); });
  dit(total === lu, `${nom} S. le total des tailles = les articles dont la taille est lue`, `${total} ≠ ${lu}`);
  await clic(pg, '[data-ro-stock] [data-et-statut-filtre="vendue"]'); await pg.waitForTimeout(400);
  dit(await nb(pg, '[data-et-estompe]') > 0, `${nom} S. toucher « Vendu, à envoyer » estompe le reste de l’étagère`);
  await clic(pg, '[data-ro-stock] [data-et-statut-filtre="tout"]'); await pg.waitForTimeout(400);
  dit(await nb(pg, '[data-et-estompe]') === 0, `${nom} S. toucher le total rend tout`);
  const n0 = await nb(pg, '[data-stx-article]'); await clic(pg, '[data-stx-suite="aexpedier"]'); await pg.waitForTimeout(400); dit(await nb(pg, '[data-stx-article]') > n0, `${nom} S. « Voir les autres » montre tout`);
  const t = await pg.evaluate(() => { const e = document.querySelector('[data-ro-taille]'); return { k: e.getAttribute('data-ro-taille'), n: Number(e.querySelector('b').textContent.replace(/\D/g, '')) }; });
  await clic(pg, `[data-ro-taille="${t.k}"]`); await pg.waitForTimeout(600);
  dit(await pg.evaluate((x) => { const g = document.querySelector('[data-i29-groupe]'); return !!g && g.getAttribute('data-i29-groupe') === x.k && Number(g.getAttribute('data-i29-groupe-n')) === x.n; }, t), `${nom} S. toucher une taille montre ses articles, le même nombre`);
  await clic(pg, '[data-ro-meuble]'); await pg.waitForTimeout(700);
  dit(await pg.evaluate(() => document.querySelector('[data-sr-ecran]').getAttribute('data-sm-vue') === 'zoom'), `${nom} S. toucher un meuble l’ouvre`);
}

(async () => {
  const fermer = process.env.BANC_PORT && !process.env.BANC_DIST ? null : await serveur();
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const avant = fs.existsSync(LISTE) ? JSON.parse(fs.readFileSync(LISTE, 'utf8')) : {};
  for (const W of LARGEURS) for (const theme of RELEVER ? ['sombre'] : THEMES) for (const e of ECRANS) {
    const cle = `${e}@${W < 600 ? 390 : 1440}`, nom = `${e} ${W} ${theme}`;
    let o = null;
    try {
      o = await ouvrirPage(nav, { W, H: W < 600 ? 844 : 900, clair: theme === 'clair', url: '/?tab=' + TOUS[e] });
      const r = await o.pg.evaluate(RELEVE);
      // Favoris au téléphone : la barre d'envoi vient avec le premier choix (T). Ses gestes se relèvent une personne choisie, puis elle est rendue.
      // (31 déc., favoris-iphone) Au téléphone, un geste vit à l'un de ces quatre endroits, chacun relevé : la page, « Choisir », la ligne d'état, une personne.
      if (e === 'favoris' && W < 600 && !RELEVER) { const plus = async () => r.gestes.push(...(await o.pg.evaluate(RELEVE)).gestes); const zz = (n) => o.pg.waitForTimeout(n);
        await clic(o.pg, '[data-vfi-choisir="non"]'); await zz(300); await plus(); await clic(o.pg, '[data-vfi-rangee][data-vmf-coche] input[type=checkbox]'); await zz(400); await plus(); await clic(o.pg, '[data-vfi-choisir="oui"]'); await zz(400);
        for (const s of ['[data-vfi-etat-ouvrir]', '[data-vfi-rangee] .n-rangee-corps']) { await clic(o.pg, s); await zz(700); await plus(); await o.pg.keyboard.press('Escape'); await zz(700); } }
      if (RELEVER) { if (W !== 1280) avant[cle] = [...new Set(r.gestes.map(norme).filter((x) => x.length > 1))].sort(); console.log('relevé', cle, r.gestes.length); continue; }
      const ici = new Set(r.gestes.map(norme)); const tout = [...ici].join(' | ');
      const perdus = (avant[cle] || []).filter((x) => !ici.has(x) && !tout.includes(x) && !(REMPLACES[cle] || []).includes(x));
      dit(avant[cle] && !perdus.length, `${nom} I. aucun geste perdu (${(avant[cle] || []).length} relevés)`, avant[cle] ? perdus.join(' · ') : 'inventaire absent');
      const ph = r.phrases.filter((t) => !PHRASES_ADMISES.some(([re]) => re.test(t)));
      dit(!ph.length, `${nom} P. aucune phrase visible de plus de 8 mots`, ph.join(' ⏎ '));
      dit(r.deborde <= 0 && r.main <= 1, `${nom} D. rien ne déborde`, JSON.stringify([r.deborde, r.main]));
      if (e === 'stock') await gestesStock(o.pg, W > 600, nom);
      if (e === 'favoris' && W >= 600) dit(await o.pg.evaluate(() => { const f = document.querySelector('[data-ro-favoris]'); if (!f) return false; const n = Number(f.querySelector('.ro-val').textContent.replace(/\D/g, '')); const l = document.querySelectorAll('[data-vmf-section="nouveaux"] input[type=checkbox]').length; return n === l; }), `${nom} F. « À écrire » = les cases de la liste`);
      if (W < 600) await gestesTel(o.pg, e, nom);
      if (e === 'performances') dit(await o.pg.evaluate(() => { const j = [...document.querySelectorAll('[data-ebt-metrique] .ro-jauge')]; return j.length >= 5 && j.every((x) => { const t = parseFloat(x.querySelector('b').style.left); return t > 0 && t <= 100; }); }), `${nom} E. une barre et son seuil par mesure`);
      dit(!o.erreurs.length, `${nom} · aucune erreur`, o.erreurs.join(' ⏎ '));
    } catch (x) { dit(false, `${nom} · l’écran s’ouvre`, x && x.message); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  if (RELEVER) fs.writeFileSync(LISTE, JSON.stringify(avant, null, 1) + '\n');
  await nav.close(); if (fermer) fermer();
  console.log(`\n${ok} bon(s), ${ko} mauvais`); process.exit(ko ? 1 : 0);
})();
