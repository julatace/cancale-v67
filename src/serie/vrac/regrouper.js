// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PHOTOS EN VRAC » — LE REGROUPEMENT PROPOSÉ (23 déc. 2026, photos-en-vrac ; docs/passation/2026-12-23-photos-en-vrac.md)
//  Julien (23 déc.) : « mettre plein de photos en vrac… l'IA les divise par article… 100 photos, des annonces de 10 photos, ça
//  divise le lot en 10, ça reconnaît quelle photo va avec quel article, et après ça publie tout ».
//  Module PUR (testable dans node, scripts/mesure-vrac.cjs et scripts/audit-photos-en-vrac.cjs). Les signaux, du plus sûr au
//  moins sûr :
//   (b) un SÉPARATEUR : une photo qui porte une marque VRM lue (le N°, par la règle du scanner) ouvre un article ; une photo
//       « intercalaire » quasi uniforme (feuille blanche, main sur l'objectif) sépare deux articles et n'est jamais publiée ;
//   (a) l'ORDRE et l'HEURE de prise de vue (EXIF, sinon la date du fichier) : une coupure de temps nette entre deux photos ;
//   (c) la RESSEMBLANCE visuelle locale (src/serie/vrac/empreinte.js) ;
//   (d) l'IA (src/serie/vrac/verifierIA.js) ne fait que TRANCHER une frontière douteuse — jamais elle ne regroupe seule.
//  C'est une PROPOSITION (CLAUDE.md §5 : la ressemblance peut proposer, SON toucher valide) : chaque groupe douteux est marqué
//  et ne passe pas sans son toucher (`peutValider`) ; aucun groupe n'est figé avant « Valider les N articles ».
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { distanceVisuelle, distanceCouleurs } from './empreinte.js';

const FENETRE = 3;
const DESACCORD = 0.85;

export const MAX_PHOTOS_VRAC = 200;
export const MAX_PHOTOS_ARTICLE = 20;          // Vinted : 20 photos par annonce au plus
export const SIGNAUX = Object.freeze(['separateur', 'heure', 'visuel']);

const sig = (x) => 1 / (1 + Math.exp(-x));
const med = (l) => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };

// Le seuil qui sépare le mieux deux familles de valeurs (Otsu, sur 64 cases). Rend { seuil, nettete } (nettete ∈ [0,1]).
export function seuilOtsu(vals) {
  const v = vals.filter(Number.isFinite); if (v.length < 2) return { seuil: null, nettete: 0 };
  const mn = Math.min(...v), mx = Math.max(...v); if (!(mx > mn)) return { seuil: null, nettete: 0 };
  const N = 64, H = new Array(N).fill(0); for (const x of v) H[Math.min(N - 1, Math.floor(((x - mn) / (mx - mn)) * N))]++;
  const tot = v.length; let sT = 0; for (let k = 0; k < N; k++) sT += k * H[k];
  let w0 = 0, s0 = 0, best = -1, kb = 0; let varTot = 0; const m = sT / tot; for (let k = 0; k < N; k++) varTot += H[k] * (k - m) * (k - m);
  for (let k = 0; k < N - 1; k++) { w0 += H[k]; s0 += k * H[k]; const w1 = tot - w0; if (!w0 || !w1) continue; const m0 = s0 / w0, m1 = (sT - s0) / w1; const b = w0 * w1 * (m0 - m1) * (m0 - m1); if (b > best) { best = b; kb = k; } }
  return { seuil: mn + ((kb + 1) / N) * (mx - mn), nettete: varTot > 0 ? Math.max(0, Math.min(1, best / tot / varTot)) : 0 };
}

