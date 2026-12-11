// ══════════════════════════════════════════════════════════════════════════════
//  L'ATELIER DE MISE EN VENTE — LES PHOTOS EN VRAC RANGÉES EN PAQUETS (9 déc., lot atelier-vente)
//  Julien : « 100 photos, 10 articles : que VRM fasse les paquets tout seul, et moi je corrige ».
//
//  Module PUR (aucun DOM) : l'écran (src/atelier/Atelier.jsx) lui donne, pour chaque photo, son HEURE de prise (EXIF, sinon
//  `lastModified`) et sa SIGNATURE de couleurs calculée sur l'appareil (`signatureCouleurs`, sans IA ni service, §2.9) ;
//  `scripts/audit-atelier-paquets.cjs` l'EXÉCUTE sur des images synthétiques (jamais une vraie photo dans le dépôt).
//
//  ⚠️ §5 : un paquet est une PROPOSITION, jamais une identité. RIEN n'est créé avant SON « Valider » : ce module ne fait que
//  ranger des clés de photos dans des listes ; il n'écrit rien, ne réserve aucun N°.
//
//  La règle :
//   1. l'HEURE coupe : photos triées par heure ; un écart plus grand que `ecartCoupe` (le plus grand de ECART_MIN_MS et de
//      FACTEUR_ECART × l'écart médian) ouvre un nouveau paquet. Sans heure, la RESSEMBLANCE coupe (photos dans l'ordre reçu).
//   2. la RESSEMBLANCE vérifie : dans un paquet, une photo loin de la photo centrale (> SEUIL_INTRUS) est un INTRUS : l'heure
//      dit « même article », les photos disent « non » ⇒ le paquet est « à vérifier » (raison 'desaccord'), l'intrus est montré.
//      Rien n'est déplacé d'office : c'est SON toucher qui tranche.
//   3. deux paquets dont les photos centrales se ressemblent (< SEUIL_SEMBLABLE) sont « semblables » (raison 'semblable',
//      `semblableA`) : peut-être la même paire photographiée deux fois ⇒ « Fusionner » est proposé, jamais fait seul.
//   4. les paquets à revoir viennent EN TÊTE, puis les prêts, chacun dans l'ordre de l'heure.
// ══════════════════════════════════════════════════════════════════════════════

// La signature : un histogramme teinte × saturation (12 × 3) + 4 cases de gris, sur l'image réduite, normalisé (somme 1).
export const CASES_TEINTE = 12;
export const CASES_SAT = 3;
export const CASES_GRIS = 4;
export const TAILLE_SIGNATURE = CASES_TEINTE * CASES_SAT + CASES_GRIS;
// MESURÉ (scripts/audit-atelier-paquets.cjs, 10 articles synthétiques × 6–14 photos, angle / échelle / lumière / bruit) :
// deux photos du même article ≤ 0,30 ; deux articles différents ≥ 0,55 (fond et paire changent). Seuils entre les deux.
export const SEUIL_INTRUS = 0.42;
export const SEUIL_COUPE = 0.42;
export const SEUIL_SEMBLABLE = 0.2;
export const ECART_MIN_MS = 45e3;
export const FACTEUR_ECART = 4;

// La case de couleur d'un pixel (r, g, b dans 0..255).
function caseDe(R, G, B) {
  const r = R / 255, g = G / 255, b = B / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  const sat = mx > 0 ? d / mx : 0;
  if (sat < 0.12 || mx < 0.08) return CASES_TEINTE * CASES_SAT + Math.min(CASES_GRIS - 1, Math.floor(mx * CASES_GRIS));
  let t = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  t = ((t * 60) + 360) % 360;
  return Math.min(CASES_TEINTE - 1, Math.floor(t / (360 / CASES_TEINTE))) * CASES_SAT + Math.min(CASES_SAT - 1, Math.floor(((sat - 0.12) / 0.88) * CASES_SAT));
}
// La part du BORD (10 % tout autour) au-delà de laquelle une couleur est le fond : retirée de la signature. Le même fond
// (la même table pour toutes ses paires) ne fait donc pas ressembler deux articles ; c'est la PAIRE qui compte.
export const PART_FOND = 0.06;
// RGBA (Uint8ClampedArray, w × h) ⇒ signature (tableau de TAILLE_SIGNATURE nombres, somme 1) ; null si illisible.
export function signatureCouleurs(rgba, w, h) {
  if (!rgba || !w || !h || rgba.length < w * h * 4) return null;
  const pas = Math.max(1, Math.floor(Math.sqrt((w * h) / 4096)));
  const bx = Math.max(1, Math.round(w * 0.1)), by = Math.max(1, Math.round(h * 0.1));
  const bord = new Float64Array(TAILLE_SIGNATURE), dedans = new Float64Array(TAILLE_SIGNATURE);
  let nb = 0, nd = 0;
  for (let y = 0; y < h; y += pas) {
    for (let x = 0; x < w; x += pas) {
      const i = (y * w + x) * 4; const c = caseDe(rgba[i], rgba[i + 1], rgba[i + 2]);
      if (x < bx || x >= w - bx || y < by || y >= h - by) { bord[c]++; nb++; } else { dedans[c]++; nd++; }
    }
  }
  if (!nd) return null;
  const s = new Float64Array(TAILLE_SIGNATURE); let n = 0;
  for (let c = 0; c < TAILLE_SIGNATURE; c++) if (!nb || bord[c] / nb <= PART_FOND) { s[c] = dedans[c]; n += dedans[c]; }
  // Presque tout est « fond » (photo très serrée) : la photo entière.
  if (n < nd * 0.03) { for (let c = 0; c < TAILLE_SIGNATURE; c++) s[c] = dedans[c]; n = nd; }
  return Array.from(s, (v) => Math.round((v / n) * 1e5) / 1e5);
}

