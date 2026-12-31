// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { motsVendeur } from '../profilVendeur.js';
import { motTaille } from '../vocabulaireVendeur.js';
import { bordereauxDejaImprimes } from '../premierColis.js';
import { resoudreTampon, familleDe, texteDuCartouche, contenuDuMode, repousserHorsInterdits, etiquetageDe, CIBLES as CIBLES_TAMPON } from '../impression/tampons.js';
import { motsTamponRetour } from '../impression/retoursLot.js';
import { numeroImprime } from '../etiquetage/numeroVendeur.js';   // (22 déc., lot extension-etiquetage) SON N° sur le bordereau
import { reglageNumeroVendeurChoisi, etiquetagePermisIci } from '../etiquetage/numeroVendeurApp.js';
import { libererBoutonsImprime } from '../impression/occuper.js';
import { papierThermique, placementEtiquette, carteEncre, boiteEncre, decouperFeuille, fusionnerProches, moduleDuCode, moduleImprimeMm, codeAssezGros, dpiRendu, seuillerNoir, zonesAdresse, CONTRASTES, BANDE_CONTINU_MM } from '../impression/thermique.js';
import { tr } from '../i18n/index.js';
import { numeroDuTampon, lectureNumeroDe, offreLuePourTampon } from '../abonnement/numerosOffre.js';
import { attendreLectures } from '../impression/lecturesTampon.js';
import { abonnementPublie } from '../abonnement/etatAbonnement.js';   // (28 déc., lot tampon2) l'offre LUE ? (pas su ⇒ le titre seul, dit)
import { reglePlanCourante } from '../abonnement/planVentes.js';
import { lireNumeroEcrit, lireReglageNumeroEcrit, CLE_NUMERO_ECRIT } from '../numeroEcrit.js';
import { ligneGrande, CARTOUCHES, MENTION, MM_PT, NOM_RECU_ACHAT, NUMEROS_PERIMES_IMPRESSION, NUM_A_VERIFIER_ANNULE, TAMPON, TAMPON_ANNULE, TAMPON_STRICT, _apercuUn, _poserVisionneuse, askConfirm, assurerVersionNumerotation, confirmerNumerosAVerifier, avecSens, bilanThermique, cartoucheTampon, chargerPdfjs, chercherPlaceTampon, choisirTampon, choixTamponValide, cleNum, couperLignes, dateFr, ecrireCartouche, elargir, estTamponAnnule, extractBrand, extractSize, extrasImpression, ficheAVerifier, geoPageA4, imprMode, imprimanteChoisie, isCloudReady, libererOngletPdf, load, ouvrirPdfOnglet, placeLibreTampon, posePrefsImpression, reattribueAEcrire, reglageImpressionChoisi, reglageTamponsChoisi, rotationPage, sansNumTampon, signalerBordereauImprime, tailleAffichee, tamponDePage, texteEcrivable, textesDePage, trouverZoneBlanche, typeBordereau, vendActuel, versPdfAffiche, vmrPhoto, zoneEtiquette, zonesCodesTampon , toast } from '../App.jsx';

// ⟦← App.jsx #1⟧
import { TAMPONS as TAMPONS_IMPR } from '../impression/thermique.js';

