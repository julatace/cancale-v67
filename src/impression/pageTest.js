// ── LA PAGE TEST DE L'IMPRIMANTE THERMIQUE (9 déc., lot thermique-imprimante) ──
// Julien : « fais bien les bordereaux pour les personnes qui ont des imprimantes thermiques, regarde comment font
// les autres ». Pirate Ship, ShipStation, Rollo et Munbyn font tous imprimer une ÉTIQUETTE TEST avant le premier
// envoi : une règle graduée et des repères aux bords. Si la règle ne mesure pas sa longueur, l'échelle n'est pas à
// 100 % (« ajuster à la page ») ; s'il manque un repère, la marge du pilote rogne l'étiquette.
// Ici : un PDF fait DANS le navigateur (pdf-lib), au papier choisi (`papierThermique`), sans AUCUNE donnée réelle.
//   · une règle de 10 cm (5 cm si le papier est trop petit : `disposition`), graduée au millimètre ;
//   · un repère à 2 mm de CHACUN des 4 bords (un trait épais au milieu du côté), et un coin en L dans chaque angle ;
//   · une bande de barres de 2 points de la tête (le dpi choisi) : la plus fine que VRM laisse passer.
import { papierThermique, dpiRendu, fmtMm, MM } from './thermique.js';

export const REPERE_BORD_MM = 2;
// La mise en page : la règle COUCHÉE si la largeur la tient (10 mm de chaque côté), sinon DEBOUT, sous le bloc de
// texte du haut (34 mm) et au-dessus du repère du bas (12 mm). 10 cm si elle tient ainsi, sinon 5 cm.
export const HAUT_TEXTE_MM = 34, BAS_MM = 12;
export function disposition(papier) {
  const w = papier.w, h = papier.h || 150;
  if (w - 20 >= 100) return { regleMm: 100, sens: 'h' };
  if (h - HAUT_TEXTE_MM - BAS_MM >= 100) return { regleMm: 100, sens: 'v' };
  return { regleMm: 50, sens: w - 20 >= 50 ? 'h' : 'v' };
}
export const longueurRegleMm = (papier) => disposition(papier).regleMm;
// La page du test : le papier choisi ; un rouleau continu reçoit 150 mm de hauteur (assez pour une règle de 10 cm).
export function pageDuTest(reg) {
  const p = papierThermique(reg);
  const h = p.continu || p.h == null ? 150 : p.h;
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
  // Un texte tient sur sa ligne : la taille baisse s'il le faut (jamais de retour à la ligne qui chevaucherait).
  const ecrire = (txt, x, y, size, f = font, maxW = W - x - 4 * MM, rotate = 0) => {
    const v = sur(txt); if (!v) return;
    const l = f.widthOfTextAtSize(v, size), t = l > maxW ? Math.max(4, (size * maxW) / l) : size;
    page.drawText(v, { x, y, size: t, font: f, color: noir, ...(rotate ? { rotate: PL.degrees(rotate) } : {}) });
  };
  // ② La règle.
  const { regleMm: regle, sens } = disposition(pg);
  const R = regle * MM;
  let x0, y0;
  if (sens === 'h') {
    x0 = (W - R) / 2; y0 = Math.min(H / 2 + 6 * MM, H - (HAUT_TEXTE_MM + 4) * MM);
    ligne(x0, y0, x0 + R, y0, 0.8);
    for (let i = 0; i <= regle; i++) { const x = x0 + i * MM, k = i % 10 === 0 ? 6 : i % 5 === 0 ? 4 : 2.2; ligne(x, y0, x, y0 - k * MM, i % 10 === 0 ? 0.8 : 0.45); if (i % 10 === 0) page.drawText(String(i / 10), { x: x - 1.6, y: y0 - 9.5 * MM, size: 7, font }); }
    ecrire(textes.regle || `${regle / 10} cm`, x0, y0 + 2.5 * MM, 9, gras, R);
  } else {
    // Debout, à droite (la place des chiffres gardée jusqu'au bord), sous le bloc de texte ; son nom écrit le long d'elle.
    x0 = Math.min(W * 0.6, W - 16 * MM); y0 = BAS_MM * MM;
    ligne(x0, y0, x0, y0 + R, 0.8);
    for (let i = 0; i <= regle; i++) { const y = y0 + i * MM, k = i % 10 === 0 ? 6 : i % 5 === 0 ? 4 : 2.2; ligne(x0, y, x0 + k * MM, y, i % 10 === 0 ? 0.8 : 0.45); if (i % 10 === 0) page.drawText(String(i / 10), { x: x0 + 7 * MM, y: y - 2.2, size: 7, font }); }
    ecrire(textes.regle || `${regle / 10} cm`, x0 - 2 * MM, y0, 9, gras, R, 90);
  }
  // ③ Les barres de 2 points de la tête (la plus fine barre que VRM laisse passer à ce dpi).
  const pt = (2 * 72) / dpi;
  const zx = sens === 'h' ? x0 : 6 * MM, zy = sens === 'h' ? y0 - 22 * MM : BAS_MM * MM;
  const zl = sens === 'h' ? Math.min(30 * MM, R) : Math.max(8 * MM, Math.min(30 * MM, x0 - 6 * MM - 7 * MM));
  for (let x = 0; x + pt <= zl; x += 2 * pt) page.drawRectangle({ x: zx + x, y: zy, width: pt, height: 8 * MM, color: noir });
  ecrire(textes.barres || '', zx, zy + 10 * MM, 7, font, sens === 'h' ? W - zx - 4 * MM : zl);
  // ④ Les mots du haut (traduits par l'appelant) : le titre, le papier, ce qu'il faut regarder.
  const xt = 6 * MM;
  ecrire(textes.titre || 'VRM · page test', xt, H - 12 * MM, 11, gras);
  ecrire(`${pg.nom} · ${fmtMm(pg.w)} × ${fmtMm(pg.h)} mm · ${dpi} dpi`, xt, H - 17 * MM, 7.5);
  ecrire(textes.bords || '', xt, H - 22 * MM, 7.5);
  const octets = await doc.save();
  return { octets, page: { w: pg.w, h: pg.h }, regleMm: regle, sens, dpi };
}
