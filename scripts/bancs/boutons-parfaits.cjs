// ════════════════════════════════════════════════════════════════════════════
//  BANC — LES BOUTONS PARFAITS (15 déc., chantier « boutons-parfaits »).
//
//  Julien, 15 déc. : « Chaque bouton doit être méticuleusement bien travaillé, parce qu'après je vais rendre
//  l'application, on va être plutôt sur la version finale. »
//
//  Sur l'app RENDUE (le vrai `dist/`, base INVENTÉE `ecrans-verre-2.baseFiches()`, garde réseau : rien ne sort), il ouvre
//  les écrans principaux et les feuilles courantes — Aujourd'hui, Annonces, Ventes, Achats, Argent, Messages, Stock,
//  Paramètres (et ses premières sous-pages), Republier, Publier sur…, la fiche d'un article, Changer le prix, Compléter —
//  à 390 tactile et 1512, clair et sombre. Il reprend la mesure de `boutons-inventaire.cjs` (`mesurer` : la cible au doigt,
//  le contraste sur la pile VUE, le texte coupé, l'icône désalignée, le focus clavier, l'indisponible muet, le doublon, le
//  sans-nom, deux pleins) et ajoute ce qu'une passe « version finale » doit tenir :
//    B1 RECOUVREMENT : deux touchables VISIBLES (chacun au-dessus de tout en son centre) dont les boîtes se croisent
//       (> 2 px dans les deux sens) — la coque comprise (« Retour » de la barre, « Passer » d'une visite, actions de l'île) ;
//    B2 HAUTEURS INÉGALES : des boutons DESSINÉS (fond ou contour) côte à côte sur la même ligne, dans le même parent, qui
//       n'ont pas la même hauteur (± 1 px) ;
//    B3 RAYONS INÉGAUX : les mêmes, au même rang, qui n'ont pas le même arrondi (± 1 px, un rond reste un rond) ;
//    B4 RETOUR AU TOUCHER absent (D16 de l'inventaire : :active forcé ne change rien de visible) ;
//    B5 DEUX PLEINS sur un écran (D11) ;
//    B6 CIBLE < 44 au doigt (< 32 à la souris) (D1) ; B7 contraste (D4) ; B8 libellé coupé (D5) ; B9 icône désalignée (D6) ;
//    B10 focus invisible (D8) ; B11 indisponible muet (D9) ; B12 doublon (D14) ; B13 sans nom (D15) ;
//    B14 INDISPONIBLE QUI A L'AIR DISPONIBLE : un bouton dessiné, éteint, dont le fond et la couleur sont ceux qu'il
//       aurait allumé (une règle plus forte écrase l'état éteint : « Republier · 0 » plein d'encre, 15 déc.).
//  La typographie et l'échelle des rayons (D2, D3, D12 de l'inventaire) ne sont PAS jugées ici : elles appartiennent à
//  `typo-15.cjs` et au contrat v4 (l'échelle de l'inventaire date du 28 nov.).
//  Chaque défaut sort avec l'écran, la largeur, le thème, la classe et la boîte (jamais un libellé seul).
//  `ECRANS=a,b` `LARGEURS=390` `THEMES=clair` `SORTIE=dossier` (captures `ecrans/<écran>-<W>-<thème>.png`, rapport
//  `rapport.json`) ; `BANC_DIST=` juge un autre build. `MUTATION=recouvre|hauteur|retour|plein|eteint` : un défaut posé exprès
//  dans la page, le banc doit rougir (sa preuve qu'il sait voir).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const E = require('./ecrans-verre-2.cjs');
const { mesurer } = require('./boutons-inventaire.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-boutons-parfaits');
fs.mkdirSync(path.join(SORTIE, 'ecrans'), { recursive: true });
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const MUT = process.env.MUTATION || '';
const NUM_FICHE = '3102';
const ATTENTE = Number(process.env.ATTENTE || 2500);
const ev = (nom, detail) => ({ nom, detail });
const TOUS = [
  { cle: 'aujourdhui', url: '?tab=journee' },
  { cle: 'annonces', url: '?tab=annonces' },
  { cle: 'ventes', url: '?tab=ventes' },
  { cle: 'achats', url: '?tab=achats' },
  { cle: 'argent', url: '?tab=dashboard' },
  { cle: 'messages', url: '?tab=messages' },
  { cle: 'stock', url: '?tab=garage' },
  { cle: 'parametres', url: '?tab=settings', sousPages: true },
  // Republier : le geste de la feuille « ⋯ » au téléphone (maquette v4 47), « Choisir une action › Republier » à l'ordinateur.
  { cle: 'republier', url: '?tab=annonces', clics: { tel: ['[data-v4-rond="menu"]', '[data-ad-v4-geste="recreer"]'], ordi: ['[data-tt-ouvre="action"]', '[data-tt-action="recreer"]'] } },
  // Nouvel article (Publier) : la feuille de création d'un article.
  { cle: 'nouvel-article', url: '?tab=annonces', clics: { tel: ['[data-v4-rond="menu"]', '[data-eg-publier]'], ordi: ['[data-eg-publier]'] }, feuille: true },
  { cle: 'publier', url: '?tab=annonces', evt: ev('vrm:publier-ailleurs', { site: 'leboncoin' }) },
  { cle: 'fiche', url: '?tab=annonces', evt: ev('vrm:fiche-paire', NUM_FICHE) },
  { cle: 'changer-prix', url: '?tab=annonces', evt: ev('vrm:prix-partout', NUM_FICHE) },
  { cle: 'completer', url: '?tab=annonces', evt: ev('vrm:completer', { sujet: 'tout', num: '', lot: false, at: 1 }) },
];
const VOULUS = liste('ECRANS', TOUS.map((e) => e.cle).join(','));
const ECRANS = TOUS.filter((e) => VOULUS.includes(e.cle));