// L'ORDRE : celui de la prise de vue si l'heure est connue de presque toutes les photos, sinon celui de l'import.
// photos : [{ id, t (ms|null), tSource ('exif'|'fichier'|null), emp, sep }] — rend { ordre: [index], heureSure }.
export function ordrePrise(photos) {
  const avecT = photos.filter((p) => Number.isFinite(p.t));
  const ts = avecT.map((p) => p.t);
  const etendue = ts.length ? Math.max(...ts) - Math.min(...ts) : 0;
  // Une date de fichier identique pour toutes (photos copiées d'un coup) ne dit rien : pas d'heure.
  const heureSure = avecT.length >= Math.max(2, Math.ceil(photos.length * 0.8)) && etendue >= 1000 * Math.max(1, photos.length - 1) * 0.5;
  const ordre = photos.map((_, i) => i);
  if (heureSure) ordre.sort((a, b) => { const ta = photos[a].t, tb = photos[b].t; if (Number.isFinite(ta) && Number.isFinite(tb) && ta !== tb) return ta - tb; return a - b; });
  return { ordre, heureSure };
}

// LES FRONTIÈRES : pour chaque couple de photos consécutives (dans l'ordre), la probabilité qu'un nouvel article commence.
// `signaux` : sous-ensemble de SIGNAUX (la mesure les éteint un par un). Rend { ordre, intercalaires, frontieres: [{ avant, apres,
// s, sT, sV, dt, dv, force, doute, raison }], heureSure, seuils }.
export function frontieres(photos, { signaux = SIGNAUX } = {}) {
  const on = (k) => signaux.includes(k);
  const { ordre: ordre0, heureSure: h0 } = ordrePrise(photos);
  const heure = on('heure') && h0;
  const ordre1 = heure ? ordre0 : photos.map((_, i) => i);
  const intercalaires = on('separateur') ? ordre1.filter((i) => photos[i].emp && photos[i].emp.uni) : [];
  const ordre = ordre1.filter((i) => !intercalaires.includes(i));
  const apresInter = new Set();
  for (let k = 0; k < ordre1.length; k++) if (intercalaires.includes(ordre1[k])) { const s = ordre1.slice(k + 1).find((i) => !intercalaires.includes(i)); if (s != null) apresInter.add(s); }
  // La ressemblance d'une frontière : les COULEURS moyennes des 3 photos d'avant contre celles des 3 photos d'après (deux angles
  // d'un même article diffèrent, deux fenêtres du même article non), plus la ressemblance des deux photos voisines.
  const moyenne = (ids) => { const l = ids.map((i) => photos[i].emp && photos[i].emp.hist).filter(Boolean); if (!l.length) return null; const m = new Array(l[0].length).fill(0); for (const h of l) for (let k = 0; k < m.length; k++) m[k] += h[k] / l.length; return m; };
  const paires = [];
  for (let k = 1; k < ordre.length; k++) {
    const a = photos[ordre[k - 1]], b = photos[ordre[k]];
    const dt = heure && Number.isFinite(a.t) && Number.isFinite(b.t) ? Math.max(0, (b.t - a.t) / 1000) : null;
    let dv = null;
    if (on('visuel')) {
      const av = moyenne(ordre.slice(Math.max(0, k - FENETRE), k)), ap = moyenne(ordre.slice(k, k + FENETRE));
      const fen = av && ap ? distanceCouleurs(av, ap) : null; const pv = distanceVisuelle(a.emp, b.emp);
      dv = fen != null && pv != null ? 0.7 * fen + 0.3 * pv : pv;
    }
    paires.push({ avant: ordre[k - 1], apres: ordre[k], dt, dv });
  }
  // Les seuils, lus sur CE lot (chaque vendeur a son rythme).
  const dts = paires.map((p) => p.dt).filter((x) => x != null);
  let seuilT = null;
  if (dts.length >= 2) {
    const o = seuilOtsu(dts.map((x) => Math.log(1 + x)));
    const parMediane = Math.min(180, Math.max(20, 3.5 * med(dts)));
    // Deux familles nettes (les photos d'un article / les changements d'article) : le seuil au MILIEU des deux (en échelle log,
    // entre le 9e décile des petites et le 1er décile des grandes) ; sinon 3,5 × l'écart médian.
    if (o.seuil != null && o.nettete > 0.55) {
      const bas = dts.filter((x) => Math.log(1 + x) < o.seuil).sort((a, b) => a - b), haut = dts.filter((x) => Math.log(1 + x) >= o.seuil).sort((a, b) => a - b);
      const p90 = bas.length ? bas[Math.min(bas.length - 1, Math.floor(bas.length * 0.9))] : 0, p10 = haut.length ? haut[Math.floor(haut.length * 0.1)] : 0;
      seuilT = p90 > 0 && p10 > p90 ? Math.sqrt(p90 * p10) : Math.exp(o.seuil) - 1;
      seuilT = Math.min(600, Math.max(15, seuilT));
    } else seuilT = parMediane;
  }
  const dvs = paires.map((p) => p.dv).filter((x) => x != null);
  let seuilV = null;
  if (dvs.length >= 2) { const o = seuilOtsu(dvs); seuilV = o.seuil != null ? Math.min(0.6, Math.max(0.1, o.seuil)) : 0.3; }
  const nSep = paires.filter((p) => apresInter.has(p.apres) || (on('separateur') && photos[p.apres].sep && photos[p.apres].sep.numero)).length;
  const separe = nSep >= 2;
  const out = paires.map((p) => {
    const sT = p.dt != null && seuilT ? sig((Math.log(1 + p.dt) - Math.log(1 + seuilT)) / 0.22) : null;
    const sV = p.dv != null && seuilV ? sig((p.dv - seuilV) / 0.05) : null;
    const b = photos[p.apres];
    let force = '';
    if (on('separateur') && b.sep && b.sep.numero) force = 'marque';
    else if (apresInter.has(p.apres)) force = 'intercalaire';
    let s = sT != null && sV != null ? 0.7 * sT + 0.3 * sV : sT != null ? sT : sV != null ? sV : 0;
    if (force) s = 1;
    let doute = false, raison = '';
    // Il a posé des séparateurs (au moins deux) : ils font foi ; ailleurs, une coupure nette n'est que SIGNALÉE (« à vérifier »).
    if (!force && separe) { if (s >= 0.85) { doute = true; raison = 'sans-separateur'; } s = Math.min(s, 0.49); }
    else if (!force) {
      if (s > 0.4 && s < 0.6) { doute = true; raison = 'proche'; }
      // Désaccord net : l'heure coupe mais l'article semble le même (une pause dans un article ?) — sauf coupure très longue ;
      // ou les couleurs changent alors que l'heure hésite (un changement d'article rapide ?) — jamais pour 2–3 s d'écart.
      else if (sT != null && sV != null && sT - sV > DESACCORD && p.dt < 2.5 * seuilT) { doute = true; raison = 'heure-seule'; }
      else if (sT != null && sV != null && sV - sT > DESACCORD && sT > 0.08) { doute = true; raison = 'visuel-seul'; }
      else if (sT == null && sV == null) { doute = true; raison = 'aucun-signal'; }
    }
    return { ...p, sT, sV, s: Math.round(s * 1000) / 1000, force, doute, raison };
  });
  return { ordre, intercalaires, frontieres: out, heureSure: heure, separe, seuils: { heure: seuilT, visuel: seuilV } };
}

