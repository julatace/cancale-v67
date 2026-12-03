// LES BORDEREAUX INVENTÉS des bancs de l'aperçu (1er déc., lot apercu-bordereaux) : la FORME de vrais bordereaux
// (consignes du transporteur en gris clair et jaune pâle, pointillés, étiquette avec code-barres, QR, adresse INVENTÉE),
// fabriquée par pdf-lib. Aucun vrai bordereau dans le dépôt (PUBLIC).
const path = require('path');
const NM = path.join(__dirname, '..', '..', 'node_modules');
const RACINE = path.join(__dirname, '..', '..');
const PL = require(path.join(NM, 'pdf-lib'));
// ── Les bordereaux fabriqués (formes réalistes, contenu inventé) ─────────────
const NOIR = PL.rgb(0, 0, 0), GRIS = PL.rgb(0.82, 0.82, 0.82), JAUNE = PL.rgb(1, 0.953, 0.627);   // luminances 209 et ≈ 237
const NUMERO = '260', TITRE = 'Nike Air Max 90 Infrared taille 43';
const CONSIGNES = ['1. On imprime l’étiquette sur une feuille A4, sans la réduire ni l’agrandir.', '2. On découpe l’étiquette en suivant les pointillés, sans couper le code-barres.',
  '3. On colle l’étiquette bien à plat sur le plus grand côté du colis.', '4. On emballe l’article dans un carton solide et on ferme avec du ruban adhésif.',
  '5. On dépose le colis dans le point relais choisi par l’acheteur avant la date limite.'];
