// ════════════════════════════════════════════════════════════════════════════
//  GLISSER LE N° SUR L'ÉTIQUETTE (9 déc., lot v4-bordereaux — maquette validée par Julien :
//  scratchpad animations/02-numero-propose). PUR : aucun DOM, aucun PDF. `SceneTampons` l'appelle à
//  chaque image (requestAnimationFrame) ; `audit-glisser-numero.cjs` le juge.
//   · le N° suit le doigt 1:1 : la boîte brute = boîte de départ + déplacement du pointeur (points) ;
//   · aimant DOUX : à moins de `rayon` d'une cible (place d'origine, centre, bords, axe du QR, dessus du
//     QR) la boîte glisse vers elle par une courbe (smoothstep), jamais un saut ; `guides` dit le repère
//     à dessiner (trait fin, cadre pointillé) et sa force 0..1 ;
//   · jamais hors de l'étiquette : au-delà, un élastique (Apple) pendant le geste, et au lâcher la boîte
//     est bornée DEDANS (`borner`) ;
//   · jamais sous 12 mm de chiffre : `largeurMini` (le corps du N° est porté par la boîte : `tn`, points).
// ════════════════════════════════════════════════════════════════════════════

export const MM_PT = 72 / 25.4;
// Helvetica gras : un chiffre fait 0,70 em ⇒ 12 mm de chiffre = 34,02 pt / 0,70 ≈ 48,6 pt de corps (`TAMPON_LISIBLE`).
export const TN_12MM = (12 * MM_PT) / 0.7;
export const sm = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
export const elastique = (depasse, dim, c = 0.55) => (depasse * dim * c) / (dim + c * Math.abs(depasse));

// Le cadre où le N° peut aller : l'ÉTIQUETTE (la partie utile lue dans le PDF) — « le N° ne sort JAMAIS de
// l'étiquette » (9 déc., choix de l'orchestrateur pour Julien). Seule exception : la place AUTOMATIQUE `b0` posée à
// côté d'elle (étiquette sans place de 12 mm, règle du 2 déc.) reste permise — le cadre va de l'étiquette à cette
// place, jamais plus loin (sinon le moindre réglage la jetterait sur le code-barres). Sans étiquette connue : la page.
export function cadrePermis(pose, b0) {
  if (!pose) return null;
  const page = { x: 0, y: 0, w: pose.W, h: pose.H };
  const e = pose.etiquette;
  if (!e || !(e.w > 40 && e.h > 40)) return page;
  let x = Math.max(0, e.x), y = Math.max(0, e.y), X = Math.min(pose.W, e.x + e.w), Y = Math.min(pose.H, e.y + e.h);
  if (b0 && b0.w > 0 && b0.h > 0) { x = Math.max(0, Math.min(x, b0.x)); y = Math.max(0, Math.min(y, b0.y)); X = Math.min(pose.W, Math.max(X, b0.x + b0.w)); Y = Math.min(pose.H, Math.max(Y, b0.y + b0.h)); }
  return { x, y, w: X - x, h: Y - y };
}

// La largeur la plus petite permise pour la boîte `b` (points) : le corps du N° (`b.tn`) ne descend jamais sous
// 12 mm de chiffre. En thermique, un N° posé plus petit par la règle automatique reste son propre plancher.
export function largeurMini(b, thermique = false) {
  if (!b || !(b.w > 0)) return 0;
  if (!(b.tn > 0)) return b.w * 0.4;
  const cible = thermique ? Math.min(TN_12MM, b.tn) : TN_12MM;
  return (b.w * cible) / b.tn;
}

// Redimensionner `b0` d'un facteur `f` autour de (ax, ay) (fractions de la boîte : 0,0 = coin haut-gauche fixe),
// jamais sous `wMin`, jamais plus large que le cadre. Rend aussi `auMini` (le plancher a retenu le geste).
export function redimensionner(b0, f, wMin, cadre, ax = 0.5, ay = 0.5) {
  const wMax = cadre ? Math.min(cadre.w, (cadre.h * b0.w) / b0.h) : Infinity;
  const w = Math.max(wMin, Math.min(wMax, b0.w * f)), k = w / b0.w, h = b0.h * k;
  const x = b0.x + (b0.w - w) * ax, y = b0.y + (b0.h - h) * ay;
  return { ...b0, x, y, w, h, tn: b0.tn ? b0.tn * k : b0.tn, auMini: b0.w * f < wMin - 0.01 };
}

// Les cibles de l'aimant, en points de la page : axes (cx centre, x bord gauche, X bord droit, y haut, Y bas) et places
// (coin haut-gauche d'une boîte de la même taille : la place d'origine, un blanc utile).
export function ciblesAimant(pose, cadre, origine) {
  if (!pose) return { axes: [], places: [] };
  const B = 3 * MM_PT, c = cadre || { x: 0, y: 0, w: pose.W, h: pose.H };
  const axes = [
    { cx: c.x + c.w / 2, nom: 'centre' },
    { x: c.x + B, nom: 'bord' }, { X: c.x + c.w - B, nom: 'bord' },
    { y: c.y + B, nom: 'bord' }, { Y: c.y + c.h - B, nom: 'bord' },
  ];
  const qr = (pose.codes || []).filter((q) => q.qr).sort((a, b) => b.w * b.h - a.w * a.h)[0];
  if (qr) {
    axes.push({ cx: qr.x + qr.w / 2, nom: 'axe-qr' });
    const z = (pose.interdits || []).find((q) => q.quoi === 'qr' && q.x <= qr.x + 0.5 && q.y <= qr.y + 0.5 && q.x + q.w >= qr.x + qr.w - 0.5);
    if (z) axes.push({ Y: z.y, nom: 'dessus-qr' });
  }
  const places = origine ? [{ x: origine.x, y: origine.y, nom: 'origine' }] : [];
  return { axes, places };
}