// ── Ce que l'inventaire ne mesure pas, DANS la page ─────────────────────────
function mesurerEnPlus({ tel, mut }) {
  const SEL = 'button, [role="button"], a[href], summary, [role="tab"], [role="switch"], [role="radio"]';
  const vis = (e) => {
    if (e.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
    if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = e.getBoundingClientRect();
    return r.width >= 4 && r.height >= 4 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  };
  const tous = [...document.querySelectorAll(SEL)].filter(vis).filter((e) => !(e.parentElement && e.parentElement.closest(SEL) && !e.matches('summary')));
  // Un touchable est « vu » s'il est au-dessus de tout en son centre (dans la fenêtre).
  const vu = (e) => { const r = e.getBoundingClientRect(); const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)); const t = document.elementFromPoint(x, y); return !!t && (e === t || e.contains(t)); };
  const nom = (e) => { const c = typeof e.className === 'string' ? e.className.split(/\s+/).filter(Boolean).slice(0, 2).join('.') : ''; return e.tagName.toLowerCase() + (c ? '.' + c : '') + ' « ' + (e.getAttribute('aria-label') || e.innerText || e.getAttribute('title') || '').replace(/\s+/g, ' ').trim().slice(0, 28) + ' »'; };
  // La COUCHE d'un touchable : le premier ancêtre posé (fixe, collant) ou qui défile. Une barre d'onglets fixe et une
  // rangée de la liste qui défile dessous ne sont pas dans la même couche.
  const couche = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.position === 'fixed' || cs.position === 'sticky') return p; if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) return p; } return null; };
  let mutPosee = false;
  // Mutation « recouvre » : un touchable B posé en travers du coin haut-gauche d'un touchable A de la MÊME couche
  // (le centre de A reste visible : les deux restent « vus »).
  if (mut === 'recouvre') {
    const cand = tous.filter(vu);
    for (const a of cand) {
      const b = cand.find((x) => x !== a && !x.contains(a) && !a.contains(x) && couche(x) === couche(a));
      if (!b) continue;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      if (ra.width < 12 || ra.height < 12) continue;
      b.style.position = 'relative'; b.style.zIndex = '99999';
      b.style.left = (ra.left + ra.width / 3 - rb.right) + 'px'; b.style.top = (ra.top + ra.height / 3 - rb.bottom) + 'px';
      mutPosee = true; break;
    }
  }
  const vus = tous.filter(vu);
  const fautes = [];
  // B1 recouvrement.
  for (let i = 0; i < vus.length; i++) for (let j = i + 1; j < vus.length; j++) {
    const a = vus[i], b = vus[j]; if (a.contains(b) || b.contains(a)) continue;
    // Une barre posée (fixe ou collante : onglets, barre de titre, plein collé) passe AU-DESSUS du contenu qui défile :
    // c'est voulu. Seuls deux touchables de la MÊME couche qui se croisent sont un défaut.
    if (couche(a) !== couche(b)) continue;
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    const dx = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), dy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
    if (dx > 2 && dy > 2) fautes.push({ d: 'B1', quoi: `${nom(a)} ${Math.round(ra.width)}×${Math.round(ra.height)} @${Math.round(ra.left)},${Math.round(ra.top)} ⟂ ${nom(b)} ${Math.round(rb.width)}×${Math.round(rb.height)} @${Math.round(rb.left)},${Math.round(rb.top)} (${Math.round(dx)}×${Math.round(dy)} px)` });
  }
  // B2 / B3 : des boutons DESSINÉS, frères, sur la même ligne.
  const rgba = (s) => { const m = String(s || '').match(/rgba?\(([^)]+)\)/); if (!m) return 0; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return p.length > 3 ? p[3] : 1; };
  const dessine = (e) => { const cs = getComputedStyle(e); const cadre = ['Top', 'Right', 'Bottom', 'Left'].every((k) => cs['border' + k + 'Style'] !== 'none' && parseFloat(cs['border' + k + 'Width']) > 0 && rgba(cs['border' + k + 'Color']) > 0.05); return rgba(cs.backgroundColor) > 0.05 || cadre || (cs.backgroundImage && cs.backgroundImage !== 'none'); };
  const boutons = vus.filter((e) => e.matches('button, [role="button"], a[href]') && dessine(e));
  // Mutation « hauteur » : un bouton dessiné qui a un frère dessiné SUR SA LIGNE perd 8 px.
  if (mut === 'hauteur') {
    const centre = (e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; };
    const groupe = boutons.find((e) => boutons.some((f) => f !== e && f.parentElement === e.parentElement && Math.abs(centre(f) - centre(e)) <= 4));
    if (groupe) { const h = groupe.getBoundingClientRect().height - 8; for (const k of ['min-height', 'height', 'max-height']) groupe.style.setProperty(k, h + 'px', 'important'); mutPosee = true; }
  }
  const parParent = new Map();
  for (const e of boutons) { const p = e.parentElement; if (!p) continue; (parParent.get(p) || parParent.set(p, []).get(p)).push(e); }
  for (const [, bs] of parParent) {
    if (bs.length < 2) continue;
    // Les rangées de la même ligne (centre vertical à ± 4 px).
    const lignes = [];
    for (const e of bs) { const r = e.getBoundingClientRect(); const c = r.top + r.height / 2; const l = lignes.find((x) => Math.abs(x.c - c) <= 4); if (l) l.els.push(e); else lignes.push({ c, els: [e] }); }
    for (const l of lignes) {
      if (l.els.length < 2) continue;
      const hs = l.els.map((e) => e.getBoundingClientRect().height);
      if (Math.max(...hs) - Math.min(...hs) > 1.5) fautes.push({ d: 'B2', quoi: l.els.map((e) => `${nom(e)} h${Math.round(e.getBoundingClientRect().height)}`).join(' · ') });
      const ray = l.els.map((e) => { const r = e.getBoundingClientRect(); const v = parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0; return v >= Math.min(r.width, r.height) / 2 - 1 ? 'rond' : Math.round(v); });
      if (new Set(ray.map(String)).size > 1) fautes.push({ d: 'B3', quoi: l.els.map((e, i) => `${nom(e)} r${ray[i]}`).join(' · ') });
    }
  }
  // B14 · Un bouton INDISPONIBLE qui a l'air disponible : il porte le fond d'un bouton PLEIN allumé posé au même endroit
  // (une sonde `.n-bouton[data-n-variante="plein"]` glissée dans son parent le temps d'une lecture) — une règle plus
  // forte a écrasé l'état éteint. Un éteint gris, pâle ou transparent n'est pas jugé ici (B11 juge sa raison).
  // (la mutation ne compte comme posée que si l'élément touché est bien jugé : sinon « rien posé », code 2)
  if (mut === 'eteint') { const b = vus.find((e) => e.matches('button') && (e.disabled || e.getAttribute('aria-disabled') === 'true') && e.parentElement); if (b) { const so = document.createElement('button'); so.className = 'n-bouton'; so.setAttribute('data-n-variante', 'plein'); so.textContent = 'x'; b.parentElement.append(so); b.style.setProperty('background', getComputedStyle(so).backgroundColor, 'important'); b.style.setProperty('opacity', '1', 'important'); b.style.setProperty('filter', 'none', 'important'); so.remove(); b.setAttribute('data-banc-eteint', '1'); } }
  for (const e of vus) {
    if (!e.matches('button, [role="button"]') || !e.parentElement) continue;
    if (!(e.disabled === true || e.getAttribute('aria-disabled') === 'true')) continue;
    const so = document.createElement('button'); so.className = 'n-bouton'; so.setAttribute('data-n-variante', 'plein'); so.textContent = 'x';
    e.parentElement.append(so); const plein = getComputedStyle(so).backgroundColor; so.remove();
    const cse = getComputedStyle(e); const fond = cse.backgroundColor;
    // Pâli (opacité ou filtre) : il a l'air éteint, même sur le fond d'un plein.
    let pale = false; for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (parseFloat(c.opacity) < 0.7 || /opacity|grayscale|saturate|brightness/.test(c.filter)) { pale = true; break; } if (x === e.parentElement) break; }
    if (rgba(plein) > 0.5 && fond === plein && !pale) { fautes.push({ d: 'B14', quoi: `${nom(e)} : indisponible, mais du fond d'un plein allumé (${fond})` }); if (e.hasAttribute('data-banc-eteint')) mutPosee = true; }
  }
  return { fautes, nVus: vus.length, mutPosee };
}