export const signatureValide = (s) => Array.isArray(s) && s.length === TAILLE_SIGNATURE && s.every((v) => Number.isFinite(v) && v >= 0);

// Distance de deux signatures : 1 − intersection des histogrammes (0 = mêmes couleurs, 1 = rien en commun). null si une manque.
export function distanceSignatures(a, b) {
  if (!signatureValide(a) || !signatureValide(b)) return null;
  let inter = 0;
  for (let i = 0; i < TAILLE_SIGNATURE; i++) inter += Math.min(a[i], b[i]);
  return Math.round((1 - inter) * 1e4) / 1e4;
}

// La photo CENTRALE d'une liste (celle dont la somme des distances aux autres est la plus petite) : sa clé ou null.
function centrale(cles, sig) {
  const l = cles.filter((c) => signatureValide(sig[c]));
  if (!l.length) return null;
  let best = l[0], bestS = Infinity;
  for (const a of l) { let t = 0; for (const b of l) if (a !== b) t += distanceSignatures(sig[a], sig[b]); if (t < bestS) { bestS = t; best = a; } }
  return best;
}

// L'écart de temps qui coupe : max(ECART_MIN_MS, FACTEUR_ECART × écart médian).
export function ecartCoupe(heures) {
  const t = heures.filter(Number.isFinite).slice().sort((a, b) => a - b);
  const ecarts = []; for (let i = 1; i < t.length; i++) ecarts.push(t[i] - t[i - 1]);
  if (!ecarts.length) return ECART_MIN_MS;
  const e = ecarts.slice().sort((a, b) => a - b); const med = e[Math.floor((e.length - 1) / 2)];
  return Math.max(ECART_MIN_MS, FACTEUR_ECART * med);
}

const ident = (() => { let k = 0; return () => 'pq' + (++k).toString(36) + Math.random().toString(36).slice(2, 6); })();

