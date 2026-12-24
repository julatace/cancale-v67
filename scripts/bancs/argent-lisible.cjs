require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  ARGENT LISIBLE (5 déc.) — Julien : « dans Factures, Argent en règle générale, toujours des statistiques de merde et
//  incompréhensibles visuellement… je veux que tu améliores ça ».
//      npm run build && BANC_PORT=4797 node scripts/bancs/argent-lisible.cjs
//  Base INVENTÉE (celle d'argent-questions : `volume` + la ligne du CA déclaré) ; puis une base où RIEN n'est lu.
//  390 tactile et 1512, clair et sombre. Mesuré (data-* et nombres rendus, jamais un libellé) :
//    A  Statistiques s'ouvre sur « Aperçu » (`data-ps-seg="apercu"`) : trois graphiques — six barres de mois rendues, la
//       répartition par site (parts qui ferment à 100 %), une barre par compte ;
//    C  aucune contradiction : les six mois de l'Aperçu = ceux d'Argent · Mois · Vendu ; les sites de l'Aperçu = ceux de
//       « Finances » (le même modèle) ; l'écart au mois d'avant d'Argent · Mois = celui de la vitrine (« par rapport à ») ;
//    T  plus de mur de « — » : aucune carte de Pilotage, de Finances ni de Leboncoin/Vestiaire avec 2 valeurs « — » ou plus ;
//       le journal pas lu se dit en UNE carte (`data-ps-bloc="journal-vide"`) ;
//    Z  rien lu : l'Aperçu est UNE phrase et UN geste (`data-sa-vide`), aucun « 0 € » dans ses graphiques ;
//    N  (17 déc.) aucun contour sur les rubriques, la période ni les barres ; rubriques ≥ 15 px au téléphone ; pas de rangée de couverture ;
//    X  page sans débord, cibles ≥ 44 au doigt dans l'Aperçu, aucune erreur JS.
//  Factures (rangées par état, un geste par groupe, sans nom d'acheteur) : banc facture-acheteur-pro-bouton (C1–C5).
//  `SHOTS=dossier` garde les captures. Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const P = require('./design-passe.cjs');
const { baseVolume, baseVide } = require('./aujourdhui-propre.cjs');
const { micro } = require('./argent-questions.cjs');
const { toucherQuestion } = require('./_argent-question.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-argent-lisible');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const TAILLES = liste('TAILLES', '390,1512'), THEMES = liste('THEMES', 'clair,sombre'), BASES = liste('BASES', 'volume,nonlu');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
const baseNonLue = () => { const b = baseVide(); b.rows = b.rows.filter((r) => { const p = r.data && r.data.payload; return !(p && (Array.isArray(p.my_orders) || p.wallet || p.balance)); }); return b; };
const attendre = async (pg, ms = 6000) => { let avant = '', egaux = 0; for (let k = 0; k < 14 && egaux < 2; k++) { await pg.waitForTimeout(ms / 6); const s = await pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText); if (s === avant) egaux++; else egaux = 0; avant = s; } };