// L'écran est POSÉ quand le nombre de touchables visibles n'a pas bougé pendant 1,5 s (au plus 20 s) : sur une machine
// chargée, 2,8 s ne suffisaient pas (Ventes mesurée avec 1 bouton).
async function stable(pg) {
  let avant = -1, depuis = Date.now(); const fin = Date.now() + 20000;
  while (Date.now() < fin) {
    const n = await pg.evaluate(() => [...document.querySelectorAll('button, [role="button"], a[href]')].filter((e) => e.getClientRects().length).length).catch(() => -2);
    if (n !== avant) { avant = n; depuis = Date.now(); } else if (Date.now() - depuis > 1500 && n > 0) return;
    await pg.waitForTimeout(250);
  }
}

async function ouvrirEcran(nav, W, sombre, ec) {
  const o = await P.ouvrir(nav, { W, sombre, b: E.baseFiches(), url: '/' + ec.url, api: B.apiVolume });
  await o.pg.evaluate(() => { try { localStorage.setItem('vrm_design_v2', '1'); } catch (_) {} });
  // Rechargé À SON ADRESSE (l'app retire `?tab=` et `vue=` de la barre d'adresse : un simple rechargement perdait la vue
  // « Republier » et rouvrait Annonces).
  await o.pg.goto(new URL('/' + ec.url, o.pg.url()).href, { waitUntil: 'domcontentloaded' });
  await P.pret(o.pg);
  await stable(o.pg);
  // Les feuilles et pages poussées : l'événement est rejoué tant que rien ne s'est ouvert (l'écouteur de l'app peut se
  // poser après le premier envoi sur une machine chargée) ; un écran mesuré sans sa feuille ne prouverait rien.
  const ouvert = () => o.pg.evaluate(() => [...document.querySelectorAll('[role="dialog"], [aria-modal="true"], .n-feuille, .n-poussee, [data-fiche-paire], .nf')].some((d) => d.getClientRects().length && getComputedStyle(d).visibility !== 'hidden')).catch(() => false);
  if (ec.clics) {
    for (const sel of ec.clics[W < 600 ? 'tel' : 'ordi']) {
      const l = o.pg.locator(sel).filter({ visible: true }).first();
      try { await l.waitFor({ state: 'visible', timeout: 10000 }); } catch (_) { throw new Error(`${ec.cle} : « ${sel} » introuvable`); }
      await l.click({ timeout: 15000 }); await o.pg.waitForTimeout(1200);
    }
    await stable(o.pg);
    if (ec.feuille && !(await ouvert())) throw new Error('la feuille ' + ec.cle + ' ne s’est pas ouverte');
  } else if (ec.evt) {
    for (let k = 0; k < 4 && !(await ouvert()); k++) { await o.pg.evaluate((x) => window.dispatchEvent(new CustomEvent(x.nom, { detail: x.detail })), ec.evt); await o.pg.waitForTimeout(ATTENTE); }
    if (!(await ouvert())) throw new Error('la feuille ' + ec.cle + ' ne s’est pas ouverte');
  } else {
    // Un écran principal se mesure sans feuille passagère par-dessus (un message, une bulle d'accueil).
    for (let k = 0; k < 16 && (await ouvert()); k++) await o.pg.waitForTimeout(250);
  }
  await o.pg.evaluate(() => { for (const t of document.querySelectorAll('.vrm-toast')) t.click(); }).catch(() => {});
  await stable(o.pg);
  return o;
}

