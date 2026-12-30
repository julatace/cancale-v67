// ════════════════════════════════════════════════════════════════════════════
//  LA FACTURE PRO — le PDF (2 novembre)
// ════════════════════════════════════════════════════════════════════════════
// Dessine l'INSTANTANÉ (`contenuFacture`, ./regle.js) en un PDF A4, avec
// pdf-lib — le même code dans l'app (aperçu, téléchargement) et sur le serveur
// (pièce jointe de l'e-mail) : l'acheteur reçoit exactement ce que le vendeur a
// vu. Rien n'est lu ailleurs que dans l'instantané.
//
// · Police standard Helvetica (WinAnsi) : un caractère qu'elle ne sait pas
//   dessiner (emoji, idéogramme) est remplacé, jamais une erreur qui bloque la
//   facture (`propre`).
// · Un texte trop long se coupe en lignes ; une désignation interminable est
//   bornée (8 lignes) — jamais un texte qui sort de la page.
// · Le logo est une image PNG/JPEG de l'instantané ; illisible ⇒ la facture
//   part sans logo (il n'est pas une mention obligatoire).

import { euros, MENTION_FRANCHISE } from './regle.js';
import { biL, trad, langueDe, tradDe, paiementDe, texteDetails } from './langues.js';
import { ciiDepuisContenu } from '../facturx/cii.js';
import { terminerFacturX } from '../facturx/pdfa.js';
import { TRACE_VRM, LARGEUR_VRM, HAUTEUR_VRM } from '../marque/traceVrm.js';

const A4 = [595.28, 841.89];
const M = 48;                       // marge
const ENCRE = [0.086, 0.094, 0.114];  // l'encre de l'app (#16181D) — 30 déc., facture au logo VRM