const LIRE_STATS = () => {
  const vu = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || x.hidden) return false; if (x !== e && x.tagName === 'DETAILS' && !x.open && !e.closest('summary')) return false; } return true; };
  const ps = document.querySelector('[data-ps]');
  const at = (s, a) => { const e = document.querySelector(s); return e ? e.getAttribute(a) : null; };
  const blocs = [...document.querySelectorAll('[data-sa-bloc]')].filter(vu).map((e) => e.getAttribute('data-sa-bloc'));
  // (5 déc., graphiques) Les colonnes : leur valeur (centimes), la hauteur et le bas de la barre MESURÉS, le fond de la colonne.
  const transparent = (e) => { const c = getComputedStyle(e).backgroundColor; return c === 'rgba(0, 0, 0, 0)' || c === 'transparent'; };
  const colonnes = (sel) => [...document.querySelectorAll(`${sel} [data-sg-mois]`)].filter(vu).map((c) => { const b = c.querySelector('[data-sg-barre]'); const r = b ? b.getBoundingClientRect() : null; const t = c.querySelector('[data-sg-val]');
    const cs = b ? getComputedStyle(b) : null;
    return { mois: c.getAttribute('data-sg-mois'), vv: c.getAttribute('data-sg-v'), h: r ? r.height : 0, bas: r ? r.bottom : null, haut: r ? r.top : null, t: t ? t.textContent.trim() : '', courant: c.hasAttribute('data-courant'),
      fondCol: transparent(c), plein: cs ? !transparent(b) : null, contour: cs ? (cs.boxShadow !== 'none' || (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || ['Top', 'Right', 'Bottom', 'Left'].some((k) => parseFloat(cs['border' + k + 'Width']) > 0 && !/rgba\([^)]*,\s*0\)|transparent/.test(cs['border' + k + 'Color']))) : null, op: cs ? Number(cs.opacity) : null, encours: !!c.querySelector('[data-sg-encours]'),
      // (17 déc.) En liste, le texte de la rangée est en retrait du bord de la carte, comme la phrase dessous (jamais collé au bord).
      retrait: (() => { const k = c.closest('.n-carte'); const m = c.firstElementChild; const v = c.querySelector('[data-sg-val]'); if (!k || !m || !v || !c.matches('li')) return null; const K = k.getBoundingClientRect(); return Math.min(m.getBoundingClientRect().left - K.left, K.right - v.getBoundingClientRect().right); })(),
      // (17 déc.) La couverture du bénéfice n'est plus une rangée sous les colonnes : elle est dans « Pourquoi ? », par mois.
      couv: (document.querySelector(`[data-sa-benef-couv-mois="${c.getAttribute('data-sg-mois')}"]`) || { getAttribute: () => null }).getAttribute('data-sa-benef-couv'),
      couvTxt: ((document.querySelector(`[data-sa-benef-couv-mois="${c.getAttribute('data-sg-mois')}"]`) || {}).textContent || '').trim(),
      sousCouv: !!c.querySelector('[data-sa-benef-couv]') }; });
  const ca = colonnes('[data-sa-ca]'), benef = colonnes('[data-sa-benef]');
  const reperesCa = [...document.querySelectorAll('[data-sa-ca] .n-sg-repere:not([data-zero]), [data-sa-ca] .n-sg-repere-v')].length;
  const formeCa = at('[data-sa-ca]', 'data-sa-forme'), formeBenef = at('[data-sa-benef]', 'data-sa-forme');
  const barres = ca.length, m6 = ca;
  const rails = [...document.querySelectorAll('[data-sa-bloc="mois"] *, [data-sa-bloc="benefice"] *')].filter((e) => /piste|rail/.test(String(e.className || ''))).length;
  const ry = document.querySelector('[data-sa-rythme]');
  const longueur = (q) => { const e = ry && ry.querySelector(q); try { return e ? e.getTotalLength() : 0; } catch (_) { return 0; } };
  const rythme = ry ? { cur: ry.getAttribute('data-sg-cur'), prev: ry.getAttribute('data-sg-prev'), ecart: ry.getAttribute('data-sg-ecart'), lCur: longueur('[data-sa-serie="courant"]'), lPrev: longueur('[data-sa-serie="avant"]'),
    pastille: (ry.querySelector('[data-sg-pastille]') || { getAttribute: () => null }).getAttribute('data-sg-pastille'), legendes: ry.querySelectorAll('[data-sg-legende]').length } : null;
  const cpt = [...document.querySelectorAll('[data-sa-compte]')].filter(vu).map((e) => { const b = e.querySelector('[data-sa-largeur]'); return { v: Number(e.getAttribute('data-sa-v')), part: Number(e.getAttribute('data-sa-part')), w: b ? b.getBoundingClientRect().width : 0, W: e.getBoundingClientRect().width, h: b ? b.getBoundingClientRect().height : 0 }; });
  const totalComptes = Number((document.querySelector('[data-sa-comptes-total]') || { getAttribute: () => 0 }).getAttribute('data-sa-comptes-total'));
  const sites = [...document.querySelectorAll('[data-sa-site]')].filter(vu).map((e) => ({ cle: e.getAttribute('data-sa-site'), v: e.getAttribute('data-sa-v'), pct: Number(e.getAttribute('data-sa-pct')) }));
  const comptes = [...document.querySelectorAll('[data-sa-compte]')].filter(vu).length;
  const vide = [...document.querySelectorAll('[data-sa-vide]')].filter(vu).length;
  const zeros = [...document.querySelectorAll('[data-sa-bloc], [data-sa-vide]')].filter(vu).flatMap((c) => [...c.querySelectorAll('*')].filter((e) => vu(e) && e.children.length === 0)).map((e) => e.textContent.replace(/[\s  ]/g, ' ').trim()).filter((t) => /^(au moins )?0([,.]0+)? ?€$/.test(t));
  const cibles = [...document.querySelectorAll('[data-ps] button, [data-ps] [role="radio"], [data-ps] select')].filter(vu).filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5; }).map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 24) + ' ' + Math.round(b.getBoundingClientRect().height));
  const tuiles = Object.fromEntries([...document.querySelectorAll('[data-sa-tuile]')].filter(vu).map((e) => [e.getAttribute('data-sa-tuile'), { v: e.getAttribute('data-sa-tuile-v'), f: e.getAttribute('data-sa-fenetre') }]));
  const selMois = [...document.querySelectorAll('select[data-v2-stats-periode], [data-sv-sous-titre], [data-objectif-argent], [data-sp-en-bref]')].filter(vu).map((e) => e.getAttribute('data-v2-stats-periode') != null ? 'select' : e.hasAttribute('data-sv-sous-titre') ? 'sous-titre' : e.hasAttribute('data-objectif-argent') ? 'objectif' : 'en-bref');
  const fenetre = (document.querySelector('[data-ps]') || { getAttribute: () => null }).getAttribute('data-ps-fenetre');
  const svPer = [...document.querySelectorAll('[data-sv-periode]')].map((e) => e.getAttribute('data-sv-periode')).join(',');
  // (17 déc., 2e revue) AUCUN CONTOUR : ni sur les rubriques, ni sur la période (la boîte VISIBLE : le menu s'il se voit, sinon son
  // libellé), ni sur les barres — bordure peinte (épaisseur > 0 et couleur non transparente), outline, ombre. Et la taille des rubriques.
  const peint = (c) => c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c);
  const contours = (e, ps) => { const cs = getComputedStyle(e, ps || null); const o = [];
    for (const k of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + k + 'Width']) > 0 && cs['border' + k + 'Style'] !== 'none' && peint(cs['border' + k + 'Color'])) o.push('border' + k);
    if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) o.push('outline'); if (cs.boxShadow && cs.boxShadow !== 'none') o.push('ombre'); return o; };
  const choixPer = document.querySelector('[data-ps-fenetre-choix]');
  const boitePer = choixPer ? (Number(getComputedStyle(choixPer).opacity) > 0 ? choixPer : (choixPer.closest('label') || choixPer.parentElement)) : null;
  // (17 déc., 3e revue) … et le rail lui-même, et les cartes (En bref, Chiffre d'affaires, Bénéfice…), pseudo-éléments compris.
  const contoursPs = (e, ps) => { const cs = getComputedStyle(e, ps); return (cs.content === 'none' || cs.content === 'normal') ? [] : contours.call(null, e, ps); };
  const aContour = [...document.querySelectorAll('.n-ps-barre [role="radio"]'), boitePer, ...document.querySelectorAll('[data-sa-bloc] [data-sg-barre]'),
    ...document.querySelectorAll('.n-ps-barre, .n-ps-barre .n-segmente, [data-ps] .n-carte, [data-ps] .n-carte-corps')].filter((e) => e && vu(e))
    .flatMap((e) => [null, '::before', '::after'].map((ps) => ({ e: (e.getAttribute('data-ps-seg-choix') || e.className || e.tagName).toString().slice(0, 40) + (ps || ''), c: ps ? contoursPs(e, ps) : contours(e) }))).filter((x) => x.c.length);
  const tailleSeg = [...document.querySelectorAll('.n-ps-barre [role="radio"]')].map((e) => parseFloat(getComputedStyle(e).fontSize));
  const rangeeCouv = [...document.querySelectorAll('[data-sa-benef] [data-sa-benef-couv]')].filter(vu).length;
  return { reperesCa, formeCa, formeBenef, aContour, tailleSeg, rangeeCouv, periode: !!boitePer, ca, benef, rails, rythme, cpt, totalComptes, svPer, tuiles, selMois, fenetre, m6, seg: ps ? ps.getAttribute('data-ps-seg') : null, mois6: at('[data-sa-bloc="mois"]', 'data-sa-mois6'), blocs, barres, sites, comptes, vide, zeros, cibles,
    pano: at('[data-pano-ecart]', 'data-pano-ecart'), hero: at('[data-ps-mois]', 'data-ps-mois'), nSitesModele: Number(at('[data-sa-bloc="mois"]', 'data-sa-n-sites') || 0), deborde: document.documentElement.scrollWidth > window.innerWidth + 1 };
};
// Les cartes à 2 valeurs « — » ou plus (Pilotage : `.n-carte` du bloc ; Leboncoin/Vestiaire : `[data-pa-site]`).
const MURS = () => {
  const vu = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || x.hidden) return false; if (x !== e && x.tagName === 'DETAILS' && !x.open && !e.closest('summary')) return false; } return true; };
  const tirets = (c) => [...c.querySelectorAll('.n-rangee-valeur, .vrm-svpa-val, .vrm-pa-val, [data-pa-chiffre] .vrm-display')].filter((e) => vu(e) && e.textContent.trim() === '—').length;
  const out = [];
  for (const c of document.querySelectorAll('[data-ps] [data-ps-bloc], [data-pa-site]')) if (vu(c)) { const n = tirets(c); if (n >= 2) out.push((c.getAttribute('data-ps-bloc') || c.getAttribute('data-pa-site')) + ':' + n); }
  return { murs: out, journalVide: [...document.querySelectorAll('[data-ps-bloc="journal-vide"]')].filter(vu).length };
};