const NOMS = { B1: 'recouvrement', B2: 'hauteurs inégales', B3: 'rayons inégaux', B4: 'aucun retour au toucher', B5: 'deux pleins', B6: 'cible petite', B7: 'contraste', B8: 'libellé coupé', B9: 'icône désalignée', B10: 'focus invisible', B11: 'indisponible muet', B12: 'doublon', B13: 'sans nom', B14: 'indisponible qui a l’air disponible' };
const DE_INVENTAIRE = { D1: 'B6', D4: 'B7', D5: 'B8', D6: 'B9', D8: 'B10', D9: 'B11', D14: 'B12', D15: 'B13', D16: 'B4' };
// Une RANGÉE (une ligne de liste qui se touche en entier) n'est jugée que sur ce qui la concerne.
const POUR_RANGEE = new Set(['D1', 'D4', 'D8', 'D9', 'D15', 'D16']);

async function releve(o, nom, W, th, tel) {
  const pg = o.pg;
  await pg.keyboard.press('Tab').catch(() => {});
  await pg.keyboard.press('Shift+Tab').catch(() => {});
  // Le focus « au repos » se lit sans focus : un bouton déjà focalisé (la croix d'une feuille qui prend le focus à
  // l'ouverture) aurait le même style au repos et au focus, et passerait pour « focus invisible ».
  await pg.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); }).catch(() => {});
  // La capture d'abord : la mesure amène chaque bouton hors de la fenêtre au centre (une feuille qui défile reste défilée).
  await pg.screenshot({ path: path.join(SORTIE, 'ecrans', `${nom}-${W}-${th}.png`) }).catch(() => {});
  // Mutation « plein » : trois boutons visibles de plus deviennent des pleins (l'écran en a alors au moins deux).
  let mutPosee = false;
  if (MUT === 'plein') mutPosee = await pg.evaluate(() => { const COQUE = '.n-onglets, .n-laterale, .n-barre-titre, .vrm-mobile-nav, .vrm-atelier-rail, .vrm-toasts, .n-toast'; const dlg = [...document.querySelectorAll('[role="dialog"], [aria-modal="true"], .n-feuille, .n-poussee, .vrm-sheet, dialog[open]')].filter((d) => d.getClientRects().length); const racine = dlg[0] || document.querySelector('#vrm-contenu, .vrm-main') || document.body; const b = [...racine.querySelectorAll('button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.top >= 0 && r.bottom <= innerHeight && !e.closest(COQUE) && !e.closest('[hidden], [inert], [aria-hidden="true"]'); }).slice(0, 3); for (const e of b) { e.classList.add('sb-btn-plein'); e.setAttribute('data-n-variante', 'plein'); } return b.length >= 2; });
  if (MUT === 'retour') mutPosee = true;
  if (MUT === 'retour') await pg.addStyleTag({ content: '#vrm-contenu button, .vrm-main button, #vrm-contenu [role="button"], .vrm-main [role="button"], #vrm-contenu button *, .vrm-main button * { transition: none !important; } #vrm-contenu button:active, .vrm-main button:active, #vrm-contenu button:hover, .vrm-main button:hover { all: revert-layer; }' });
  const m = await pg.evaluate(mesurer, { tel, mut: '' });
  const plus = await pg.evaluate(mesurerEnPlus, { tel, mut: MUT });
  mutPosee = mutPosee || plus.mutPosee;
  // B4 (D16) : l'appui forcé (:active + :hover) doit changer quelque chose de visible.
  try {
    const cdp = await pg.context().newCDPSession(pg);
    await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
    await pg.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' }).catch(() => {});
    const f = () => pg.evaluate(() => { const o = {}; for (const e of document.querySelectorAll('[data-banc-bouton]')) { const g = (x) => { if (!x) return ''; const c = getComputedStyle(x), a = getComputedStyle(x, '::after'), b = getComputedStyle(x, '::before'); return [c.backgroundColor, c.backgroundImage, c.transform, c.scale, c.translate, c.filter, c.opacity, c.boxShadow, c.color, c.outlineStyle, c.borderColor, a.opacity, a.backgroundColor, b.opacity, b.backgroundColor].join('|'); }; o[e.getAttribute('data-banc-bouton')] = g(e) + '#' + g(e.firstElementChild) + '#' + g(e.firstElementChild && e.firstElementChild.firstElementChild); } return o; });
    const repos = await f();
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
    const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-banc-bouton]' });
    for (const id of nodeIds.slice(0, 90)) {
      const at = (await cdp.send('DOM.getAttributes', { nodeId: id })).attributes; const k = at[at.indexOf('data-banc-bouton') + 1];
      const b = m.boutons.find((x) => String(x.idx) === k); if (!b || b.indispo) continue;
      await cdp.send('CSS.forcePseudoState', { nodeId: id, forcedPseudoClasses: ['active', 'hover'] });
      const appui = (await f())[k];
      await cdp.send('CSS.forcePseudoState', { nodeId: id, forcedPseudoClasses: [] });
      b.d = b.d.filter((x) => x !== 'D16'); if (appui === repos[k]) b.d.push('D16');
    }
    await cdp.detach().catch(() => {});
  } catch (e) { m.erreurB4 = String(e.message || e).slice(0, 120); }
  // Un CHOIX (segment, pilule de filtre, onglet de navigation, radio) n'est pas une action : « Année » de la navigation
  // d'Argent et « Année » de la période d'un graphique ne sont pas un doublon.
  const choix = new Set(await pg.evaluate(() => [...document.querySelectorAll('[data-banc-bouton]')].filter((e) => e.matches('[aria-pressed], [aria-selected], [aria-current], [aria-checked], [role="tab"], [role="radio"], .n-segmente-choix, .n-v3-pilule, .n-onglet, .n-puce')).map((e) => e.getAttribute('data-banc-bouton'))));
  const fautes = [...plus.fautes];
  if (m.pleins > 1) fautes.push({ d: 'B5', quoi: `${m.pleins} boutons pleins` });
  for (const b of m.boutons) for (const d of b.d) {
    const k = DE_INVENTAIRE[d]; if (!k) continue;
    // Une ligne de liste (large ou sur plusieurs lignes : une conversation, une vente) coupe son aperçu EXPRÈS.
    const ligne = b.rangee || b.w > 280 || b.h > 60;
    if (ligne && !POUR_RANGEE.has(d)) continue;
    // Un bouton INDISPONIBLE n'a pas d'exigence de contraste (WCAG 1.4.3) : sa raison est jugée (B11), pas son gris.
    if (d === 'D4' && b.indispo) continue;
    if (d === 'D14' && choix.has(String(b.idx))) continue;
    fautes.push({ d: k, quoi: `${b.tag}.${b.cls} « ${b.txt.slice(0, 30)} » ${b.w}×${b.h}${d === 'D4' ? ' ' + b.contraste + ':1' : ''}` });
  }
  return { ecran: nom, W, theme: th, n: m.boutons.length, nVus: plus.nVus, erreurs: o.erreurs.slice(0, 5), fautes, mutPosee };
}

// Un écran qui ne rend pas la main en 4 min (machine saturée, navigateur figé) est rejoué sur un navigateur neuf.
const borne = (p, quoi) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error(quoi + ' : plus de 4 min')), Number(process.env.BORNE_MS || 240000)).unref())]);

