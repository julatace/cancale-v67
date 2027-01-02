// ════════════════════════════════════════════════════════════════════════════
//  BANC « DÉCLARER, PAS À PAS » (17 déc., lot urssaf-accompagne)
//    node scripts/bancs/declarer-guide.cjs        (après npm run build ; BANC_DIST=<dist> pour juger un autre build)
//  Julien : « Il doit y avoir un accompagnement pour la déclaration URSSAF. Beau, clair, précis. Des données un peu partout,
//  mal arrangé, mal isolé. » Argent → Déclarer devient UN guide en cinq étapes (src/natif/ecrans/DeclarerGuide.jsx) :
//    1 le montant (la case du formulaire nommée, « Copier », le détail par site replié) · 2 ce qui manque (caché si rien) ·
//    3 les cotisations estimées (taux et statut nommés) · 4 où déclarer (date limite, lien officiel) · 5 « J'ai déclaré »
//    (son clic, puis la confirmation calme et l'historique).
//  Base de démonstration INVENTÉE (le dépôt est public). La ligne publiée `vinted_urssaf_mois` et le registre
//  `vrm_urssaf_declare` sont POSÉS (leur forme réelle : `mois[].par[site] = { n, ca }`, `aDater`, `nonComptees`, `sources` ;
//  `{ [ym]: { ids, ca, at } }`) — le banc juge la PRÉSENTATION, les règles ont leurs audits (audit-urssaf, audit-prevision-urssaf).
//  Cas : rien à déclarer · partiel (ventes à dater) · compte exclu · vente eBay dans une autre devise · déjà déclaré ·
//  statut pas choisi · rythme pas choisi. 390 tactile et 1512, sombre et clair. Jugé sur data-* et géométrie (§6.4).
//  Captures : SHOTS (par défaut <tmp>/declarer-guide).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { ouvrirPas } = require('./_cotisations.cjs');
// Le design que Julien VOIT (designV2 allumé, le défaut de l'app) — pas le DOM d'avant le 17 nov. que gardent d'autres bancs :
// au téléphone, la tête d'Argent s'y tait et les pilules « Mois · Année · Déclarer » sont la seule rangée de navigation.
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'declarer-guide');
fs.mkdirSync(SHOTS, { recursive: true });
const AVANT = process.env.CAPTURE_AVANT === '1';   // captures seules (l'écran d'avant n'a pas le guide)
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const CAS_VOULUS = liste('CAS', '');
let ko = 0, ok = 0;
const dit = (b, quoi, detail) => { if (b) ok++; else ko++; console.log(`${b ? '✓' : '✗'} ${quoi}${!b && detail !== undefined ? ' — ' + JSON.stringify(detail).slice(0, 500) : ''}`); };
const mots = (t) => String(t || '').replace(/(\d)[\s\u00a0\u202f]+(?=\d{3}\b)/g, '$1').trim().split(/\s+/).filter((x) => /[\p{L}\d]/u.test(x)).length;

// La période à déclarer AUJOURD'HUI au rythme mensuel : le mois d'avant (déclaré jusqu'au dernier jour du mois courant).
const now = new Date();
const ymDe = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const YM = ymDe(new Date(now.getFullYear(), now.getMonth() - 1, 1));
const YM_COURANT = ymDe(now);
const LIMITE = (() => { const d = new Date(now.getFullYear(), now.getMonth() + 1, 0); return ymDe(d) + '-' + String(d.getDate()).padStart(2, '0'); })();