// LES GROUPES PROPOSÉS. Rend { ...frontieres, groupes: [{ cle, photos: [index], principale, doute, raisons: [], numero? }] }.
export function proposerGroupes(photos, opts = {}) {
  const F = frontieres(photos, opts);
  return { ...F, groupes: groupesDepuisFrontieres(F, photos) };
}
// Les groupes que décident les `jusqua` premières frontières (l'écran les montre se ranger une à une, au fil des décisions) ;
// les photos d'après la dernière frontière décidée ne sont pas encore rangées.
export function groupesDepuisFrontieres(F, photos, jusqua = Infinity) {
  const groupes = [];
  if (!F || !F.ordre.length) return groupes;
  const n = Math.min(F.frontieres.length, jusqua);
  let g = { photos: [F.ordre[0]], raisons: [] };
  for (let k = 0; k < n; k++) {
    const f = F.frontieres[k];
    if (f.s >= 0.5) { if (f.doute) g.raisons.push('fin-douteuse'); groupes.push(g); g = { photos: [f.apres], raisons: f.doute ? ['debut-douteux'] : [] }; }
    else { g.photos.push(f.apres); if (f.doute) g.raisons.push('interieur-douteux'); }
  }
  groupes.push(g);
  return groupes.map((x, i) => finir({ ...x, cle: 'g' + i, ...(x.photos.some((p) => F.frontieres.some((f) => f.ia && (f.apres === p))) ? { ia: true } : {}) }, photos));
}
// (d) Le verdict de l'IA sur UNE frontière douteuse : sûr ⇒ la frontière est décidée (coupée ou non) et n'est plus douteuse ;
// pas sûr ou pas su ⇒ rien ne change (elle reste « à vérifier » pour lui).
export function appliquerVerdict(F, k, verdict) {
  if (!F || !F.frontieres[k] || !verdict || !verdict.sur) return F;
  const l = F.frontieres.slice(); l[k] = { ...l[k], s: verdict.meme ? 0 : 1, doute: false, raison: '', ia: verdict.meme ? 'meme' : 'autre' };
  return { ...F, frontieres: l };
}

