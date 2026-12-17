process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  SANS CONTOURS, LES « ⋯ » PAREILS, LE BLOC DES NUMÉROS PÉRIMÉS (17 déc., revue « tout »)
//
//  La nuit (le réglage « comme Julien », _comme-julien.cjs), une revue en lecture seule a vu des contours partout : un filet
//  hérité (#26262B, et le `--pr-filet` de 1 px de la passe premium) autour des cartes d'Argent, de la bulle « Ventes en cours
//  de lecture », de chaque étape du volet d'une vente à l'ordinateur, de l'entrée active de la barre latérale, de la case
//  choisie d'Achats (anneau blanc de 2 px), des champs de recherche et du champ du scanner ; trois styles de feuille « ⋯ » ;
//  un bloc « numéros peut-être faux » à l'ancien style. Ce banc JUGE, sur l'app rendue (styles CALCULÉS) :
//
//   B1 (390) Argent : aucune carte de l'écran n'a de contour (bord ou ombre-anneau) ; la bulle d'état de lecture non plus.
//   B2 (390) Achats : la case choisie n'a pas d'anneau (box-shadow) mais un fond différent des autres cases.
//   B3 (390) le scanner : le champ qui prend le focus seul n'a ni outline ni anneau ; son cadre n'a pas de bord.
//   F1 (390) le « ⋯ » d'Argent : la feuille de Ventes (`.n-v4a-feuille`, titre à gauche ≥ 22 px), groupes sans contour, une
//       icône par rangée, toutes différentes, aucune phrase coupée par « … ».
//   F2 (390) le « Plus » d'un article (Annonces) : même feuille ; chaque rangée a son icône, aucune icône deux fois ; une raison
//       d'extinction n'est pas répétée sur plusieurs rangées (elle est en en-tête du groupe).
//   F3 (390) le « ⋯ » d'Annonces : « Prix d'achat à compléter » ne dessine plus le « $ ».
//   F5 (390) le « ⋯ » d'Annonces : « Relire maintenant » n'a pas l'icône de « Republier » ; plus de rangée « Menu »
//       (le rond grille de la tête y mène).
//   F4 (390) Alertes : même feuille ; la carte dit UNE phrase (pas qu'un bouton) et n'a pas de contour.
//   P1 (390) le bloc « numéros peut-être faux » : aucun contour, une phrase visible, « Pourquoi ? » replié, UN bouton ≥ 44 px.
//   D1 (1512) la barre latérale : l'entrée active n'a pas d'anneau.
//   D2 (1512) le volet d'une vente : les étapes de « Où en est le colis » sont dans UNE surface (le groupe a le fond, ses rangées
//       n'en ont pas), aucun contour sur le groupe ni ses rangées ; « Annonce » et « Achat » de même.
//   D3 (1512) les champs de recherche (Ventes) : aucun contour.
//
//  Doit être ROUGE sur le code d'avant (BANC_DIST=<dist d'avant>) et vert après. Un banc ne meurt pas, il rapporte.
//  SHOTS=<dossier> : les captures (390-…png, 1512-…png).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0, ok = 0;
const dit = (vrai, quoi, detail = '') => { if (vrai) { ok++; console.log('  ✅ ' + quoi); } else { ko++; console.log('  ❌ ' + quoi + (detail ? '  — ' + String(detail).slice(0, 400) : '')); } };