// ⟦← App.jsx #2⟧
const A4_PT = { w: 595.28, h: 841.89 };
// ⟦← App.jsx #3⟧
// Rend la page 1 de `pdf` (pdf-lib) avec pdf.js : { pixels, w, h, s } dans le
// sens AFFICHÉ, `s` pixels par point. Lève si pdf.js manque (hors ligne…).
const rendrePremierePage = async (pdf, echelle = TAMPON.echelle) => {
  const L = await chargerPdfjs();
  const d = await L.getDocument({ data: await pdf.save(), isEvalSupported: false }).promise;
  try {
    const page = await d.getPage(1), s = echelle, v = page.getViewport({ scale: s });
    const w = Math.ceil(v.width), h = Math.ceil(v.height);
    if (w * h > 12000000) throw Error('page trop grande');
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    await page.render({ canvasContext: ctx, viewport: v }).promise;
    // (17 nov., lot tampon-qr) Les lignes de texte, page AFFICHÉE (points) : origine, sens (dx, dy), nombre de signes —
    // le SENS de lecture d'une étiquette posée de travers (la mention s'écrit au-dessus du code dans son sens à elle).
    let textes = [], boitesTexte = [];
    try {
      const m0 = v.transform, mul = (b) => [m0[0] * b[0] + m0[2] * b[1], m0[1] * b[0] + m0[3] * b[1], m0[0] * b[4] + m0[2] * b[5] + m0[4], m0[1] * b[4] + m0[3] * b[5] + m0[5]];
      const lus = (await page.getTextContent()).items.filter((it) => it && it.str && it.str.trim() && it.transform);
      textes = lus.map((it) => { const m = mul(it.transform), n = Math.hypot(m[0], m[1]) || 1; return { x: m[2] / s, y: m[3] / s, dx: m[0] / n, dy: m[1] / n, n: it.str.trim().length }; });
      // (1er déc., lot apercu-bordereaux) LA BOÎTE DE CHAQUE TEXTE (points, page affichée), lue dans le PDF et non dans
      // les pixels : un texte gris clair ou jaune pâle (consignes d'un transporteur) passe sous le seuil d'encre du rendu,
      // le tampon automatique se posait dessus (capture de Julien du 1er déc.). Jambages et accents compris (-0,3 / +1,05 em).
      boitesTexte = lus.map((it) => {
        const t = it.transform, ux = Math.hypot(t[0], t[1]) || 1, uy = Math.hypot(t[2], t[3]) || 1, em = it.height || uy;
        const dx = t[0] / ux, dy = t[1] / ux, nx = t[2] / uy, ny = t[3] / uy, L = Math.max(it.width || 0, em * 0.3);
        const pts = [[0, -0.3], [L, -0.3], [0, 1.05], [L, 1.05]].map(([a, b]) => { const X = t[4] + dx * a + nx * b * em, Y = t[5] + dy * a + ny * b * em; return [(m0[0] * X + m0[2] * Y + m0[4]) / s, (m0[1] * X + m0[3] * Y + m0[5]) / s]; });
        const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
        return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
      }).filter((b) => b.w > 0 && b.h > 0 && b.w * b.h < (v.width / s) * (v.height / s) * 0.5);
    } catch (_) { textes = []; boitesTexte = []; }
    return { pixels: ctx.getImageData(0, 0, w, h).data, w, h, s, textes, boitesTexte };
  } finally { try { await d.destroy(); } catch (_) {} }
};
// ⟦← App.jsx #4⟧
// L'encre d'une zone (points, page affichée) : la boîte de ce qui y est imprimé — l'aperçu cadre l'étiquette sur elle,
// pas sur la marge de découpe. null si la zone est vide.
const boiteEncreDans = (rendu, z) => {
  if (!rendu || !z) return null;
  const { pixels: d, w, h, s } = rendu, x0 = Math.max(0, Math.floor(z.x * s)), y0 = Math.max(0, Math.floor(z.y * s)), x1 = Math.min(w, Math.ceil((z.x + z.w) * s)), y1 = Math.min(h, Math.ceil((z.y + z.h) * s));
  // Une colonne (une rangée) compte si elle porte au moins 3 points d'encre : un filet de découpe en pointillés, fin, ne
  // tire pas le cadre jusqu'au bord de la feuille.
  const cols = new Uint16Array(x1), rangs = new Uint16Array(y1);
  for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { const i = (y * w + x) * 4; if (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < TAMPON_STRICT) { cols[x]++; rangs[y]++; } }
  let a = -1, b = -1, c = -1, e = -1;
  for (let x = x0; x < x1; x++) if (cols[x] >= 3) { if (a < 0) a = x; b = x; }
  for (let y = y0; y < y1; y++) if (rangs[y] >= 3) { if (c < 0) c = y; e = y; }
  return b < 0 || e < 0 ? null : { x: a / s, y: c / s, w: (b - a + 2) / s, h: (e - c + 2) / s };
};
// ⟦← App.jsx #5⟧
// ── (16 nov., lot tampons-parametres) LA MENTION À SA PLACE : AU-DESSUS DU QR CODE ─────────────
// Julien, mot pour mot : « le Créé par vrm.center, c'est mal placé » ; « mets-le en dessous de l'adresse de
// livraison, au milieu sur le bordereau » ; « là où est le QR code » ; puis, DÉCISION FINALE : « ou au-dessus du
// QR code, comme ça même si on met du scotch on le voit ». Donc, par défaut :
//   ① juste AU-DESSUS du QR code, centrée sur SON axe, hors de sa zone de silence (sinon il ne se scanne plus) —
//      le scotch couvre d'abord le bas et les bords de l'étiquette, le dessus du QR reste lisible ;
//   ② seulement si cet espace est pris (texte, trait, cadre, code, adresse) : juste EN DESSOUS du QR ;
//   ③ sans QR (ou sans place autour) : centrée sur le bordereau, dans la première bande blanche SOUS l'adresse du
//      destinataire ; adresse introuvable : la première bande blanche sous la moitié haute ;
//   ④ aucune place sûre : RIEN (jamais forcée sur un code, l'adresse, un cadre ou du texte).
// Petite (6,5 pt en A4, 5,5 pt en thermique, × S/M/L), gris foncé en A4, noir en thermique (une tête thermique
// tramerait le gris). Le réglage `vrm_tampons` peut la déplacer (coins, bas, place à la main) ou l'ôter.
const MM_M = 72 / 25.4;   // (MM_PT est déclaré plus bas : une constante lue à l'initialisation ne peut pas s'en servir)
const MENTION2 = { gris: 0.42, tailleTh: 5.5, marge: 1.2 * MM_M, gardeQrMin: 3 * MM_M, glisse: 8 * MM_M, pas: 0.5 * MM_M };
// Une boîte (points) de `rendu` touche-t-elle l'encre ? (luminance < 200, comme la recherche du tampon)
// Comme la recherche du tampon (`trouverZoneBlanche`) : par cases de 3 px, une case est de l'encre si au moins 2 de ses
// pixels le sont — un point isolé (le grain d'un scan) n'en est pas, un trait l'est. Rend le nombre de cases d'encre.
const encreDans = (rendu, b) => {
  const { pixels: d, w, h, s } = rendu; let n = 0; const k = TAMPON.cellule;
  const x0 = Math.max(0, Math.floor(b.x * s)), y0 = Math.max(0, Math.floor(b.y * s)), x1 = Math.min(w, Math.ceil((b.x + b.w) * s)), y1 = Math.min(h, Math.ceil((b.y + b.h) * s));
  if (x1 <= x0 || y1 <= y0) return 1e9;
  for (let cy = y0; cy < y1; cy += k) for (let cx = x0; cx < x1; cx += k) {
    let m = 0;
    for (let y = cy; y < Math.min(y1, cy + k) && m < 2; y++) for (let x = cx; x < Math.min(x1, cx + k) && m < 2; x++) { const i = (y * w + x) * 4; if (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 200) m++; }
    if (m >= 2) n++;
  }
  return n;
};
// Un QR (ou un DataMatrix) : un code à peu près carré. Sa boîte est AFFINÉE sur ses vrais pixels noirs : la carte
// des codes est faite de cases de 6 pt, un bord du QR peut en dépasser.
const estCarreCode = (q) => q.w / q.h >= 0.7 && q.w / q.h <= 1.43 && Math.min(q.w, q.h) >= 8 * MM_M;
// Un QR alterne noir/blanc dans les DEUX sens ; un code-barres (même trapu, agrandi sur un papier thermique) seulement
// de gauche à droite : ses colonnes sont pleines. Mesuré sur 5 lignes et 5 colonnes de la boîte.
const alterneDeuxSens = (rendu, q) => {
  const { pixels: d, w, h, s } = rendu;
  const x0 = Math.max(0, Math.round(q.x * s)), y0 = Math.max(0, Math.round(q.y * s)), x1 = Math.min(w - 1, Math.round((q.x + q.w) * s)), y1 = Math.min(h - 1, Math.round((q.y + q.h) * s));
  const noir = (x, y) => { const i = (y * w + x) * 4; return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 128; };
  let th = 0, tv = 0;
  for (let t = 1; t <= 5; t++) {
    const y = y0 + Math.floor(((y1 - y0) * t) / 6), x = x0 + Math.floor(((x1 - x0) * t) / 6);
    for (let i = x0 + 1; i <= x1; i++) if (noir(i, y) !== noir(i - 1, y)) th++;
    for (let j = y0 + 1; j <= y1; j++) if (noir(x, j) !== noir(x, j - 1)) tv++;
  }
  return th >= 20 && tv >= 20 && tv >= th * 0.25;
};
const affinerCode = (rendu, q, autour = 8) => {
  const { pixels: d, w, h, s } = rendu;
  const x0 = Math.max(0, Math.floor((q.x - autour) * s)), y0 = Math.max(0, Math.floor((q.y - autour) * s)), x1 = Math.min(w, Math.ceil((q.x + q.w + autour) * s)), y1 = Math.min(h, Math.ceil((q.y + q.h + autour) * s));
  const qx0 = q.x * s, qy0 = q.y * s, qx1 = (q.x + q.w) * s, qy1 = (q.y + q.h) * s;
  let X0 = qx0, Y0 = qy0, X1 = qx1, Y1 = qy1;
  // Une ligne/colonne noire collée au code en fait partie (on s'arrête au premier blanc de 2 pt).
  const noirLigne = (y, a, b2) => { for (let x = a; x < b2; x++) { const i = (y * w + x) * 4; if (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 128) return true; } return false; };
  const noirCol = (x, a, b2) => { for (let y = a; y < b2; y++) { const i = (y * w + x) * 4; if (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 128) return true; } return false; };
  const vide = Math.max(2, Math.round(2 * s));
  let k = 0; for (let y = Math.floor(qy0) - 1; y >= y0 && k < vide; y--) { if (noirLigne(y, Math.floor(X0), Math.ceil(X1))) { Y0 = y; k = 0; } else k++; }
  k = 0; for (let y = Math.ceil(qy1); y < y1 && k < vide; y++) { if (noirLigne(y, Math.floor(X0), Math.ceil(X1))) { Y1 = y + 1; k = 0; } else k++; }
  k = 0; for (let x = Math.floor(qx0) - 1; x >= x0 && k < vide; x--) { if (noirCol(x, Math.floor(Y0), Math.ceil(Y1))) { X0 = x; k = 0; } else k++; }
  k = 0; for (let x = Math.ceil(qx1); x < x1 && k < vide; x++) { if (noirCol(x, Math.floor(Y0), Math.ceil(Y1))) { X1 = x + 1; k = 0; } else k++; }
  return { x: X0 / s, y: Y0 / s, w: (X1 - X0) / s, h: (Y1 - Y0) / s };
};
// La zone de silence d'un QR : 4 modules (la norme), 3 mm au moins.
const gardeQr = (rendu, q) => {
  let mod = null; try { const s = rendu.s; const m = moduleDuCode(rendu.pixels, rendu.w, rendu.h, { x: q.x * s, y: q.y * s, w: q.w * s, h: q.h * s }); mod = m != null ? m / s : null; } catch (_) { mod = null; }
  return Math.max(MENTION2.gardeQrMin, mod != null ? 4.5 * mod : q.w * 0.16);
};
// LES ZONES INTERDITES d'une page rendue (points, page affichée) : chaque code-barres + 5 mm, chaque QR + sa zone
// de silence, chaque adresse donnée. `codes` affinés rendus à part (l'éditeur les hachure, le banc les juge).
// (16 nov.) DU TEXTE N'EST PAS UN CODE. `zonesCodesTampon` prend aussi une ligne de titre gras (« Comment utiliser votre
// étiquette ») ou un gros « 24R » : mesuré sur les bordereaux d'exemple, ces faux codes refusaient un tampon posé à la
// main SUR DU TEXTE (que Julien permet). Un CODE-BARRES est fait de barres PLEINES : presque chaque colonne encrée l'est
// sur toute sa hauteur (≥ 60 %, chiffres dessous compris) ; un QR / un code 2D alterne dans les deux sens sans ligne ni
// colonne vide. Une ligne de texte n'a que quelques jambages pleins. Ce qui n'est ni l'un ni l'autre n'est pas protégé
// comme un code (le tampon automatique, lui, évite toute encre).
const estUnCode = (rendu, q) => {
  const { pixels: d, w, h, s } = rendu;
  const X0 = Math.max(0, Math.floor(q.x * s)), Y0 = Math.max(0, Math.floor(q.y * s)), X1 = Math.min(w, Math.ceil((q.x + q.w) * s)), Y1 = Math.min(h, Math.ceil((q.y + q.h) * s));
  const noir = (x, y) => { const i = (y * w + x) * 4; return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 128; };
  let a = 1e9, b = -1, c = 1e9, e = -1;
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) if (noir(x, y)) { if (y < a) a = y; if (y > b) b = y; if (x < c) c = x; if (x > e) e = x; }
  if (b < 0 || b - a < 4 || e - c < 4) return true;
  const H = b - a + 1;
  let encrees = 0, pleines = 0, cv = 0;
  for (let x = c; x <= e; x++) { let run = 0, best = 0, vu = false; for (let y = a; y <= b; y++) { if (noir(x, y)) { run++; vu = true; if (run > best) best = run; } else run = 0; } if (!vu) { cv++; continue; } encrees++; if (best >= 0.6 * H) pleines++; }
  if (encrees && pleines / encrees >= 0.7) return true;                         // code-barres
  // Le même code-barres sur une page TOURNÉE (Vestiaire, /Rotate 270) : ses barres sont des rangées pleines.
  const L = e - c + 1; let encR = 0, pleinesR = 0, rv = 0;
  for (let y = a; y <= b; y++) { let run = 0, best = 0, vu = false; for (let x = c; x <= e; x++) { if (noir(x, y)) { run++; vu = true; if (run > best) best = run; } else run = 0; } if (!vu) { rv++; continue; } encR++; if (best >= 0.6 * L) pleinesR++; }
  if (encR && pleinesR / encR >= 0.7) return true;
  return rv / H < 0.05 && cv / (e - c + 1) < 0.05 && alterneDeuxSens(rendu, { x: c / s, y: a / s, w: (e - c + 1) / s, h: H / s });   // QR, code 2D
};
const zonesInterditesTampon = (rendu, adresses = []) => {
  // (17 nov.) Une « zone de code » de plus de 75 mm dans les DEUX sens n'est pas un code (un QR d'étiquette fait 20 à 50 mm,
  // un code-barres est long mais bas) : c'est une page de texte serré qu'un rendu de police a vue comme des barres (vu en CI :
  // toute l'étiquette interdite, le N° posé à la main renvoyé sur une fiche).
  const codes = zonesCodesTampon(rendu).filter((q) => !(q.w > 75 * MM_M && q.h > 75 * MM_M) && estUnCode(rendu, q)).map((q) => (estCarreCode(q) && alterneDeuxSens(rendu, q) ? { ...affinerCode(rendu, q), qr: true } : { ...q, qr: false }));
  // Le cartouche garde 5 mm autour de TOUT code (la règle de toujours) ; la mention, collée au QR par la décision de
  // Julien, garde sa zone de silence mesurée (`interditsMention`).
  const gardes = codes.map((q) => (q.qr ? gardeQr(rendu, q) : MENTION.codes));
  const interdits = codes.map((q, i) => ({ ...elargir(q, Math.max(gardes[i], MENTION.codes)), quoi: q.qr ? 'qr' : 'code' }));
  const interditsMention = codes.map((q, i) => ({ ...elargir(q, gardes[i]), quoi: q.qr ? 'qr' : 'code' }));
  for (const a of adresses || []) { interdits.push({ ...a, quoi: 'adresse' }); interditsMention.push({ ...a, quoi: 'adresse' }); }
  return { codes, interdits, interditsMention };
};
// ── (17 nov., lot tampon-qr) LA MENTION VRAIMENT JUSTE AU-DESSUS DU CODE, POUR CHAQUE TRANSPORTEUR ─────────────────
// Julien, 17 nov. : « pour l'impression c'est très bien, seulement je veux que le créé par vrm.center soit vraiment
// juste au-dessus du qrcode, pas en dessous ou sur les côtés là où on met le scotch ». MESURÉ sur la règle du 16 nov.
// (banc scripts/bancs/tampon-qr.cjs, 11 bordereaux inventés à la forme de chaque transporteur × A4 · 10×15 · 4 par page :
// 0 juste sur 33) : la mention allait 8 à 12 mm au-dessus (la zone de silence de 4,5 modules PLUS le glissement), EN
// DESSOUS quand un texte occupait le dessus, rien sur l'étiquette Chronopost / Relais Colis / Hermes en thermique, et
// sur une étiquette DE TRAVERS (page Vestiaire /Rotate 270, Relais Colis couchée dans une A4) elle était écrite dans le
// sens de la PAGE : « au-dessus » de la page = SUR LE CÔTÉ de l'étiquette, là où va le scotch. Donc, par défaut :
//   · LE CODE VISÉ : le plus grand code 2D (QR, DataMatrix, MaxiCode) de l'étiquette (dans son cadre s'il est connu) ;
//     un petit code décoratif (côté < 12 % du petit côté de l'étiquette : « télécharge l'appli ») n'en est pas un ;
//     SANS code 2D, le code-barres principal (le plus grand) — le repli est voulu, pas un défaut ; sans aucun code, la
//     règle d'avant (centrée sous l'adresse, plus bas) ;
//   · LE SENS DE L'ÉTIQUETTE : celui de ses lignes de texte autour du code (pdf.js, `rendu.textes`), sinon `o.sens`
//     (le sens où VRM l'a tournée sur le rouleau) ; « au-dessus » est le haut de l'ÉTIQUETTE, et la mention s'écrit
//     dans son sens de lecture ;
//   · CENTRÉE sur l'axe du code ; le bas de ses lettres (le jambage du « p ») à 3 mm du bord du code (2 à 4 mm) ;
//   · JAMAIS SUR L'ENCRE (texte, cadre, trait, autre code, adresse) : la bande est lue sur le rendu ; trop étroite, la
//     police RAPETISSE par demi-point jusqu'à 4,5 pt (lisible imprimé) ; toujours rien ⇒ AUCUNE mention (`via:
//     'aucune-place'`) — jamais dessous, jamais à côté ;
//   · jamais hors du cadre de l'étiquette (découpé, il emporterait la mention), ni dans la marge non imprimable.
const MENTION3 = { ecarts: [3, 3.5, 2.5, 4, 2.25].map((x) => x * MM_M), tailleMin: 4.5, pas: 0.5, haut: 0.8, bas: 0.22, marge: 0.5 * MM_M, decoratif: 0.12, autour: 45 * MM_M };
// Le sens de lecture (0 · 90 · 180 · 270 degrés, sens horaire sur la page affichée) des lignes de texte dans `z`
// (points ; null = toute la page), pondéré par leur longueur. null : aucun texte.
const sensDuTexte = (textes, z) => {
  const score = [0, 0, 0, 0];
  for (const t of textes || []) {
    if (z && (t.x < z.x || t.x > z.x + z.w || t.y < z.y || t.y > z.y + z.h)) continue;
    const k = ((Math.round(Math.atan2(t.dy, t.dx) * 2 / Math.PI) % 4) + 4) % 4; score[k] += t.n || 1;
  }
  let k = 0; for (let i = 1; i < 4; i++) if (score[i] > score[k]) k = i;
  return score[k] > 0 ? k * 90 : null;
};
// Le repère de l'étiquette sur une page affichée W × H (points) : (x, y) → (u le long du texte, v vers le BAS de
// l'étiquette), et l'inverse. Pour a = 90 le texte descend : le haut de l'étiquette est à DROITE ; pour 270, à gauche.
const repereEtiquette = (a, W, H) => {
  if (a === 90) return { vers: (x, y) => [y, W - x], depuis: (u, v) => [W - v, u] };
  if (a === 180) return { vers: (x, y) => [W - x, H - y], depuis: (u, v) => [W - u, H - v] };
  if (a === 270) return { vers: (x, y) => [H - y, x], depuis: (u, v) => [v, H - u] };
  return { vers: (x, y) => [x, y], depuis: (u, v) => [u, v] };
};
// La boîte ENTIÈRE du code dont `q` (points) est un morceau : l'encre (luminance < 128) reliée à lui, les blancs de
// moins de 1,6 mm en largeur et 0,8 mm en hauteur franchis (l'espace large d'un code-barres, les modules blancs d'un
// QR) — jamais la zone de silence (2 mm au moins). Un résultat démesuré (collé à un bloc de texte) rend `q` tel quel.
const boiteEntiereCode = (rendu, q) => {
  const { pixels: d, w, h, s } = rendu, k = Math.max(1, Math.round(0.25 * MM_M * s));
  const lim = elargir(q, 60 * MM_M), X0 = Math.max(0, Math.floor(lim.x * s)), Y0 = Math.max(0, Math.floor(lim.y * s));
  const X1 = Math.min(w, Math.ceil((lim.x + lim.w) * s)), Y1 = Math.min(h, Math.ceil((lim.y + lim.h) * s));
  const cw = Math.ceil((X1 - X0) / k), ch = Math.ceil((Y1 - Y0) / k); if (cw < 1 || ch < 1) return q;
  const encre = new Uint8Array(cw * ch);
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const i = (y * w + x) * 4; if (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 128) encre[(((y - Y0) / k) | 0) * cw + (((x - X0) / k) | 0)] = 1; }
  const rx = Math.max(1, Math.round(0.8 * MM_M * s / k)), ry = Math.max(1, Math.round(0.4 * MM_M * s / k));
  const st = cw + 1, sm = new Uint32Array(st * (ch + 1));
  for (let y = 0; y < ch; y++) { let r = 0; for (let x = 0; x < cw; x++) { r += encre[y * cw + x]; sm[(y + 1) * st + x + 1] = sm[y * st + x + 1] + r; } }
  const plein = (x, y) => { const a = Math.max(0, x - rx), b = Math.max(0, y - ry), c = Math.min(cw, x + rx + 1), e = Math.min(ch, y + ry + 1); return sm[e * st + c] - sm[b * st + c] - sm[e * st + a] + sm[b * st + a] > 0; };
  const vu = new Uint8Array(cw * ch), pile = [];
  const qx0 = Math.max(0, Math.floor((q.x * s - X0) / k)), qy0 = Math.max(0, Math.floor((q.y * s - Y0) / k)), qx1 = Math.min(cw - 1, Math.floor(((q.x + q.w) * s - X0) / k)), qy1 = Math.min(ch - 1, Math.floor(((q.y + q.h) * s - Y0) / k));
  for (let y = qy0; y <= qy1; y++) for (let x = qx0; x <= qx1; x++) if (encre[y * cw + x]) { vu[y * cw + x] = 1; pile.push(y * cw + x); }
  let a0 = 1e9, b0 = 1e9, a1 = -1, b1 = -1;
  while (pile.length) {
    const j = pile.pop(), x = j % cw, y = (j / cw) | 0;
    if (encre[j]) { if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= cw || Y >= ch) continue; const m = Y * cw + X; if (!vu[m] && plein(X, Y)) { vu[m] = 1; pile.push(m); } }
  }
  if (a1 < 0) return q;
  const b = { x: (X0 + a0 * k) / s, y: (Y0 + b0 * k) / s, w: ((a1 - a0 + 1) * k) / s, h: ((b1 - b0 + 1) * k) / s };
  return b.w > 90 * MM_M || b.h > 90 * MM_M || b.w * b.h > Math.max(4 * q.w * q.h, 60 * 60 * MM_M * MM_M) ? q : b;
};
const codes2DEpars = (rendu, connus) => {
  const { pixels: d, w, h, s } = rendu, t = Math.max(4, Math.round(6 * s)), cw = Math.floor(w / t), ch = Math.floor(h / t);
  const noir = (x, y) => { const i = (y * w + x) * 4; return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 128; };
  const c = new Uint8Array(cw * ch);
  for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
    let n = 0, th = 0, tv = 0;
    for (let y = cy * t; y < cy * t + t; y++) for (let x = cx * t; x < cx * t + t; x++) { const a = noir(x, y); if (a) n++; if (x > cx * t && a !== noir(x - 1, y)) th++; if (y > cy * t && a !== noir(x, y - 1)) tv++; }
    const part = n / (t * t), f = t * (t / s);
    if (part >= 0.12 && part <= 0.85 && th / f >= 0.1 && tv / f >= 0.1) c[cy * cw + cx] = 1;
  }
  const vu = new Uint8Array(cw * ch), out = [];
  for (let i = 0; i < c.length; i++) {
    if (!c[i] || vu[i]) continue;
    const pile = [i]; vu[i] = 1; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    while (pile.length) { const j = pile.pop(), x = j % cw, y = (j / cw) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, k = Y * cw + X; if (X >= 0 && Y >= 0 && X < cw && Y < ch && c[k] && !vu[k]) { vu[k] = 1; pile.push(k); } } }
    const q = { x: x0 * t / s, y: y0 * t / s, w: (x1 - x0 + 1) * t / s, h: (y1 - y0 + 1) * t / s };
    if (!estCarreCode(q) || Math.max(q.w, q.h) > 75 * MM_M) continue;
    if ((connus || []).some((k) => q.x < k.x + k.w && q.x + q.w > k.x && q.y < k.y + k.h && q.y + q.h > k.y)) continue;
    try { if (estUnCode(rendu, q) && alterneDeuxSens(rendu, q)) out.push({ ...q, qr: true }); } catch (_) {}
  }
  return out;
};
const boiteRepere = (f, b) => { const p = f(b.x, b.y), q = f(b.x + b.w, b.y + b.h); return { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), w: Math.abs(q[0] - p[0]), h: Math.abs(q[1] - p[1]) }; };
const seCroisent = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
// Pur (la page déjà rendue) : le code visé, le sens de l'étiquette et la place de la mention. `largeur(T)` : la
// longueur du texte à la taille T ; `o` : { codes, interdits, cadre, bord, T (taille voulue), sens (indice) }.
// Rend null (aucun code : la règle d'avant), { via: 'aucune-place', code } ou
// { via: 'qr-dessus' | 'code-dessus', code, a, T, debut: [x, y] (début de la ligne de base, page affichée), boite }.
const placerMentionSurCode = (rendu, largeur, o = {}) => {
  const s = rendu.s, W = rendu.w / s, H = rendu.h / s, B = o.bord != null ? o.bord : MENTION.bord;
  const page = { x: B, y: B, w: W - 2 * B, h: H - 2 * B };
  const C = o.cadre ? { x: Math.max(page.x, o.cadre.x), y: Math.max(page.y, o.cadre.y), w: 0, h: 0 } : { ...page };
  if (o.cadre) { C.w = Math.min(page.x + page.w, o.cadre.x + o.cadre.w) - C.x; C.h = Math.min(page.y + page.h, o.cadre.y + o.cadre.h) - C.y; }
  if (!(C.w > 0 && C.h > 0)) return null;
  const centreDans = (q, z) => q.x + q.w / 2 > z.x && q.x + q.w / 2 < z.x + z.w && q.y + q.h / 2 > z.y && q.y + q.h / 2 < z.y + z.h;
  // Les morceaux d'un même code d'abord RÉUNIS : la carte des codes est faite de cases de 6 pt, et un grand QR (ses
  // repères pleins) ou un code-barres à barres larges y sort en plusieurs morceaux (mesuré : Vinted Go, DPD) — centrer
  // sur un morceau décentrait la mention de 10 mm. Puis la boîte est affinée sur les vrais pixels du code.
  // + les codes 2D ÉPARS que la carte des codes ne voit pas (un MaxiCode UPS : alvéoles espacées, moins de 28 % d'encre
  // par case) — gardés seulement s'ils passent le même tri qu'un code (`estUnCode`, carré, alterne dans les deux sens).
  const bruts = [...(o.codes || []), ...codes2DEpars(rendu, o.codes || [])].filter((q) => !o.cadre || centreDans(q, o.cadre));
  const codes = fusionnerProches(bruts.map((q) => boiteEntiereCode(rendu, q)), 1 * MM_M).map((g) => {
    const qr = bruts.some((q) => q.qr && centreDans(q, g)) || (estCarreCode(g) && alterneDeuxSens(rendu, g));
    return { x: g.x, y: g.y, w: g.w, h: g.h, qr };
  });
  const ref = Math.min(C.w, C.h), aire = (q) => q.w * q.h;
  const deuxD = codes.filter((q) => q.qr && Math.min(q.w, q.h) >= MENTION3.decoratif * ref).sort((a, b) => aire(b) - aire(a));
  const barres = codes.filter((q) => !q.qr).sort((a, b) => aire(b) - aire(a));
  // Plusieurs étiquettes sur la feuille (2 ou 4 par A4) : chaque grand code d'étiquette (au moins 60 % du plus grand) est
  // essayé ; le premier qui a sa place au-dessus la prend.
  const cands = deuxD.length ? deuxD.filter((c) => aire(c) >= 0.6 * aire(deuxD[0])) : barres.slice(0, 1);
  if (!cands.length) return null;
  let premier = null;
  for (const q of cands) { const r = placerAuDessusDe(rendu, largeur, o, q, C, centreDans); if (r.via !== 'aucune-place') return r; premier = premier || r; }
  return premier;
};
const placerAuDessusDe = (rendu, largeur, o, q, C, centreDans) => {
  const s = rendu.s, W = rendu.w / s, H = rendu.h / s;
  // Le sens : les lignes de texte autour du code (dans le cadre), sinon toute la page, sinon l'indice.
  const autour = elargir(q, MENTION3.autour);
  let a = sensDuTexte(rendu.textes, o.cadre ? { x: Math.max(autour.x, o.cadre.x), y: Math.max(autour.y, o.cadre.y), w: Math.min(autour.x + autour.w, o.cadre.x + o.cadre.w) - Math.max(autour.x, o.cadre.x), h: Math.min(autour.y + autour.h, o.cadre.y + o.cadre.h) - Math.max(autour.y, o.cadre.y) } : autour);
  if (a == null) a = sensDuTexte(rendu.textes, o.cadre || null);
  if (a == null) a = [0, 90, 180, 270].includes(o.sens) ? o.sens : 0;
  const R = repereEtiquette(a, W, H), versR = (b) => boiteRepere(R.vers, b), depuisR = (b) => boiteRepere(R.depuis, b);
  const qf = versR(q), Cf = versR(C);
  // Les zones interdites, sauf celle du code visé lui-même (sa zone de silence est blanche : on la mesure à l'encre).
  const interdits = (o.interdits || []).filter((z) => !((z.quoi === 'qr' || z.quoi === 'code') && (centreDans(q, z) || centreDans(z, elargir(q, MM_M)))));
  const T0 = o.T || MENTION.taille, Tmin = Math.min(T0, MENTION3.tailleMin), M = MENTION3.marge;
  for (let T = T0; T >= Tmin - 1e-6; T -= MENTION3.pas) {
    const l = largeur(T); if (!(l > 0)) return { via: 'aucune-place', code: q, a };
    for (const g of MENTION3.ecarts) {
      let u0 = qf.x + qf.w / 2 - l / 2, vb = qf.y - g - MENTION3.bas * T;
      /*MUTATION-MENTION*/
      const lf = { x: u0, y: vb - MENTION3.haut * T, w: l, h: (MENTION3.haut + MENTION3.bas) * T };   // les lettres, repère étiquette
      if (lf.x < Cf.x || lf.y < Cf.y || lf.x + lf.w > Cf.x + Cf.w || lf.y + lf.h > Cf.y + Cf.h) continue;
      const lettres = depuisR(lf), garde = depuisR({ x: lf.x - M, y: lf.y - M, w: lf.w + 2 * M, h: lf.h + 2 * M });
      if (interdits.some((z) => seCroisent(lettres, z))) continue;
      if (encreDans(rendu, garde) !== 0) continue;
      return { via: q.qr ? 'qr-dessus' : 'code-dessus', code: q, a, T, debut: R.depuis(u0, vb), boite: lettres };
    }
  }
  return { via: 'aucune-place', code: q, a };
};
// Pur (la page déjà rendue) : sans aucun code sur l'étiquette, où poser une boîte bw × bh de mention (règle ③).
// `o` : { interdits, cadre, adresses, bord }. Rend { x, y, via, qr } (points) ou null.
const placerMentionDefaut = (rendu, bw, bh, o = {}) => {
  const s = rendu.s, W = rendu.w / s, H = rendu.h / s, B = o.bord != null ? o.bord : MENTION.bord, M = MENTION2.marge;
  const interdits = o.interdits || [];
  const libre = (x, y) => x >= B && y >= B && x + bw <= W - B && y + bh <= H - B
    && !interdits.some((z) => x < z.x + z.w && x + bw > z.x && y < z.y + z.h && y + bh > z.y)
    && encreDans(rendu, { x: x - M, y: y - M, w: bw + 2 * M, h: bh + 2 * M }) === 0;
  // ③ Centrée sur l'étiquette, sous l'adresse (sinon sous la moitié haute) ; on DESCEND jusqu'à la première bande blanche
  // suffisante (Julien : « descends jusqu'à la première bande blanche suffisante, toujours centré »), avec 3 mm de blanc
  // autour (jamais collée à un texte qu'on ne sait pas lire : un scan n'a pas de texte).
  const C = o.cadre || { x: 0, y: 0, w: W, h: H }, x = C.x + C.w / 2 - bw / 2, M2 = 3 * MM_M;
  const libre2 = (xx, y) => libre(xx, y) && encreDans(rendu, { x: xx - M2, y: y - M2, w: bw + 2 * M2, h: bh + 2 * M2 }) === 0;
  const ad = (o.adresses || []).filter((z) => z.x < C.x + C.w && z.x + z.w > C.x && z.y < C.y + C.h && z.y + z.h > C.y);
  const y0 = ad.length ? Math.max(...ad.map((z) => z.y + z.h)) + M2 : C.y + C.h / 2;
  for (let y = y0; y + bh <= H - B; y += MENTION2.pas) if (libre2(x, y)) return { x, y, via: ad.length ? 'adresse' : 'milieu', qr: null };
  return null;
};
// Pose la mention sur la page 1 (après ou avant le cartouche, voir `tamponnerBordereau`). `rendu` : la page AVANT
// tout tampon ; `o` : { th (thermique), k (S/M/L), place ('qr' · 'bas' · coins), libre ({ vx, vy } posée à la main),
// codes, interdits, cadre, adresses, evite (la boîte du cartouche, s'il est déjà posé) }. Rend la boîte posée
// { x, y, w, h, via, repousse } ou null. Ne lève jamais (le bordereau s'imprime toujours).
const poserMentionVrm = (PL, pdf, reg, rendu, o = {}) => {
  try {
    if (!rendu) return null;
    const page = pdf.getPages()[0], s = rendu.s, W = rendu.w / s, H = rendu.h / s;
    const T = (o.th ? MENTION2.tailleTh : MENTION.taille) * (o.k || 1), gris = o.th ? 0 : MENTION2.gris;
    const txt = texteEcrivable(reg, MENTION.texte); if (!txt) return null;
    const c = { w: Math.ceil(reg.widthOfTextAtSize(txt, T) + 2), h: Math.ceil(T * 1.1 + 2), pad: 1, lignes: [{ texte: txt, font: reg, taille: T, y: 1 + T * 0.8, gris }] };
    const B = o.th ? Math.max(1.5 * MM_M, o.marge || 0) : MENTION.bord;
    const interdits = [...(o.interdits || [])]; if (o.evite) interdits.push(elargir(o.evite, 3 * MM_M));
    if (o.libre && Number.isFinite(o.libre.vx) && Number.isFinite(o.libre.vy)) {
      // Posée à la main : à sa place, fond blanc dessous — repoussée hors des codes, des QR et de l'adresse.
      const p = repousserHorsInterdits({ x: o.libre.vx * W, y: o.libre.vy * H, w: c.w, h: c.h }, interdits, W, H);
      if (!p) return null;
      ecrireCartouche(PL, page, c, p.x, p.y, 1, true);
      return { x: p.x, y: p.y, w: c.w, h: c.h, via: 'libre', repousse: p.repousse };
    }
    let p = null;
    if (!o.place || o.place === 'qr') {
      // (17 nov., lot tampon-qr) Juste AU-DESSUS du code, dans le sens de l'étiquette ; sans code, la règle ③.
      const sur = placerMentionSurCode(rendu, (t) => reg.widthOfTextAtSize(txt, t), { codes: o.codes, interdits, cadre: o.cadre, bord: B, T, sens: o.sens });
      if (sur && sur.via === 'aucune-place') return null;
      if (sur) {
        const b = page.getCropBox(), r = rotationPage(page), d0 = versPdfAffiche(b, r, sur.debut[0], sur.debut[1]);
        page.resetPosition();
        page.drawText(txt, { x: d0.x, y: d0.y, size: sur.T, font: reg, color: PL.rgb(gris, gris, gris), rotate: PL.degrees(r - sur.a) });
        return { ...sur.boite, via: sur.via, repousse: false, a: sur.a, taille: sur.T };
      }
      p = placerMentionDefaut(rendu, c.w, c.h, { interdits, cadre: o.cadre, adresses: o.adresses, bord: B });
    } else {
      const cible = CIBLES_TAMPON[o.place];
      const zones = [...interdits, { x: 0, y: 0, w: W, h: B }, { x: 0, y: H - B, w: W, h: B }, { x: 0, y: 0, w: B, h: H }, { x: W - B, y: 0, w: B, h: H }];
      const bloques = zones.map((z) => ({ x: z.x * s, y: z.y * s, w: z.w * s, h: z.h * s }));
      const q = trouverZoneBlanche(rendu.pixels, rendu.w, rendu.h, Math.ceil(c.w * s), Math.ceil(c.h * s), { mx: Math.round(MENTION2.marge * s), my: Math.round(MENTION2.marge * s) }, { bloques, vers: cible ? { x: cible[0] * rendu.w, y: cible[1] * rendu.h } : null });
      if (q) p = { x: q.x / s, y: q.y / s, via: o.place };
    }
    if (!p) return null;
    ecrireCartouche(PL, page, c, p.x, p.y);
    return { x: p.x, y: p.y, w: c.w, h: c.h, via: p.via, repousse: false };
  } catch (_) { return null; }
};
// ⟦← App.jsx #6⟧
// ⟦→ ecrans/Feuilles.jsx #10⟧
// ② La page 1 redessinée telle qu'elle s'affiche, à l'échelle 1:1, sur une
// page plus haute de `TAMPON.bande` : le cartouche va dans la bande, dessous.
const pageAvecBande = async (PL, pdf, bold, reg, numero, titre) => {
  const page = pdf.getPages()[0], b = page.getCropBox(), r = rotationPage(page), { w, h } = tailleAffichee(page);
  const B = TAMPON.bande;
  const emb = await pdf.embedPage(page, { left: b.x, bottom: b.y, right: b.x + b.width, top: b.y + b.height });
  const neuve = pdf.insertPage(0, [w, h + B]);
  // pdf-lib tourne autour du coin bas-gauche, dans le sens trigonométrique.
  const pose = r === 90 ? { x: 0, y: B + b.width, a: -90 } : r === 180 ? { x: b.width, y: B + b.height, a: 180 } : r === 270 ? { x: b.height, y: B, a: 90 } : { x: 0, y: B, a: 0 };
  neuve.drawPage(emb, { x: pose.x, y: pose.y, rotate: PL.degrees(pose.a) });
  pdf.removePage(1);
  for (const v of CARTOUCHES) {
    const c = cartoucheTampon(bold, reg, numero, titre, { ...v, l: Math.min(v.l, w - 16) });
    if (c && c.h <= B - 4) { ecrireCartouche(PL, neuve, c, 8, h + (B - c.h) / 2); return true; }
  }
  return false;
};
// ③ La fiche colis : une page 10×15 cm juste après la page 1.
const ajouterFicheColis = (PL, pdf, bold, reg, numero, titre, retour = false) => {
  const W = 100 * MM_PT, H = 150 * MM_PT, m = 8 * MM_PT;
  const p = pdf.insertPage(1, [W, H]);
  const lg = ligneGrande(bold, retour && numero && typeof numero === 'object' ? '' : numero), n = lg.n, t = texteEcrivable(reg, titre);
  let y = H - m;
  if (retour) {
    // (16 nov.) La fiche d'un RETOUR : « RETOUR » en très grand, cerné, puis le N°, le titre, « pas une vente ».
    const mr = motsTamponRetour({ num: n }, tr), haut = texteEcrivable(bold, mr.haut) || 'RETOUR';
    let tg = 72; while (tg > 16 && bold.widthOfTextAtSize(haut, tg) > W - 2 * m - 12) tg--;
    p.drawRectangle({ x: m, y: y - tg - 8, width: W - 2 * m, height: tg + 8, borderColor: PL.rgb(0, 0, 0), borderWidth: 3 });
    y -= tg * 0.8 + 4; p.drawText(haut, { x: m + 6, y, size: tg, font: bold, color: PL.rgb(0, 0, 0) }); y -= tg * 0.3 + 10;
    if (mr.num) { const txt = texteEcrivable(bold, mr.num); let tn = 40; while (tn > 12 && bold.widthOfTextAtSize(txt, tn) > W - 2 * m) tn--; y -= tn * 0.8; p.drawText(txt, { x: m, y, size: tn, font: bold, color: PL.rgb(0, 0, 0) }); y -= tn * 0.45; }
    for (const l of couperLignes(reg, 14, t, W - 2 * m, 4)) { y -= 17; p.drawText(l, { x: m, y, size: 14, font: reg, color: PL.rgb(0, 0, 0) }); }
    for (const l of couperLignes(bold, 12, texteEcrivable(bold, mr.bas), W - 2 * m, 2)) { y -= 16; p.drawText(l, { x: m, y, size: 12, font: bold, color: PL.rgb(0, 0, 0) }); }
    p.drawText(texteEcrivable(reg, mr.pied), { x: m, y: m, size: 7.5, font: reg, color: PL.rgb(0.35, 0.35, 0.35) });
    return;
  }
  if (lg.grand) {
    const txt = lg.grand; let tn = 64;
    while (tn > 12 && bold.widthOfTextAtSize(txt, tn) > W - 2 * m) tn--;
    y -= tn * 0.8; p.drawText(txt, { x: m, y, size: tn, font: bold, color: PL.rgb(0, 0, 0) }); y -= tn * 0.45;
  }
  for (const l of couperLignes(reg, 15, t, W - 2 * m, 6)) { y -= 18; p.drawText(l, { x: m, y, size: 15, font: reg, color: PL.rgb(0, 0, 0) }); }
  p.drawText(texteEcrivable(reg, 'Fiche colis VRM — pas une étiquette de transport'), { x: m, y: m, size: 7.5, font: reg, color: PL.rgb(0.35, 0.35, 0.35) });
};
// ③ bis (11 nov., lot thermique) LA FICHE DE PRÉPARATION : en thermique, quand aucune place
// sûre n'existe sur l'étiquette (hors codes, hors adresses), une 2ᵉ étiquette du MÊME papier
// suit : N°, titre, taille, photo en noir (tramée), emplacement. Elle va DANS le colis, pas
// dessus — le titre n'y est vu de personne. Tout en noir (pas de gris en thermique).
const ajouterFichePreparation = async (PL, pdf, bold, reg, { numero = '', titre = '', taille = '', photo = null, emplacement = '', W, H, retour = false }) => {
  const p = pdf.insertPage(1, [W, H]), m = Math.max(3 * MM_PT, Math.min(W, H) * 0.04), noir = PL.rgb(0, 0, 0), L = W - 2 * m;
  let y = H - m;
  const ligne = (t, f, taille) => { y -= taille * 1.05; if (y < m) return false; p.drawText(t, { x: m, y, size: taille, font: f, color: noir }); y -= taille * 0.25; return true; };
  const tt = Math.max(6, Math.min(9, W / 32));
  if (retour) {
    // (16 nov.) La fiche d'un RETOUR dit RETOUR en premier, en très grand, cerné : jamais la fiche d'une vente.
    const mr = motsTamponRetour({ num: typeof numero === 'object' ? '' : numero }, tr), haut = texteEcrivable(bold, mr.haut) || 'RETOUR';
    let tg = Math.min(64, H * 0.16); while (tg > 10 && bold.widthOfTextAtSize(haut, tg) > L - 8) tg--;
    p.drawRectangle({ x: m, y: y - tg - 6, width: L, height: tg + 6, borderColor: noir, borderWidth: 2.5 });
    ligne(haut, bold, tg); y -= 4;
    for (const l of couperLignes(bold, tt, texteEcrivable(bold, mr.bas), L, 2)) ligne(l, bold, tt);
  } else
  for (const l of couperLignes(bold, tt, texteEcrivable(bold, 'Fiche de préparation · à mettre DANS le colis, pas dessus'), L, 2)) ligne(l, bold, tt);
  p.drawLine({ start: { x: m, y: y - 1 }, end: { x: W - m, y: y - 1 }, thickness: 0.8, color: noir }); y -= 3;
  const lg = ligneGrande(bold, numero);
  if (lg.grand) { const txt = lg.grand; let tn = Math.min(64, H * 0.16); while (tn > 10 && bold.widthOfTextAtSize(txt, tn) > L) tn--; ligne(txt, bold, tn); }
  if (typeof photo === 'function') { try { photo = await photo(); } catch (_) { photo = null; } }
  if (photo) {
    try {
      const img = await pdf.embedPng(photo), hMax = Math.max(0, Math.min(H * 0.34, y - m - 40)), k = Math.min(L / img.width, hMax / img.height);
      if (k > 0 && img.height * k > 20) { const iw = img.width * k, ih = img.height * k; y -= ih; p.drawImage(img, { x: m + (L - iw) / 2, y, width: iw, height: ih }); y -= 4; }
    } catch (_) {}
  }
  const tl = Math.max(7, Math.min(13, W / 22));
  for (const l of couperLignes(reg, tl, texteEcrivable(reg, titre), L, 4)) if (!ligne(l, reg, tl)) break;
  const t2 = String(taille || '').trim(); if (t2) ligne(texteEcrivable(bold, `Taille ${t2}`), bold, tl);
  const e = String(emplacement || '').trim(); if (e) for (const l of couperLignes(reg, tl * 0.9, texteEcrivable(reg, `Rangé : ${e}`), L, 2)) if (!ligne(l, reg, tl * 0.9)) break;
  return true;
};
// LE chemin unique. Tamponne la page 1 de `pdf` (pdf-lib, déjà la COPIE
// d'impression). `thermique` : la page doit garder sa taille (pas de bande).
// `choix` : la place choisie à la main ({ vx, vy, vw, v }, voir « LE TAMPON
// LIBRE ») — posée telle quelle, même sur du texte, fond blanc dessous.
// Rend { mode: 'libre'|'blanc'|'bande'|'fiche'|'rien', raison }. Ne lève
// jamais : le bordereau s'imprime toujours.
// (11 nov., lot thermique) `bloques` : codes et adresses de l'étiquette posée (points, page
// affichée), jamais sous le tampon ; `fiche` : en thermique, { actif, W, H, … } — sans place sûre,
// la fiche de préparation (actif) ou RIEN de tamponné (mode 'aucun', dit), jamais la fiche
// 10×15 d'une A4 ; `th` : la mention en noir fin autour de l'étiquette (`poserMentionVrm`).
// (16 nov., lot impression-retours) `retour` : un bordereau de RETOUR (achat renvoyé) — le cartouche RETOUR
// (`cartoucheTampon(…, true)`), TOUJOURS posé (même sans N° ni titre : le mot RETOUR suffit à le distinguer),
// et en thermique la fiche de préparation RETOUR même si le réglage l'a éteinte (jamais « rien de tamponné »).
// (16 nov., lot tampons-parametres) `tampon` : ce que `vrm_tampons` dit pour CE bordereau (`resoudreTampon`) —
// { k (taille S/M/L du cartouche), place ('auto' ou une place rapide), mention (bool), kMention, placeMention
// ('qr' par défaut : au-dessus du QR), libreMention ({ vx, vy } posée à la main), adresses / cadre (page A4) }.
// GARDE-FOU INVIOLABLE : ni le cartouche ni la mention ne recouvrent un code-barres, un QR (zone de silence
// comprise) ou une adresse repérée — une place posée à la main qui chevauche est REPOUSSÉE à la place libre la
// plus proche (`repousse: true`, l'écran le dit). Rend aussi `mentionBoite`, `interdits`, `codes` (l'éditeur
// de Paramètres les dessine, le banc les juge).
const texteLot = (x) => (x && Array.isArray(x.lot) ? x.lot.map((segs) => (segs || []).map((m) => String((m && m.t) || '').trim()).filter(Boolean).join(' ')).filter(Boolean).join(' / ') : '');
const tamponnerBordereau = async (PL, pdf, { numero, titre, grand = '', thermique = false, choix = null, bloques = [], fiche = null, th = null, tampon = null, retour = false } = {}) => {
  // (30 déc., v18-tampon) Une vente EN LOT : `numero` = { lot: [lignes] } (poserBordereau) — une ligne par article dans le cartouche ;
  // sur une fiche colis, les mêmes lignes en texte (`texteLot`).
  const lotT = !retour && numero && typeof numero === 'object' && Array.isArray(numero.lot) ? numero : null;
  const n0 = lotT ? '' : String(numero == null ? '' : numero).trim(), t = lotT ? texteLot(lotT) : String(titre == null ? '' : titre).trim();
  // (20 déc., lot etiquetage) `grand` : SA référence sur la grande ligne quand la case N° est éteinte (texteDuCartouche). Jamais
  // avec un N° ni sur un retour ; portée jusqu'au dessin par `{ grand }` (ligneGrande : écrite telle quelle, sans « N° »).
  const g = !n0 && !retour ? String(grand == null ? '' : grand).trim() : '';
  const n = lotT || (g ? { grand: g } : n0);
  // (17 nov., lot tampon-qr) « Créé par vrm.center » ne s'enlève plus (Julien) : posé à CHAQUE impression, quel que soit
  // le réglage rangé, à sa place de toujours (au-dessus du code) — jamais à la main, jamais une autre place rapide.
  const T = tampon || {}, veutMention = true;
  if (!n && !t && !veutMention && !retour) return { mode: 'rien', raison: '' };
  const bold = await pdf.embedFont(PL.StandardFonts.HelveticaBold), reg = await pdf.embedFont(PL.StandardFonts.Helvetica);
  const page = pdf.getPages()[0], { w: W0, h: H0 } = tailleAffichee(page);
  let rendu = null, renduErr = null; try { rendu = await rendrePremierePage(pdf); } catch (e) { renduErr = e; }
  // (17 nov., lot tampon-qr) Une étiquette passée au noir pur est une IMAGE : ses lignes de texte (le sens de lecture)
  // sont celles de la page vectorielle d'avant, lues par l'appelant.
  if (rendu && !(rendu.textes || []).length && th && th.textes) rendu.textes = th.textes;
  const adresses = [...((th && th.adresses) || []), ...(T.adresses || [])];
  const zi = rendu ? zonesInterditesTampon(rendu, adresses) : { codes: [], interdits: adresses.map((a) => ({ ...a, quoi: 'adresse' })), interditsMention: adresses.map((a) => ({ ...a, quoi: 'adresse' })) };
  // Les « codes » de l'étiquette posée (thermique) repassent le même tri : un pavé de texte serré n'est pas un code.
  // (jugé sur la boîte du code elle-même : les bloques sont élargis de leur garde de 5 mm)
  const bloquesVrais = (bloques || []).filter((z) => z.quoi !== 'code' || !rendu || estUnCode(rendu, { x: z.x + MENTION.codes, y: z.y + MENTION.codes, w: Math.max(1, z.w - 2 * MENTION.codes), h: Math.max(1, z.h - 2 * MENTION.codes) }));
  const interdits = [...zi.interdits, ...bloquesVrais.map((z) => ({ ...z, quoi: z.quoi || 'bloque' }))];
  const cadre = (th && th.boite) || T.cadre || null;
  // (La mention garde la zone de silence MESURÉE de chaque QR, pas les 5 mm forfaitaires du cartouche.)
  const interditsM = [...zi.interditsMention, ...bloquesVrais.filter((z) => z.quoi !== 'code')];
  // (Sur une imprimante thermique, même la page entière : la mention en noir fin — une tête thermique tramerait le gris.)
  const mentionO = { th: !!th || !!thermique, marge: th && th.marge, sens: th ? th.sens : null, k: 1, place: 'qr', libre: null, codes: zi.codes, interdits: interditsM, cadre, adresses };
  const encreEtiquette = cadre && rendu ? boiteEncreDans(rendu, cadre) : null;
  const fin = (r, mb) => ({ ...r, mention: !!mb, mentionBoite: mb || null, interdits, interditsMention: interditsM, codes: zi.codes, etiquette: encreEtiquette || cadre || null });
  // ① Le cartouche posé À LA MAIN : à sa place (fond blanc dessous, même sur du texte — son choix), repoussé hors
  // des codes, des QR et de l'adresse ; la mention vient ensuite, à côté de lui.
  if ((n || t || retour) && choixTamponValide(choix)) {
    const pl = placeLibreTampon(page, bold, reg, n, t, choix, retour);
    if (pl) {
      const w = pl.c.w * pl.k, h = pl.c.h * pl.k, p = repousserHorsInterdits({ x: pl.x, y: pl.y, w, h }, interdits, W0, H0);
      if (p) {
        const place = { x: p.x, y: p.y, w, h, v: choix.v | 0 };
        ecrireCartouche(PL, page, pl.c, p.x, p.y, pl.k, true);
        const mb = veutMention ? poserMentionVrm(PL, pdf, reg, rendu, { ...mentionO, evite: place }) : null;
        return fin({ mode: 'libre', raison: '', place, repousse: p.repousse }, mb);
      }
    }
  }
  // ② La mention d'abord (sa place est la décision de Julien : au-dessus du QR), puis le cartouche dans une zone
  // blanche hors d'elle, hors des codes et de l'adresse.
  const mb = veutMention ? poserMentionVrm(PL, pdf, reg, rendu, mentionO) : null;
  if (!n && !t && !retour) return fin({ mode: 'rien', raison: '' }, mb);
  let raison = '';
  try {
    if (!rendu) throw renduErr || Error('rendu');
    const bl = [...interdits, ...(mb ? [elargir(mb, 4 * MM_M)] : [])];
    const lis = !!T.lisible && !thermique;
    const place = await chercherPlaceTampon(pdf, bold, reg, n, t, rendu, bl, { k: T.k, place: T.place, retour, cadre, lisible: lis, versCadre: !!T.versCadre });
    if (place) { const boite = { x: place.x, y: place.y, w: place.c.w, h: place.c.h, v: place.lisible ? 10 + place.v : place.v }; ecrireCartouche(PL, page, place.c, place.x, place.y); return fin({ mode: 'blanc', raison: '', place: boite, zone: place.zone }, mb); }
    // (1er déc.) Aucun blanc avec ses marges : la MARGE de l'étiquette (1,5 mm de blanc autour du cartouche au lieu de
    // 5 × 3,5 mm), toujours hors de tout texte, code-barres, QR et adresse — et l'aperçu le DIT (`mode: 'marge'`).
    if (cadre && !thermique) {
      const pm = await chercherPlaceTampon(pdf, bold, reg, n, t, rendu, bl, { k: T.k, retour, cadre, seulementCadre: true, marge: 1.5 * MM_M, lisible: lis });
      if (pm) { const boite = { x: pm.x, y: pm.y, w: pm.c.w, h: pm.c.h, v: pm.lisible ? 10 + pm.v : pm.v }; ecrireCartouche(PL, page, pm.c, pm.x, pm.y); return fin({ mode: 'marge', raison: 'marge de l’étiquette', place: boite, zone: 'etiquette' }, mb); }
    }
    // (2 déc., lot bordereau-format) Aucun blanc pour un N° de 12 mm (une A4 couverte, un scan) : le cartouche de toujours,
    // plus petit, sur la MÊME feuille, plutôt qu'une page de plus (`petit: true`, l'aperçu le montre tel quel).
    if (lis) {
      const pp = await chercherPlaceTampon(pdf, bold, reg, n, t, rendu, bl, { k: T.k, place: T.place, retour, cadre, versCadre: !!T.versCadre });
      if (pp) { const boite = { x: pp.x, y: pp.y, w: pp.c.w, h: pp.c.h, v: pp.v }; ecrireCartouche(PL, page, pp.c, pp.x, pp.y); return fin({ mode: 'blanc', raison: '', place: boite, zone: pp.zone, petit: true }, mb); }
    }
    raison = (bloques || []).length ? 'aucune place sûre (hors codes et adresses)' : 'aucun espace libre sur la page';
  } catch (e) {
    raison = 'aperçu du PDF indisponible (' + String((e && e.message) || e).slice(0, 60) + ')';
  }
  const { w, h } = { w: W0, h: H0 };
  const BANDE_PERMISE = false;
  const tientA4 = (a, b) => (a <= A4_PT.w + 1 && b <= A4_PT.h + 1) || (a <= A4_PT.h + 1 && b <= A4_PT.w + 1);
  // (3 nov.) BANDE COUPÉE : le 28 oct. Julien a « explicitement refusé une bande ajoutée » (passation 2026-10-28). Sans zone libre, c'est la fiche colis qui suit l'étiquette. Rallumer seulement sur sa demande.
  if (BANDE_PERMISE && !retour && !thermique && tientA4(w, h + TAMPON.bande)) {
    try { if (await pageAvecBande(PL, pdf, bold, reg, n, t)) return fin({ mode: 'bande', raison }, mb); } catch (_) {}
  }
  if (thermique && fiche) {
    if (!fiche.actif && !retour) return fin({ mode: 'aucun', raison }, mb);
    await ajouterFichePreparation(PL, pdf, bold, reg, { numero: lotT ? '' : n, titre: lotT ? t : fiche.titre != null ? fiche.titre : t, taille: fiche.taille, photo: fiche.photo, emplacement: fiche.emplacement, W: fiche.W, H: fiche.H, retour });
    return fin({ mode: 'fiche', raison }, mb);
  }
  ajouterFicheColis(PL, pdf, bold, reg, lotT ? '' : n, t, retour);
  return fin({ mode: 'fiche', raison }, mb);
};
// ⟦← App.jsx #7⟧
const TH_RENDU = 4;
// ⟦← App.jsx #8⟧
// Le rectangle `r` (points PDF de `page`, sans la rotation d'affichage) seul, à 1:1.
const isolerZone = async (PL, page, r) => {
  const d = await PL.PDFDocument.create();
  const e = await d.embedPage(page, { left: r.x, bottom: r.y, right: r.x + r.w, top: r.y + r.h });
  d.addPage([r.w, r.h]).drawPage(e, { x: 0, y: 0 });
  return d;
};
// ① Les étiquettes de la zone `r` d'après l'encre : recadrées, avec leurs codes
// (boîtes en points PDF de `page`, `modulePt` = la plus fine barre). `decouper` :
// la zone peut porter 2 ou 4 étiquettes. Lève si pdf.js manque (l'appelant garde r).
const analyserZone = async (PL, page, r, { decouper = false } = {}) => {
  const d = await isolerZone(PL, page, r), rendu = await rendrePremierePage(d, TH_RENDU), S = rendu.s;
  const carte = carteEncre(rendu.pixels, rendu.w, rendu.h, { seuil: 235, k: 3 });
  // Un CODE, ici, mesure au moins 8 × 15 mm (un code-barres de transporteur, un QR) : un
  // titre en gras (« Mondial Relay », « 24R ») a les alternances d'un code, pas sa taille.
  const codesPx = fusionnerProches(zonesCodesTampon(rendu), 3 * MM_PT).filter((q) => Math.min(q.w, q.h) >= 8 * MM_PT && Math.max(q.w, q.h) >= 15 * MM_PT).map((q) => ({ x: q.x * S, y: q.y * S, w: q.w * S, h: q.h * S }));
  const parts = decouper ? decouperFeuille(carte, { x: 0, y: 0, w: rendu.w, h: rendu.h }, codesPx, { minCote: 80 * MM_PT * S, gouttiere: 4 * MM_PT * S }) : null;
  const versPdf = (b) => ({ x: r.x + b.x / S, y: r.y + (rendu.h - b.y - b.h) / S, w: b.w / S, h: b.h / S });
  const etiquettes = (parts || [{ x: 0, y: 0, w: rendu.w, h: rendu.h }]).map((z) => {
    const b = boiteEncre(carte, z, Math.round(3 * MM_PT * S)) || z;
    const codes = codesPx.filter((q) => q.x + q.w / 2 > b.x && q.x + q.w / 2 < b.x + b.w && q.y + q.h / 2 > b.y && q.y + q.h / 2 < b.y + b.h)
      .map((q) => { const mod = moduleDuCode(rendu.pixels, rendu.w, rendu.h, q); return { ...versPdf(q), modulePt: mod != null ? mod / S : null }; });
    return { ...versPdf(b), codes, analysee: true };
  });
  return { etiquettes, coupe: !!parts };
};
// Une boîte en points PDF de la page source → la page AFFICHÉE du papier (y vers le bas).
const versPapier = (e, pl, q) => {
  const b = pl.boite;
  const pts = [[q.x, q.y], [q.x + q.w, q.y], [q.x, q.y + q.h], [q.x + q.w, q.y + q.h]].map(([X, Y]) => {
    const u = (X - e.x) * pl.s, v = (Y - e.y) * pl.s;
    if (pl.angle === 90) return [b.x + b.w - v, b.y + u];
    if (pl.angle === -90) return [b.x + v, b.y + b.h - u];
    return [b.x + u, b.y + v];
  });
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { x: Math.min(...xs), y: pl.H - Math.max(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
};
const recouvrementBoites = (a, b) => { const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); return w > 0 && h > 0 ? (w * h) / Math.max(1, Math.min(a.w * a.h, b.w * b.h)) : 0; };
// ② L'étiquette `e` posée sur le papier : un document d'une page.
const composerEtiquette = async (PL, page, e, sens, papier, bande) => {
  const pl = placementEtiquette(e, sens, papier, { bande });
  const d = await PL.PDFDocument.create();
  const emb = await d.embedPage(page, { left: e.x, bottom: e.y, right: e.x + e.w, top: e.y + e.h });
  d.addPage([pl.W, pl.H]).drawPage(emb, { x: pl.x, y: pl.y, xScale: pl.s, yScale: pl.s, rotate: PL.degrees(pl.angle) });
  return { d, pl };
};
// ③ Le noir pur : la page repassée en noir et blanc, une image. (9 déc., lot thermique-imprimante) au dpi EXACT de
// la tête (`reg.dpi` : 203 ou 300 — un pixel de l'image = un point imprimé, aucun rééchantillonnage par le pilote qui
// épaissirait une barre sur deux) ; réglage d'avant sans dpi ⇒ 300, comme avant ; jamais plus de 10 Mpx.
const noircirPage = async (PL, d, W, H, seuil, dpiTete = null) => {
  const dpi = Math.min(dpiRendu(dpiTete), Math.sqrt(10e6 / Math.max(1, (W / 72) * (H / 72))));
  const rendu = await rendrePremierePage(d, dpi / 72);
  seuillerNoir(rendu.pixels, seuil);
  const c = document.createElement('canvas'); c.width = rendu.w; c.height = rendu.h;
  c.getContext('2d').putImageData(new ImageData(rendu.pixels, rendu.w, rendu.h), 0, 0);
  const png = await new Promise((ok, ko) => c.toBlob((b) => (b ? b.arrayBuffer().then((x) => ok(new Uint8Array(x)), ko) : ko(Error('png'))), 'image/png'));
  const n = await PL.PDFDocument.create(), img = await n.embedPng(png);
  n.addPage([W, H]).drawImage(img, { x: 0, y: 0, width: W, height: H });
  return { d: n, rendu };
};
// ⟦← App.jsx #9⟧
// Pose les étiquettes de `page` (zone `z`, déjà reconnue) dans `out`, une page du
// papier choisi chacune. `imp` : { reg, taille, photo, emplacement }. Rend le nombre
// de pages d'étiquette, l'issue du tampon de chacune et ce qui a été mesuré.
const poserEtiquettesThermiques = async (PL, out, page, z, numero, bold, titre = '', choisir = null, imp = null) => {
  const reg = (imp && imp.reg) || reglageImpressionChoisi(), papier = papierThermique(reg);
  const n = numero != null ? String(numero).trim() : '';
  const modes = [], details = [];
  const rects = (z.etiquettes && z.etiquettes.length ? z.etiquettes : [z]).map((r) => ({ ...r, sens: r.sens != null ? r.sens : z.sens }));
  let textes = []; try { textes = textesDePage(PL, page); } catch (_) { textes = []; }
  const etiquettes = [];
  for (const r of rects) {
    if (r.analysee) { etiquettes.push(r); continue; }
    let a = null;
    try { a = await analyserZone(PL, page, r, { decouper: rects.length === 1 && Math.max(r.w, r.h) >= 160 * MM_PT }); } catch (_) { a = null; }
    if (!a) { etiquettes.push({ x: r.x, y: r.y, w: r.w, h: r.h, sens: r.sens, codes: null }); continue; }
    for (const e of a.etiquettes) etiquettes.push({ ...e, sens: a.coupe ? avecSens({ ok: true, ...e }, textes).sens : r.sens });
  }
  let k = 0; const poses = [];
  // (16 nov., lot tampons-parametres) Ce que le tampon écrit : les cases de `vrm_tampons` (N° seul par défaut en
  // thermique), ou le tampon choisi pour CE bordereau dans la feuille d'après (`imp.tampon`).
  const ts = (imp && imp.ts) || resoudreTampon(reglageTamponsChoisi(), { famille: (imp && imp.famille) || 'autre', thermique: true });
  for (const e of etiquettes) {
    // (16 nov.) Un RETOUR : son N° et son titre tels quels (le réglage du tampon de VENTE ne s'y applique pas).
    const contenu = imp && imp.retour ? { numero: n, titre } : imp && imp.lotTampon ? { numero: imp.lotTampon, titre: '', grand: '' } : texteDuCartouche(ts.contenu, { numero: n, titre, taille: imp && imp.taille, sansNum: sansNumTampon(imp && imp.site, titre), sku: imp && imp.etiq });
    const bande = papier.continu && (contenu.numero || contenu.titre || (imp && imp.retour)) ? BANDE_CONTINU_MM * MM_PT : 0;
    let { d, pl } = await composerEtiquette(PL, page, e, e.sens, papier, bande);
    let rendu = null, noir = false;
    if (reg.encre === 'noir') { try { const nn = await noircirPage(PL, d, pl.W, pl.H, CONTRASTES[reg.contraste], reg.dpi); d = nn.d; rendu = nn.rendu; noir = true; } catch (_) { rendu = null; } }
    // ④ Les codes : la plus fine barre une fois imprimée, et chacun RETROUVÉ sur la page posée.
    const codes = (e.codes || []).map((q) => ({ mm: q.modulePt != null ? moduleImprimeMm(q.modulePt, pl.s) : null, boite: versPapier(e, pl, q) }));
    let retrouves = null;
    if (codes.length) { try { rendu = rendu || await rendrePremierePage(d, TH_RENDU); const vus = zonesCodesTampon(rendu); retrouves = codes.filter((c) => vus.some((v) => recouvrementBoites(v, c.boite) >= 0.5)).length; } catch (_) { retrouves = null; } }
    // ⑤ Le tampon : jamais sur un code (+ 5 mm) ni sur une adresse de l'étiquette.
    const dansE = (o) => { const cx = (o.x + o.X) / 2, cy = (o.y + o.Y) / 2; return cx > e.x && cx < e.x + e.w && cy > e.y && cy < e.y + e.h; };
    const clip = (q) => { const x = Math.max(e.x, q.x), y = Math.max(e.y, q.y), X = Math.min(e.x + e.w, q.x + q.w), Y = Math.min(e.y + e.h, q.y + q.h); return X > x && Y > y ? { x, y, w: X - x, h: Y - y } : null; };
    const adresses = zonesAdresse(textes.filter(dansE)).map(clip).filter(Boolean).map((q) => versPapier(e, pl, q));
    const bloques = [...codes.map((c) => ({ ...elargir(c.boite, MENTION.codes), quoi: 'code' })), ...adresses.map((a) => ({ ...a, quoi: 'adresse' }))];
    const boiteAff = { x: pl.boite.x, y: pl.H - pl.boite.y - pl.boite.h, w: pl.boite.w, h: pl.boite.h };
    const td = tamponDePage({ ...(imp || {}), ts }, d.getPages()[0], true);
    // (16 nov.) Une place posée dans l'aperçu avant impression pour CE bordereau prime sur la place gardée de la forme.
    const choix = imp && imp.places && imp.places.n !== undefined ? td.libreN : choisir ? await choisir(d, { isole: true, k }) : td.libreN;
    const fiche = { actif: reg.fiche, W: pl.W, H: papier.continu ? Math.max(pl.W * 1.45, 60 * MM_PT) : pl.H, titre, taille: imp && imp.taille, photo: imp && imp.photo, emplacement: imp && imp.emplacement };
    // (17 nov., lot tampon-qr) Le sens de l'étiquette sur le papier : ses lignes de texte (la page vectorielle), sinon le
    // quart de tour que VRM lui a donné (pdf-lib tourne dans le sens trigonométrique : +90 ⇒ le texte MONTE, 270°).
    const sensPose = pl.angle === 90 ? 270 : pl.angle === -90 ? 90 : 0;
    const textesV = rendu && rendu.textes && rendu.textes.length ? rendu.textes : null;
    const t = await tamponnerBordereau(PL, d, { numero: contenu.numero, titre: contenu.titre, grand: contenu.grand, thermique: true, choix, bloques, fiche, th: { boite: boiteAff, bloques, adresses, marge: papier.marge * MM_PT, sens: sensPose, textes: textesV }, tampon: td.tampon, retour: !!(imp && imp.retour) });
    modes.push(t.mode);
    const mms = codes.map((c) => c.mm).filter((x) => x != null);
    details.push({ mode: t.mode, raison: t.raison || '', echelle: pl.s, tourne: pl.tourne, noir, W: pl.W, H: pl.H, codes: codes.length, retrouves,
      moduleMm: mms.length ? Math.min(...mms) : null, fins: codes.filter((c) => !codeAssezGros(c.mm, reg.dpi)).length, dpi: dpiRendu(reg.dpi), rendu: noir && rendu ? { w: rendu.w, h: rendu.h } : null, mention: !!t.mention, place: t.place || null, boite: boiteAff, bloques });
    poses.push({ page: out.getPageCount(), cle: td.cle, W: pl.W, H: pl.H, mode: t.mode, place: t.place || null, mentionBoite: t.mentionBoite, interdits: t.interdits, interditsMention: t.interditsMention, codes: t.codes, repousse: !!t.repousse, libre: !!choix });
    (await out.copyPages(d, d.getPageIndices())).forEach((p) => out.addPage(p));
    k++;
  }
  return { k, modes, details, poses };
};
// ⟦← App.jsx #10⟧
// ── (2 déc., lot bordereau-format) UNE ÉTIQUETTE 10×15 SUR UNE FEUILLE A4 ──────────────────────────────────────────
// Julien (capture de l'aperçu, réglage « Normale · A4 ») : « Pourquoi ici j'ai un bordereau d'imprimante thermique alors
// que j'ai sélectionné classique ? ». Cause : un PDF que le transporteur livre DÉJÀ au format étiquette (Colissimo 10×15,
// Mondial Relay 103×153…) partait tel quel, une page de 10×15 ; l'imprimante A4 l'agrandissait (ou le posait au hasard)
// et l'aperçu montrait une étiquette nue. Désormais, en imprimante CLASSIQUE, une page au format étiquette est posée sur
// une page A4 (595×842 pt) : l'étiquette à sa TAILLE RÉELLE (1:1, jamais réduite ni agrandie), en haut à gauche, son
// pointillé de découpe autour (4 mm de blanc) et des ciseaux ; le N° va dans un blanc de l'étiquette s'il y tient, sinon
// dans la marge de la feuille, À CÔTÉ d'elle. Une page suivante au format étiquette (2ᵉ étiquette, consignes) a SA
// feuille A4, posée de la même façon ; une page plus grande part telle quelle. Rien n'est jamais rogné.
const A4_POSE = { mx: 12 * MM_PT, my: 12 * MM_PT, coupe: 4 * MM_PT };
// Une page au format étiquette : son petit côté entre 60 et 130 mm, son grand côté ≤ 185 mm (une A5 n'en est pas une).
const estPageEtiquette = (page) => {
  const { w, h } = tailleAffichee(page), a = Math.min(w, h) / MM_PT, b = Math.max(w, h) / MM_PT;
  return a >= 60 && a <= 130 && b <= 185;
};
// Pose `page` (d'un autre document) sur une NOUVELLE page A4 de `dest` (ajoutée au bout). Rend le cadre de l'étiquette
// sur la page A4 affichée (points, origine en haut à gauche).
const poserEtiquetteSurA4 = async (PL, dest, page) => {
  const b = page.getCropBox(), r = rotationPage(page), { w, h } = tailleAffichee(page);
  const emb = await dest.embedPage(page, { left: b.x, bottom: b.y, right: b.x + b.width, top: b.y + b.height });
  const neuve = dest.addPage([A4_PT.w, A4_PT.h]);
  const x0 = A4_POSE.mx, y0 = A4_PT.h - A4_POSE.my - h;   // coin bas-gauche de l'étiquette (repère PDF)
  // pdf-lib tourne autour du coin bas-gauche, dans le sens trigonométrique (comme `pageAvecBande`).
  const pose = r === 90 ? { x: x0, y: y0 + b.width, a: -90 } : r === 180 ? { x: x0 + b.width, y: y0 + b.height, a: 180 } : r === 270 ? { x: x0 + b.height, y: y0, a: 90 } : { x: x0, y: y0, a: 0 };
  neuve.drawPage(emb, { x: pose.x, y: pose.y, rotate: PL.degrees(pose.a) });
  const c = A4_POSE.coupe, gris = PL.rgb(0.45, 0.45, 0.45);
  neuve.drawRectangle({ x: x0 - c, y: y0 - c, width: w + 2 * c, height: h + 2 * c, borderColor: gris, borderWidth: 0.6, borderDashArray: [4, 3] });
  try { const z = dest.__vrmZapf || (dest.__vrmZapf = await dest.embedFont(PL.StandardFonts.ZapfDingbats)); neuve.drawText('\u2702', { x: x0 + 6, y: y0 + h + c - 3.2, size: 9, font: z, color: gris }); } catch (_) {}
  return { x: A4_POSE.mx, y: A4_POSE.my, w, h };
};
// ⟦← App.jsx #11⟧
// « Je numérote moi-même » (Paramètres → Numéros) : le N° de l'article est celui qu'il a écrit.
// Les lignes d'un lot pour le cartouche (`cartoucheLot`) : par article, les morceaux { t, g } (g : en gras).
const lignesDuLot = (lot, { permis = false, titre = true } = {}) => lot.map((a) => {
  const n = String((a && a.numero) || '').trim(), t = String((a && a.titre) || '').replace(/\s+/g, ' ').trim();
  if (!permis) return [{ t: t || '—', g: false }];
  if (n) return [{ t: `N° ${n}`, g: true }, ...(titre && t ? [{ t: `· ${t}`, g: false }] : [])];
  return [...(t ? [{ t, g: false }] : []), { t: t ? `· ${tr('tampons.apx.numQ')}` : tr('tampons.apx.numQ'), g: true }];
});
const numeroEcritMoi = () => { try { return lireReglageNumeroEcrit(load(CLE_NUMERO_ECRIT, null)).actif === true; } catch (_) { return false; } };
const poserBordereau = async (PL, out, src, { numero: numeroVrm, title, pos, thermique, choisir = null, impression = null }) => {
  const { StandardFonts } = PL;
  // (21 déc. soir, offres finales) Le N° de VRM ne se tamponne qu'avec Tout VRM (20 €). Sinon : SON numéro (« je numérote
  // moi-même », ou le N° qu'il a écrit dans le titre), sinon le TITRE seul (src/abonnement/numerosOffre.js).
  // (28 déc., lot tampon2) Offre PAS LUE (aucune réponse du serveur, aucune règle gardée) ⇒ le titre seul, aucun N°, et c'est dit
  // (`offrePasLue`, rendu ci-dessous) — comme l'extension (`texteEtiquette`) : « pas su » ne vaut pas « oui ».
  const planT = (reglePlanCourante() || {}).plan, offreLue = offreLuePourTampon(planT, abonnementPublie());
  const nt = numeroDuTampon({ plan: planT, offreLue, numero: numeroVrm, moi: numeroEcritMoi(),
    // (23 déc., essentiel-leger) SON numéro : SA règle (`motif`, ses sources cochées), le titre ET la description — la lecture
    // rangée par l'extension pour CETTE annonce (item_id, jamais le titre), sinon le texte passé. Deux sources contraires ⇒ rien.
    numeroEcrit: (() => { try {
      const rg = lireReglageNumeroEcrit(load(CLE_NUMERO_ECRIT, null));
      const imp0 = impression || {};
      const l = lireNumeroEcrit({ titre: title || '', descriptionLue: lectureNumeroDe(imp0.itemId), description: typeof imp0.description === 'string' ? imp0.description : undefined, ou: rg.ou, motif: rg.motif });
      return l.etat === 'lu' ? l.cle : ''; } catch (_) { return ''; } })() });
  const numero = nt.numero;
  const reg = (impression && impression.reg) || reglageImpressionChoisi(), imp = { ...(impression || {}), reg };
  const first = src.getPages()[0];
  // (16 nov., lot tampons-parametres) LE réglage des tampons, pour CE bordereau : son type (retour · Leboncoin ·
  // Vestiaire · le transporteur lu sur la page), le réglage « pour tous » ou l'exception de son type.
  imp.tampons = (impression && impression.tampons) || reglageTamponsChoisi();
  if (!imp.famille) { let ty = 'autre'; try { ty = typeBordereau(PL, src).type; } catch (_) {} imp.famille = familleDe({ retour: !!imp.retour, site: imp.site, type: ty }); }
  imp.ts = resoudreTampon(imp.tampons, { famille: imp.famille, thermique: !!thermique });
  { const c = imp.tampon ? contenuDuMode(imp.tampon) : null; if (c) imp.ts = { ...imp.ts, contenu: c }; }
  // Un RETOUR : le cartouche RETOUR (lot impression-retours), son N° et son titre écrits, quel que soit le réglage des ventes.
  if (imp.retour) imp.ts = { ...imp.ts, contenu: { ...imp.ts.contenu, num: true, titre: true } };
  // ⚠️ (30 déc., v18-tampon — Julien, Elite, sur ses bordereaux imprimés : « je n'ai plus les numéros sur mes bordereaux, j'ai encore
  //    les noms ») Cause : la question de l'extension « Qu'écrire sur le bordereau ? » (26 déc.) range SON choix dans `vrm_tampons`
  //    (avecChoixEtiquette) ; « Le titre » y éteint la case N° (a4.num = th.num = false, mesuré sur sa ligne) et l'app n'écrivait
  //    plus que le titre, sans même « N° ? ». Une offre qui donne les N° de VRM (19,99 € et plus) écrit TOUJOURS le N° de l'article
  //    (sinon « titre · N° ? ») : la case N° ne l'enlève plus. Seul « Rien » choisi pour CE bordereau (aperçu) n'écrit rien.
  //    Tout décoché dans SES réglages (ni N°, ni titre, ni référence, ni taille) reste « rien » : rien n'est forcé.
  const c00 = imp.ts.contenu || {}, rienCoche = !imp.retour && !c00.num && !c00.titre && !c00.sku && !c00.taille;
  if (!imp.retour && !nt.sansNumVrm && imp.tampon !== 'rien' && !rienCoche) imp.ts = { ...imp.ts, contenu: { ...imp.ts.contenu, num: true } };
  // Sans N° de VRM et sans numéro à lui : le titre de l'annonce, jamais « N° ? » (le « ? » dit un N° de VRM qui manque).
  if (nt.sansNumVrm && !numero && !imp.retour) imp.ts = { ...imp.ts, contenu: { ...imp.ts.contenu, num: false, titre: true } };
  // (20 déc., lot etiquetage) SA référence, lue par SA règle sur le titre et la description de CETTE annonce (`imp.description` :
  // undefined = pas lue) — jamais un N° de rangement (src/impression/tampons.js `lireSku`). `etiquetage` est rendu : l'aperçu
  // dit « Référence pas trouvée » quand la case est cochée et que rien n'a été lu.
  imp.etiq = imp.retour ? null : etiquetageDe(imp.tampons, imp.ts.contenu, { titre: title, description: imp.description, numeroVendeur: imp.numeroVendeur });
  // (22 déc., lot extension-etiquetage) SON N° à lui (src/etiquetage/numeroVendeur.js, `vrm_numeros_vendeur` par identité) :
  // « Quel numéro imprimer » — le sien, sinon celui de VRM (ou l'inverse) ; dès 9,99 €, jamais le Gratuit
  // (`etiquetagePermisIci`). Imprimé sur la GRANDE ligne, tel qu'il l'a écrit, à la place du N° de VRM — jamais un N° de VRM changé.
  if (!imp.retour) {
    const nv = numeroImprime({ choix: reglageNumeroVendeurChoisi().imprimer, numeroVrm: numero, numeroVendeur: imp.numeroVendeur, permis: etiquetagePermisIci() });
    // (26 déc.) SA règle « derniers mots » choisie : ce sont eux qui s'écrivent, son numéro ne les remplace pas.
    const sesMots = !!(imp.etiq && imp.ts.contenu.sku && /^mots_/.test(String(imp.tampons && imp.tampons.etiquetage && imp.tampons.etiquetage.regle)));
    if (nv.quoi === 'vendeur') { if (!sesMots) { imp.etiq = { etat: 'lu', sku: nv.valeur, ou: 'vendeur' }; imp.ts = { ...imp.ts, contenu: { ...imp.ts.contenu, sku: true, num: false } }; imp.numeroImprime = nv; } }
  }
  const etiquetage = imp.etiq ? { sku: imp.etiq.etat, texte: imp.etiq.sku || '', raison: imp.etiq.raison || '' } : null;
  let contenu = texteDuCartouche(imp.ts.contenu, { numero, titre: title, taille: imp.taille, sansNum: sansNumTampon(imp.site, title), sku: imp.etiq });
  // (30 déc., v18-tampon) UNE VENTE EN LOT (`imp.lot` : ses articles, chacun son N° trouvé par SON identité — l'annonce, la photo
  //   exacte, SON lien « Relier » —, jamais par le titre) : une ligne par article, « N° 237 · titre », sinon « titre · N° ? » ;
  //   sans N° de VRM dans l'offre (ou offre pas lue) : le titre de chaque article. « Lot 2 articles » seul ne dit pas quoi emballer.
  const lotLignes = !imp.retour && !rienCoche && Array.isArray(imp.lot) && imp.lot.length > 1 ? lignesDuLot(imp.lot, { permis: !nt.sansNumVrm && imp.ts.contenu.num, titre: imp.ts.contenu.titre !== false || !imp.ts.contenu.num }) : null;
  if (lotLignes) { contenu = { numero: { lot: lotLignes }, titre: '', grand: '' }; imp.lotTampon = contenu.numero; }
  const cartouche = imp.retour ? null : lotLignes ? { numero: '', titre: texteLot(contenu.numero), grand: '', lot: lotLignes.map((segs) => segs.map((m) => m.t).join(' ')) }
    : { numero: contenu.numero || '', titre: contenu.titre || '', grand: contenu.grand || '' };   // ce que l'aperçu montre = ce qui est imprimé
  let z = thermique ? zoneEtiquette(PL, first) : { ok: false };
  // Pas su, ou une zone qui ne fait qu'un QUART de la feuille (le cadre d'UNE des étiquettes
  // d'une A4 à 2 ou 4) : la feuille entière est découpée d'après l'encre et les codes.
  if (thermique && (!z.ok || (z.via !== 'page' && z.part != null && z.part < 0.4 && !(z.etiquettes && z.etiquettes.length > 1)))) {
    try {
      const { width: W, height: H } = first.getSize();
      const a = await analyserZone(PL, first, { x: 0, y: 0, w: W, h: H }, { decouper: true });
      if (a && a.coupe) { const tx = textesDePage(PL, first); z = { ok: true, x: 0, y: 0, w: W, h: H, via: 'encre', etiquettes: a.etiquettes.map((e) => ({ ...e, sens: avecSens({ ok: true, ...e }, tx).sens })) }; }
    } catch (_) {}
  }
  if (thermique && z.ok) {
    if (!out.__vrmGras) out.__vrmGras = await out.embedFont(StandardFonts.HelveticaBold);
    const { k: n, modes, details, poses } = await poserEtiquettesThermiques(PL, out, first, z, numero, out.__vrmGras, title, choisir, imp);
    const reste = src.getPageIndices().slice(1);
    if (reste.length) (await out.copyPages(src, reste)).forEach((p) => out.addPage(p));
    return { isole: true, etiquettes: n, raison: '', tampons: modes, details, poses, famille: imp.famille, etiquetage, cartouche, offrePasLue: !!nt.offrePasLue };
  }
  // (2 déc., lot bordereau-format) IMPRIMANTE CLASSIQUE + une page au format étiquette : l'étiquette sur une feuille A4,
  // à sa taille réelle (`poserEtiquetteSurA4`), le N° lisible (12 mm) sur elle ou à côté d'elle.
  if (!thermique && estPageEtiquette(first)) {
    const a4 = await PL.PDFDocument.create();
    const cadre = await poserEtiquetteSurA4(PL, a4, first);
    let adresses = []; try { adresses = geoPageA4(PL, first).adresses.map((q) => ({ ...q, x: q.x + cadre.x, y: q.y + cadre.y })); } catch (_) { adresses = []; }
    const page0 = a4.getPages()[0], td = tamponDePage(imp, page0, false);
    const choix = imp.places && imp.places.n !== undefined ? td.libreN : choisir ? await choisir(a4, { isole: false, k: 0 }) : td.libreN;
    const t = await tamponnerBordereau(PL, a4, { numero: contenu.numero, titre: contenu.titre, grand: contenu.grand, thermique: false, choix, tampon: { ...td.tampon, adresses, cadre, lisible: true, versCadre: true }, retour: !!imp.retour });
    const pose = { page: out.getPageCount(), cle: td.cle, W: A4_PT.w, H: A4_PT.h, mode: t.mode, place: t.place || null, mentionBoite: t.mentionBoite || null, interdits: t.interdits || [], interditsMention: t.interditsMention || t.interdits || [], codes: t.codes || [], repousse: !!t.repousse, libre: !!choix, etiquette: cadre, zone: t.zone || '', format: 'a4', surA4: true };
    (await out.copyPages(a4, a4.getPageIndices())).forEach((p) => out.addPage(p));
    // Les pages suivantes : au format étiquette ⇒ leur feuille A4 (la même pose) ; plus grandes ⇒ telles quelles.
    for (const i of src.getPageIndices().slice(1)) {
      const p = src.getPages()[i];
      if (estPageEtiquette(p)) { const d = await PL.PDFDocument.create(); await poserEtiquetteSurA4(PL, d, p); (await out.copyPages(d, [0])).forEach((q) => out.addPage(q)); }
      else (await out.copyPages(src, [i])).forEach((q) => out.addPage(q));
    }
    return { isole: false, etiquettes: 0, raison: '', tampons: [t.mode], details: [], poses: [pose], famille: imp.famille, surA4: true, etiquetage, cartouche, offrePasLue: !!nt.offrePasLue };
  }
  // Page entière (A4 normale, ou thermique sans étiquette repérée) : le même
  // tampon ; ce qu'il écrit est SON choix (`tamponA4`, ou `tamponTh` en thermique).
  const td = tamponDePage(imp, first, false), geo = geoPageA4(PL, first);
  const choix = pos || (imp.places && imp.places.n !== undefined ? td.libreN : choisir ? await choisir(src, { isole: false, k: 0 }) : td.libreN);
  // (2 déc.) Imprimante classique : le N° à 12 mm au moins, et hors de l'étiquette le blanc le plus proche d'elle.
  const t = await tamponnerBordereau(PL, src, { numero: contenu.numero, titre: contenu.titre, grand: contenu.grand, thermique, choix, tampon: { ...td.tampon, adresses: geo.adresses, cadre: geo.cadre, lisible: !thermique, versCadre: !thermique && !!geo.cadre }, retour: !!imp.retour });
  const { w: Wa, h: Ha } = tailleAffichee(src.getPages()[0]);
  // (1er déc., lot apercu-bordereaux) `etiquette` : la partie utile de la page (points, page affichée) — l'aperçu la montre
  // en grand, les consignes du transporteur restent derrière (« Page entière »). `zone` : où le tampon a trouvé sa place.
  const pose = { page: out.getPageCount(), cle: td.cle, W: Wa, H: Ha, mode: t.mode, place: t.place || null, mentionBoite: t.mentionBoite || null, interdits: t.interdits || [], interditsMention: t.interditsMention || t.interdits || [], codes: t.codes || [], repousse: !!t.repousse, libre: !!choix, etiquette: t.etiquette || geo.cadre || null, zone: t.zone || '', format: thermique ? 'thermique' : 'a4' };
  (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p));
  return { isole: false, etiquettes: 0, raison: thermique ? (z.raison || 'mise en page inconnue') : '', tampons: [t.mode], details: [], poses: [pose], famille: imp.famille, etiquetage, cartouche, offrePasLue: !!nt.offrePasLue };
};
// ⟦← App.jsx #12⟧
// ⟦→ ecrans/Comptabilite.jsx #177⟧
// (14 nov., n° 137) LE PREMIER COLIS ACCOMPAGNÉ : un bordereau imprimé SEUL le signale
// (avec le nombre de bordereaux déjà imprimés AVANT ce geste — nuage pas lu ⇒ pas su) ;
// une série le signale aussi, pour ne JAMAIS l'interrompre (src/premierColis.js).
const bordsAvantImpression = () => { if (!isCloudReady()) return null; let n = 0; for (const k of ['vinted_bords_printed', 'vrm_vc_imprimes', 'vrm_ebay_imprimes', 'vrm_bords_sans_num']) { const c = bordereauxDejaImprimes(load(k, {})); if (c == null) return null; n += c; } return n; };
// ⟦← App.jsx #13⟧
const annotateAndDownloadBordereauBrut = async (numero, title, pdfArrayBuffer, pos, opts = {}) => {
  const avantColis = bordsAvantImpression();
  if (numero && !(await assurerVersionNumerotation())) throw new Error(NUMEROS_PERIMES_IMPRESSION);
  // (11 nov., lot ventes-lot) Un lot : `opts.numeros` = les N° de ses articles, vérifiés UN PAR UN
  // (le tampon « 124 · 131 » n'est pas un N°).
  // (28 déc., lot tampon2) Offre pas lue : aucun N° ne s'écrit (poserBordereau) ⇒ aucune question sur un N° qui ne s'imprime pas.
  // (31 déc.) L'offre en cours de lecture est ATTENDUE (8 s au plus) : avant, le titre seul partait sans attendre sa réponse.
  const offrePasLueIci = !!(await attendreLectures(() => (offreLuePourTampon((reglePlanCourante() || {}).plan, abonnementPublie()) ? '' : 'offre')));
  if (numero && !offrePasLueIci && !(await confirmerNumerosAVerifier(Array.isArray(opts.numeros) ? opts.numeros : [numero]))) throw new Error(NUM_A_VERIFIER_ANNULE);
  const PL = await import('pdf-lib');
  const { PDFDocument } = PL;
  let thermique = imprMode(opts.imprimante || imprimanteChoisie()) === 'thermique';
  const src = await PDFDocument.load(pdfArrayBuffer);
  const pdf = await PDFDocument.create();
  // (16 nov., lot tampons-parametres — Julien : « je sélectionne […] ça m'ouvre une vignette […] le N° je peux le régler
  // là où je veux ; quand je touche Imprimer, les réglages sont appliqués ») UN bordereau imprimé seul passe AUSSI par
  // l'aperçu avant impression (sa vignette, le même éditeur) ; « Annuler » ⇒ rien. Sans l'aperçu monté (ou `apercu:
  // false`) : la place gardée de sa forme, sinon la place de VRM.
  const apercuVoulu = opts.apercu === undefined ? true : opts.apercu;
  let places = null, choisir = null;
  if (apercuVoulu && _apercuUn) {
    libererOngletPdf();   // la visionneuse « préparation… » ouverte au clic : l'aperçu passe d'abord
    const rep = await demanderApercuUn({ octets: pdfArrayBuffer, numero, title, imprimante: thermique ? 'thermique' : 'normale', site: opts.site || '', extra: opts.extra || {} });
    if (rep === null) throw Object.assign(Error(TAMPON_ANNULE), { tamponAnnule: true });
    places = rep && rep.places ? rep.places : null;
    if (rep && rep.imprimante) thermique = rep.imprimante === 'thermique';   // (2 déc.) le papier montré dans l'aperçu
  } else choisir = choisirTampon({ PL, src, numero, titre: title, apercu: apercuVoulu, thermique, site: opts.site || '' });
  const r0 = await poserBordereau(PL, pdf, src, { numero, title, pos, thermique, choisir, impression: { ...extrasImpression(numero, title, opts.extra || {}), site: opts.site || '', ...(Array.isArray(opts.lot) && opts.lot.length > 1 ? { lot: opts.lot } : {}), ...(typeof (opts.extra || {}).description === 'string' ? { description: opts.extra.description } : {}), ...(places ? { places } : {}) } });
  const hasNum = numero != null && String(numero).trim() !== '';
  posePrefsImpression(PL, pdf);
  const bytes = await pdf.save();
  const blob = new Blob([bytes], { type:'application/pdf' });
  const url = URL.createObjectURL(blob);
  const safeTitle = (title||'').replace(/[^\w\-]+/g,'_').slice(0,40);
  const filename = `bordereau${hasNum?'-N'+String(numero).replace(/[^\w]+/g,'-').replace(/^-+|-+$/g,''):''}${safeTitle?'-'+safeTitle:''}${thermique&&r0.isole?'-thermique':''}.pdf`;
  // Ouvert dans un onglet (ordinateur) ; sinon la modale propose « Ouvrir ».
  try { if(opts.avantOuverture)await opts.avantOuverture(); } catch(e) { URL.revokeObjectURL(url); throw e; }
  const ouvert = ouvrirPdfOnglet(url, filename);
  signalerBordereauImprime(false, avantColis);
  // (28 déc., lot tampon2) « Offre pas lue : titre seul, sans N° » — le mot de l'extension (et_offre_passu), dit une fois.
  if (r0.offrePasLue) { try { toast(tr('impr.offrePasLue')); } catch (_) {} }
  const tp = r0.tampons || [];
  return { url, bytes, filename, printed: ouvert, ouvert, thermique, isoles: r0.isole ? 1 : 0, etiquettes: r0.etiquettes, offrePasLue: !!r0.offrePasLue,
           fiches: tp.filter((m) => m === 'fiche').length, bandes: tp.filter((m) => m === 'bande').length,
           entiers: thermique && !r0.isole ? [{ titre: title || '', raison: r0.raison }] : [], ...bilanThermique(r0.details) };
};
// ⟦← App.jsx #14⟧
// ⟦→ ecrans/Comptabilite.jsx #178⟧
const composerBordereaux = async (items, resolvePos, opts = {}) => {
  const PL = await import('pdf-lib');
  const { PDFDocument } = PL;
  const modeLot = imprMode(opts.imprimante || imprimanteChoisie());
  // (14 nov., lot colis-plus 98) 4 PAR PAGE A4 : la MÊME isolation que la thermique (les mêmes PDF, le
  // même tampon, la page entière quand on ne sait pas), posée dans un document à part, puis rangée
  // quatre par feuille dans l'ordre (`imposerPlanche`). Les factures restent des pages entières.
  const planche = modeLot === 'planche4';
  const thermique = modeLot === 'thermique' || planche;
  const out = await PDFDocument.create();
  let count = 0, nInv = 0, isoles = 0, nEtiquettes = 0, fiches = 0, bandes = 0;
  const entiers = [];   // ce qu'on n'a PAS su isoler — l'écran doit le dire
  const details = [];   // (11 nov., lot thermique) ce qui a été mesuré, étiquette par étiquette
  const reussis = [], rates = [], plages = [];
  let offrePasLue = 0;   // (28 déc., lot tampon2) les bordereaux tamponnés du titre seul faute d'offre lue — dit une fois
  // (4 nov., Julien : « pareil pour le tamponnage, on doit pouvoir le faire quand tous les bordereaux
  // sont sélectionnés ») `opts.apercu` : true ⇒ la feuille s'ouvre UNE fois par forme sans place gardée ;
  // 'force' (« Placer le tampon ») ⇒ une fois par forme, toujours ; false ⇒ jamais. Annuler ⇒ rien.
  const dejaLot = {};
  for (const [index, it] of items.entries()) {
    const debut = out.getPageCount();
    try {
      const src = await PDFDocument.load(it.pdfBuf);
      const { width, height } = src.getPages()[0].getSize();
      const pos = resolvePos ? resolvePos(width, height) : null;
      // IMPRIMANTE THERMIQUE : l'étiquette seule, sur des pages 100×150. Si on
      // ne SAIT pas où elle est, la page part ENTIÈRE — jamais un code-barres
      // coupé au hasard (`poserBordereau`, la même règle partout).
      // La position mémorisée de la forme de CE bordereau (`positionTampon`), sinon le choix automatique.
      // (14 nov., Julien : « modifier un par un chaque bordereau avec le tamponnage ») le tampon choisi pour CE
      // bordereau dans l'aperçu (`it.tampon` : N° seul, N° + titre, + taille, rien) remplace le réglage, pour lui seul.
      const impIt = extrasImpression(it.numero, it.title, { photo: it.photo || (it.ligne && it.ligne.photo) || null });
      // (16 nov., lot impression-retours) Un bordereau de RETOUR : le tampon RETOUR, toujours (jamais « N° seul » ni « Rien »).
      if (it.retour) { impIt.retour = true; impIt.emplacement = ''; }   // la paire part : aucune case de rangement
      else if (it.tampon && TAMPONS_IMPR.includes(it.tampon)) impIt.tampon = it.tampon;
      impIt.site = it.site || '';
      { const iid = it.itemId || it.item_id || (it.ligne && (it.ligne.itemId || it.ligne.item_id)); if (iid != null) impIt.itemId = String(iid); }   // (23 déc.) la lecture de SA description, par identité
      if (typeof it.description === 'string') impIt.description = it.description;   // (20 déc.) pour SA référence (`lireSku`)
      if (!it.retour && Array.isArray(it.lot) && it.lot.length > 1) impIt.lot = it.lot.map((a) => ({ numero: String((a && a.numero) || ''), titre: String((a && a.titre) || '') }));   // (30 déc.) les articles d'une vente en lot
      if (typeof it.numeroVendeur === 'string' && it.numeroVendeur) impIt.numeroVendeur = it.numeroVendeur;   // (22 déc.) SON N° (`numeroImprime`)
      if (it.places) impIt.places = it.places;   // (16 nov.) les places posées dans l'aperçu avant impression
      const r1 = await poserBordereau(PL, out, src, { numero: it.numero, title: it.title, pos, thermique, impression: impIt, choisir: it.retour ? null : it.tampon === 'rien' ? null : choisirTampon({ PL, src, numero: it.numero, titre: it.title, apercu: opts.apercu === undefined ? false : opts.apercu, deja: dejaLot, thermique, site: it.site || '' }) });
      for (const t of r1.tampons || []) { if (t === 'fiche') fiches++; else if (t === 'bande') bandes++; }
      details.push(...(r1.details || []));
      if (r1.offrePasLue) offrePasLue++;
      if (r1.isole) { isoles++; nEtiquettes += r1.etiquettes; }
      else if (thermique) entiers.push({ titre: it.title || '', raison: r1.raison });
      count++; reussis.push(index);
      // Facture pro juste APRÈS son bordereau (comptes pro uniquement, §41).
      if (it.invBytes) {
        try { const isrc = await PDFDocument.load(it.invBytes); (await out.copyPages(isrc, isrc.getPageIndices())).forEach(p => out.addPage(p)); nInv++; } catch (_) {}
      }
      plages.push({ index, cle: it.cle != null ? String(it.cle) : String(index), debut, n: out.getPageCount() - debut, poses: r1.poses || [], famille: r1.famille || '', etiquetage: r1.etiquetage || null, cartouche: r1.cartouche || null, ...(it.retour ? { retour: true } : {}) });
      // (1er déc., lot apercu-bordereaux) L'attente suit les étapes RÉELLES : ce bordereau est tamponné et posé.
      if (opts.etape) { try { opts.etape({ cle: it.cle != null ? String(it.cle) : String(index), ok: true, mode: (r1.tampons || [])[0] || '' }); } catch (_) {} }
    } catch (e) {
      if (estTamponAnnule(e)) throw e;
      // Un bordereau qui casse en route ne laisse aucune page à moitié posée dans le lot.
      try { while (out.getPageCount() > debut) out.removePage(out.getPageCount() - 1); } catch (_) {}
      rates.push(index);
      if (opts.etape) { try { opts.etape({ cle: it.cle != null ? String(it.cle) : String(index), ok: false, raison: it.retour ? 'retourIllisible' : 'illisible' }); } catch (_) {} }
    }
  }
  if (!count) throw new Error('Aucun bordereau exploitable.');
  let docFinal = out, infoPlanche = null, unitBytes = null;
  if (planche) {
    unitBytes = await out.save();
    const { imposerPlanche } = await import('../impression/planche4.js');
    const { doc, plan } = await imposerPlanche(PL, out);
    docFinal = doc;
    infoPlanche = { feuilles: doc.getPageCount(), etiquettes: plan.etiquettes, entieres: plan.entieres, echelle: Math.round(plan.echelle * 100) };
  }
  posePrefsImpression(PL, docFinal);   // une feuille par bordereau (§ recto-verso)
  const bytes = await docFinal.save();
  const filename = `bordereaux-${count}${nInv?'-'+nInv+'factures':''}${planche?'-4-par-page':thermique?'-thermique':''}-a-la-suite.pdf`;
  if (offrePasLue) { try { toast(tr('impr.offrePasLue')); } catch (_) {} }
  const base = { bytes, unitBytes: unitBytes || bytes, plages, filename, count, nInv, isoles, etiquettes: nEtiquettes, reussis, rates, fiches, bandes, mode: modeLot, offrePasLue };
  if (planche) return { ...base, thermique: false, planche: infoPlanche, entiers: [] };
  return { ...base, thermique, entiers, ...bilanThermique(details) };
};
// ⟦← App.jsx #15⟧

