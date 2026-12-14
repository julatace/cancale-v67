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
const ENCRE = [0, 0, 0];             // noir sur blanc (14 déc.)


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

  // (14 déc. — Julien : « je n'aime pas du tout le rendu des factures. Il faut faire ça beaucoup plus carré, beaucoup
  // plus simple ») LE DESSIN CARRÉ : noir sur blanc, une police (Helvetica, deux graisses), aucun bandeau, aucune case
  // arrondie, aucune couleur (la couleur de « Ma facture » ne colore plus rien). Une grille : le titre et le n° à gauche,
  // les dates en tableau à droite ; vendeur | client ; le tableau (désignation, qté, PU, total) entre deux filets noirs ;
  // les totaux alignés sur la colonne « Total » ; « PAYÉE » dans un cadre droit ; paiement, mentions (TOUTES gardées,
  // mot pour mot), note ; l'identité légale en pied. Colonnes inchangées (audit-facture-mobile P3, P4, P8).
  const TRAIT = [0.75, 0.75, 0.75];                                    // les filets fins de la grille (seul gris de la page)
  const filet = (x0, x1, yy, ep = 0.5, coul = TRAIT) => page.drawLine({ start: { x: x0, y: yy }, end: { x: x1, y: yy }, thickness: ep, color: c(coul) });
  // Un texte qui doit tenir dans `max` : sa taille baisse (jamais sous `min`), puis il se coupe.
  const taillePour = (s, font, t, max, min = 6.5) => { let k = t; while (k > min && larg(propre(s), font, k) > max) k -= 0.25; return k; };
  const v = contenu.vendeur; const a = contenu.acheteur;
  let y = H - M;

  // ── En-tête, gauche : logo (s'il en a un), le titre, le numéro ───────────
  const largG = (W - 2 * M) * 0.5 - 12;
  let yG = y;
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
  const titre = B(estAvoir ? 'AVOIR' : 'FACTURE');
  const tTitre = taillePour(titre, fb, 20, largG, 11);
  ecrire(titre, M, yG - tTitre, { font: fb, t: tTitre });
  yG -= tTitre + 16;
  ecrire(`N° ${contenu.numero}`, M, yG, { font: fb, t: 11 });
  yG -= 14;
  if (estAvoir && contenu.origine) {
    for (const l of couper(`${B('Annule la facture')} ${contenu.origine}`, f, 9, largG)) { ecrire(l, M, yG, { t: 9 }); yG -= 12; }
  }

  // ── En-tête, droite : les dates en tableau (libellé | valeur), filets fins ─
  const xMeta = W - M - 230; const largLib = 124; const largVal = 100;
  const cases = [["Date d'émission", contenu.emiseJour], ['Date de la vente', contenu.venteJour],
    ...(contenu.reference ? [['Référence', contenu.reference]] : []),
    ['Nature', lg !== 'fr' && T_(contenu.nature) ? `${contenu.nature} / ${T_(contenu.nature)}` : contenu.nature]];
  let yD = y - 2;
  filet(xMeta, W - M, yD, 1, ENCRE);
  for (const [fr, val] of cases) {
    const lib = [fr, T_(fr)].filter(Boolean);
    const vals = couper(val, fb, 9, largVal).slice(0, 3);
    let yy = yD - 12;
    lib.forEach((l) => { ecrire(l, xMeta, yy, { t: taillePour(l, f, 8.5, largLib) }); yy -= 10.5; });
    let yv = yD - 12;
    vals.forEach((l) => { ecrire(l, W - M, yv, { font: fb, t: 9, droite: true }); yv -= 10.5; });
    yD = Math.min(yy, yv) + 10.5 - 7;
    filet(xMeta, W - M, yD);
  }
  y = Math.min(yG, yD) - 22;

  // ── Vendeur | Client ─────────────────────────────────────────────────────
  const col = (W - 2 * M - 24) / 2;
  filet(M, W - M, y + 12, 1, ENCRE);
  const bloc = (titreB, nom, lignesTxt, x) => {
    let yy = y - 4;
    for (const l of couper(titreB, fb, 8, col)) { ecrire(l, x, yy, { font: fb, t: 8 }); yy -= 11; }
    yy -= 3;
    for (const l of couper(nom, fb, 10.5, col)) { ecrire(l, x, yy, { font: fb, t: 10.5 }); yy -= 13; }
    for (const brut of lignesTxt.filter(Boolean)) for (const l of couper(brut, f, 9.5, col)) { ecrire(l, x, yy); yy -= 12.5; }
    return yy;
  };
  const y1 = bloc(B('VENDEUR'), v.nom, [...v.adresse, ...v.legal, v.email, v.telephone], M);
  const y2 = bloc(B(estAvoir ? 'CLIENT' : 'FACTURÉ À'), a.nom, [...a.adresse, a.email], M + col + 24);
  y = Math.min(y1, y2) - 22;

  // ── Le tableau : désignation | qté | PU | total, entre deux filets noirs ──
  const marge = contenu.regime === 'marge';
  const cols = { des: M, qte: W - M - 200, pu: W - M - 95, tot: W - M };
  const largCol = { qte: 52, pu: 92, tot: 90 };
  // Un en-tête : le français, puis la traduction dessous à la même taille ; une traduction longue baisse sa taille.
  const hEnt = lg !== 'fr' ? 11 : 0;
  filet(M, W - M, y + 12, 1, ENCRE);
  const entete = (fr, x, o, max) => {
    ecrire(fr, x, y, { ...o, t: taillePour(fr, fb, 8.5, max) });
    const t = T_(fr); if (t) ecrire(t, x, y - 11, { ...o, t: taillePour(t, fb, 8.5, max) });
  };
  entete('Désignation', cols.des, { font: fb }, cols.qte - cols.des - 60);
  entete('Qté', cols.qte, { font: fb, droite: true }, largCol.qte);
  entete(marge ? 'Prix unitaire' : 'Prix unit. HT', cols.pu, { font: fb, droite: true }, largCol.pu);
  entete(marge ? 'Total' : 'Total HT', cols.tot, { font: fb, droite: true }, largCol.tot);
  filet(M, W - M, y - 6 - hEnt, 0.75, ENCRE);
  y -= 22 + hEnt;
  const largDes = cols.qte - cols.des - 58;
  contenu.lignes.forEach((ligne, n) => {
    const ls = couper(ligne.designation, fb, 10, largDes).slice(0, 6);
    ls.forEach((l, i) => ecrire(l, cols.des, y - i * 13, { font: fb, t: 10 }));
    let h = ls.length * 13;
    // Le détail de l'article (marque, taille, couleur, état, N°), sous le titre, en romain.
    const det = ligne.details ? texteDetails(ligne.details, lg) : '';
    if (det) { const ld = couper(det, f, 8.5, largDes).slice(0, 4); ld.forEach((l, i) => ecrire(l, cols.des, y - h - i * 11, { t: 8.5 })); h += ld.length * 11; }
    ecrire(String(ligne.quantite), cols.qte, y, { droite: true });
    ecrire(euros(ligne.unite), cols.pu, y, { droite: true });
    ecrire(euros(ligne.total), cols.tot, y, { droite: true });
    y -= h + 4;
    const derniere = n === contenu.lignes.length - 1;
    filet(M, W - M, y + 2, derniere ? 1 : 0.5, derniere ? ENCRE : TRAIT);
    y -= 16;
  });

  // ── « PAYÉE » dans un cadre droit (gauche), les totaux (droite) ──────────
  const xL = W - M - 230; const xR = W - M;
  const yHautTotaux = y;
  if (!estAvoir) {
    const mot0 = B('PAYÉE');
    const tTamp = taillePour(mot0, fb, 10, 150);
    const wT = larg(propre(mot0), fb, tTamp) + 20;
    page.drawRectangle({ x: M, y: y - 9, width: wT, height: 22, borderColor: c(ENCRE), borderWidth: 1 });
    ecrire(mot0, M + wT / 2, y - 1, { font: fb, t: tTamp, centre: true });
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
    y -= 4;
    filet(xL, xR, y + 12, 1, ENCRE);
    y -= 4;
    tot(lib, euros(T.ttc), true);
  };
  if (contenu.regime === 'normal') {
    tot('Total HT', euros(T.ht));
    tot(`TVA ${String(contenu.taux).replace('.', ',')} %`, euros(T.tva));
    fort(estAvoir ? 'Total TTC à rembourser' : 'Total TTC');
  } else if (contenu.regime === 'franchise') {
    tot('Total HT', euros(T.ht));
    tot('TVA', 'non applicable');
    fort(estAvoir ? 'Montant à rembourser' : 'Net à payer');
  } else {
    fort(estAvoir ? 'Montant à rembourser' : 'Total à payer');
  }
  y = Math.min(y, yHautTotaux - 30) - 14;

  // ── Paiement, mentions (toutes, mot pour mot), note ──────────────────────
  for (const l of couper(contenu.paiement, fb, 9.5, W - 2 * M)) { ecrire(l, M, y, { font: fb, t: 9.5 }); y -= 13; }
  if (lg !== 'fr') for (const l of couper(paiementDe(contenu), f, 9.5, W - 2 * M)) { ecrire(l, M, y, { t: 9.5 }); y -= 13; }
  y -= 6;
  // La mention légale reste MOT POUR MOT en français ; sa traduction juste après.
  const tr_ = tradDe(contenu);
  contenu.mentions.forEach((m, i) => {
    for (const l of couper(m, f, 9, W - 2 * M)) { ecrire(l, M, y, { t: 9 }); y -= 12; }
    const t = tr_ && tr_.mentions ? tr_.mentions[i] : '';
    if (t) for (const l of couper(t, f, 9, W - 2 * M)) { ecrire(l, M, y, { t: 9 }); y -= 12; }
  });
  if (contenu.note) {
    y -= 10;
    const lignesNote = String(contenu.note).split(/\r?\n/).flatMap((p) => couper(p, f, 9, W - 2 * M)).slice(0, 12);
    for (const l of lignesNote) { if (y < M + 40) break; ecrire(l, M, y, { t: 9 }); y -= 12; }
  }

  // ── Pied de page : l'identité légale du vendeur ──────────────────────────
  filet(M, W - M, M + 2, 0.5, ENCRE);
  const pied = [v.nom, ...v.legal].join(' · ');
  const lp = couper(pied, f, 7.5, W - 2 * M).slice(0, 3);
  lp.forEach((l, i) => ecrire(l, W / 2, M - 14 + (lp.length - 1 - i) * 10, { t: 7.5, centre: true }));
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