// Un segment de Statistiques, par son nom (`data-ps-seg-choix`) ; un build d'avant sans ce nom : par son rang.
const seg = async (pg, cle, rang) => { const b = pg.locator(`[data-ps-seg-choix="${cle}"]`); if (await b.count()) await b.first().click(); else await pg.locator('[data-ps] [role="radio"]').nth(rang).click(); await pg.waitForTimeout(700); };

async function unEcran(nav, nomBase, b, taille, sombre) {
  const ou = `${nomBase} ${taille} ${sombre ? 'sombre' : 'clair'}`;
  const W = Number(taille) < 600 ? 390 : 1512;
  const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, b, url: '/?tab=ventes' });
  try {
    await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await attendre(pg, 9000); await pg.waitForTimeout(3000);   // (17 déc.) les prix d'achat se posent pendant Ventes : 390 tombait parfois avant
    // Argent · Mois · Vendu : les six mois et l'écart.
    await pg.goto(`http://localhost:${P.PORT}/?tab=argent`, { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('[data-v2-argent-mois]', { timeout: 40000 }).catch(() => {}); await attendre(pg);
    await toucherQuestion(pg, 'vendu');
    const mois = await pg.evaluate(() => ({ v6: (document.querySelector('[data-arg-v6]') || { getAttribute: () => null }).getAttribute('data-arg-v6'),
      cmp: (document.querySelector('[data-arg-comparaison]') || { getAttribute: () => null }).getAttribute('data-arg-comparaison'),
      objectif: !!document.querySelector('[data-arg-objectif-reglage] [data-objectif-bloc]') }));
    dit(mois.objectif, `O ${ou} : l'objectif du mois se règle dans Mois · Vendu`, mois);
    // Statistiques : l'Aperçu s'ouvre seul.
    await pg.evaluate(() => { try { localStorage.removeItem('vrm_stats_seg'); } catch (_) {} });
    await pg.goto(`http://localhost:${P.PORT}/?tab=stats`, { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('[data-ps]', { timeout: 40000 }).catch(() => {}); await attendre(pg);
    const s = await pg.evaluate(LIRE_STATS);
    await pg.screenshot({ path: path.join(SHOTS, `${nomBase}-${W}-${sombre ? 'sombre' : 'clair'}-apercu.png`) });
    dit(s.seg === 'apercu', `A ${ou} : Statistiques s'ouvre sur « Aperçu »`, s.seg);
    if (nomBase !== 'nonlu') {
      dit(s.periode && !s.aContour.length, `N ${ou} : aucun contour — rubriques, rail, période, cartes, barres (bordure peinte, outline, ombre, ::before/::after)`, s.aContour);
      dit(s.tailleSeg.length === 5 && (W >= 760 || s.tailleSeg.every((t) => t >= 15)), `N ${ou} : les rubriques ${W < 760 ? 'en 15 px au moins (rail qui défile)' : 'toutes rendues'}`, s.tailleSeg);
      dit(!s.rangeeCouv, `N ${ou} : bénéfice — aucune rangée de couverture sous les mois`, s.rangeeCouv);
    }
    dit(!s.selMois.length, `P ${ou} : aucun sélecteur de mois dans Statistiques (ni sous-titre du mois, ni objectif, ni « En bref » du mois)`, s.selMois);
    if (nomBase === 'nonlu') {
      dit(s.vide === 1 && !s.blocs.length, `Z ${ou} : rien lu ⇒ UNE phrase et UN geste, aucun graphique vide`, s);
      dit(!s.zeros.length, `Z ${ou} : aucun « 0 € » dans l'Aperçu`, s.zeros);
    } else {
      // G. LES GRAPHIQUES (5 déc., « les graphiques sont pas ouf ») : jugés sur les MESURES, jamais sur un libellé.
      const nAttendu = W < 1024 ? 6 : 12;
      const C0 = s.ca;
      // (17 déc., 3e revue) Sous 4 mois au montant : une LISTE (mois · montant, le plus récent d'abord, « en cours ») — pas de graphique.
      const avecMontant = C0.filter((x) => x.vv !== '' && x.vv !== '0');
      if (avecMontant.length < 4) {
        dit(s.formeCa === 'liste' && C0.length >= 1 && C0.every((x) => x.vv !== '' && /\d/.test(x.t) && x.h === 0) && C0.filter((x) => x.courant).every((x) => x.encours) && C0.every((x, k) => k === 0 || x.mois < C0[k - 1].mois) && C0.every((x) => x.retrait != null && x.retrait >= 12),
          `G ${ou} : ${avecMontant.length} mois au montant ⇒ le chiffre d'affaires en LISTE (mois · montant, le plus récent d'abord, « en cours »), aucune colonne, texte en retrait du bord (≥ 12 px)`, { forme: s.formeCa, C0 });
      } else {
      dit(C0.length >= 1 && C0.length <= nAttendu && C0[0].vv !== '' && C0[C0.length - 1].courant && C0.filter((x) => x.courant).length === 1,
        `G ${ou} : chiffre d'affaires en colonnes, ${nAttendu} mois au plus, la série commence au 1er mois qui a des données, le mois en cours en dernier`, C0.map((x) => x.mois + ':' + x.vv));
      dit(!s.rails && C0.every((x) => x.fondCol), `G ${ou} : aucune colonne sur un rail ni une capsule de fond`, { rails: s.rails });
      const pos = C0.filter((x) => x.vv !== '' && Number(x.vv) > 0);
      const kMax = Math.max(...pos.map((x) => Number(x.vv))), hMax = Math.max(...pos.map((x) => x.h));
      const ecartsH = pos.map((x) => Math.abs(x.h - (Number(x.vv) / kMax) * hMax));
      dit(pos.length >= 2 && ecartsH.every((e) => e <= 1.5), `G ${ou} : la hauteur de chaque colonne est PROPORTIONNELLE à son montant (à 1,5 px près)`, pos.map((x, k) => `${x.mois} ${x.vv} → ${x.h.toFixed(1)} (écart ${ecartsH[k].toFixed(2)})`));
      dit(pos.every((x) => Math.abs(x.bas - pos[0].bas) <= 0.5), `G ${ou} : toutes posées sur la même ligne de base`, pos.map((x) => x.bas));
      { const mx = pos.reduce((a, x) => (Number(x.vv) > Number(a.vv) ? x : a), pos[0] || {}); const veut = new Set([mx.mois, ...C0.filter((x) => x.courant && x.vv !== '').map((x) => x.mois)]);
        dit(C0.every((x) => (x.vv === '' ? x.t === '' && x.h === 0 : veut.has(x.mois) ? /\d/.test(x.t) : x.t === '')) && s.reperesCa === 0, `G ${ou} : le montant sur la plus haute colonne et le mois en cours seulement ; ni grille ni graduation ; pas su ⇒ ni tiret ni colonne`, { t: C0.map((x) => x.mois + ':' + x.t), reperes: s.reperesCa }); }
      const cour = C0.find((x) => x.courant);
      dit(!!cour && cour.encours && (cour.vv === '' || (cour.plein && !cour.contour && cour.op > 0.3 && cour.op < 0.6)), `G ${ou} : le mois en cours rempli à ~45 %, sans contour, « en cours »`, cour);
      dit(C0.filter((x) => !x.courant && x.vv !== '').every((x) => x.plein), `G ${ou} : les mois finis pleins, d'une seule encre`, C0);
      }
      // Le rythme du mois : deux séries (ce mois, le mois d'avant aux mêmes jours), la pastille = l'écart d'Argent · Mois.
      const R = s.rythme;
      dit(!!R && R.lCur > 0 && (R.prev ? R.lPrev > 0 : true) && R.legendes === 2, `G ${ou} : « Rythme du mois », la courbe de ce mois et celle du mois d'avant (légende des deux)`, R);
      if (R && mois.cmp != null) dit(R.pastille === String(mois.cmp) && R.ecart === String(mois.cmp), `G ${ou} : la pastille d'écart = celle d'Argent · Mois (${mois.cmp} %)`, { pastille: R.pastille, mois: mois.cmp });
      // Quel compte vend : la PART du total, triée.
      const Cp = s.cpt;
      dit(Cp.length >= 1 && Cp.every((x, k) => k === 0 || Cp[k - 1].v >= x.v) && Cp.reduce((t, x) => t + x.part, 0) === 100 && Cp.every((x) => Math.abs(x.w / x.W - x.v / s.totalComptes) <= 0.01) && Cp.every((x) => Math.round(x.h) === 8),
        `G ${ou} : comptes — barres fines (8 px) à la PART du total, triées, 100 % en tout`, { Cp, total: s.totalComptes });
      // Un seul site : pas de carte (elle redirait le héros) ; deux sites ou plus : l'anneau, qui ferme à 100 %.
      dit(s.nSitesModele <= 1 ? !s.blocs.includes('sites') : (s.sites.length === s.nSitesModele && s.sites.reduce((t, x) => t + x.pct, 0) === 100), `A ${ou} : la répartition par site (dès deux sites) ferme à 100 %`, { sites: s.sites, n: s.nSitesModele });
      dit(s.comptes >= 1 && s.blocs.includes('comptes'), `A ${ou} : une barre par compte`, { comptes: s.comptes });
      dit(s.mois6 != null && s.mois6 === mois.v6, `C ${ou} : les six mois de l'Aperçu = ceux d'Argent · Mois · Vendu`, { stats: s.mois6, mois: mois.v6 });
      if (s.pano != null && mois.cmp != null) dit(String(s.pano).replace(/^\+/, '') === String(mois.cmp), `C ${ou} : l'écart au mois d'avant d'Argent · Mois = celui de la vitrine`, { pano: s.pano, mois: mois.cmp });
      else dit(mois.cmp != null, `C ${ou} : l'écart au mois d'avant est dit sur Argent · Mois`, mois);
      dit(!s.zeros.length, `Z ${ou} : aucun « 0 € » posé dans l'Aperçu`, s.zeros);
      // Les sites de l'Aperçu = ceux de « Finances » (le même modèle `statsFenetre`).
      await seg(pg, 'finances', 2);
      const fin = await pg.evaluate(() => (document.querySelector('[data-ps-bloc="sites"]') || { getAttribute: () => '' }).getAttribute('data-ps-sites'));
      const caFin = await pg.evaluate(() => { const e = document.querySelector('[data-ps-vendu]'); return e ? e.getAttribute('data-ps-vendu') : null; });
      const fz = await pg.evaluate(() => { const a = (k) => { const e = document.querySelector(`[data-ps-${k}]`); return e ? e.getAttribute(`data-ps-${k}`) : null; }; return { ventes: a('ventes'), panier: a('panier'), marge: a('marge') }; });
      const T = s.tuiles;
      dit(T.ventes && T.panier && T.marge && [T.ventes, T.panier, T.marge].every((x) => x.f === s.fenetre) && T.ventes.v === (fz.ventes || '') && T.panier.v === (fz.panier || '') && (T.marge.v === (fz.marge || '')),
        `P ${ou} : ventes, panier, marge de l'Aperçu sur la fenêtre choisie (${s.fenetre} j) = ceux de « Finances »`, { apercu: T, finances: fz });
      // La fenêtre change ⇒ les tuiles et le héros la suivent.
      await pg.selectOption('[data-ps-fenetre-choix]', '7'); await pg.waitForTimeout(800); await seg(pg, 'apercu', 0);
      const s7 = await pg.evaluate(LIRE_STATS);
      dit(s7.fenetre === '7' && Object.values(s7.tuiles).length === 3 && Object.values(s7.tuiles).every((x) => x.f === '7'), `P ${ou} : à 7 j, les trois tuiles suivent la fenêtre`, { f: s7.fenetre, t: s7.tuiles });
      // (17 déc.) Au téléphone, Statistiques est le tableau de bord seul (les cartes de la vitrine n'y sont pas rendues) : rien à suivre.
      if (W < 760 && s.svPer === '' && s7.svPer === '') dit(true, `P ${ou} : téléphone — pas de cartes de vitrine sous les rubriques (le tableau de bord seul)`);
      else dit(s.svPer === 'j' + s.fenetre && s7.svPer === 'j7', `P ${ou} : les cartes sous les rubriques suivent la MÊME fenêtre (plus de mois civil)`, { a30: s.svPer, a7: s7.svPer });
      await pg.selectOption('[data-ps-fenetre-choix]', '30'); await pg.waitForTimeout(600); await seg(pg, 'finances', 2);
      dit(s.hero != null && s.hero !== '' && s.hero === caFin, `A ${ou} : UN héros, celui de la période choisie (= le vendu de « Finances », même fenêtre)`, { hero: s.hero, finances: caFin });
      const deFin = String(fin || '').split(',').filter(Boolean).map((x) => x.split(':')).filter((x) => x[1] && Number(x[1]) > 0).map((x) => x[0] + ':' + x[1]).sort().join(',');
      const deAp = s.sites.map((x) => x.cle + ':' + x.v).sort().join(',');
      if (s.nSitesModele > 1) dit(deAp === deFin, `C ${ou} : les sites de l'Aperçu = ceux de « Finances »`, { apercu: deAp, finances: deFin });
      // G. LE BÉNÉFICE de l'Aperçu = celui de Gains · Par mois (`vraiBenefice`, la règle de l'export), au centime ; la couverture
      // (« k/n ») dite sous chaque mois ; aucune vente au prix d'achat connu ⇒ « — » et aucune colonne (jamais 0 €).
      if (s.benef.length) {
        await seg(pg, 'gains', 3);
        if (!(await pg.locator('[data-vb-mois]').count())) { const r = pg.locator('[data-ps-bloc="gains"] [role="radio"]', { hasText: 'Par mois' }).first(); if (await r.count()) await r.click(); }
        await pg.waitForSelector('[data-vb-mois]', { timeout: 15000 }).catch(() => {});
        const vb = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-vb-mois]')].map((e) => [e.getAttribute('data-vb-mois'), { net: e.getAttribute('data-vb-net'), n: Number(e.getAttribute('data-vb-n')), nNet: Number(e.getAttribute('data-vb-nnet')) }])));
        const juge = s.benef.map((x) => { const g = vb[x.mois] || { net: '', n: 0, nNet: 0 };
          const ok = g.n > 0 && g.nNet > 0 ? x.vv === g.net && x.couv === `${g.nNet}/${g.n}` && x.couvTxt.replace(/[\s  ]/g, '').includes(`${g.nNet}/${g.n}`) : x.vv === '' && x.t === '' && x.h === 0 && (g.n > 0 ? x.couv === `0/${g.n}` : true);
          return { mois: x.mois, ok: ok && !x.sousCouv, ecran: x.vv, couv: x.couv, sousCouv: x.sousCouv, gains: g }; });
        dit(juge.length && juge.every((x) => x.ok) && Object.keys(vb).length > 0, `G ${ou} : le bénéfice mois par mois = Gains · Par mois au centime, la couverture dans « Pourquoi ? » (aucune rangée sous les colonnes), 0 % ⇒ aucune colonne`, juge);
        if (s.formeCa === 'colonnes' && s.formeBenef === 'colonnes') dit(s.benef.map((x) => x.mois).join(',') === s.ca.map((x) => x.mois).join(','), `G ${ou} : bénéfice et chiffre d'affaires sur les MÊMES mois`, { ca: s.ca.map((x) => x.mois), benef: s.benef.map((x) => x.mois) });
        // (17 déc., 3e revue) En liste, chaque mois du bénéfice est un mois du chiffre d'affaires (jamais un mois sans vente).
        else dit(s.benef.every((x) => s.ca.some((c) => c.mois === x.mois)) && (s.formeBenef === 'liste' ? s.benef.every((x) => x.h === 0) : true), `G ${ou} : chaque mois du bénéfice est un mois du chiffre d'affaires (formes ${s.formeCa}/${s.formeBenef})`, { ca: s.ca.map((x) => x.mois), benef: s.benef.map((x) => x.mois) });
      } else dit(false, `G ${ou} : le graphique du bénéfice est montré (relevé lu)`, s.blocs);
    }
    dit(!s.deborde, `X ${ou} : la page ne déborde pas`);
    if (W < 600) dit(!s.cibles.length, `X ${ou} : cibles ≥ 44 au doigt`, s.cibles);
    // Pilotage, Finances et le reste de l'écran : plus de mur de « — ».
    for (const [cle, rang] of [['pilotage', 1], ['finances', 2]]) {
      await seg(pg, cle, rang);
      const m = await pg.evaluate(MURS);
      await pg.screenshot({ path: path.join(SHOTS, `${nomBase}-${W}-${sombre ? 'sombre' : 'clair'}-${cle}.png`) });
      dit(!m.murs.length, `T ${ou} ${cle} : aucune carte avec un mur de « — » (et Leboncoin, Vestiaire)`, m.murs);
      if (cle === 'pilotage') dit(m.journalVide === 1, `T ${ou} : le journal pas lu se dit en UNE carte`, m);
    }
    dit(!erreurs.length, `${ou} : aucune erreur JS`, erreurs);
  } catch (e) { dit(false, `${ou} : le contrôle est allé au bout`, String(e && e.stack || e).slice(0, 500)); }
  await ctx.close();
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try { for (const nb of BASES) for (const t of TAILLES) for (const th of THEMES) await unEcran(nav, nb, nb === 'nonlu' ? baseNonLue() : micro(baseVolume()), t, th === 'sombre'); }
  catch (e) { ko++; console.log('  ❌ le banc s’est arrêté : ' + String(e && e.stack || e).slice(0, 1200)); }
  await nav.close(); P.srv.close();
  console.log(`\n${ko ? '❌' : '✅'} argent-lisible : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