// L'AIMANT DOUX. `rayon` (points) : la portée d'un axe ; `rayonPlace` : celle d'une place. La plus proche gagne par
// famille (horizontal, vertical) ; la boîte glisse de k = smoothstep(1 − d / rayon) vers la cible.
export function aimanterDoux(b, cibles, rayon, rayonPlace = rayon * 1.6) {
  let { x, y } = b; const w = b.w, h = b.h;
  const guides = { v: null, h: null, place: null };
  for (const p of (cibles && cibles.places) || []) {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < rayonPlace) { const k = sm(1 - d / rayonPlace); x += (p.x - x) * k; y += (p.y - y) * k; if (!guides.place || k > guides.place.k) guides.place = { x: p.x, y: p.y, w, h, k, nom: p.nom }; }
  }
  let bx = null, by = null;
  for (const a of (cibles && cibles.axes) || []) {
    const cands = [];
    if (a.cx != null) cands.push({ axe: 'x', d: Math.abs(x + w / 2 - a.cx), vise: a.cx - w / 2, trait: a.cx });
    if (a.x != null) cands.push({ axe: 'x', d: Math.abs(x - a.x), vise: a.x, trait: a.x });
    if (a.X != null) cands.push({ axe: 'x', d: Math.abs(x + w - a.X), vise: a.X - w, trait: a.X });
    if (a.y != null) cands.push({ axe: 'y', d: Math.abs(y - a.y), vise: a.y, trait: a.y });
    if (a.Y != null) cands.push({ axe: 'y', d: Math.abs(y + h - a.Y), vise: a.Y - h, trait: a.Y });
    for (const c of cands) {
      if (c.d >= rayon) continue;
      if (c.axe === 'x' && (!bx || c.d < bx.d)) bx = { ...c, nom: a.nom };
      if (c.axe === 'y' && (!by || c.d < by.d)) by = { ...c, nom: a.nom };
    }
  }
  if (bx) { const k = sm(1 - bx.d / rayon); x += (bx.vise - x) * k; guides.v = { x: bx.trait, k, nom: bx.nom }; }
  if (by) { const k = sm(1 - by.d / rayon); y += (by.vise - y) * k; guides.h = { y: by.trait, k, nom: by.nom }; }
  return { ...b, x, y, guides };
}

// PENDANT le geste : hors du cadre, la boîte résiste (élastique) ; `dim` (points) règle la résistance.
export function borneElastique(b, cadre, dim = 15 * MM_PT) {
  if (!cadre) return b;
  const x0 = cadre.x, x1 = cadre.x + cadre.w - b.w, y0 = cadre.y, y1 = cadre.y + cadre.h - b.h;
  let { x, y } = b;
  if (x < x0) x = x0 - elastique(x0 - x, dim, 0.25); else if (x > x1) x = x1 + elastique(x - x1, dim, 0.25);
  if (y < y0) y = y0 - elastique(y0 - y, dim, 0.25); else if (y > y1) y = y1 + elastique(y - y1, dim, 0.25);
  return { ...b, x, y };
}

// AU LÂCHER (et au clavier) : la boîte DANS le cadre, toujours.
export function borner(b, cadre) {
  if (!cadre) return b;
  const w = Math.min(b.w, cadre.w), h = Math.min(b.h, cadre.h);
  return { ...b, x: Math.max(cadre.x, Math.min(cadre.x + cadre.w - w, b.x)), y: Math.max(cadre.y, Math.min(cadre.y + cadre.h - h, b.y)) };
}

// (9 déc.) Ramené DANS le cadre par le bord, le N° tomberait sur un code ou un QR : la place libre du cadre la plus
// proche (pas de 2 pt, aucune zone touchée). Aucune ⇒ null (le geste est refusé, le N° revient d'où il venait).
export function placeLibre(b, cadre, zones, touche) {
  if (!cadre || !b) return null;
  const w = Math.min(b.w, cadre.w), h = Math.min(b.h, cadre.h);
  let mieux = null, dMin = Infinity;
  for (let y = cadre.y; y <= cadre.y + cadre.h - h + 0.01; y += 2) {
    for (let x = cadre.x; x <= cadre.x + cadre.w - w + 0.01; x += 2) {
      const d = (x - b.x) ** 2 + (y - b.y) ** 2;
      if (d >= dMin) continue;
      const c = { ...b, x, y, w, h };
      if ((zones || []).some((z) => touche(c, z))) continue;
      mieux = c; dMin = d;
    }
  }
  return mieux;
}

// Le ressort (réponse en s, rebond 0..1) : position normalisée 0 → 1 au temps dt (ms). Les valeurs de la maquette :
// soulevé 0,22 s ; posé 0,32 s rebond 0,15 ; refusé (retour) 0,38 s.
export function ressort(dt, reponse = 0.3, rebond = 0) {
  if (dt <= 0) return 0;
  const s = dt / 1000, w = (2 * Math.PI) / reponse, z = 1 - rebond;
  if (z >= 1) return 1 - (1 + w * s) * Math.exp(-w * s);
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * s) * (Math.cos(wd * s) + ((z * w) / wd) * Math.sin(wd * s));
}
