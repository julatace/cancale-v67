// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LA MEILLEURE PHOTO EN PREMIER (22 déc. 2026, lot ia-trois-idees)
//  Julien (22 déc.) a validé. Vinted ne donne PAS les clics par photo : rien n'est inventé. Des mesures LOCALES, sur
//  l'appareil, sans IA ni serveur (§2.9) :
//    · netteté   la variance du laplacien de src/qualitePhoto.js (la même règle que « floue ? ») ;
//    · exposition ni sombre, ni brûlée (moyenne et part de pixels écrêtés) ;
//    · cadre     l'article ENTIER dans le cadre : ce qui diffère du fond ne touche pas les bords, et occupe une part
//                raisonnable de l'image ;
//    · fond      une bande de bord unie (faible écart de luminance).
//  La vue (face, trois quarts) ne se mesure pas avec des règles : l'IA de Chrome, si elle est prête, DÉPARTAGE deux
//  photos trop proches (./avisChrome.js). Plus tard : apprendre sur SES ventes le type de couverture des articles vendus vite.
//  Elle PROPOSE un ordre (« Mettre celle-ci en premier ? ») ; c'est SON toucher qui valide — ou, en mode autonome, c'est
//  posé seul quand l'écart est NET. L'original et l'ordre d'origine restent gardés (src/republier/photosRepub.js
//  « Tout remettre ») ; aucune photo n'est modifiée.
//  Module PUR : scripts/audit-ia-trois-idees.cjs.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { luminance, mesurerGris } from '../qualitePhoto.js';

export const ECART_PROPOSE = 0.08;   // la meilleure doit dépasser la couverture actuelle d'au moins ça pour être proposée
export const ECART_NET = 0.18;       // au-delà : « net » (posable seul en mode autonome)
export const ECART_DOUTE = 0.04;     // entre les deux premières : trop proche ⇒ l'IA de Chrome départage si elle est prête
const POIDS = Object.freeze({ nettete: 0.35, exposition: 0.2, cadre: 0.25, fond: 0.2 });
const borne = (x) => Math.max(0, Math.min(1, x));

// Les mesures d'UNE photo (RGBA). Rend { nettete, exposition, cadre, fond, score } (0…1) ou null (rien à juger).
export function mesurerCouverture(rgba, w, h) {
  if (!rgba || !(w > 8 && h > 8) || rgba.length < w * h * 4) return null;
  const g = luminance(rgba, w, h);
  const m = mesurerGris(g, w, h);
  if (!m || m.etendue < 6) return null;   // image uniforme : pas su
  const nettete = borne(Math.log10(1 + m.nettete) / Math.log10(1 + 2000));
  let ecrete = 0; for (let i = 0; i < g.length; i++) if (g[i] > 250 || g[i] < 5) ecrete++;
  const partEcrete = ecrete / g.length;
  const exposition = borne(1 - Math.abs(m.lum - 150) / 150 - Math.max(0, partEcrete - 0.35));
  // La bande du bord (6 %) : sa luminance médiane est le « fond », son écart dit s'il est uni.
  const b = Math.max(2, Math.round(Math.min(w, h) * 0.06));
  const bord = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < b || y < b || x >= w - b || y >= h - b) bord.push(g[y * w + x]);
  bord.sort((p, q) => p - q);
  const fondL = bord[bord.length >> 1];
  let s = 0; for (const v of bord) s += (v - fondL) * (v - fondL);
  const ecartBord = Math.sqrt(s / bord.length);
  const fond = borne(1 - ecartBord / 45);
  // L'article : ce qui s'écarte du fond de plus de 28 niveaux. Sa boîte, et combien de côtés elle touche.
  let x0 = w, y0 = h, x1 = -1, y1 = -1, nObj = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (Math.abs(g[y * w + x] - fondL) > 28) { nObj++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  let cadre;
  if (!nObj) cadre = 0;
  else {
    const mx = Math.max(1, Math.round(w * 0.02)), my = Math.max(1, Math.round(h * 0.02));
    const touche = (x0 < mx) + (y0 < my) + (x1 >= w - mx) + (y1 >= h - my);
    const part = nObj / (w * h);
    cadre = borne(1 - touche * 0.3 - (part < 0.06 ? 0.4 : 0) - (part > 0.85 ? 0.3 : 0));
  }
  const score = POIDS.nettete * nettete + POIDS.exposition * exposition + POIDS.cadre * cadre + POIDS.fond * fond;
  const r2 = (x) => Math.round(x * 100) / 100;
  return { nettete: r2(nettete), exposition: r2(exposition), cadre: r2(cadre), fond: r2(fond), score: r2(score) };
}

// LA PROPOSITION. `photos` : [{ k, m }] dans SON ordre actuel (m : `mesurerCouverture`, null = pas su).
// Rend null (rien à proposer : moins de deux photos mesurées, la couverture est déjà la meilleure, ou l'écart est trop
// petit — mieux vaut se taire qu'un conseil au hasard) ou { k, depuis, ecart, net, doute, raisons: [critère] }.
//   doute : les deux meilleures sont trop proches — l'IA de Chrome peut départager (`avecDepartage`).
export function propositionCouverture(photos) {
  const l = (Array.isArray(photos) ? photos : []).filter((p) => p && p.k != null);
  const mes = l.filter((p) => p.m && Number.isFinite(p.m.score));
  if (mes.length < 2 || !l[0] || !l[0].m) return null;
  const tri = mes.slice().sort((a, b) => b.m.score - a.m.score);
  const best = tri[0], actuelle = l[0];
  if (best.k === actuelle.k) return null;
  const ecart = Math.round((best.m.score - actuelle.m.score) * 100) / 100;
  if (ecart < ECART_PROPOSE) return null;
  const raisons = ['nettete', 'cadre', 'fond', 'exposition'].filter((c) => best.m[c] - actuelle.m[c] >= 0.15);
  const doute = tri.length > 1 && tri[0].m.score - tri[1].m.score < ECART_DOUTE;
  return { k: best.k, depuis: actuelle.k, ecart, net: ecart >= ECART_NET, doute, rival: doute ? tri[1].k : null, raisons };
}

// L'IA a départagé (0 : garder la proposée, 1 : sa rivale). La rivale peut être la couverture actuelle ⇒ plus rien à proposer.
export function avecDepartage(p, choix) {
  if (!p || !p.doute || choix !== 1 || !p.rival) return p;
  if (p.rival === p.depuis) return null;
  return { ...p, k: p.rival, net: false, doute: false, ia: true };
}

// Le nouvel ordre : `k` en premier, le reste dans SON ordre. L'ordre d'origine n'est jamais perdu (l'appelant le garde).
export function ordreAvecEnPremier(ordre, k) {
  const o = Array.isArray(ordre) ? ordre.slice() : [];
  const i = o.indexOf(k);
  if (i <= 0) return o;
  o.splice(i, 1);
  return [k, ...o];
}

// Mode autonome : posé seul seulement si l'écart est NET et sans doute.
export const posableSeul = (p, autonome) => !!(autonome && p && p.net && !p.doute);
