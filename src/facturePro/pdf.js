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

const A4 = [595.28, 841.89];
const M = 48;                       // marge
const GRIS = [0.42, 0.42, 0.45];
const ENCRE = [0.11, 0.11, 0.12];
const FILET = [0.86, 0.86, 0.88];

const hexRgb = (h) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(h || ''));
  const n = m ? parseInt(m[1], 16) : 0x1d1d1f;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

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
  const accent = hexRgb(contenu.couleur);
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

  // (1er déc. — Julien : « le design doit être beaucoup plus beau ») Le dessin : un bandeau
  // de SA couleur, son bloc de marque (logo, sinon ses initiales), le titre et le numéro,
  // trois cases de dates, les deux parties, l'article (titre en gras + son détail), les
  // totaux dans un encadré, le tampon « payée », les mentions. Les colonnes et l'alignement
  // des montants ne bougent pas (audit-facture-mobile P1-P8).
  const clair = (k) => accent.map((x) => x + (1 - x) * k);          // la couleur éclaircie (aucune transparence : PDF/A)
  const FOND = clair(0.93); const TRAIT = clair(0.55);
  const rond = (x, yb, w, h, r, o) => {
    const p = `M ${r} 0 H ${w - r} A ${r} ${r} 0 0 1 ${w} ${r} V ${h - r} A ${r} ${r} 0 0 1 ${w - r} ${h} H ${r} A ${r} ${r} 0 0 1 0 ${h - r} V ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`;
    page.drawSvgPath(p, { x, y: yb + h, ...o });
  };
  // Un texte qui doit tenir dans `max` : sa taille baisse (jamais sous `min`), puis il se coupe.
  const taillePour = (s, font, t, max, min = 6.5) => { let k = t; while (k > min && larg(propre(s), font, k) > max) k -= 0.25; return k; };

  page.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: c(accent) });
  let y = H - M + 6;

  // ── Le bloc de marque (gauche) ───────────────────────────────────────────
  let hLogo = 0; let wLogo = 0;
  if (contenu.logo) {
    try {
      const b64 = contenu.logo.split(',')[1] || '';
      const octets = typeof Buffer !== 'undefined' ? Buffer.from(b64, 'base64') : Uint8Array.from(atob(b64), (x) => x.charCodeAt(0));
      const img = /^data:image\/png/.test(contenu.logo) ? await doc.embedPng(octets) : await doc.embedJpg(octets);
      const k = Math.min(130 / img.width, 52 / img.height, 1);
      wLogo = img.width * k; hLogo = img.height * k;
      page.drawImage(img, { x: M, y: y - hLogo, width: wLogo, height: hLogo });
    } catch (_) { hLogo = 0; wLogo = 0; }
  }
  const v = contenu.vendeur; const a = contenu.acheteur;
  const largMarque = (W - 2 * M) * 0.5;
  if (!hLogo) {
    // Pas de logo : ses initiales dans un carré de SA couleur (jamais une marque VRM).
    const ini = propre(String(v.nom || '').replace(/\b(EI|SARL|SAS|SASU|EURL|SA)\b/g, '').split(/\s+/).filter((m) => /\p{L}/u.test(m)).slice(0, 2).map((m) => m.match(/\p{L}/u)[0].toUpperCase()).join('')) || '·';
    rond(M, y - 40, 40, 40, 10, { color: c(accent) });
    ecrire(ini, M + 20, y - 26, { font: fb, t: 15, couleur: [1, 1, 1], centre: true });
    wLogo = 40; hLogo = 40;
  }
  const xNom = M + wLogo + 12; const largNom = largMarque - wLogo - 12;
  const tNom = taillePour(v.nom, fb, 13, largNom, 9);
  const lNom = couper(v.nom, fb, tNom, largNom).slice(0, 2);
  lNom.forEach((l, i) => ecrire(l, xNom, y - 15 - i * (tNom + 2), { font: fb, t: tNom }));
  const ville = (v.adresse || []).filter(Boolean).slice(-1)[0] || '';
  if (ville) ecrire(couper(ville, f, 9, largNom)[0], xNom, y - 15 - lNom.length * (tNom + 2) - 1, { t: 9, couleur: GRIS });

  // ── Le titre et le numéro (droite) ───────────────────────────────────────
  const titre = B(estAvoir ? 'AVOIR' : 'FACTURE');
  const largTitre = (W - 2 * M) - largMarque - 12;
  const tTitre = taillePour(titre, fb, 21, largTitre, 11);
  ecrire(titre, W - M, y - 18, { font: fb, t: tTitre, droite: true });
  ecrire(`N° ${contenu.numero}`, W - M, y - 35, { font: fb, t: 11, couleur: accent, droite: true });
  if (estAvoir && contenu.origine) {
    const l = `${B('Annule la facture')} ${contenu.origine}`;
    ecrire(l, W - M, y - 49, { t: taillePour(l, f, 9, largTitre, 6.5), couleur: GRIS, droite: true });
  }
  y -= Math.max(hLogo, estAvoir ? 52 : 40) + 22;

  // ── Les cases : émission · vente · référence · nature ────────────────────
  // Le libellé : le français, puis sa traduction sur la ligne d'en dessous (jamais coupé au milieu d'un mot).
  const cases = [["Date d'émission", contenu.emiseJour], ['Date de la vente', contenu.venteJour],
    ...(contenu.reference ? [['Référence', contenu.reference]] : []),
    ['Nature', lg !== 'fr' && T_(contenu.nature) ? `${contenu.nature} / ${T_(contenu.nature)}` : contenu.nature]];
  const gap = 8; const wCase = (W - 2 * M - gap * (cases.length - 1)) / cases.length;
  const contenuCases = cases.map(([fr, val]) => ({ lib: [fr, T_(fr)].filter(Boolean).map((l) => ({ l, t: taillePour(l, f, 7.5, wCase - 16, 6) })), val: couper(val, fb, 9.5, wCase - 16).slice(0, 3) }));
  const hCase = 14 + Math.max(...contenuCases.map((k) => k.lib.length * 9.5 + k.val.length * 11.5));
  contenuCases.forEach((k, i) => {
    const x = M + i * (wCase + gap);
    rond(x, y - hCase, wCase, hCase, 7, { color: c(FOND) });
    let yy = y - 13;
    k.lib.forEach((x0) => { ecrire(x0.l, x + 8, yy, { t: x0.t, couleur: GRIS }); yy -= 9.5; });
    yy -= 2;
    k.val.forEach((l) => { ecrire(l, x + 8, yy, { font: fb, t: 9.5 }); yy -= 11.5; });
  });
  y -= hCase + 22;

  // ── Vendeur | Acheteur ───────────────────────────────────────────────────
  const col = (W - 2 * M - 24) / 2;
  const bloc = (titreB, nom, lignesTxt, x) => {
    let yy = y;
    for (const l of couper(titreB, fb, 7.5, col)) { ecrire(l, x, yy, { font: fb, t: 7.5, couleur: accent }); yy -= 10; }
    yy -= 4;
    for (const l of couper(nom, fb, 10.5, col)) { ecrire(l, x, yy, { font: fb, t: 10.5 }); yy -= 13; }
    for (const brut of lignesTxt.filter(Boolean)) for (const l of couper(brut, f, 9.5, col)) { ecrire(l, x, yy); yy -= 12.5; }
    return yy;
  };
  const y1 = bloc(B('VENDEUR'), v.nom, [...v.adresse, ...v.legal, v.email, v.telephone], M);
  const y2 = bloc(B(estAvoir ? 'CLIENT' : 'FACTURÉ À'), a.nom, [...a.adresse, a.email], M + col + 24);
  y = Math.min(y1, y2) - 20;

  // ── Le tableau ───────────────────────────────────────────────────────────
  const marge = contenu.regime === 'marge';
  const cols = { des: M, qte: W - M - 200, pu: W - M - 95, tot: W - M };
  const largCol = { qte: 52, pu: 92, tot: 90 };
  // Un en-tête : le français, puis la traduction dessous à la même taille ; une traduction
  // longue (allemand, espagnol) baisse sa taille pour tenir dans SA colonne.
  const hEnt = lg !== 'fr' ? 11 : 0;
  rond(M, y - 7 - hEnt, W - 2 * M, 21 + hEnt, 6, { color: c(FOND) });
  const entete = (fr, x, o, max) => {
    ecrire(fr, x, y, { ...o, t: taillePour(fr, fb, 8.5, max) });
    const t = T_(fr); if (t) ecrire(t, x, y - 11, { ...o, t: taillePour(t, fb, 8.5, max) });
  };
  entete('Désignation', cols.des + 8, { font: fb, couleur: GRIS }, cols.qte - cols.des - 60);
  entete('Qté', cols.qte, { font: fb, droite: true, couleur: GRIS }, largCol.qte);
  entete(marge ? 'Prix unitaire' : 'Prix unit. HT', cols.pu, { font: fb, droite: true, couleur: GRIS }, largCol.pu);
  entete(marge ? 'Total' : 'Total HT', cols.tot - 6, { font: fb, droite: true, couleur: GRIS }, largCol.tot);
  y -= 26 + hEnt;
  const largDes = cols.qte - cols.des - 58;
  for (const ligne of contenu.lignes) {
    const ls = couper(ligne.designation, fb, 10, largDes).slice(0, 6);
    ls.forEach((l, i) => ecrire(l, cols.des + 8, y - i * 13, { font: fb, t: 10 }));
    let h = ls.length * 13;
    // Le détail de l'article (marque, taille, couleur, état, N°), en gris sous le titre.
    const det = ligne.details ? texteDetails(ligne.details, lg) : '';
    if (det) { const ld = couper(det, f, 8.5, largDes).slice(0, 4); ld.forEach((l, i) => ecrire(l, cols.des + 8, y - h - i * 11, { t: 8.5, couleur: GRIS })); h += ld.length * 11; }
    ecrire(String(ligne.quantite), cols.qte, y, { droite: true });
    ecrire(euros(ligne.unite), cols.pu, y, { droite: true });
    ecrire(euros(ligne.total), cols.tot - 6, y, { font: fb, droite: true });
    y -= h + 6;
    page.drawLine({ start: { x: M, y: y + 2 }, end: { x: W - M, y: y + 2 }, thickness: 0.5, color: c(FILET) });
    y -= 14;
  }

  // ── Le tampon « payée » (gauche) et les totaux (droite) ──────────────────
  const xL = W - M - 230; const xR = W - M - 6;
  const yHautTotaux = y;
  if (!estAvoir) {
    const mots = [B('PAYÉE')];
    const tTamp = taillePour(mots[0], fb, 10, 150);
    const wT = larg(propre(mots[0]), fb, tTamp) + 24;
    rond(M, y - 20, wT, 24, 12, { borderColor: c(accent), borderWidth: 1.2 });
    ecrire(mots[0], M + wT / 2, y - 12, { font: fb, t: tTamp, couleur: accent, centre: true });
  }
  // Bilingue : le libellé traduit sous le français, à la même taille.
  const tot = (lib0, val0, gras = false) => {
    const o = { font: gras ? fb : f, t: gras ? 11 : 9.5 };
    const [fr, ...reste] = String(lib0).split(' ');
    const cle = T_(lib0) ? lib0 : T_(fr) ? fr : '';
    ecrire(lib0, xL, y, o); ecrire(val0, xR, y, { ...o, droite: true });
    if (cle) { y -= gras ? 13 : 11.5; const lt = [T_(cle), ...(cle === fr ? reste : [])].join(' '); ecrire(lt, xL, y, { ...o, t: taillePour(lt, o.font, o.t, 150) }); if (val0 === 'non applicable') ecrire(T_(val0), xR, y, { ...o, droite: true }); }
    y -= gras ? 18 : 15;
  };
  const T = contenu.totaux;
  const fort = (lib) => {
    const h = lg !== 'fr' ? 38 : 26;
    y -= 4;
    rond(xL - 10, y - h + 14, xR - xL + 16, h, 7, { color: c(FOND) });
    tot(lib, euros(T.ttc), true);
  };
  if (contenu.regime === 'normal') {
    tot('Total HT', euros(T.ht));
    tot(`TVA ${String(contenu.taux).replace('.', ',')} %`, euros(T.tva));
    fort(estAvoir ? 'Total TTC à rembourser' : 'Total TTC');
  } else if (contenu.regime === 'franchise') {
    tot('Total HT', euros(T.ht));
    tot('TVA', 'non applicable');
    fort(estAvoir ? 'Montant à rembourser' : 'Net à payer');
  } else {
    fort(estAvoir ? 'Montant à rembourser' : 'Total à payer');
  }
  y = Math.min(y, yHautTotaux - 30) - 10;

  // ── Paiement, mentions, note ─────────────────────────────────────────────
  for (const l of couper(contenu.paiement, fb, 9.5, W - 2 * M)) { ecrire(l, M, y, { font: fb, t: 9.5 }); y -= 13; }
  if (lg !== 'fr') for (const l of couper(paiementDe(contenu), f, 9.5, W - 2 * M)) { ecrire(l, M, y, { t: 9.5, couleur: GRIS }); y -= 13; }
  y -= 6;
  // La mention légale reste MOT POUR MOT en français ; sa traduction juste après.
  const tr_ = tradDe(contenu);
  contenu.mentions.forEach((m, i) => {
    for (const l of couper(m, f, 9, W - 2 * M)) { ecrire(l, M, y, { t: 9 }); y -= 12; }
    const t = tr_ && tr_.mentions ? tr_.mentions[i] : '';
    if (t) for (const l of couper(t, f, 9, W - 2 * M)) { ecrire(l, M, y, { t: 9, couleur: GRIS }); y -= 12; }
  });
  if (contenu.note) {
    y -= 10;
    const lignesNote = String(contenu.note).split(/\r?\n/).flatMap((p) => couper(p, f, 9, W - 2 * M)).slice(0, 12);
    for (const l of lignesNote) { if (y < M + 40) break; ecrire(l, M, y, { t: 9, couleur: GRIS }); y -= 12; }
  }

  // ── Pied de page : l'identité légale du vendeur ──────────────────────────
  page.drawLine({ start: { x: M, y: M + 2 }, end: { x: W - M, y: M + 2 }, thickness: 0.5, color: c(FILET) });
  const pied = [v.nom, ...v.legal].join(' · ');
  const lp = couper(pied, f, 7.5, W - 2 * M).slice(0, 3);
  lp.forEach((l, i) => ecrire(l, W / 2, M - 14 + (lp.length - 1 - i) * 10, { t: 7.5, couleur: GRIS, centre: true }));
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