// Le contour d'un élément, CALCULÉ : un bord visible (largeur > 0, style ≠ none, couleur non transparente) ou une ombre-anneau
// (étalement ≥ 1 px sans flou, ou une ombre `inset` de même forme) de couleur non transparente. `cotes` : les côtés à juger.
function CONTOUR() {
  return function contour(e, cotes = ['Top', 'Right', 'Bottom', 'Left']) {
    const s = getComputedStyle(e);
    const alpha = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return 0; const p = m[1].split(/[ ,/]+/).filter(Boolean); return p[3] !== undefined ? parseFloat(p[3]) : 1; };
    const out = [];
    for (const k of cotes) { const w = parseFloat(s['border' + k + 'Width']); if (w > 0 && s['border' + k + 'Style'] !== 'none' && alpha(s['border' + k + 'Color']) > 0.05) out.push('bord ' + k + ' ' + w + 'px ' + s['border' + k + 'Color']); }
    const ombres = String(s.boxShadow || 'none') === 'none' ? [] : s.boxShadow.split(/,(?![^(]*\))/);
    for (const o of ombres) {
      const c = (o.match(/rgba?\([^)]+\)/) || [''])[0]; const n = o.replace(c, '').trim().split(/\s+/).filter((x) => /px$/.test(x)).map(parseFloat);
      const [x = 0, y = 0, flou = 0, etal = 0] = n;
      if (alpha(c) > 0.05 && flou === 0 && x === 0 && y === 0 && etal >= 0.5) out.push('anneau ' + o.trim());
    }
    if (parseFloat(s.outlineWidth) > 0 && s.outlineStyle !== 'none' && alpha(s.outlineColor) > 0.05) out.push('outline ' + s.outlineWidth + ' ' + s.outlineColor);
    return out;
  };
}
const vus = (sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; })`;
const juger = (pg, sel, cotes) => pg.evaluate(({ sel, cotes, f }) => { const contour = eval('(' + f + ')')(); const l = eval(sel); return l.map((e) => ({ qui: (e.className && e.className.baseVal === undefined ? String(e.className) : '').slice(0, 50) + ' «' + (e.innerText || '').replace(/\s+/g, ' ').slice(0, 30) + '»', c: contour(e, cotes || undefined) })).filter((x) => x.c.length); }, { sel: vus(sel), cotes, f: CONTOUR.toString() });
const clicVu = (sel) => `(() => { const b = ${vus(sel)}; if (b[0]) b[0].click(); return b.length; })()`;
const shot = async (pg, W, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${W}-${nom}.png`) }).catch(() => {}); };
const aller = async (o, tab, attente = 6000) => { await o.pg.goto(`${URL()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg); await o.pg.waitForTimeout(attente); };
const fermer = async (pg) => { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(800); };

// Une feuille « ⋯ » : la classe, le titre, les groupes, les icônes, les phrases coupées.
const feuille = (pg, sel) => pg.evaluate(({ sel, f }) => {
  const contour = eval('(' + f + ')')();
  const fe = [...document.querySelectorAll(sel)].find((e) => e.getBoundingClientRect().width > 0);
  if (!fe) return null;
  const t = fe.querySelector('.n-feuille-titre'); const ts = t ? getComputedStyle(t) : null;
  const groupes = [...fe.querySelectorAll('.n-groupe-carte, .n-v4a-g, .n-v3-liste, .n-v4a-liste')].filter((e) => e.getBoundingClientRect().width > 0);
  const rangees = [...fe.querySelectorAll('.n-groupe-carte > .n-rangee, .n-v4a-r')].filter((e) => e.getBoundingClientRect().width > 0);
  const icones = rangees.map((r) => { const svg = r.querySelector('.n-rangee-icone svg, .n-v4a-ic svg'); return svg ? svg.innerHTML.replace(/\s+/g, ' ').trim() : ''; });
  const sous = rangees.map((r) => { const s = r.querySelector('.n-rangee-sous, .n-rangee-sous-texte'); return s ? s.innerText.trim() : ''; }).filter(Boolean);
  const coupees = [...fe.querySelectorAll('*')].filter((e) => { if (!e.childNodes.length || !e.getBoundingClientRect().width) return false; const s = getComputedStyle(e); return (s.textOverflow === 'ellipsis' || s.webkitLineClamp !== 'none') && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2); }).map((e) => e.innerText.slice(0, 50));
  return {
    v4a: fe.classList.contains('n-v4a-feuille'),
    titre: t ? { texte: t.innerText, align: ts.textAlign, taille: parseFloat(ts.fontSize), gauche: Math.round(t.getBoundingClientRect().left - fe.getBoundingClientRect().left) } : null,
    contours: groupes.map((g) => contour(g)).filter((c) => c.length),
    n: rangees.length, icones, sous, coupees,
    titres: rangees.map((r) => (r.querySelector('.n-rangee-titre, .n-v4a-t') || r).innerText.trim()),
  };
}, { sel, f: CONTOUR.toString() });

async function telephone(nav) {
  const W = 390; console.log('\n── 390 (iPhone, sombre, comme Julien) ──');
  const B = require('./_base-messages-stock.cjs');
  const o = await P.ouvrir(nav, { W, sombre: true, dsf: 2, b: J.base(), url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) });
  try {
    // B1 · Argent
    await aller(o, 'compta', 8000); await shot(o.pg, W, 'argent');
    const cartesArgent = await juger(o.pg, '.vrm-main .n-v4-rep, .vrm-main .n-groupe-carte, .vrm-main .n-groupe-carte > *, .vrm-main .n-carte, .vrm-etat-lecture');
    dit(cartesArgent.length === 0, 'B1 Argent : aucune carte, aucune bulle d\'état n\'a de contour', JSON.stringify(cartesArgent.slice(0, 4)));
    await o.pg.locator('.vrm-main button:has-text("Déclarer")').first().click({ timeout: 6000 }).catch(() => {}); await o.pg.waitForTimeout(3000);
    await shot(o.pg, W, 'argent-declarer');
    const bulle = await juger(o.pg, '.vrm-etat-lecture, .vrm-main .n-groupe-carte > *');
    dit(bulle.length === 0, 'B1 Argent → Déclarer : « Ventes en cours de lecture » et les cartes sans contour', JSON.stringify(bulle.slice(0, 4)));

    // F1 · le « ⋯ » d'Argent
    await aller(o, 'compta', 8000);
    await o.pg.evaluate(clicVu('[data-v4-rond=menu]')); await o.pg.waitForTimeout(2500); await shot(o.pg, W, 'argent-menu');
    const fa = await feuille(o.pg, '[data-arg-v4-feuille]');
    dit(!!fa && fa.v4a && fa.titre && fa.titre.align !== 'center' && fa.titre.taille >= 22 && fa.titre.gauche <= 40, 'F1 « ⋯ » d\'Argent : la feuille de Ventes (grand titre à gauche)', JSON.stringify(fa && { v4a: fa.v4a, titre: fa.titre }));
    dit(!!fa && fa.contours.length === 0, 'F1 « ⋯ » d\'Argent : groupes sans contour', JSON.stringify(fa && fa.contours.slice(0, 3)));
    const iconesA = fa ? fa.icones.filter((x, i) => !/À régler|To settle/.test(fa.titres[i] || '') && !(fa.titres[i] || '').match(/^Clôturer/)) : [];
    dit(!!fa && fa.n > 0 && fa.icones.every(Boolean), 'F1 « ⋯ » d\'Argent : chaque rangée a son icône', JSON.stringify(fa && fa.titres.filter((_, i) => !fa.icones[i])));
    dit(!!fa && new Set(iconesA).size === iconesA.length, 'F1 « ⋯ » d\'Argent : aucune icône deux fois', JSON.stringify(fa && fa.titres));
    dit(!!fa && fa.coupees.length === 0, 'F1 « ⋯ » d\'Argent : aucune phrase coupée par « … »', JSON.stringify(fa && fa.coupees));
    await fermer(o.pg);

    // B2 · Achats
    await aller(o, 'achats', 8000); await shot(o.pg, W, 'achats');
    const tuiles = await o.pg.evaluate(({ f }) => { const contour = eval('(' + f + ')')(); const l = [...document.querySelectorAll('.vrm-main .n-v3-tuile')].filter((e) => e.getBoundingClientRect().width > 0);
      const a = l.find((e) => e.classList.contains('is-actif')); const b = l.find((e) => !e.classList.contains('is-actif'));
      return a ? { anneau: contour(a), fondA: getComputedStyle(a).backgroundColor, fondB: b ? getComputedStyle(b).backgroundColor : '' } : null; }, { f: CONTOUR.toString() });
    dit(!!tuiles && tuiles.anneau.length === 0, 'B2 Achats : la case choisie n\'a pas d\'anneau', JSON.stringify(tuiles));
    dit(!!tuiles && tuiles.fondA !== tuiles.fondB, 'B2 Achats : la case choisie se voit par son fond', JSON.stringify(tuiles));

    // B3 · le scanner (rond 0 d'Aujourd'hui)
    await aller(o, 'journee', 4000);
    await o.pg.evaluate(clicVu('[data-v4-rond]')); await o.pg.waitForTimeout(3000); await shot(o.pg, W, 'scanner');
    const champ = await juger(o.pg, '[data-scan-r-saisie], .vrm-rtv-saisie');
    const focus = await o.pg.evaluate(() => !!document.activeElement && document.activeElement.matches('[data-scan-r-saisie]'));
    dit(focus && champ.length === 0, 'B3 scanner : le champ (focus pris seul) sans outline ni anneau, son cadre sans bord', JSON.stringify({ focus, champ }));
    await fermer(o.pg);

    // F2 · le « Plus » d'un article ; F3 · le « ⋯ » d'Annonces
    await aller(o, 'journee', 2000);
    await o.pg.locator('nav[data-n-onglets] button:has-text("Annonces")').first().click({ timeout: 6000 }).catch(() => {}); await o.pg.waitForTimeout(12000);
    await o.pg.evaluate(clicVu('[data-ad-gestes]')); await o.pg.waitForTimeout(2500); await shot(o.pg, W, 'annonces-gestes');
    const fg = await feuille(o.pg, '[data-ad-feuille-gestes]');
    dit(!!fg && fg.v4a && fg.titre && fg.titre.align !== 'center' && fg.titre.taille >= 22, 'F2 « Plus » d\'un article : la feuille de Ventes (grand titre à gauche)', JSON.stringify(fg && { v4a: fg.v4a, titre: fg.titre }));
    dit(!!fg && fg.contours.length === 0, 'F2 « Plus » d\'un article : groupes sans contour', JSON.stringify(fg && fg.contours.slice(0, 3)));
    dit(!!fg && fg.n > 0 && fg.icones.every(Boolean), 'F2 « Plus » d\'un article : chaque rangée a son icône (« Toute la fiche » comprise)', JSON.stringify(fg && fg.titres.filter((_, i) => !fg.icones[i])));
    const dbl = fg ? fg.icones.filter((x, i) => x && fg.icones.indexOf(x) !== i) : [];
    dit(!!fg && dbl.length === 0, 'F2 « Plus » d\'un article : aucune icône deux fois', JSON.stringify(fg && fg.titres.filter((_, i) => dbl.includes(fg.icones[i]))));
    const sousDbl = fg ? fg.sous.filter((x, i) => fg.sous.indexOf(x) !== i) : [];
    dit(!!fg && sousDbl.length === 0, 'F2 « Plus » d\'un article : une raison n\'est pas répétée sur plusieurs rangées', JSON.stringify(sousDbl));
    await fermer(o.pg);
    await o.pg.evaluate(clicVu('[data-v4-rond=menu]')); await o.pg.waitForTimeout(2500); await shot(o.pg, W, 'annonces-plus');
    const dollar = await o.pg.evaluate(() => { const r = [...document.querySelectorAll('[data-eg-manque="achat"]')].find((e) => e.getBoundingClientRect().width > 0); if (!r) return null; const p = r.querySelector('svg path'); return p ? p.getAttribute('d') : ''; });
    dit(dollar !== null && dollar !== '' && !/^M12 3v18M16 7H10/.test(dollar), 'F3 « ⋯ » d\'Annonces : « Prix d\'achat à compléter » sans le « $ »', String(dollar));
    const f5 = await o.pg.evaluate(() => {
      const vu = (sel) => [...document.querySelectorAll(sel)].find((e) => e.getBoundingClientRect().width > 0);
      const d = (e) => { const p = e && e.querySelector('svg path'); return p ? p.getAttribute('d') : null; };
      const re = vu('[data-ad-v4-plus="relire"]'), rp = vu('[data-ad-v4-plus="republier"]');
      return { relire: d(re), republier: d(rp), menu: !!vu('[data-ad-v4-plus="menu"]'), grille: !!vu('[data-v4-grille-menu]') };
    });
    dit(!!f5.relire && !!f5.republier && f5.relire !== f5.republier, 'F5 « ⋯ » d\'Annonces : « Relire maintenant » a sa propre icône', JSON.stringify(f5));
    dit(!f5.menu, 'F5 « ⋯ » d\'Annonces : plus de rangée « Menu »', JSON.stringify(f5));
    await fermer(o.pg);

    // F4 · Alertes (la ligne « 1 alerte » en tête de Messages)
    await aller(o, 'messages', 8000);
    await o.pg.locator('[data-alertes-ouvrir]').first().click({ timeout: 6000 }).catch(() => {}); await o.pg.waitForTimeout(2500); await shot(o.pg, W, 'alertes');
    const fl = await feuille(o.pg, '[data-alertes-feuille]');
    const carte = await o.pg.evaluate(({ f }) => { const contour = eval('(' + f + ')')(); const fe = [...document.querySelectorAll('[data-alertes-feuille]')].find((e) => e.getBoundingClientRect().width > 0); if (!fe) return null;
      const c = [...fe.querySelectorAll('[data-alerte-groupee] > *')].filter((e) => e.getBoundingClientRect().width > 0 && e.innerText.trim());
      return c.map((e) => { const txt = [...e.querySelectorAll('span, p')].filter((x) => x.getBoundingClientRect().width > 0 && !x.closest('button, summary, details') && x.innerText.trim().length > 8).map((x) => x.innerText.trim()); return { phrase: txt[0] || '', contour: contour(e) }; }); }, { f: CONTOUR.toString() });
    dit(!!fl && fl.v4a && fl.titre && fl.titre.align !== 'center', 'F4 Alertes : la feuille de Ventes (grand titre à gauche)', JSON.stringify(fl && { v4a: fl.v4a, titre: fl.titre }));
    dit(!!carte && carte.length > 0 && carte.every((c) => c.phrase && c.contour.length === 0), 'F4 Alertes : chaque carte dit une phrase, sans contour', JSON.stringify(carte));
    await fermer(o.pg);

    // P1 · le bloc « numéros peut-être faux » : la version relue du marqueur change (un autre appareil a numéroté)
    await o.pg.route((u) => { try { return decodeURIComponent(String(u)).includes('vrm_numerotation->>version'); } catch (_) { return false; } }, (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify([{ v: '99' }]) }));
    await aller(o, 'journee', 3000);
    for (let i = 0; i < 6 && !(await o.pg.$('[data-numeros-perimes]')); i++) { await o.pg.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await o.pg.waitForTimeout(1500); }
    await shot(o.pg, W, 'perimes');
    const bloc = await o.pg.evaluate(({ f }) => { const contour = eval('(' + f + ')')(); const b = document.querySelector('[data-numeros-perimes]'); if (!b) return null;
      const tous = [b, ...b.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().width > 0 && !e.matches('button, button *, summary, summary *'));
      const bords = tous.map((e) => contour(e)).filter((c) => c.length);
      const boutons = [...b.querySelectorAll('button')].filter((e) => e.getBoundingClientRect().width > 0);
      const phrases = [...b.querySelectorAll('p, div')].filter((e) => e.getBoundingClientRect().height > 0 && !e.closest('details') && !e.children.length && /[.!]$/.test(e.innerText.trim())).length;
      return { bords, n: boutons.length, h: boutons[0] ? boutons[0].getBoundingClientRect().height : 0, pourquoi: !!b.querySelector('details:not([open]) > summary'), phrases }; }, { f: CONTOUR.toString() });
    dit(!!bloc, 'P1 le bloc « numéros peut-être faux » s\'affiche (version relue changée)');
    dit(!!bloc && bloc.bords.length === 0, 'P1 bloc : aucun contour (plus de carte bordée)', JSON.stringify(bloc && bloc.bords.slice(0, 3)));
    dit(!!bloc && bloc.n === 1 && bloc.h >= 44, 'P1 bloc : UN bouton, ≥ 44 px', JSON.stringify(bloc));
    dit(!!bloc && bloc.pourquoi && bloc.phrases === 1, 'P1 bloc : une phrase visible, le détail sous « Pourquoi ? »', JSON.stringify(bloc));
  } finally { await o.ctx.close().catch(() => {}); }
}

async function ordinateur(nav) {
  const W = 1512; console.log('\n── 1512 (ordinateur, sombre, comme Julien) ──');
  const B = require('./_base-messages-stock.cjs');
  const o = await P.ouvrir(nav, { W, sombre: true, dsf: 1, b: J.base(), url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette });
  try {
    await aller(o, 'journee', 6000); await shot(o.pg, W, 'aujourdhui');
    const lat = await juger(o.pg, 'nav.n-laterale .n-laterale-entree[aria-current="page"], nav.n-laterale .n-laterale-entree.is-actif');
    dit(lat.length === 0, 'D1 barre latérale : l\'entrée active sans anneau', JSON.stringify(lat));

    await aller(o, 'ventes', 8000);
    const rech = await juger(o.pg, '.vrm-main .n-recherche, .vrm-main [data-n-recherche]');
    dit(rech.length === 0, 'D3 Ventes : le champ de recherche sans contour', JSON.stringify(rech));
    await o.pg.locator('.vrm-main >> text=Gel-1130').first().click({ timeout: 6000 }).catch(() => {}); await o.pg.waitForTimeout(4000); await shot(o.pg, W, 'ventes-fiche');
    const volet = await o.pg.evaluate(({ f }) => { const contour = eval('(' + f + ')')(); const v = document.querySelector('.n-vt-volet'); if (!v) return null;
      const transp = (c) => c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c);
      const groupes = [...v.querySelectorAll('.n-groupe-carte')].filter((e) => e.getBoundingClientRect().width > 0);
      const etapes = v.querySelector('[data-vn-etapes] .n-groupe-carte');
      const rangE = etapes ? [...etapes.children].filter((e) => e.getBoundingClientRect().width > 0) : [];
      return {
        contours: [...groupes, ...groupes.flatMap((g) => [...g.children])].map((e) => ({ qui: String(e.className).slice(0, 40) + ' «' + e.innerText.replace(/\s+/g, ' ').slice(0, 24) + '»', c: contour(e, ['Right', 'Left']).concat(contour(e).filter((x) => !/^bord/.test(x))) })).filter((x) => x.c.length),
        etapes: etapes ? { fond: getComputedStyle(etapes).backgroundColor, n: rangE.length, rangeesSansFond: rangE.every((r) => transp(getComputedStyle(r).backgroundColor)),
          jointes: rangE.every((r, i) => i === 0 || Math.abs(r.getBoundingClientRect().top - rangE[i - 1].getBoundingClientRect().bottom) < 1.5) } : null,
      }; }, { f: CONTOUR.toString() });
    dit(!!volet && volet.contours.length === 0, 'D2 volet d\'une vente : aucun contour sur les groupes et leurs rangées (Annonce, Achat, étapes)', JSON.stringify(volet && volet.contours.slice(0, 4)));
    dit(!!volet && volet.etapes && volet.etapes.n >= 3 && !/rgba\([^)]*,\s*0\)$|transparent/.test(volet.etapes.fond) && volet.etapes.rangeesSansFond && volet.etapes.jointes, 'D2 volet : « Où en est le colis » dans UNE surface (le groupe a le fond, ses étapes non, jointes sans écart)', JSON.stringify(volet && volet.etapes));
  } finally { await o.ctx.close().catch(() => {}); }
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    const L = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
    if (L.includes(390)) await telephone(nav).catch((e) => dit(false, '390 : le banc a planté', e.message));
    if (L.includes(1512)) await ordinateur(nav).catch((e) => dit(false, '1512 : le banc a planté', e.message));
  } finally {
    await nav.close(); P.srv.close();
    console.log(`\n${ko ? '❌' : '✅'} sans-bordures-feuilles : ${ok} vert(s), ${ko} rouge(s)`);
    process.exit(ko ? 1 : 0);
  }
})();