// La ligne publiée, telle que Ventes l'écrit (src/ecrans/Comptabilite.jsx).
function ligne({ vinted = 0, nV = 0, ebay = 0, nE = 0, lbc = 0, nL = 0, aDater = null, nonComptees = null, sources = null } = {}) {
  const par = {};
  if (nV) par.Vinted = { n: nV, ca: vinted };
  if (nE) par.eBay = { n: nE, ca: ebay };
  if (nL) par.Leboncoin = { n: nL, ca: lbc };
  const ca = Math.round((vinted + ebay + lbc) * 100) / 100, n = nV + nE + nL;
  const mois = n ? [{ ym: YM, n, ca, par }] : [];
  const ad = aDater || { n: 0, ca: 0, par: {} };
  return { at: Date.now(), mois, aDater: ad, ecartees: 0, sources: sources || { Vinted: 'lu', Leboncoin: 'lu', eBay: 'lu', Vestiaire: 'lu' }, declare: 'lu', recu: {}, recuJours: {},
    nonComptees: nonComptees || { n: 0, par: {}, parC: {} } };
}
const CAS = {
  rien: { titre: 'rien à déclarer', ligne: ligne(), attendu: { etat: 'pret', ca: 0, manque: false } },
  partiel: { titre: 'ventes à dater', ligne: ligne({ vinted: 150, nV: 3, aDater: { n: 2, ca: 90, par: { Vinted: { n: 2, ca: 90 } }, estMois: { [YM]: { n: 2, ca: 90 } }, parMois: { [YM]: 2 } } }),
    // (28 déc., Julien : « enlève les ventes sans date de versement ») plus de rangée Vinted « à dater » ni de geste : le manque est NOMMÉ
    // sous le montant (« 2 ventes reçues, date en lecture · + 90 € estimés »), jamais additionné.
    attendu: { etat: 'pret', ca: 15000, manque: false, enLecture: 2 } },
  exclu: { titre: 'compte exclu (la ligne ne porte que les comptes choisis)', ligne: ligne({ vinted: 412.5, nV: 7, ebay: 96, nE: 1 }),
    attendu: { etat: 'pret', ca: 50850, manque: false, sites: 2 } },
  devise: { titre: 'vente eBay dans une autre devise', ligne: ligne({ vinted: 300, nV: 4, ebay: 80, nE: 1, nonComptees: { n: 1, par: { 'eBay|autre devise': 1 }, parC: { 'eBay|autre devise': null } } }),
    attendu: { etat: 'pret', ca: 38000, manque: true, devise: 1 } },
  declare: { titre: 'déjà déclaré', ligne: ligne({ vinted: 150, nV: 3 }), registre: { [YM]: { ids: ['v1', 'v2', 'v3'], ca: 150, at: Date.now() - 3600000 } },
    attendu: { etat: 'encours', confirme: YM } },
  statut: { titre: 'statut pas choisi', ligne: ligne({ vinted: 150, nV: 3 }), regime: null, attendu: { etat: 'statut' } },
  rythme: { titre: 'rythme pas choisi', ligne: ligne({ vinted: 150, nV: 3 }), rythme: null, attendu: { etat: 'rythme' } },
};

async function ouvrirCas(nav, W, sombre, cle) {
  const C = CAS[cle];
  const b = Object.assign(fabriquerDemo(), { garderEcritures: true });
  const m = b.main[0].data;
  m.vinted_regime = 'regime' in C ? C.regime : 'micro';
  if (('rythme' in C ? C.rythme : 'mensuel')) m.vinted_urssaf_freq = 'rythme' in C ? C.rythme : 'mensuel';
  m.vinted_urssaf_mois = C.ligne;
  m.vrm_urssaf_declare = C.registre || {};
  const ls = { vrm_design_v2: '1', vinted_urssaf_mois: JSON.stringify(C.ligne), vrm_urssaf_declare: JSON.stringify(C.registre || {}), vinted_regime: JSON.stringify(m.vinted_regime) };
  if (m.vinted_urssaf_freq) ls.vinted_urssaf_freq = JSON.stringify(m.vinted_urssaf_freq);
  const o = await P.ouvrir(nav, { W, sombre, b, url: '/?tab=argent_declarer', ls });
  await o.pg.waitForTimeout(9000);
  // La ligne posée gagne sur une publication d'arrière-plan (la base de démo a ses propres ventes).
  const poser = () => o.pg.evaluate(([l, r]) => { localStorage.setItem('vinted_urssaf_mois', JSON.stringify(l)); localStorage.setItem('vrm_urssaf_declare', JSON.stringify(r));
    window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k: 'vinted_urssaf_mois' } })); window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k: 'vrm_urssaf_declare' } })); }, [C.ligne, C.registre || {}]);
  await poser();
  await o.pg.waitForSelector('[data-dg]', { timeout: AVANT ? 3000 : 20000 }).catch(() => {});
  await o.pg.waitForTimeout(1500);
  // (31 déc., dessin de Julien) l'écran « Cotisations » d'abord ; le guide s'ouvre au toucher.
  if (!AVANT) { o.pasOuvert = await ouvrirPas(o.pg); await poser(); await o.pg.waitForTimeout(900); }
  return o;
}