// (28 nov., lot banque-factures) Le PDF est désormais un FACTUR-X : PDF/A-3B (polices
// embarquées, profil de couleur, XMP) + `factur-x.xml` CII EN 16931 tiré du MÊME instantané
// (src/facturx/). Un instantané dont le XML ne peut pas être écrit sans deviner (pays de
// l'acheteur inconnu…) donne le PDF d'avant, sans XML : jamais un XML faux.
// `facturx: false` rend le PDF simple (l'aperçu à l'écran n'a pas besoin du reste).
export async function pdfFacture(contenu, { PDFLib, facturx = true } = {}) {
  const PL = PDFLib || await import('pdf-lib');
  const { PDFDocument, StandardFonts, rgb } = PL;
  const doc = await PDFDocument.create();
  const estAvoir = contenu.type === 'avoir';
  doc.setTitle(`${estAvoir ? 'Avoir' : 'Facture'} ${contenu.numero}`);
  doc.setAuthor(contenu.vendeur.nom);
  doc.setCreator(contenu.vendeur.nom);
  doc.setProducer(contenu.vendeur.nom);
  doc.setCreationDate(new Date(contenu.emiseLe));
  doc.setModificationDate(new Date(contenu.emiseLe));
  const page = doc.addPage(A4);
  const [W, H] = A4;
  const f = await doc.embedFont(StandardFonts.Helvetica);
  const fb = await doc.embedFont(StandardFonts.HelveticaBold);
  const c = (a) => rgb(a[0], a[1], a[2]);
  // (10 nov., lot T ; 1er déc. : cinq langues) Facture traduite : chaque libellé « français /
  // traduction », même taille, le français d'abord (./anglais.js et ./langues.js disent pourquoi).
  const lg = langueDe(contenu);
  const B = (fr) => biL(fr, lg);
  const T_ = (fr) => trad(fr, lg);

  // Un caractère que Helvetica ne sait pas dessiner est remplacé.
  const cache = new Map();
  const dessinable = (ch) => {
    if (cache.has(ch)) return cache.get(ch);
    let ok = true; try { f.encodeText(ch); fb.encodeText(ch); } catch (_) { ok = false; }
    cache.set(ch, ok); return ok;
  };
  const propre = (s) => {
    const t = String(s == null ? '' : s).normalize('NFC')
      .replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"')
      .replace(/[   ]/g, ' ').replace(/[\r\n\t]+/g, ' ');
    let out = ''; for (const ch of t) out += dessinable(ch) ? ch : (ch.normalize('NFD').replace(/[̀-ͯ]/g, '').split('').every(dessinable) ? ch.normalize('NFD').replace(/[̀-ͯ]/g, '') : '?');
    return out;
  };
  const larg = (s, font, t) => font.widthOfTextAtSize(s, t);
  // Coupe en lignes de largeur max ; un mot plus long que la ligne est coupé.
  const couper = (s, font, t, max) => {
    const mots = propre(s).split(' ').filter((x) => x !== '');
    const res = []; let l = '';
    for (let mot of mots) {
      while (larg(mot, font, t) > max) {
        let i = mot.length; while (i > 1 && larg(mot.slice(0, i), font, t) > max) i--;
        if (l) { res.push(l); l = ''; }
        res.push(mot.slice(0, i)); mot = mot.slice(i);
      }
      const essai = l ? `${l} ${mot}` : mot;
      if (larg(essai, font, t) <= max) l = essai; else { if (l) res.push(l); l = mot; }
    }
    if (l) res.push(l);
    return res.length ? res : [''];
  };
  const ecrire = (s, x, y, { font = f, t = 9.5, couleur = ENCRE, droite = false, centre = false } = {}) => {
    const p = propre(s);
    const w = larg(p, font, t);
    page.drawText(p, { x: droite ? x - w : centre ? x - w / 2 : x, y, size: t, font, color: c(couleur) });
  };

  // (30 déc. — Julien, sur la maquette : « pour la facture, c'est top » ; il demandait « Généré par vrm.center » sur
  // chaque facture, « beaucoup plus beau, beaucoup plus visuel », puis « le VRM doit être plus gros ».) LE DESSIN AU
  // LOGO VRM — il remplace le dessin carré noir sur blanc du 14 déc. et le « rien de VRM » du 11 nov. :
  //   · un bandeau NOIR en tête, le logo VRM blanc (40 mm, VECTORIEL : le tracé de public/vrm-marque-icone.svg, une
  //     seule source, src/marque/traceVrm.js) à gauche, « Facture générée avec VRM · vrm.center » à droite ;
  //   · dessous, le VENDEUR reste l'émetteur, en grand : « Émise par », son nom, son adresse, son identité légale ;
  //     en face « FACTURE », le n° et la pastille « PAYÉE » ;
  //   · les dates et la référence sur une plaque grise ; « Facturé à » en face du montant en grand (plaque d'encre) ;
  //   · le tableau (désignation avec une vignette à l'initiale de la marque, qté, PU, total), les totaux ;
  //   · « Paiement et mentions légales » dans un cadre : TOUTES les mentions, mot pour mot (et leur traduction) ;
  //   · en pied, l'identité légale du vendeur, puis « Facture générée avec [VRM] · vrm.center » (lien).
  // Colonnes inchangées (audit-facture-mobile P3) ; un seul accent, le teal de l'app (« payée »), jamais d'orange.
  const hexa = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const ENC = hexa('#16181D'); const TXT = hexa('#3F3F46'); const GRIS = hexa('#6B6B73'); const FIL = hexa('#E4E4E8');
  const PLAQ = hexa('#F4F4F6'); const BLANC = [1, 1, 1]; const NOIR = [0, 0, 0]; const GRIS_B = hexa('#A1A1AA');
  const TEAL = hexa('#0D6A6B'); const TEAL_F = hexa('#DAF0F0'); const TEAL_C = hexa('#6ED6D6');
  const filet = (x0, x1, yy, ep = 0.6, coul = FIL) => page.drawLine({ start: { x: x0, y: yy }, end: { x: x1, y: yy }, thickness: ep, color: c(coul) });
  // Un texte qui doit tenir dans `max` : sa taille baisse (jamais sous `min`), puis il se coupe.
  const taillePour = (s, font, t, max, min = 6.5) => { let k = t; while (k > min && larg(propre(s), font, k) > max) k -= 0.25; return k; };
  // Un petit libellé en capitales (gris), réduit pour tenir dans `max`.
  const caps = (s, x, yy, { max = 260, t = 7.5, couleur = GRIS, droite = false } = {}) => {
    const S = String(s).toUpperCase(); ecrire(S, x, yy, { font: fb, t: taillePour(S, fb, t, max, 5.5), couleur, droite });
  };
  // Un rectangle à coins arrondis (y = son bas).
  const rond = (x, yb, w, h, r, fond, bord = null) => {
    const p = `M ${r} 0 H ${w - r} A ${r} ${r} 0 0 1 ${w} ${r} V ${h - r} A ${r} ${r} 0 0 1 ${w - r} ${h} H ${r} A ${r} ${r} 0 0 1 0 ${h - r} V ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`;
    page.drawSvgPath(p, { x, y: yb + h, ...(fond ? { color: c(fond) } : {}), ...(bord ? { borderColor: c(bord), borderWidth: 0.75 } : { borderWidth: 0 }) });
  };
  // Un lien cliquable (vrm.center) : une annotation URI imprimable (/F 4, exigé par PDF/A).
  const lien = (x, yb, w, h, url) => {
    try {
      const a = doc.context.obj({ Type: 'Annot', Subtype: 'Link', F: 4, Rect: [x, yb, x + w, yb + h], Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: PL.PDFString.of(url) } });
      page.node.addAnnot(doc.context.register(a));
    } catch (_) { /* un lien qui ne se pose pas n'empêche jamais la facture */ }
  };
  // LE LOGO VRM, en vectoriel : le tracé (M, L, C, Z absolus) rempli en pair-impair (le creux du R).
  const logoVrm = (x, yHaut, largeur, coul) => {
    const k = largeur / LARGEUR_VRM;
    const ops = [PL.pushGraphicsState(), PL.concatTransformationMatrix(k, 0, 0, -k, x, yHaut), PL.setFillingColor(c(coul))];
    for (const [, cmd, args] of TRACE_VRM.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
      const n = args.trim() ? args.trim().split(/[\s,]+/).map(Number) : [];
      if (cmd === 'M') ops.push(PL.moveTo(n[0], n[1]));
      else if (cmd === 'L') ops.push(PL.lineTo(n[0], n[1]));
      else if (cmd === 'C') ops.push(PL.appendBezierCurve(...n.slice(0, 6)));
      else ops.push(PL.closePath());
    }
    ops.push(PL.PDFOperator.of(PL.PDFOperatorNames.FillEvenOdd), PL.popGraphicsState());
    page.pushOperators(...ops);
    return HAUTEUR_VRM * k;
  };
  const SITE = 'https://vrm.center';
  const v = contenu.vendeur; const a = contenu.acheteur;
  const xR = W - M;

  // ── 1. Le bandeau VRM ────────────────────────────────────────────────────
  const hB = 78; const lW = 113.4; const lH = HAUTEUR_VRM * lW / LARGEUR_VRM;   // 40 mm de large
  page.drawRectangle({ x: 0, y: H - hB, width: W, height: hB, color: c(NOIR) });
  logoVrm(M, H - (hB - lH) / 2, lW, BLANC);
  lien(M, H - (hB + lH) / 2, lW, lH, SITE);
  const genere = `${B('Facture générée avec')} VRM`;
  caps(genere, xR, H - hB / 2 + 3, { couleur: GRIS_B, droite: true, max: W - 2 * M - lW - 30 });
  const wSite = larg('vrm.center', fb, 9);
  ecrire('vrm.center', xR, H - hB / 2 - 11, { font: fb, t: 9, couleur: TEAL_C, droite: true });
  lien(xR - wSite, H - hB / 2 - 14, wSite, 13, SITE);

  // ── 2. L'émetteur (le vendeur) | le document ─────────────────────────────
  const largG = (W - 2 * M) * 0.58;
  let yG = H - hB - 30;
  if (contenu.logo) {
    try {
      const b64 = contenu.logo.split(',')[1] || '';
      const octets = typeof Buffer !== 'undefined' ? Buffer.from(b64, 'base64') : Uint8Array.from(atob(b64), (x) => x.charCodeAt(0));
      const img = /^data:image\/png/.test(contenu.logo) ? await doc.embedPng(octets) : await doc.embedJpg(octets);
      const k = Math.min(120 / img.width, 40 / img.height, 1);
      page.drawImage(img, { x: M, y: yG - img.height * k, width: img.width * k, height: img.height * k });
      yG -= img.height * k + 14;
    } catch (_) { /* logo illisible : la facture part sans (il n'est pas une mention obligatoire) */ }
  }
  caps(B('Émise par'), M, yG - 8, { max: largG });
  yG -= 8;
  const tNom = taillePour(v.nom, fb, 17, largG, 11);
  for (const l of couper(v.nom, fb, tNom, largG).slice(0, 2)) { yG -= tNom + 3; ecrire(l, M, yG, { font: fb, t: tNom, couleur: ENC }); }
  yG -= 6;
  for (const brut of [...v.adresse, ...v.legal, v.email, v.telephone].filter(Boolean)) for (const l of couper(brut, f, 9.5, largG)) { yG -= 13; ecrire(l, M, yG, { t: 9.5, couleur: TXT }); }

  const largD = W - 2 * M - largG - 16;
  let yD = H - hB - 30;
  const titre = B(estAvoir ? 'AVOIR' : 'FACTURE');
  const tTitre = taillePour(titre, fb, 26, largD, 12);
  yD -= tTitre;
  ecrire(titre, xR, yD, { font: fb, t: tTitre, couleur: ENC, droite: true });
  yD -= 19;
  const num = `N° ${contenu.numero}`;
  ecrire(num, xR, yD, { font: fb, t: taillePour(num, fb, 11.5, largD), couleur: ENC, droite: true });
  if (estAvoir && contenu.origine) {
    for (const l of couper(`${B('Annule la facture')} ${contenu.origine}`, f, 9, largD)) { yD -= 12; ecrire(l, xR, yD, { t: 9, couleur: TXT, droite: true }); }
  }
  if (!estAvoir) {
    const mot0 = B('PAYÉE');
    const tP = taillePour(mot0, fb, 8.5, largD - 30, 6);
    const wp = larg(propre(mot0), fb, tP) + 30;
    yD -= 27;
    rond(xR - wp, yD - 5.5, wp, 19, 9.5, TEAL_F);
    page.drawCircle({ x: xR - wp + 11, y: yD + 4, size: 3, color: c(TEAL) });
    ecrire(mot0, xR - 9, yD, { font: fb, t: tP, couleur: TEAL, droite: true });
    yD -= 6;
  }
  let y = Math.min(yG, yD) - 26;

  // ── 3. Les dates et la référence, sur une plaque ─────────────────────────
  const cases = [["Date d'émission", contenu.emiseJour], ['Date de la vente', contenu.venteJour],
    ...(contenu.reference ? [['Référence', contenu.reference]] : []),
    ['Nature', lg !== 'fr' && T_(contenu.nature) ? `${contenu.nature} / ${T_(contenu.nature)}` : contenu.nature]];
  const lc = (W - 2 * M) / cases.length; const largCase = lc - 24;
  const valsCases = cases.map(([, val]) => { const t = taillePour(val, fb, 10, largCase, 8); return { t, l: couper(val, fb, t, largCase).slice(0, 3) }; });
  const hLib = lg !== 'fr' ? 19 : 10;
  const hP = 18 + hLib + Math.max(...valsCases.map((x) => x.l.length)) * 12.5;
  rond(M, y - hP, W - 2 * M, hP, 10, PLAQ);
  cases.forEach(([fr], i) => {
    const x = M + 12 + i * lc;
    caps(fr, x, y - 15, { t: 6.8, max: largCase });
    if (lg !== 'fr' && T_(fr)) caps(T_(fr), x, y - 24, { t: 6.8, max: largCase });
    valsCases[i].l.forEach((l, k) => ecrire(l, x, y - 15 - hLib - 8 - k * 12.5, { font: fb, t: valsCases[i].t, couleur: ENC }));
    if (i) page.drawLine({ start: { x: x - 12, y: y - 10 }, end: { x: x - 12, y: y - hP + 10 }, thickness: 0.6, color: c(FIL) });
  });
  y -= hP + 28;

  // ── 4. Facturé à | le montant en grand ───────────────────────────────────
  const T = contenu.totaux;
  const libTot = contenu.regime === 'normal' ? (estAvoir ? 'Total TTC à rembourser' : 'Total TTC')
    : contenu.regime === 'franchise' ? (estAvoir ? 'Montant à rembourser' : 'Net à payer')
      : (estAvoir ? 'Montant à rembourser' : 'Total à payer');
  const col = (W - 2 * M - 24) / 2;
  const xAch = M;
  let ya = y;
  caps(B(estAvoir ? 'CLIENT' : 'FACTURÉ À'), xAch, ya, { max: col });
  ya -= 4;
  for (const l of couper(a.nom, fb, 12, col)) { ya -= 15; ecrire(l, xAch, ya, { font: fb, t: 12, couleur: ENC }); }
  ya -= 2;
  for (const brut of [...a.adresse, a.email].filter(Boolean)) for (const l of couper(brut, f, 9.5, col)) { ya -= 13; ecrire(l, xAch, ya, { t: 9.5, couleur: TXT }); }
  const wT = col - 30; const xT = xR - wT;
  const payeeLe = estAvoir ? '' : `${B('Payée le')} ${contenu.venteJour}`;
  const hT = payeeLe ? 82 : 66;
  rond(xT, y - hT + 10, wT, hT, 12, ENC);
  caps(B(libTot), xT + 16, y - 8, { couleur: GRIS_B, max: wT - 32 });
  const montant = euros(T.ttc);
  ecrire(montant, xT + 16, y - 39, { font: fb, t: taillePour(montant, fb, 26, wT - 32, 14), couleur: BLANC });
  if (payeeLe) ecrire(payeeLe, xT + 16, y - 57, { t: taillePour(payeeLe, f, 8.5, wT - 32, 6), couleur: TEAL_C });
  y = Math.min(ya, y - hT + 10) - 32;

  // ── 5. Le tableau : désignation | qté | PU | total ───────────────────────
  const marge = contenu.regime === 'marge';
  const cols = { des: M, qte: W - M - 200, pu: W - M - 95, tot: W - M - 12 };
  const largCol = { qte: 52, pu: 92, tot: 80 };
  const hEnt = lg !== 'fr' ? 10 : 0;
  rond(M, y - 8 - hEnt, W - 2 * M, 24 + hEnt, 6, PLAQ);
  const entete = (fr, x, droite, max) => {
    caps(fr, x, y + 1, { t: 7.2, couleur: ENC, droite, max });
    const t = T_(fr); if (t) caps(t, x, y - 9, { t: 7.2, couleur: GRIS, droite, max });
  };
  entete('Désignation', cols.des + 12, false, cols.qte - cols.des - 70);
  entete('Qté', cols.qte, true, largCol.qte);
  entete(marge ? 'Prix unitaire' : 'Prix unit. HT', cols.pu, true, largCol.pu);
  entete(marge ? 'Total' : 'Total HT', cols.tot, true, largCol.tot);
  y -= 34 + hEnt;
  const xDes = cols.des + 54;
  const largDes = cols.qte - xDes - 32;
  contenu.lignes.forEach((ligne) => {
    // La vignette : l'initiale de la marque (sinon du titre) et la taille courte — jamais une image inventée.
    const ini = (propre((ligne.details && ligne.details.marque) || ligne.designation || '').trim()[0] || '·').toUpperCase();
    rond(cols.des + 4, y - 30, 38, 38, 8, PLAQ, FIL);
    ecrire(ini, cols.des + 23, y - 12, { font: fb, t: 15, couleur: ENC, centre: true });
    const taille = ligne.details && ligne.details.taille ? String(ligne.details.taille) : '';
    if (taille && taille.length <= 5) ecrire(`T. ${taille}`, cols.des + 23, y - 24, { font: fb, t: 6, couleur: GRIS, centre: true });
    const ls = couper(ligne.designation, fb, 10.5, largDes).slice(0, 6);
    ls.forEach((l, i) => ecrire(l, xDes, y - i * 13, { font: fb, t: 10.5, couleur: ENC }));
    let h = ls.length * 13;
    // Le détail (marque, taille…) : une ligne ne se coupe qu'ENTRE deux morceaux (« Taille : 42 » jamais coupé en deux).
    const det = ligne.details ? texteDetails(ligne.details, lg) : '';
    if (det) {
      const ld = [];
      for (const m of det.split('  ·  ')) {
        const essai = ld.length ? `${ld[ld.length - 1]}  ·  ${m}` : '';
        if (essai && larg(propre(essai), f, 8.5) <= largDes) ld[ld.length - 1] = essai; else ld.push(...couper(m, f, 8.5, largDes));
      }
      ld.slice(0, 5).forEach((l, i) => ecrire(l, xDes, y - h - i * 11, { t: 8.5, couleur: GRIS })); h += Math.min(ld.length, 5) * 11;
    }
    ecrire(String(ligne.quantite), cols.qte, y, { droite: true, couleur: ENC });
    ecrire(euros(ligne.unite), cols.pu, y, { droite: true, couleur: ENC });
    ecrire(euros(ligne.total), cols.tot, y, { font: fb, droite: true, couleur: ENC });
    y -= Math.max(h, 34) + 10;
    filet(M, W - M, y + 2);
    y -= 16;
  });

  // ── 6. Les totaux (alignés sur la colonne « Total ») ─────────────────────
  const xL = W - M - 210;
  const tot = (lib0, val0, gras = false) => {
    const o = { font: gras ? fb : f, t: gras ? 11 : 9.5, couleur: gras ? ENC : TXT };
    const [fr, ...reste] = String(lib0).split(' ');
    const cle = T_(lib0) ? lib0 : T_(fr) ? fr : '';
    ecrire(lib0, xL, y, o); ecrire(val0, cols.tot, y, { ...o, couleur: ENC, droite: true });
    if (cle) { y -= gras ? 13 : 11.5; const lt = [T_(cle), ...(cle === fr ? reste : [])].join(' '); ecrire(lt, xL, y, { ...o, t: taillePour(lt, o.font, o.t, 120) }); if (val0 === 'non applicable') ecrire(T_(val0), cols.tot, y, { ...o, couleur: ENC, droite: true }); }
    y -= gras ? 18 : 15;
  };
  const fort = (lib) => { y -= 2; filet(xL, W - M, y + 12, 1, ENC); y -= 6; tot(lib, euros(T.ttc), true); };
  if (contenu.regime === 'normal') {
    tot('Total HT', euros(T.ht));
    tot(`TVA ${String(contenu.taux).replace('.', ',')} %`, euros(T.tva));
  } else if (contenu.regime === 'franchise') {
    tot('Total HT', euros(T.ht));
    tot('TVA', 'non applicable');
  }
  fort(libTot);
  y -= 12;

  // ── 7. Paiement et mentions (toutes, mot pour mot), dans un cadre ────────
  const largM = W - 2 * M - 28;
  const lignesM = [];
  for (const l of couper(contenu.paiement, fb, 9.5, largM - 11)) lignesM.push({ l, font: fb, t: 9.5, puce: !lignesM.length, couleur: ENC });
  if (lg !== 'fr') for (const l of couper(paiementDe(contenu), f, 9, largM)) lignesM.push({ l, font: f, t: 9, couleur: TXT });
  // La mention légale reste MOT POUR MOT en français ; sa traduction juste après.
  const tr_ = tradDe(contenu);
  contenu.mentions.forEach((m, i) => {
    for (const l of couper(m, f, 9, largM)) lignesM.push({ l, font: f, t: 9, couleur: TXT });
    const t = tr_ && tr_.mentions ? tr_.mentions[i] : '';
    if (t) for (const l of couper(t, f, 9, largM)) lignesM.push({ l, font: f, t: 9, couleur: TXT });
  });
  const titreM = B('Paiement et mentions légales');
  const hM = 30 + lignesM.length * 13;
  rond(M, y - hM, W - 2 * M, hM, 10, null, FIL);
  caps(titreM, M + 14, y - 15, { max: largM });
  let ym = y - 31;
  for (const x of lignesM) {
    if (x.puce) { page.drawCircle({ x: M + 17, y: ym + 3, size: 2.6, color: c(TEAL) }); ecrire(x.l, M + 25, ym, { font: x.font, t: x.t, couleur: x.couleur }); }
    else ecrire(x.l, M + 14, ym, { font: x.font, t: x.t, couleur: x.couleur });
    ym -= 13;
  }
  y -= hM + 16;
  if (contenu.note) {
    const lignesNote = String(contenu.note).split(/\r?\n/).flatMap((p) => couper(p, f, 9, W - 2 * M)).slice(0, 12);
    for (const l of lignesNote) { if (y < 120) break; ecrire(l, M, y, { t: 9, couleur: TXT }); y -= 12; }
  }

  // ── 8. Pied : l'identité légale du vendeur, puis la signature VRM ────────
  const ySig = 26;
  const lp = couper([v.nom, ...v.adresse, ...v.legal].filter(Boolean).join(' · '), f, 7.5, W - 2 * M).slice(0, 3);
  lp.forEach((l, i) => ecrire(l, W / 2, ySig + 18 + (lp.length - 1 - i) * 10, { t: 7.5, couleur: GRIS, centre: true }));
  filet(M, W - M, ySig + 18 + lp.length * 10 + 2);
  const sig = B('Facture générée avec');
  const tS = taillePour(sig, f, 8, W - 2 * M - 110, 6);
  const wLs = 34; const hLs = HAUTEUR_VRM * wLs / LARGEUR_VRM;
  const wS = larg(propre(sig), f, tS) + 6 + wLs + 2 + larg('  ·  ', f, 8) + larg('vrm.center', fb, 8);
  let xs = W / 2 - wS / 2;
  ecrire(sig, xs, ySig, { t: tS, couleur: GRIS }); xs += larg(propre(sig), f, tS) + 6;
  logoVrm(xs, ySig + hLs - 0.6, wLs, ENC); xs += wLs + 2;
  ecrire('  ·  ', xs, ySig, { t: 8, couleur: GRIS }); xs += larg('  ·  ', f, 8);
  ecrire('vrm.center', xs, ySig, { font: fb, t: 8, couleur: TEAL });
  lien(W / 2 - wS / 2, ySig - 4, wS, 14, SITE);
  const cii = facturx ? ciiDepuisContenu(contenu) : null;
  if (cii && cii.ok) {
    return terminerFacturX(doc, PL, { polices: { regulier: f, gras: fb }, xml: cii.xml, niveau: cii.niveau,
      titre: `${estAvoir ? 'Avoir' : 'Facture'} ${contenu.numero}`, auteur: propre(contenu.vendeur.nom), sujet: estAvoir ? 'Avoir' : 'Facture',
      date: contenu.emiseLe, producteur: propre(contenu.vendeur.nom) });
  }
  return doc.save({ useObjectStreams: false });
}

// Exporté pour l'audit : la mention écrite pour une franchise.
export const _MENTION = MENTION_FRANCHISE;