// Un groupe « fini » : sa photo principale, son N° lu, ses raisons de doute (taille comprise).
function finir(g, photos) {
  const r = [...new Set((g.raisons || []).filter((x) => x !== 'taille-1' && x !== 'trop'))];
  if (g.photos.length === 1) r.push('taille-1');
  if (g.photos.length > MAX_PHOTOS_ARTICLE) r.push('trop');
  const avecNum = g.photos.map((i) => photos && photos[i] && photos[i].sep && photos[i].sep.numero).filter(Boolean);
  const principale = g.photos.includes(g.principale) ? g.principale : g.photos.find((i) => !(photos && photos[i] && photos[i].sep)) ?? g.photos[0];
  return { ...g, principale, raisons: r, doute: !g.ok && r.length > 0, ...(avecNum.length ? { numero: String(avecNum[0]) } : {}) };
}

// ── SES GESTES (1 à 2 touchers chacun ; chaque geste sur un groupe vaut SON accord sur ce groupe) ──
const touche = (g) => ({ ...g, ok: true });
export function deplacerPhoto(groupes, photo, versCle, photos = null) {
  const de = groupes.find((g) => g.photos.includes(photo));
  if (!de) {   // une photo mise de côté (intercalaire, retirée) remise dans un article : SON geste
    if (versCle === '+') return [...groupes, touche({ cle: 'g' + Date.now().toString(36) + photo, photos: [photo], raisons: [] })].map((g) => finir(g, photos));
    return groupes.map((g) => (g.cle === versCle ? finir(touche({ ...g, photos: [...g.photos, photo] }), photos) : g));
  }
  if (de.cle === versCle) return groupes;
  let nouveau = null;
  const l = groupes.map((g) => {
    if (g === de) return touche({ ...g, photos: g.photos.filter((x) => x !== photo) });
    if (g.cle === versCle) return touche({ ...g, photos: [...g.photos, photo] });
    return g;
  });
  if (versCle === '+') { nouveau = touche({ cle: 'g' + Date.now().toString(36) + photo, photos: [photo], raisons: [] }); const k = l.indexOf(l.find((g) => g.cle === de.cle)); l.splice(k + 1, 0, nouveau); }
  return l.filter((g) => g.photos.length).map((g) => finir(g, photos));
}
// (26 déc.) GLISSER une photo à une PLACE : devant `avant` (null = à la fin), dans le même article ou dans un autre. Posée en tête,
// elle devient la couverture. Une photo mise de côté se remet de la même façon.
export function placerPhoto(groupes, photo, versCle, avant = null, photos = null) {
  if (photo === avant) return groupes;
  const l = deplacerPhoto(groupes, photo, versCle, photos);
  return l.map((g) => {
    if (g.cle !== versCle || !g.photos.includes(photo)) return g;
    const ordre = [g.principale, ...g.photos.filter((x) => x !== g.principale)].filter((x) => x !== photo);
    const i = avant == null ? -1 : ordre.indexOf(avant);
    ordre.splice(i < 0 ? ordre.length : i, 0, photo);
    return finir(touche({ ...g, photos: ordre, principale: ordre[0] }), photos);
  });
}
export function fusionnerAvecPrecedent(groupes, cle, photos = null) {
  const k = groupes.findIndex((g) => g.cle === cle); if (k <= 0) return groupes;
  const a = groupes[k - 1], b = groupes[k];
  const l = groupes.slice(); l.splice(k - 1, 2, touche({ ...a, photos: [...a.photos, ...b.photos], raisons: [] }));
  return l.map((g) => finir(g, photos));
}
export function couperA(groupes, cle, photo, photos = null) {
  const k = groupes.findIndex((g) => g.cle === cle); if (k < 0) return groupes;
  const g = groupes[k]; const j = g.photos.indexOf(photo); if (j <= 0) return groupes;
  const l = groupes.slice();
  l.splice(k, 1, touche({ ...g, photos: g.photos.slice(0, j), raisons: [] }), touche({ cle: g.cle + 'c' + photo, photos: g.photos.slice(j), raisons: [] }));
  return l.map((x) => finir(x, photos));
}
export function choisirPrincipale(groupes, cle, photo, photos = null) {
  return groupes.map((g) => (g.cle === cle && g.photos.includes(photo) ? finir(touche({ ...g, principale: photo }), photos) : g));
}
export function retirerPhoto(groupes, photo, photos = null) {
  return groupes.map((g) => (g.photos.includes(photo) ? touche({ ...g, photos: g.photos.filter((x) => x !== photo) }) : g)).filter((g) => g.photos.length).map((g) => finir(g, photos));
}
// « C'est bon » sur un groupe douteux : SON accord, rien d'autre ne change.
export function confirmerGroupe(groupes, cle, photos = null) { return groupes.map((g) => (g.cle === cle ? finir(touche(g), photos) : g)); }

