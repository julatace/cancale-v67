// ── LA PAGE TEST DE L'IMPRIMANTE THERMIQUE (9 déc., lot thermique-imprimante) ──
// Julien : « fais bien les bordereaux pour les personnes qui ont des imprimantes thermiques, regarde comment font
// les autres ». Pirate Ship, ShipStation, Rollo et Munbyn font tous imprimer une ÉTIQUETTE TEST avant le premier
// envoi : une règle graduée et des repères aux bords. Si la règle ne mesure pas sa longueur, l'échelle n'est pas à
// 100 % (« ajuster à la page ») ; s'il manque un repère, la marge du pilote rogne l'étiquette.
// Ici : un PDF fait DANS le navigateur (pdf-lib), au papier choisi (`papierThermique`), sans AUCUNE donnée réelle.
//   · une règle de 10 cm (5 cm si le papier est trop petit pour 10 cm + 2 × 5 mm), graduée au millimètre ;
//   · un repère à 2 mm de CHACUN des 4 bords (un trait épais au milieu du côté), et un coin en L dans chaque angle ;
//   · une bande de barres de 2 points de la tête (le dpi choisi) : la plus fine que VRM laisse passer.
import { papierThermique, dpiRendu, fmtMm, MM } from './thermique.js';

export const REPERE_BORD_MM = 2;
// La longueur de la règle : 100 mm si elle tient avec 5 mm de chaque côté sur le grand côté, sinon 50 mm.
export function longueurRegleMm(papier) {
  const grand = Math.max(papier.w, papier.h || 0);
  return grand - 10 >= 100 ? 100 : 50;
}
// La page du test : le papier choisi ; un rouleau continu reçoit 130 mm de hauteur (assez pour une règle de 10 cm).
export function pageDuTest(reg) {
  const p = papierThermique(reg);
  const h = p.continu || p.h == null ? 130 : p.h;
  return { id: p.id, w: p.w, h, nom: p.nom, continu: p.continu };
}

// `PL` : pdf-lib ; `textes` : { titre, regle, bords, barres } déjà traduits (tr) — WinAnsi seulement.
// Rend { octets, page: { w, h }, regleMm, sens: 'h'|'v', dpi }.
export async function fabriquerPageTest(PL, reg, textes = {}) {
  const pg = pageDuTest(reg), dpi = dpiRendu(reg && reg.dpi);
  const W = pg.w * MM, H = pg.h * MM;
  const doc = await PL.PDFDocument.create();
  doc.setTitle('VRM · page test');
  doc.setProducer('vrm.center'); doc.setCreator('vrm.center');
  const page = doc.addPage([W, H]);
  const font = await doc.embedFont(PL.StandardFonts.Helvetica), gras = await doc.embedFont(PL.StandardFonts.HelveticaBold);
  const noir = PL.rgb(0, 0, 0);
  const sur = (s) => String(s == null ? '' : s).replace(/[^\x20-\x7E -ÿ’–—·]/g, '');
  const ligne = (x1, y1, x2, y2, e = 0.6) => page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: e, color: noir });
  // ① Les repères des 4 bords : un trait parallèle au bord, à 2 mm, au milieu du côté, et une flèche vers le bord.
  const b = REPERE_BORD_MM * MM, L = Math.min(20 * MM, W / 3), e = 0.8 * MM;
  // haut
  page.drawRectangle({ x: W / 2 - L / 2, y: H - b - e, width: L, height: e, color: noir });
  // bas
  page.drawRectangle({ x: W / 2 - L / 2, y: b, width: L, height: e, color: noir });
  // gauche
  const Lv = Math.min(20 * MM, H / 3);
  page.drawRectangle({ x: b, y: H / 2 - Lv / 2, width: e, height: Lv, color: noir });
  // droite
  page.drawRectangle({ x: W - b - e, y: H / 2 - Lv / 2, width: e, height: Lv, color: noir });
  // Les coins en L (à 2 mm des deux bords).
  const c = 6 * MM;
  for (const [x, y, sx, sy] of [[b, b, 1, 1], [W - b, b, -1, 1], [b, H - b, 1, -1], [W - b, H - b, -1, -1]]) { ligne(x, y, x + sx * c, y, 1); ligne(x, y, x, y + sy * c, 1); }
  // ② La règle : sur le grand côté, au milieu de l'autre.
  const regle = longueurRegleMm(pg), sens = pg.w - 10 >= regle ? 'h' : 'v';
  const R = regle * MM, x0 = sens === 'h' ? (W - R) / 2 : W / 2 + 4 * MM, y0 = sens === 'h' ? H / 2 + 6 * MM : (H - R) / 2;
  if (sens === 'h') {
    ligne(x0, y0, x0 + R, y0, 0.8);
    for (let i = 0; i <= regle; i++) { const x = x0 + i * MM, k = i % 10 === 0 ? 6 : i % 5 === 0 ? 4 : 2.2; ligne(x, y0, x, y0 - k * MM, i % 10 === 0 ? 0.8 : 0.45); if (i % 10 === 0) page.drawText(String(i / 10), { x: x - 1.6, y: y0 - 9.5 * MM, size: 7, font }); }
    page.drawText(sur(textes.regle || `${regle / 10} cm`), { x: x0, y: y0 + 2.5 * MM, size: 9, font: gras, color: noir });
  } else {
    ligne(x0, y0, x0, y0 + R, 0.8);
    for (let i = 0; i <= regle; i++) { const y = y0 + i * MM, k = i % 10 === 0 ? 6 : i % 5 === 0 ? 4 : 2.2; ligne(x0, y, x0 + k * MM, y, i % 10 === 0 ? 0.8 : 0.45); if (i % 10 === 0) page.drawText(String(i / 10), { x: x0 + 7 * MM, y: y - 2.2, size: 7, font }); }
    page.drawText(sur(textes.regle || `${regle / 10} cm`), { x: x0 - 3 * MM, y: y0 - 6 * MM, size: 9, font: gras, color: noir });
  }
  // ③ Les barres de 2 points de la tête (la plus fine barre que VRM laisse passer à ce dpi).
  const pt = (2 * 72) / dpi, zx = sens === 'h' ? x0 : 6 * MM, zy = sens === 'h' ? y0 - 22 * MM : y0, zl = Math.min(30 * MM, (sens === 'h' ? R : W / 2 - 10 * MM));
  for (let x = 0, k = 0; x + pt <= zl; x += 2 * pt, k++) page.drawRectangle({ x: zx + x, y: zy, width: pt, height: 8 * MM, color: noir });
  // ④ Les mots (traduits par l'appelant) : le titre, le papier, ce qu'il faut regarder.
  const ecrire = (s, x, y, size, f = font) => { const v = sur(s); if (v) page.drawText(v, { x, y, size, font: f, color: noir, maxWidth: W - 12 * MM }); };
  const xt = 6 * MM;
  ecrire(textes.titre || 'VRM · page test', xt, H - 12 * MM, 11, gras);
  ecrire(`${pg.nom} · ${fmtMm(pg.w)} × ${fmtMm(pg.h)} mm · ${dpi} dpi`, xt, H - 17 * MM, 7.5);
  ecrire(textes.bords || '', xt, H - 22 * MM, 7.5);
  ecrire(textes.barres || '', zx, zy - 4 * MM, 7);
  const octets = await doc.save();
  return { octets, page: { w: pg.w, h: pg.h }, regleMm: regle, sens, dpi };
}