const lire = (pg) => pg.evaluate(() => {
  const vu = (x) => !!(x && x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden');
  // peint : aucun ancêtre transparent, caché, aria-hidden ou inerte, et dans la largeur de l'écran (une copie hors champ ne compte pas).
  const peint = (b) => { const r = b.getBoundingClientRect(); if (r.right <= 0 || r.left >= innerWidth) return false;
    for (let e = b; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.opacity === '0' || cs.visibility === 'hidden' || e.getAttribute('aria-hidden') === 'true' || e.inert) return false; } return true; };
  const navDeclarer = () => [...document.querySelectorAll('button, a, [role="tab"]')].filter(vu).filter(peint).filter((b) => !b.closest('[data-dg]') && !!b.closest('[role="tablist"], [data-arg-pilules], [data-v2-argent-seg], [data-argent-nav], [data-v2-argent-nav]') && b.textContent.trim() === 'Déclarer');
  // une rangée = une hauteur (deux boutons « Déclarer » à la même hauteur sont la même rangée dessinée deux fois)
  const rangeesNav = () => new Set(navDeclarer().map((b) => Math.round(b.getBoundingClientRect().top / 8))).size;
  const g = [...document.querySelectorAll('[data-dg]')].find(vu);
  if (!g) return null;
  const q = (s) => [...g.querySelectorAll(s)].find(vu) || null;
  const etapes = [...g.querySelectorAll('[data-dg-etape]')].filter(vu).map((e) => e.getAttribute('data-dg-etape'));
  const ca = q('[data-dg-ca]');
  const caVal = q('[data-dg-ca-val]');
  const tab = caVal ? getComputedStyle(caVal).fontVariantNumeric : '';
  const txt = g.innerText;
  // Couleurs : ni orange, ni violet (teinte calculée de chaque texte et fond visibles).
  const teinte = (c) => { const m = String(c).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if (!m || (m[4] !== undefined && Number(m[4]) < 0.15)) return null;
    const [r, gg, bb] = [m[1], m[2], m[3]].map((x) => Number(x) / 255); const mx = Math.max(r, gg, bb), mn = Math.min(r, gg, bb); const d = mx - mn; if (d < 0.18 || mx < 0.25) return null;
    let h = mx === r ? ((gg - bb) / d) % 6 : mx === gg ? (bb - r) / d + 2 : (r - gg) / d + 4; h *= 60; if (h < 0) h += 360; return h; };
  const interdites = [];
  for (const e of g.querySelectorAll('*')) { if (!vu(e)) continue; const s = getComputedStyle(e); for (const c of [s.color, s.backgroundColor, s.borderTopColor]) { const h = teinte(c); if (h != null && ((h >= 20 && h <= 50) || (h >= 260 && h <= 320))) interdites.push(e.tagName + ':' + c); } }
  const pleins = [...document.querySelectorAll('.vrm-main .n-v4-plein, .vrm-main .sb-btn-plein, .vrm-main [data-n-plein]')].filter(vu).length;
  const rect = g.getBoundingClientRect();
  const deborde = [...g.querySelectorAll('*')].filter(vu).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > rect.right + 1 || r.left < rect.left - 1); }).map((e) => e.className || e.tagName).slice(0, 5);
  const pourquoi = [...g.querySelectorAll('[data-dg-etape]')].filter(vu).map((e) => { const p = e.querySelector('[data-dg-phrase]'); return p ? p.textContent : ''; });
  const cibles = [...g.querySelectorAll('button, a[href], [role="button"]')].filter(vu).map((b) => { const r = b.getBoundingClientRect(); return { h: r.height, w: r.width, t: (b.textContent || '').trim().slice(0, 20) }; });
  return {
    etat: g.getAttribute('data-dg'), etapes, ca: ca ? ca.getAttribute('data-dg-ca') : null, caTxt: caVal ? caVal.textContent : '', tab,
    caseTxt: (q('[data-dg-case]') || {}).textContent || '', copier: q('[data-dg-copier]') ? q('[data-dg-copier]').getAttribute('data-dg-copier') : null,
    sites: g.querySelectorAll('[data-dg-site]').length, sitesOuverts: [...g.querySelectorAll('[data-dg-site]')].filter(vu).length,
    enLecture: q('[data-dg-en-lecture]') ? q('[data-dg-en-lecture]').getAttribute('data-dg-en-lecture') : null, estimeC: q('[data-urssaf-estime-c]') ? q('[data-urssaf-estime-c]').getAttribute('data-urssaf-estime-c') : null,
    // (29 déc., revue argent-declarer) la phrase de l'étape 5 jugée VISIBLE (sa boîte), pas par textContent que display:none ne vide pas.
    e5Phrase: (() => { const p = q('[data-dg-etape="declarer"] [data-dg-phrase]'); if (!p) return null; const r = p.getBoundingClientRect(); return { vue: r.height > 0 && r.width > 0 && getComputedStyle(p).display !== 'none', t: p.textContent }; })(),
    e5Bouton: !!q('[data-dg-etape="declarer"] [data-dg-declare]'),
    manque: !!q('[data-dg-etape="manque"]'), adater: q('[data-dg-adater]') ? q('[data-dg-adater]').getAttribute('data-dg-adater') : null,
    devise: q('[data-dg-nc="devise"]') ? q('[data-dg-nc="devise"]').getAttribute('data-dg-nc-n') : null, gestesManque: g.querySelectorAll('[data-dg-etape="manque"] [data-dg-geste]').length,
    cotis: q('[data-dg-cotis]') ? q('[data-dg-cotis]').getAttribute('data-dg-cotis') : null, taux: q('[data-dg-taux]') ? q('[data-dg-taux]').textContent : '',
    regime: q('[data-dg-regime]') ? q('[data-dg-regime]').textContent : '',
    limite: q('[data-dg-limite]') ? q('[data-dg-limite]').getAttribute('data-dg-limite') : null, lien: q('[data-dg-lien]') ? q('[data-dg-lien]').getAttribute('href') : null,
    declare: q('[data-dg-declare]') ? q('[data-dg-declare]').getAttribute('data-dg-declare') : null, confirme: q('[data-dg-confirme]') ? q('[data-dg-confirme]').getAttribute('data-dg-confirme') : null,
    historique: g.querySelectorAll('[data-dg-hist]').length, question: !!q('[data-dg-question]'), rythmes: g.querySelectorAll('[data-dg-rythme]').length,
    // (15 déc., Julien) la date qui compte est celle où l'argent est REÇU : aucun « versement » dans le guide (16 déc. : ni « versement libératoire »).
    versement: /\bvers(ement|é|ée|és|ées)\b/i.test(g.textContent || ''), ventesEnCours: !!q('[data-dg-ventes]'), plusStatut: !!q('[data-dg-plus-ligne="statut"]'),
    couverture: (q('[data-arg-couverture]') || {}).textContent || '',
    confTete: !!q('[data-dg-confirme-tete]'), nConfirme: [...g.querySelectorAll('[data-dg-confirme]')].filter(vu).length,
    couvVers: q('[data-dg-couv-vers]') ? q('[data-dg-couv-vers]').getAttribute('data-dg-couv-vers') : null,
    replieTxt: (q('[data-dg-sites-ouvrir]') || {}).textContent || '',
    // (17 déc., revue du coordinateur) une seule rangée de navigation dit « Déclarer » ; à l'ordinateur, le guide est dans la colonne des onglets.
    // (un hôte `display: contents` n'a pas de boîte : il compte s'il a un enfant visible)
    // une rangée de navigation = UN bouton visible qui dit exactement « Déclarer » (hors du guide) : la forme de la rangée (segment, pilules, hôte sans boîte) ne compte pas.
    navs: rangeesNav(), navsVus: navDeclarer().map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), String(b.parentElement.className).slice(0, 40)]; }),
    gaucheGuide: Math.round(g.getBoundingClientRect().left),
    gaucheNav: (() => { const b = navDeclarer()[0]; return b ? Math.round(b.parentElement.getBoundingClientRect().left) : null; })(),
    // (17 déc., revue du coordinateur) ni « au moins » ni « ≥ » (textContent : même ce qui est replié sous « Pourquoi ? »).
    encaisse: /encaiss/i.test(txt), superieur: /≥|au moins/i.test(g.textContent || ''),
    manqueN: [...g.querySelectorAll('[data-dg-etape="manque"] [data-dg-adater]')].reduce((a, e) => a + Number(e.getAttribute('data-dg-adater')), 0) + [...g.querySelectorAll('[data-dg-etape="manque"] [data-dg-nc-n]')].reduce((a, e) => a + Number(e.getAttribute('data-dg-nc-n')), 0),
    // les touches du guide (Copier, Ouvrir…, les choix) : un fond calme, AUCUN contour (ni bordure visible, ni ombre en trait).
    // À l'ordinateur, la pilule de la maison porte 4 px TRANSPARENTS (36 dessinés dans 44, v4-ordinateur.css) : ce n'est pas un contour.
    touchesContour: [...g.querySelectorAll('.n-dg-touche')].filter(vu).filter((b) => { const cs = getComputedStyle(b); return (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' && !/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(cs.borderTopColor)) || (cs.boxShadow && cs.boxShadow !== 'none') || /rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor); }).map((b) => { const cs = getComputedStyle(b); return `${b.textContent.trim().slice(0, 16)} | ${cs.boxShadow} | ${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor} | ${cs.backgroundColor}`; }),
    manqueSites: g.querySelectorAll('[data-dg-etape="manque"] [data-dg-paslu]').length,
    valsSites: [...g.querySelectorAll('[data-dg-site] .n-dg-site-val')].filter(vu).map((e) => e.textContent),
    // le logo de chaque site sur sa tuile : contraste couleur du dessin / fond de la tuile (WCAG 1.4.11, ≥ 3:1)
    logos: [...g.querySelectorAll('[data-dg-logo]')].filter(vu).map((e) => {
      const rgb = (c) => (String(c).match(/[\d.]+/g) || []).slice(0, 4).map(Number);
      const lum = ([r, v, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(v) + 0.0722 * f(b); };
      let fond = null; for (let x = e; x && !fond; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if (c.length >= 3 && (c[3] === undefined || c[3] > 0.5)) fond = c; }
      const coul = rgb(getComputedStyle(e).color); if (!fond) fond = [0, 0, 0];
      const a = lum(coul), b = lum(fond); return { tuile: e.getAttribute('data-ms-forme') === 'tuile', c: Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100 }; }), interdites: interdites.slice(0, 4), pleins, deborde, pourquoi, cibles,
    // Rien de l'ancien parcours n'est montré en double sous le guide (une notion, une place).
    doublons: ['[data-prevision-carte]:not([data-dg])', '[data-compta-chiffre="urssaf-mois"]', '[data-arg-v4-declarer]', '[data-urssaf-parcours]:not([data-dg])'].filter((s) => [...document.querySelectorAll(s)].some(vu)),
  };
});

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of LARGEURS) for (const th of THEMES) for (const cle of Object.keys(CAS)) {
      if (CAS_VOULUS.length && !CAS_VOULUS.includes(cle)) continue;
      const sombre = th === 'sombre', C = CAS[cle], A = C.attendu, tag = `${W} ${th} · ${cle}`;
      const { ctx, pg } = await ouvrirCas(nav, W, sombre, cle);
      try {
        const nom = `${cle}-${W}-${th}`;
        await pg.screenshot({ path: path.join(SHOTS, `${nom}.png`), fullPage: true });
        if (AVANT) { console.log('capture ' + nom); continue; }
        const L = await lire(pg);
        dit(!!L, `${tag} : le guide « Déclarer » est rendu`);
        if (!L) continue;
        dit(L.etat === A.etat, `${tag} : état ${A.etat}`, L.etat);
        dit(!L.encaisse && !L.superieur, `${tag} : jamais « encaissé », « ≥ » ni « au moins »`, L);
        dit(L.navs === (W < 600 ? 0 : 1), `${tag} : ${W < 600 ? 'au téléphone « ‹ Cotisations » remplace les pilules' : 'une seule rangée de navigation dit « Déclarer »'}`, { n: L.navs, vus: L.navsVus });
        if (W >= 760) dit(L.gaucheNav != null && Math.abs(L.gaucheGuide - L.gaucheNav) <= 2, `${tag} : le guide commence dans la colonne des onglets`, { g: L.gaucheGuide, n: L.gaucheNav });
        dit(!L.versement, `${tag} : jamais « versement » (l'argent est REÇU), même sous « Pourquoi ? »`);
        dit(!L.interdites.length, `${tag} : ni orange ni violet`, L.interdites);
        // (31 déc., Julien : à l'ordinateur « les mêmes designs que sur l'extension… Et pareil pour les boutons », panneau.css §4) le filet
        // de 1 px du panneau, jamais d'ombre ni un trait plus épais ; au téléphone, toujours aucun contour (17 déc.).
        const mauvais = W >= 760 ? L.touchesContour.filter((t) => !/ \| none \| 1px solid /.test(t)) : L.touchesContour;
        dit(!mauvais.length, `${tag} : les touches du guide — ${W >= 760 ? 'le filet de 1 px du panneau, sans ombre' : 'fond calme, sans contour'}`, mauvais);
        dit(L.pleins <= 1, `${tag} : un seul bouton plein à l'écran`, L.pleins);
        dit(!L.deborde.length, `${tag} : rien ne déborde du guide`, L.deborde);
        dit(!L.doublons.length, `${tag} : aucun ancien bloc URSSAF montré en double`, L.doublons);
        dit(L.pourquoi.every((p) => mots(p) <= 9), `${tag} : une phrase courte par étape (≤ 9 mots)`, L.pourquoi);
        if (W < 600) dit(L.cibles.every((c) => c.h >= 43.5), `${tag} : cibles ≥ 44 px au doigt`, L.cibles.filter((c) => c.h < 43.5));
        if (A.etat === 'pret') {
          dit(JSON.stringify(L.etapes.filter((e) => e !== 'manque')) === JSON.stringify(['montant', 'cotis', 'ou', 'declarer']), `${tag} : les étapes dans l'ordre fixe`, L.etapes);
          dit(L.ca === String(A.ca), `${tag} : le montant ${A.ca} c (la ligne publiée, période du ${YM})`, L.ca);
          dit(/tabular-nums/.test(L.tab), `${tag} : chiffres tabulaires`, L.tab);
          dit(/Ventes de marchandises \(BIC\)/.test(L.caseTxt), `${tag} : la case du formulaire nommée`, L.caseTxt);
          dit(L.copier === (A.ca / 100).toFixed(2).replace(/\.00$/, '').replace('.', ','), `${tag} : « Copier » copie le montant tel qu'il se tape`, L.copier);
          dit(L.sites > 1 ? L.sitesOuverts === 0 : L.sitesOuverts === L.sites, `${tag} : par site — un seul site montré tout de suite, plusieurs repliés`, { n: L.sites, vus: L.sitesOuverts });
          dit(!/\d/.test(L.replieTxt), `${tag} : « Par site » sans nombre nu (les logos à la place)`, L.replieTxt);
          // (17 déc., revue du coordinateur) sous le montant, le manque NOMMÉ en une ligne, compté sur les rangées de l'étape 2, qui y mène.
          if (A.manque) { const n = (String(L.couverture).match(/^(\d+) ventes?/) || [])[1];
            dit(L.manqueN > 0 ? Number(n) === L.manqueN && /pas encore dedans · voir 2$/.test(L.couverture.trim()) && (L.manqueSites ? new RegExp(`et ${L.manqueSites} sites?`).test(L.couverture) : true) : /pas encore dedans · voir 2$/.test(L.couverture.trim()),
              `${tag} : sous le montant, « N ventes pas encore dedans · voir 2 », N = l'étape 2`, { c: L.couverture, n: L.manqueN, s: L.manqueSites }); dit(L.couvVers === 'manque', `${tag} : la ligne mène à l'étape 2`, L.couvVers); }
          dit(L.sites !== 1 || L.valsSites.length === 0, `${tag} : un seul site ⇒ sa rangée sans montant (le total n'est jamais écrit deux fois)`, L.valsSites);
          dit(L.logos.length > 0 ? L.logos.every((x) => x.tuile && x.c >= 3) : true, `${tag} : le logo de chaque site sur sa tuile (celle de « Mes sites »), contraste ≥ 3:1`, L.logos);
          if (A.sites) dit(L.sites === A.sites, `${tag} : ${A.sites} sites dans le détail`, L.sites);
          dit(L.manque === !!A.manque, `${tag} : « Ce qui manque » ${A.manque ? 'montré' : 'caché'}`, L.manque);
          if (A.enLecture) dit(L.enLecture === String(A.enLecture) && L.estimeC === '9000' && L.adater == null && L.gestesManque === 0 && /^2 ventes reçues, date en lecture · \+ 90/.test(L.couverture.trim()) && L.ca === String(A.ca),
            `${tag} : ${A.enLecture} ventes en lecture NOMMÉES sous le montant, sans rangée ni geste, hors du montant`, L);
          if (A.adater) dit(L.adater === String(A.adater) && L.gestesManque >= 1, `${tag} : ${A.adater} ventes à dater, avec leur geste`, L);
          if (A.devise) dit(L.devise === String(A.devise), `${tag} : la vente eBay en autre devise est nommée, hors du total`, L.devise);
          dit(L.cotis === String(Math.round(A.ca * 0.124)), `${tag} : cotisations = montant × 12,4 %`, L.cotis);
          dit(/12,4/.test(L.taux) && /Micro/i.test(L.regime), `${tag} : le taux et le statut nommés`, [L.taux, L.regime]);
          dit(L.limite === LIMITE, `${tag} : la date limite ${LIMITE}`, L.limite);
          dit(L.lien === 'https://www.autoentrepreneur.urssaf.fr', `${tag} : le lien officiel`, L.lien);
          dit(L.declare === YM, `${tag} : « J'ai déclaré » porte le mois ${YM}`, L.declare);
        }
        if (A.confirme) {
          dit(L.confirme === A.confirme, `${tag} : la confirmation calme du mois déclaré`, L.confirme);
          dit(L.confTete && L.nConfirme === 1, `${tag} : période en cours ⇒ la confirmation en tête, écrite une fois`, { tete: L.confTete, n: L.nConfirme });
          dit(L.historique >= 1, `${tag} : l'historique des déclarations`, L.historique);
          dit(L.declare !== YM, `${tag} : pas de second « J'ai déclaré » pour le même mois`, L.declare);
        }
        if (A.etat === 'statut') dit(L.question && L.ca == null && L.cotis == null, `${tag} : la question du statut, aucun montant deviné`, L);
        if (A.etat === 'statut') dit(!L.plusStatut, `${tag} : pas de rangée « Mon statut » sous la question du statut (un geste, une fois)`);
        // La période en cours sans mois publié est « pas su » : « — » et la phrase en clair, jamais « Ouvre Ventes » (Ventes est lu).
        if (cle === 'declare') dit(!L.e5Bouton && L.e5Phrase && L.e5Phrase.vue && L.e5Phrase.t.length > 0, `${tag} : période en cours, étape 5 sans bouton ⇒ sa phrase (« Déclarable à partir du … ») reste VISIBLE`, L.e5Phrase);
        if (cle === 'declare') dit(!L.ventesEnCours && L.ca === '' && !!L.couverture, `${tag} : période en cours sans vente lue : « — » dit en clair, pas « Ouvre Ventes »`, { v: L.ventesEnCours, ca: L.ca, c: L.couverture });
        if (A.etat === 'rythme') {
          dit(L.rythmes === 2 && L.ca == null, `${tag} : la question du rythme (mois / trimestre), aucun rythme deviné`, L);
          // Son clic l'enregistre, une fois : le guide passe à la période du mois.
          await pg.locator('[data-dg-rythme="mensuel"]').first().click();
          await pg.waitForTimeout(1500);
          const L2 = await lire(pg);
          const f = await pg.evaluate(() => localStorage.getItem('vinted_urssaf_freq'));
          dit(f === '"mensuel"' && L2 && L2.etat === 'pret', `${tag} : « Par mois » enregistre le rythme et ouvre la période`, { f, etat: L2 && L2.etat });
          await pg.screenshot({ path: path.join(SHOTS, `${nom}-apres.png`), fullPage: true });
        }
        if (cle === 'partiel' || cle === 'devise') {
          // Le détail par site s'ouvre sur son toucher.
          const s = pg.locator('[data-dg-sites-ouvrir]').first();
          if (await s.count()) { await s.click(); await pg.waitForTimeout(400); }
          const n = await pg.evaluate(() => [...document.querySelectorAll('[data-dg-site]')].filter((x) => x.getClientRects().length).length);
          dit(n >= 1, `${tag} : « Par site » s'ouvre`, n);
          await pg.screenshot({ path: path.join(SHOTS, `${nom}-sites.png`), fullPage: true });
        }
        // Chaque étape seule (pour les regarder), au téléphone et à l'ordinateur en sombre.
        if (sombre && cle === 'partiel') {
          for (const e of ['montant', 'manque', 'cotis', 'ou', 'declarer']) { const el = await pg.$(`[data-dg-etape="${e}"]`); if (el) await el.screenshot({ path: path.join(SHOTS, `etape-${e}-${W}.png`) }).catch(() => {}); }
        }
        if (sombre && cle === 'declare') { const el = await pg.$('[data-dg-periode]'); if (el) await el.screenshot({ path: path.join(SHOTS, `etape-declare-confirme-${W}.png`) }).catch(() => {}); }
      } finally { await ctx.close(); }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(ko ? `\n❌ declarer-guide : ${ko} rouge(s), ${ok} vert(s) — captures ${SHOTS}` : `\n✅ declarer-guide : ${ok} verts — captures ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