// Génère un JUSTIFICATIF D'ACHAT (PDF) à partir des données de la commande —
// utile pour le registre d'achats d'un pro (surtout en régime de la marge, où
// l'achat à un particulier n'a pas de facture TVA mais doit être tracé). Ce
// n'est pas la facture officielle Vinted, mais un récapitulatif daté et complet.
// ── LE REÇU D'ACHAT ────────────────────────────────────────────────────────
// C'est la pièce que Julien garde pour sa compta : elle doit être lisible d'un
// coup d'œil et identifiable sans réfléchir. L'ancienne version était une liste
// de champs sans accents, sans photo et sans le numéro de la paire — on ne
// savait pas de quelle chaussure il s'agissait.
// ⚠️ Les accents PASSENT avec les polices standard de pdf-lib (encodage
// WinAnsi) : « Reçu d'achat », « payé », « Numéro » s'écrivent normalement.
// ⚠️ REÇU D'ACHAT — VERSION D'ORIGINE, RESTAURÉE (août 2026).
// Julien, deux fois : « les reçus c'est pas ouf, je préférais celui d'avant, il
// était super ». Je l'avais refait à ma façon (photo, encadré, deux colonnes) ;
// c'est SA version qui est reprise ici, telle qu'elle était avant le commit
// 7256d7e — mise en page en une colonne, une étiquette grise puis la valeur.
// Le N° de la paire est ajouté (il est passé par `opts.numero` depuis les trois
// boutons appelants) : c'est la seule chose qui manquait vraiment.
// ── LE REÇU D'ACHAT ─────────────────────────────────────────────────────────
// Julien : « refais bien les justificatifs ». Ce qu'il manquait, mesuré en le
// générant : le document ne disait PAS QUI achète (`opts.shop` n'était passé
// par AUCUN des 5 appelants → « Ma boutique » sur tous les reçus), il n'avait
// ni la photo de la paire, ni sa marque/pointure, ni la date d'établissement,
// et surtout sa note de bas de page (« Reçu d'achat à conserver avec ta
// comptabilité ») le faisait passer pour un document officiel.
// ⚠️ CE N'EST PAS LA FACTURE DE VINTED. C'est un récapitulatif établi par
// l'app d'après les données de la commande. Un comptable doit pouvoir le lire
// sans se tromper là-dessus : c'est écrit sur le document, pas seulement ici.
// ⚠️ La mise en page reste EN UNE COLONNE : il avait explicitement redemandé
// « l'ancien modèle » après un essai en deux colonnes (§5.36). On enrichit, on
// ne réorganise pas.
const generateAchatJustificatif = async (o, opts = {}) => {
  const { PDFDocument, rgb, StandardFonts } = await import('pdf-lib');
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([420, 560]);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  const { height } = page.getSize();
  const G = rgb(0.45,0.45,0.45), N = rgb(0.1,0.1,0.1);
  let y = height - 44;

  // QUI ACHÈTE. L'entité active des Factures (raison sociale, adresse, SIRET) —
  // aucun appelant ne la passait, donc chaque reçu disait « Ma boutique ».
  const ents = load('vinted_entreprises', []);
  const actif = load('vinted_entreprise_active', '');
  const ent = (Array.isArray(ents) && ents.length)
    ? (ents.find(e => e && String(e.id) === String(actif)) || ents[0])
    : load('vinted_invoice_settings', null);
  const acheteur = [ent && ent.companyName, ent && ent.companyType].filter(Boolean).join(' ');

  page.drawText('Recu d\'achat', { x:32, y, size:20, font:bold, color:N }); y -= 16;
  page.drawText(acheteur || opts.shop || 'Achat de marchandise', { x:32, y, size:10, font:reg, color:G }); y -= 12;
  const adr = [ent && ent.companyAddress, (ent && ent.siret) ? 'SIRET ' + ent.siret : ''].filter(Boolean).join(' · ');
  if (adr) { page.drawText(adr.slice(0,74), { x:32, y, size:8.5, font:reg, color:G }); y -= 12; }
  y -= 12;
  page.drawRectangle({ x:32, y, width:356, height:2, color:rgb(0.9,0.9,0.9) }); y -= 22;

  // LA PAIRE : photo + ce qui l'identifie. ⚠️ Le CDN Vinted ne renvoie aucun
  // en-tête CORS : les octets passent par l'extension (§5.28). Sans elle, le
  // reçu se génère simplement sans photo — rien ne casse.
  const src = (o && o.photo && (o.photo.url || o.photo)) || '';
  let img = null;
  if (src) {
    try {
      const dataUrl = await vmrPhoto(String(src));
      if (dataUrl) {
        const b64 = String(dataUrl).split(',')[1] || '';
        const raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        img = /png/i.test(dataUrl.slice(0,30)) ? await pdf.embedPng(raw) : await pdf.embedJpg(raw);
      }
    } catch (_) { img = null; }
  }
  const txtX = img ? 116 : 32;
  const titre = String(o.title || '—');
  const coupe = (t, max) => { const w=t.split(' '); const r=[]; let c=''; for(const x of w){ if((c+' '+x).trim().length>max){ r.push(c.trim()); c=x; } else c+=' '+x; } if(c.trim()) r.push(c.trim()); return r; };
  const lignesTitre = coupe(titre, img ? 34 : 46).slice(0, 2);
  const carac = [extractBrand(titre), extractSize(titre) ? motTaille(vendActuel()).toLowerCase() + ' ' + String(extractSize(titre)).replace('.',',') : ''].filter(Boolean).join(' · ');
  // ⚠️ LA HAUTEUR DU BLOC SE CALCULE, elle n'est pas figée. Une hauteur fixe
  // laissait un trou de 94 px quand il n'y a ni photo (pas d'extension) ni
  // marque/pointure reconnue — sur un document d'une page, ça se voit tout de
  // suite comme un défaut d'impression.
  let by = y;
  if (opts.numero) { page.drawText('N°' + opts.numero, { x:txtX, y:by-11, size:15, font:bold, color:N }); by -= 25; }
  lignesTitre.forEach((l,i) => page.drawText(l, { x:txtX, y:by-11-i*14, size:11, font:reg, color:N }));
  by -= 11 + lignesTitre.length*14;
  if (carac) { page.drawText(carac, { x:txtX, y:by, size:9, font:reg, color:G }); by -= 13; }
  // la photo fixe un plancher : le bloc ne peut pas être plus court qu'elle
  if (img) page.drawImage(img, { x:32, y:y-76, width:72, height:72 });
  y = Math.min(by - 8, img ? y - 84 : by - 8);
  page.drawRectangle({ x:32, y, width:356, height:1, color:rgb(0.92,0.92,0.92) }); y -= 22;

  const line = (label, val, o2={}) => {
    page.drawText(label, { x:32, y, size:9, font:reg, color:G });
    page.drawText(String(val==null?'—':val), { x:32, y:y-15, size:o2.big?15:12, font:o2.big?bold:reg, color:N });
    y -= o2.gap || 38;
  };
  // (7 déc., ext. 5.578) UN ACHAT LU SUR KOPS (`o._via`) : le même reçu, établi d'après SES données captées et
  // prouvées — un champ pas lu reste « — » (jamais deviné : un n° « item-… » n'est pas un n° de transaction, un montant
  // incertain n'est pas un montant payé), et le pied dit d'où il vient et qu'il n'est PAS la facture de Vinted.
  const viaNom = !(o && o._via) ? '' : o._via === 'souk' ? 'Souk' : 'Kops';   // t1 (getkops.com) est Kops aussi ; (5.753) + Souk
  const eur = (c) => (Number.isSafeInteger(c) ? `${(c / 100).toFixed(2).replace('.', ',')} €` : '—');
  line('Date d\'achat', o.date ? dateFr(o.date) : '—');
  line('N° de transaction Vinted', /^\d{5,20}$/.test(String(o.transaction_id || '')) ? o.transaction_id : (viaNom ? '—' : (o.transaction_id || '—')));
  line('Vendeur', o.seller || o.user_login || (o.opposite_user && o.opposite_user.login) || '—');
  if (viaNom && Array.isArray(o.item_ids) && o.item_ids.length) line('Article Vinted', o.item_ids.slice(0, 3).join(', '));
  // Virgule decimale : c'est un document comptable francais.
  if (viaNom && o._montantIncertain) line('Montant payé (TTC)', '—', { big:true });
  else if (viaNom && Number.isSafeInteger(o._totalImporteC)) {
    if (o.price && o.price.amount != null && Number.isSafeInteger(o._fraisImportesC)) { line(tr('outil.recu.prixArticle'), `${Number(o.price.amount).toFixed(2).replace('.',',')} €`, { gap: 32 }); line(tr('outil.recu.frais'), eur(o._fraisImportesC), { gap: 32 }); }
    line('Montant payé (TTC)', eur(o._totalImporteC), { big:true });
  }
  else line('Montant payé (TTC)', o.price && o.price.amount!=null
    ? `${Number(o.price.amount).toFixed(2).replace('.',',')} ${o.price.currency_code==='EUR'?'€':(o.price.currency_code||'')}` : '—', { big:true });
  line('Compte acheteur', opts.account || (o._acc && o._acc.login) || '—');
  if (viaNom && o._rembourse) line(tr('outil.recu.statut'), `${tr('outil.recu.rembourse')}${Number.isSafeInteger(o._rembourseC) ? ' · ' + eur(o._rembourseC) : ''}`, { gap: 32 });

  y -= 4;
  const notes = [
    opts.regime==='marge'
      ? 'Achat de seconde main a un particulier : pas de TVA deductible. A conserver pour le regime de la marge (TVA sur la marge a la revente).'
      : 'Achat de seconde main a un particulier : pas de TVA deductible.',
    // ⚠️ NE PAS RETIRER. Sans cette phrase, le document se lit comme la facture
    // de Vinted — or Vinted n'en emet pas pour un achat entre particuliers.
    viaNom ? tr('outil.recu.note', { o: viaNom }) : 'Recapitulatif etabli par VRM d\'apres les donnees de la commande Vinted. Ce n\'est pas une facture emise par Vinted.',
    ...(viaNom && Array.isArray(o._emails) && o._emails.length ? [tr('outil.recu.emails', { n: o._emails.length })] : []),
    'Etabli le ' + new Date().toLocaleDateString('fr-FR') + '.',
  ];
  let ny = y;
  notes.forEach(n => { coupe(n, 68).forEach(r => { page.drawText(r, { x:32, y:ny, size:8, font:reg, color:G }); ny -= 11; }); ny -= 4; });

  const bytes = await pdf.save();
  const blob = new Blob([bytes], { type:'application/pdf' });
  const url = URL.createObjectURL(blob);
  const nomPdf = `recu-achat-${o.transaction_id || (o.title||'').replace(/[^\w\-]+/g,'_').slice(0,24)}.pdf`;
  // (11 nov., lot DJ5 — Julien : « quand on appuie sur Reçu ça ne télécharge pas le reçu mais que ça
  // l'ouvre ») `ouvrir` : le PDF s'affiche DANS VRM (la visionneuse PDF, « Télécharger » y reste un
  // geste second) — aucun téléchargement. Téléphone compris : la visionneuse garde « Ouvrir dans un onglet ».
  if (opts.ouvrir) { _poserVisionneuse({ url, nom: nomPdf, titre: NOM_RECU_ACHAT, at: Date.now() }); return; }
  const a = document.createElement('a');
  a.href = url; a.download = nomPdf;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 60000);
};
// ⟦← App.jsx #16⟧
const demanderApercuUn = (o) => new Promise((resolve) => { if (!_apercuUn) return resolve(undefined); libererBoutonsImprime(); _apercuUn({ ...o, resolve }); });
export { generateAchatJustificatif, poserBordereau, tamponnerBordereau, composerBordereaux, annotateAndDownloadBordereauBrut, rendrePremierePage };