const ASTUCE = 'Astuce : gardez la preuve de dépôt jusqu’à la confirmation de la livraison.';
async function fabriquer() {
  const qr = require(path.join(NM, 'qrcode-generator'));
  const { pathToFileURL } = require('url');
  const { dessinerEtiquette } = await import(pathToFileURL(path.join(RACINE, 'src', 'impression', 'bordereauExemple.js')).href);
  const nouveau = async (t) => { const d = await PL.PDFDocument.create(); return { d, p: d.addPage(t), f: await d.embedFont(PL.StandardFonts.Helvetica), fb: await d.embedFont(PL.StandardFonts.HelveticaBold) }; };
  const ecrire = (txt, f, s) => txt.replace(/[’]/g, "'");
  const consignes = (p, f, fb, x, yHaut, w, titre, couleur = GRIS) => {
    p.drawText(titre, { x, y: yHaut, size: 15, font: fb, color: NOIR });
    let y = yHaut - 26;
    for (const l of CONSIGNES) { let t = ecrire(l); while (t.length > 3 && f.widthOfTextAtSize(t, 10) > w) t = t.slice(0, -1); p.drawText(t, { x, y, size: 10, font: f, color: couleur }); y -= 17; }
    let a = ecrire(ASTUCE); while (a.length > 3 && f.widthOfTextAtSize(a, 10) > w) a = a.slice(0, -1);
    p.drawText(a, { x, y: y - 6, size: 10, font: f, color: JAUNE });
    // pictogrammes des quatre gestes : des cadres gris clair
    for (let i = 0; i < 4; i++) p.drawRectangle({ x: x + i * (w / 4), y: y - 80, width: 46, height: 46, borderColor: GRIS, borderWidth: 1.2 });
    return y - 80;
  };
  const pointilles = (p, x1, y1, x2, y2) => { const n = Math.hypot(x2 - x1, y2 - y1); for (let t = 0; t < n; t += 8) { const a = t / n, b = Math.min(1, (t + 4) / n); p.drawLine({ start: { x: x1 + (x2 - x1) * a, y: y1 + (y2 - y1) * a }, end: { x: x1 + (x2 - x1) * b, y: y1 + (y2 - y1) * b }, thickness: 0.6, color: NOIR }); } };
  const et = (p, f, fb, x, y, w, h, transporteur, suivi) => dessinerEtiquette(p, PL, qr, f, fb, x, y, w, h, { transporteur, suivi, service: 'Point Relais · 24R' });
  const out = {};
  { const { d, p, f, fb } = await nouveau([595.28, 841.89]); consignes(p, f, fb, 36, 800, 520, 'Vinted Go : comment envoyer ton colis'); pointilles(p, 10, 450, 585, 450); et(p, f, fb, 155, 20, 283.46, 425.2, 'Vinted Go', '30123456789012'); out['vinted-go'] = await d.save(); }
  { const { d, p, f, fb } = await nouveau([595.28, 841.89]); consignes(p, f, fb, 36, 800, 520, 'Mondial Relay : votre étiquette', GRIS); pointilles(p, 10, 450, 585, 450); et(p, f, fb, 155, 20, 283.46, 425.2, 'Mondial Relay', '40123456789012'); out['mondial-relay'] = await d.save(); }
  { const { d, p, f, fb } = await nouveau([595.28, 841.89]); et(p, f, fb, 85, 520, 425.2, 283.46, 'Relais Colis', '50123456789012'); pointilles(p, 10, 500, 585, 500); consignes(p, f, fb, 36, 460, 520, 'Relais Colis : à conserver'); out['relais-colis'] = await d.save(); }
  { const { d, p, f, fb } = await nouveau([841.89, 595.28]); consignes(p, f, fb, 24, 550, 360, 'Chronopost Shop2Shop : fiche destinataire'); pointilles(p, 405, 10, 405, 585); et(p, f, fb, 425, 20, 400, 555, 'Chronopost', '60123456789012'); out.chronopost = await d.save(); }
  { const { d, p, f, fb } = await nouveau([283.46, 425.2]); et(p, f, fb, 0, 0, 283.46, 425.2, 'Colissimo', '70123456789012'); p.drawText('Preuve de depot a conserver', { x: 20, y: 150, size: 9, font: f, color: GRIS }); p.drawText('Conservez ce recu jusqu a la livraison', { x: 20, y: 190, size: 9, font: f, color: JAUNE }); out.colissimo = await d.save(); }
  return out;
}
// (2 déc., lot bordereau-format) Les PDF que le transporteur livre DÉJÀ au format étiquette (une page 10×15, ou
// 103×153 mm chez Mondial Relay) — ce que l'imprimante classique doit poser sur une feuille A4 —, plus une A4 avec
// consignes (déjà au bon format). Formes réalistes, contenu inventé.
async function fabriquerFormats() {
  const qr = require(path.join(NM, 'qrcode-generator'));
  const { pathToFileURL } = require('url');
  const { dessinerEtiquette, dessinerNotice } = await import(pathToFileURL(path.join(RACINE, 'src', 'impression', 'bordereauExemple.js')).href);
  const MM = 72 / 25.4, out = {};
  const etiquette = async (taille, transporteur, suivi, pages = 1) => {
    const d = await PL.PDFDocument.create(), f = await d.embedFont(PL.StandardFonts.Helvetica), fb = await d.embedFont(PL.StandardFonts.HelveticaBold);
    const p = d.addPage(taille);
    dessinerEtiquette(p, PL, qr, f, fb, 0, 0, taille[0], taille[1], { transporteur, suivi, service: 'Point Relais · 24R' });
    if (pages > 1) { const p2 = d.addPage(taille); dessinerNotice(p2, PL, f, fb, 0, 0, taille[0], taille[1], 'Comment utiliser votre etiquette'); }
    return d.save();
  };
  out['colissimo-10x15'] = await etiquette([100 * MM, 150 * MM], 'Colissimo', '70123456789012');
  out['chronopost-10x15'] = await etiquette([100 * MM, 150 * MM], 'Chronopost', '60123456789012');
  out['mondial-relay-103x153'] = await etiquette([103 * MM, 153 * MM], 'Mondial Relay', '40123456789012');
  out['relais-colis-150x100'] = await etiquette([150 * MM, 100 * MM], 'Relais Colis', '50123456789012');
  out['colissimo-2-pages'] = await etiquette([100 * MM, 150 * MM], 'Colissimo', '70123456789014', 2);
  out['mondial-relay-a4'] = (await fabriquer())['mondial-relay'];
  return out;
}
module.exports = { fabriquer, fabriquerFormats, NUMERO, TITRE, CONSIGNES };