export const douteux = (groupes) => (groupes || []).filter((g) => g.doute);
// « Valider les N articles » : jamais tant qu'un groupe douteux n'a pas eu son toucher, ni un groupe de plus de 20 photos.
export function peutValider(groupes) {
  if (!Array.isArray(groupes) || !groupes.length) return { ok: false, raison: 'vide' };
  if (groupes.some((g) => g.photos.length > MAX_PHOTOS_ARTICLE)) return { ok: false, raison: 'trop' };
  const d = douteux(groupes).length; if (d) return { ok: false, raison: 'douteux', n: d };
  return { ok: true };
}
// Vers « Publier en série » : l'ordre des photos (la principale en tête de chaque groupe) et les liens « même article ».
export function versSerie(groupes) {
  const ordre = [], liens = [];
  for (const g of groupes) {
    const l = [g.principale, ...g.photos.filter((x) => x !== g.principale)];
    l.forEach((p, k) => { ordre.push(p); liens.push(k > 0); });
  }
  return { ordre, liens };
}

// ── LA MESURE (scripts/mesure-vrac.cjs) : la part des VRAIS articles retrouvés EXACTEMENT (mêmes photos, ni plus ni moins) ──
export function tauxBonsGroupes(groupes, verite) {
  const cle = (l) => l.slice().sort((a, b) => a - b).join(',');
  const proposes = new Set(groupes.map((g) => cle(g.photos)));
  const bons = verite.filter((v) => proposes.has(cle(v))).length;
  return { bons, total: verite.length, taux: verite.length ? bons / verite.length : 0 };
}