// photos : [{ cle, heure (ms | null), signature }] ⇒ paquets : [{ id, photos: [cle], intrus: [cle], raison: ''|'desaccord'|'semblable'|'heure', semblableA }]
export function regrouper(photos, { idDe = ident } = {}) {
  const liste = (Array.isArray(photos) ? photos : []).filter((p) => p && p.cle != null);
  const sig = {}; for (const p of liste) sig[p.cle] = p.signature;
  const avecHeure = liste.filter((p) => Number.isFinite(p.heure)).slice().sort((a, b) => a.heure - b.heure || 0);
  const sansHeure = liste.filter((p) => !Number.isFinite(p.heure));
  const segments = [];
  // 1. l'heure coupe
  if (avecHeure.length) {
    const coupe = ecartCoupe(avecHeure.map((p) => p.heure));
    let cur = [avecHeure[0].cle];
    for (let i = 1; i < avecHeure.length; i++) {
      if (avecHeure[i].heure - avecHeure[i - 1].heure > coupe) { segments.push({ cles: cur, parHeure: true }); cur = []; }
      cur.push(avecHeure[i].cle);
    }
    segments.push({ cles: cur, parHeure: true });
  }
  // Sans heure : la ressemblance coupe, dans l'ordre reçu ; ces paquets sont « à vérifier » si des paquets à l'heure existent.
  if (sansHeure.length) {
    let cur = [];
    for (const p of sansHeure) {
      const c = centrale(cur, sig);
      const d = c ? distanceSignatures(sig[c], p.signature) : 0;
      if (cur.length && (d == null || d > SEUIL_COUPE)) { segments.push({ cles: cur, parHeure: false }); cur = []; }
      cur.push(p.cle);
    }
    if (cur.length) segments.push({ cles: cur, parHeure: false });
    // Sans heure, l'ordre reçu est celui de la pellicule : une photo SEULE qui ne ressemble à aucune autre séance (l'étiquette,
    // un détail) reste avec la séance d'avant — jamais une fiche à elle seule.
    for (let i = segments.length - 1; i > 0; i--) {
      const s = segments[i]; if (s.parHeure || s.cles.length !== 1 || segments[i - 1].parHeure) continue;
      const k = s.cles[0];
      const proche = segments.some((o, j) => j !== i && o.cles.length > 1 && (() => { const c = centrale(o.cles, sig); const d = c ? distanceSignatures(sig[c], sig[k]) : null; return d != null && d <= SEUIL_COUPE; })());
      if (!proche) { segments[i - 1].cles.push(k); segments.splice(i, 1); }
    }
  }
  // 2. la ressemblance vérifie
  const segments0 = segments.map((s) => {
    const c = centrale(s.cles, sig);
    return { s, c };
  });
  // Une photo est un INTRUS quand elle est loin de SA photo centrale ET ressemble davantage à la photo centrale d'un AUTRE
  // paquet (l'heure dit A, les photos disent B). Une photo seulement « différente » (l'étiquette, un détail) ne l'est pas.
  const centrales = segments0.map((x) => x.c).filter((c) => c != null);
  const paquets = segments0.map(({ s, c }) => {
    const intrus = c ? s.cles.filter((k) => {
      if (k === c || !signatureValide(sig[k])) return false;
      const dSien = distanceSignatures(sig[c], sig[k]);
      if (dSien <= SEUIL_INTRUS) return false;
      return centrales.some((o) => o !== c && distanceSignatures(sig[o], sig[k]) < Math.min(dSien, SEUIL_INTRUS));
    }) : [];
    const raison = intrus.length ? 'desaccord' : (!s.parHeure && avecHeure.length ? 'heure' : '');
    return { id: idDe(), photos: s.cles.slice(), intrus, raison, semblableA: '', centrale: c };
  });
  // 3. semblables (paquets sans raison d'abord) : la paire la plus proche, une fois chacun
  for (let i = 0; i < paquets.length; i++) {
    const a = paquets[i]; if (a.raison || !a.centrale) continue;
    let best = null, bestD = Infinity;
    for (let j = 0; j < paquets.length; j++) {
      const b = paquets[j]; if (i === j || b.raison === 'desaccord' || !b.centrale) continue;
      const d = distanceSignatures(sig[a.centrale], sig[b.centrale]);
      if (d != null && d < SEUIL_SEMBLABLE && d < bestD) { bestD = d; best = b; }
    }
    if (best && (!best.raison || best.semblableA === a.id)) { a.raison = 'semblable'; a.semblableA = best.id; if (!best.raison) { best.raison = 'semblable'; best.semblableA = a.id; } }
  }
  return ordonner(paquets.map(({ centrale: _c, ...p }) => p));
}

// Les paquets à revoir en tête (dans leur ordre), puis les prêts.
export const aRevoir = (p) => !!(p && p.raison);
export function ordonner(paquets) {
  const l = (paquets || []).filter((p) => p && p.photos && p.photos.length);
  return [...l.filter(aRevoir), ...l.filter((p) => !aRevoir(p))];
}

// ── SES CORRECTIONS (chacune rend une NOUVELLE liste ; rien n'est créé) ─────────────────────────────────────────────
const sansPhoto = (p, cle) => {
  const photos = p.photos.filter((k) => k !== cle);
  const intrus = (p.intrus || []).filter((k) => k !== cle);
  // L'intrus sorti : le désaccord est tranché.
  const raison = p.raison === 'desaccord' && !intrus.length ? '' : p.raison;
  return { ...p, photos, intrus, raison };
};
const nettoyerSemblables = (l) => { const ids = new Set(l.map((p) => p.id)); return l.map((p) => (p.raison === 'semblable' && !ids.has(p.semblableA) ? { ...p, raison: '', semblableA: '' } : p)); };