if (require.main === module) (async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const lancer = () => P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  let nav = await lancer(); let ouvertures = 0;
  const frais = async () => { if (!nav.isConnected() || ouvertures >= 10) { try { await nav.close(); } catch (_) {} nav = await lancer(); ouvertures = 0; } ouvertures++; return nav; };
  const resultats = [];
  const ecrire = () => fs.writeFileSync(path.join(SORTIE, 'rapport.json'), JSON.stringify(resultats, null, 1));
  const dire = (r) => console.log(`${r.fautes.length ? '❌' : '✅'} ${r.ecran} ${r.W} ${r.theme} : ${r.n} boutons jugés, ${r.fautes.length} défaut(s)${r.erreurs.length ? ' · erreurs JS ' + r.erreurs.join(' / ') : ''}`);
  try {
    for (const W of LARGEURS) for (const th of THEMES) for (const ec of ECRANS) {
      const tel = W < 600; const sombre = th === 'sombre';
      const depart = resultats.length;
      for (let essai = 0; essai < 2; essai++) {
        let o;
        resultats.length = depart;
        try {
          o = await borne(ouvrirEcran(await frais(), W, sombre, ec), 'ouverture');
          const r = await borne(releve(o, ec.cle, W, th, tel), 'mesure'); resultats.push(r); ecrire(); dire(r);
          if (ec.sousPages) {
            const SEL_SOUS = '#vrm-contenu .n-rangee[data-n-fin="chevron"], #vrm-contenu [data-reglages-entree], #vrm-contenu [data-param-section], #vrm-contenu .v2-pm-rangee, #vrm-contenu .vrm-pm-cat-ligne';
            const n = await o.pg.evaluate((sel) => [...document.querySelectorAll(sel)].filter((x) => x.getClientRects().length).length, SEL_SOUS);
            for (let i = tel ? 0 : 1; i < Math.min(n, Number(process.env.MAX_SOUS || 4)); i++) {
              const o2 = await ouvrirEcran(await frais(), W, sombre, ec);
              const cible = o2.pg.locator(SEL_SOUS).nth(i);
              const nomSous = ((await cible.innerText().catch(() => '')) || String(i)).split('\n')[0].trim().toLowerCase().replace(/[^a-z0-9àâçéèêëîïôûùüÿœ]+/g, '-').slice(0, 24);
              await cible.click({ timeout: 4000 }).catch(() => {}); await o2.pg.waitForTimeout(ATTENTE);
              const r2 = await borne(releve(o2, 'parametres.' + nomSous, W, th, tel), 'mesure'); resultats.push(r2); ecrire(); dire(r2);
              await o2.ctx.close().catch(() => {});
            }
          }
          await o.ctx.close().catch(() => {});
          break;
        } catch (e) {
          console.log(`${essai ? '❌' : '↻'} ${ec.cle} ${W} ${th} : ${String(e.message || e).slice(0, 160)}`);
          if (o) await o.ctx.close().catch(() => {}); ouvertures = 99;
          if (essai) resultats.push({ ecran: ec.cle, W, theme: th, n: 0, erreurs: ['ouverture : ' + String(e.message || e).slice(0, 120)], fautes: [{ d: 'ouverture', quoi: 'écran pas mesuré' }] });
        }
      }
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  ecrire();
  const lignes = [];
  for (const r of resultats) for (const f of r.fautes) lignes.push(`${r.ecran} ${r.W} ${r.theme} · ${f.d} ${NOMS[f.d] || ''} — ${f.quoi}`);
  const uniques = [...new Set(lignes)];
  const parD = {}; for (const r of resultats) for (const f of r.fautes) parD[f.d] = (parD[f.d] || 0) + 1;
  const erreursJS = resultats.filter((r) => r.erreurs && r.erreurs.length);
  console.log(`\n${resultats.length} écrans mesurés · défauts ${JSON.stringify(parD)} · sorties ${SORTIE}`);
  if (uniques.length) console.log(uniques.slice(0, 150).map((x) => '  · ' + x).join('\n'));
  // Une mutation qui n'a rien pu poser ne prouve rien : le banc le dit et sort en erreur (jamais « vert » en silence).
  if (MUT && !resultats.some((r) => r.mutPosee)) { console.log(`\n⚠️ MUTATION=${MUT} : rien n'a pu être posé sur ces écrans — choisir un écran où elle s'applique (ECRANS=…).`); process.exitCode = 2; return; }
  if (uniques.length || erreursJS.length) { console.log(`\n❌ ${uniques.length} défaut(s) de bouton${erreursJS.length ? `, ${erreursJS.length} écran(s) avec erreur JS` : ''}`); process.exitCode = 1; }
  else console.log('\n✅ Chaque bouton tient : aucun recouvrement, mêmes hauteurs et arrondis côte à côte, retour au toucher, un seul plein, cibles, contraste, libellés entiers, focus, raisons, noms.');
})();

module.exports = { mesurerEnPlus, TOUS, ouvrirEcran, stable };