// Déplacer UNE photo dans un autre paquet (à la fin). Un paquet vidé disparaît.
export function deplacerPhoto(paquets, cle, versId) {
  const vers = paquets.find((p) => p.id === versId);
  if (!vers || vers.photos.includes(cle)) return paquets;
  const l = paquets.map((p) => (p.id === versId ? { ...p, photos: [...p.photos, cle] } : p.photos.includes(cle) ? sansPhoto(p, cle) : p)).filter((p) => p.photos.length);
  return nettoyerSemblables(l);
}
// « Nouvel article avec elle » : la photo seule dans un nouveau paquet (placé juste après le sien).
export function separerPhoto(paquets, cle, { idDe = ident } = {}) {
  const i = paquets.findIndex((p) => p.photos.includes(cle));
  if (i < 0 || paquets[i].photos.length < 2) return paquets;
  const l = paquets.slice(); l[i] = sansPhoto(l[i], cle);
  l.splice(i + 1, 0, { id: idDe(), photos: [cle], intrus: [], raison: '', semblableA: '' });
  return nettoyerSemblables(l);
}
// « Retirer la photo » : elle sort de l'import (aucune fiche ne la reçoit).
export function retirerPhoto(paquets, cle) { return nettoyerSemblables(paquets.map((p) => (p.photos.includes(cle) ? sansPhoto(p, cle) : p)).filter((p) => p.photos.length)); }
// « Fusionner » : les photos de B rejoignent A ; la raison « semblable » tombe pour les deux.
export function fusionner(paquets, idA, idB) {
  const a = paquets.find((p) => p.id === idA), b = paquets.find((p) => p.id === idB);
  if (!a || !b || a === b) return paquets;
  const intrus = [...(a.intrus || []), ...(b.intrus || [])];
  const m = { ...a, photos: [...a.photos, ...b.photos.filter((k) => !a.photos.includes(k))], intrus, raison: intrus.length ? 'desaccord' : '', semblableA: '' };
  return nettoyerSemblables(paquets.filter((p) => p.id !== idB).map((p) => (p.id === idA ? m : p)));
}
// « C'est bon » sur un paquet à revoir : il rejoint les prêts tel quel (son jugement).
export function accepter(paquets, id) { return nettoyerSemblables(paquets.map((p) => (p.id === id ? { ...p, raison: '', intrus: [], semblableA: '' } : p))); }

// ── L'HEURE DE PRISE ─────────────────────────────────────────────────────────────────────────────────────────────
// Lit DateTimeOriginal (0x9003), sinon DateTime (0x0132), dans l'EXIF d'un JPEG (ArrayBuffer). Rend des ms (heure locale de
// l'appareil, lue comme heure locale) ou null. Ne lit QUE les 128 premiers Ko.
export function heureExif(buffer) {
  try {
    const v = new DataView(buffer, 0, Math.min(buffer.byteLength, 131072));
    if (v.getUint16(0) !== 0xffd8) return null;
    let o = 2;
    while (o + 4 < v.byteLength) {
      const m = v.getUint16(o); const l = v.getUint16(o + 2);
      if (m === 0xffe1 && v.getUint32(o + 4) === 0x45786966) return lireTiff(v, o + 10);
      if ((m & 0xff00) !== 0xff00 || l < 2) return null;
      o += 2 + l;
    }
  } catch (_) {}
  return null;
}
function lireTiff(v, t) {
  const le = v.getUint16(t) === 0x4949;
  const u16 = (p) => v.getUint16(p, le), u32 = (p) => v.getUint32(p, le);
  const texte = (p, n) => { let s = ''; for (let i = 0; i < n - 1 && p + i < v.byteLength; i++) s += String.fromCharCode(v.getUint8(p + i)); return s; };
  const ifd = (p) => {
    const out = {}; const n = u16(p);
    for (let i = 0; i < n; i++) {
      const e = p + 2 + i * 12; const tag = u16(e), type = u16(e + 2), nb = u32(e + 4);
      if (type === 2 && (tag === 0x9003 || tag === 0x0132)) out[tag] = texte(nb > 4 ? t + u32(e + 8) : e + 8, nb);
      if (tag === 0x8769) out.exif = t + u32(e + 8);
    }
    return out;
  };
  const z = ifd(t + u32(t + 4));
  const e = z.exif ? ifd(z.exif) : {};
  return heureTexte(e[0x9003] || z[0x0132]);
}
export function heureTexte(s) {
  const m = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(String(s || ''));
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
  return Number.isFinite(d) && +m[1] > 1990 ? d : null;
}
