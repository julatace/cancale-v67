// ══════════════════════════════════════════════════════════════════════════════
//  NOUVEL ARTICLE — CE QUE VRM REMPLIT TOUT SEUL (21 déc. 2026, lot nouvel-article)
//  Julien (21 déc.) : « il manque beaucoup de champs », « une petite animation quand ça analyse la photo pour attribuer un
//  titre, une description », « on ne sait pas quand l'IA intervient ». RÈGLE PURE (aucun React, aucun réseau) :
//   · LES CHAMPS d'une annonce, ceux du formulaire de Vinted (src/depot/regles.js `manquesDepot` les exige), dans l'ordre où
//     l'écran les remplit : titre, marque, modèle, catégorie, taille, état, couleurs, matière, description, colis.
//   · LE MOTEUR PAR RÈGLES (iPhone, ou Chrome sans modèle) : la couleur dominante LUE sur la photo (pixels, sur l'appareil),
//     la catégorie et le colis de SES habitudes (au moins deux de SES fiches d'accord) — chacun « à vérifier », jamais sûr.
//     Une taille, une marque, un état ne se devinent JAMAIS par règle (§2.3 : rien d'inventé).
//   · LA FUSION avec l'IA du navigateur (src/atelier/iaFiche.js, Chrome d'ordinateur seulement) : sa valeur « sûre » reste
//     sûre ; tout le reste est « à vérifier ». Ce qu'IL a tapé n'est jamais remplacé.
//  Rien n'est écrit ici : l'écran (src/enAttente/EnAttente.jsx `Creer`) montre, il enregistre à SON toucher.
// ══════════════════════════════════════════════════════════════════════════════
import { tr } from '../i18n/index.js';
import { categorieVersArbre, idDansArbre, feuillesDe } from '../publier/categorieIA.js';

export const COULEURS_FICHE = Object.freeze(['Blanc', 'Noir', 'Gris', 'Beige', 'Bleu', 'Rouge', 'Vert', 'Rose', 'Marron', 'Multicolore']);
export const MATIERES_FICHE = Object.freeze(['Cuir', 'Daim', 'Toile', 'Synthétique', 'Mesh', 'Nubuck', 'Caoutchouc', 'Coton', 'Laine', 'Polyester']);
// L'ordre dans lequel l'analyse remplit (et l'écran montre) les champs.
export const ORDRE_ANALYSE = Object.freeze(['titre', 'marque', 'modele', 'categorie', 'taille', 'etat', 'defauts', 'couleur', 'matiere', 'description', 'motsCles', 'colis']);

const s = (v) => String(v == null ? '' : v).trim();

// Le titre et la description BÂTIS par règle (les mêmes que l'atelier : src/atelier/Atelier.jsx les importe d'ici).
export const titreRegle = (v) => (v.modele && v.marque && !s(v.modele).toLowerCase().startsWith(s(v.marque).toLowerCase()) ? s(v.marque) + ' ' + s(v.modele) : s(v.modele) || s(v.marque)).trim();
export const descriptionRegle = (v) => {
  const t = [v.marque, v.modele].map(s).filter(Boolean).join(' ');
  if (!t) return '';
  return [t + (v.couleur ? ' ' + s(v.couleur).toLowerCase() : '') + (v.matiere ? ', ' + s(v.matiere).toLowerCase() : '') + (v.taille ? ', ' + tr('atv.desc.taille', { t: v.taille }) : '') + (v.etat ? ', ' + s(v.etat).toLowerCase() : '') + '.', tr('atv.desc.envoi')].join(' ');
};

// ── LA COULEUR DOMINANTE (pixels RGBA d'une petite copie de la couverture) ─────────────────────────────────────────────
// Le fond (ce qui domine le BORD de la photo) est écarté ; le reste est rangé dans les couleurs de Vinted. Trop partagé
// (aucune ≥ 35 % et trois ≥ 15 %) ⇒ « Multicolore ». Rien de lisible ⇒ null.
export function nomCouleur(r, g, b) {
  const R = r / 255, G = g / 255, B = b / 255;
  const mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, d = mx - mn;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (sat < 0.16 || d < 0.07) return l > 0.82 ? 'Blanc' : l < 0.2 ? 'Noir' : 'Gris';
  let h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h = (h * 60 + 360) % 360;
  if (h < 14 || h >= 345) return l < 0.3 ? 'Marron' : 'Rouge';
  if (h < 48) return l < 0.45 ? 'Marron' : 'Beige';
  if (h < 70) return 'Beige';
  if (h < 170) return 'Vert';
  if (h < 255) return 'Bleu';
  return 'Rose';
}
export function couleurDominante(rgba, w, h) {
  if (!rgba || !(w > 2) || !(h > 2) || rgba.length < w * h * 4) return null;
  const bord = new Map(), dedans = new Map(); let nb = 0, nd = 0;
  const bx = Math.max(1, Math.round(w * 0.12)), by = Math.max(1, Math.round(h * 0.12));
  // (1er janv. 2027, v20-publier) LE FOND PAR SA TEINTE, plus seulement par son nom : un mur clair se lit « Blanc » au bord et « Gris » dans
  // l'ombre, et une basket marron était dite « Gris ». Bord UNI (90 % à moins de 60 de sa moyenne) ⇒ tout pixel proche est du fond.
  const enBord = (x, y) => x < bx || x >= w - bx || y < by || y >= h - by, loin = (i, m) => Math.hypot(rgba[i] - m[0], rgba[i + 1] - m[1], rgba[i + 2] - m[2]);
  let m = [0, 0, 0], k = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (!enBord(x, y) || rgba[i + 3] < 128) continue; m[0] += rgba[i]; m[1] += rgba[i + 1]; m[2] += rgba[i + 2]; k++; }
  if (k) {
    m = m.map((v) => v / k); let pres = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (enBord(x, y) && rgba[i + 3] >= 128 && loin(i, m) < 60) pres++; }
    if (pres / k >= 0.9) {
      const reste = new Map(); let n = 0, tous = 0;
      for (let y = by; y < h - by; y++) for (let x = bx; x < w - bx; x++) { const i = (y * w + x) * 4; if (rgba[i + 3] < 128) continue; tous++; if (loin(i, m) < 60) continue; const c = nomCouleur(rgba[i], rgba[i + 1], rgba[i + 2]); reste.set(c, (reste.get(c) || 0) + 1); n++; }
      if (tous && n / tous >= 0.12) { const l = [...reste.entries()].sort((a, b) => b[1] - a[1]); if (l[0][1] / n >= 0.5) return l[0][0]; }
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (rgba[i + 3] < 128) continue;
    const c = nomCouleur(rgba[i], rgba[i + 1], rgba[i + 2]);
    if (x < bx || x >= w - bx || y < by || y >= h - by) { bord.set(c, (bord.get(c) || 0) + 1); nb++; } else { dedans.set(c, (dedans.get(c) || 0) + 1); nd++; }
  }
  if (!nd) return null;
  // Le fond : la couleur qui tient plus de 55 % du bord ; écartée du centre si le reste pèse encore ≥ 15 %.
  let fond = null; for (const [c, n] of bord) if (nb && n / nb > 0.55) fond = c;
  let total = nd; const l = [...dedans.entries()];
  if (fond && dedans.has(fond) && (nd - dedans.get(fond)) / nd >= 0.15) total = nd - dedans.get(fond);
  const parts = l.filter(([c]) => !(fond && c === fond && total !== nd)).map(([c, n]) => [c, n / total]).sort((a, b) => b[1] - a[1]);
  if (!parts.length) return null;
  if (parts[0][1] < 0.35 && parts.filter((x) => x[1] >= 0.15).length >= 3) return 'Multicolore';
  return parts[0][0];
}

// ── SES HABITUDES : la catégorie et le colis que portent au moins deux de SES fiches (les plus nombreuses) ──────────────
export function habitudes(fiches) {
  const l = (Array.isArray(fiches) ? fiches : Object.values(fiches || {})).filter((f) => f && typeof f === 'object' && !f.retireeAt);
  const plus = (cle) => { const m = new Map(); for (const f of l) { const v = s(f[cle]); if (v) m.set(v, (m.get(v) || 0) + 1); } const t = [...m.entries()].sort((a, b) => b[1] - a[1]); return t.length && t[0][1] >= 2 ? t[0][0] : ''; };
  const categorie = plus('categorie');
  const avecCat = categorie ? l.find((f) => s(f.categorie) === categorie && s(f.catalogId)) : null;
  const colis = plus('colis');
  return { categorie, catalogId: avecCat ? s(avecCat.catalogId) : '', colis: ['petit', 'moyen', 'grand'].includes(colis) ? colis : '' };
}

// ── LA FUSION : ce que VRM propose, champ par champ { valeur, sur, par } ─────────────────────────────────────────────
// `ia` : la sortie VALIDÉE de `remplirFiche` ({ champ: { valeur, sur } }) ou null ; `couleur` : la couleur lue sur la photo ;
// `hab` : `habitudes(...)`. Une valeur vide n'est jamais proposée.
// (21 déc., publier-refonte) `feuilles` : l'arbre de Vinted LU ([{ id, chemin }] ou { racines }). La catégorie proposée (l'IA, puis
// SES habitudes) n'est posée que rapportée à un VRAI nœud (src/publier/categorieIA.js) : exacte ⇒ son identifiant ; proche ⇒
// « à vérifier » ; sinon REJETÉE. Arbre pas lu ⇒ seule SA catégorie habituelle avec SON identifiant (déjà vu chez Vinted).
export function propositions({ ia = null, couleur = null, hab = null, feuilles = null } = {}) {
  const out = {};
  const poser = (k, valeur, sur, par) => { const v = s(valeur); if (v && !out[k]) out[k] = { valeur: v, sur: !!sur, par }; };
  if (ia && typeof ia === 'object') for (const k of ['marque', 'modele', 'taille', 'etat', 'couleur', 'matiere', 'description', 'defauts', 'details']) { const x = ia[k]; if (x && s(x.valeur)) poser(k, x.valeur, x.sur === true, 'ia'); }
  if (couleur && COULEURS_FICHE.includes(couleur)) poser('couleur', couleur, false, 'regles');
  const arbre = feuilles && (Array.isArray(feuilles) ? feuilles.length : feuilles.racines) ? feuilles : null;
  const versNoeud = (valeur, par, surSiExact) => {
    const n = categorieVersArbre(arbre, valeur);
    if (n && !out.categorie) out.categorie = { valeur: n.chemin, sur: !!(n.exact && surSiExact), par, catalogId: n.id };
    return !!n;
  };
  if (arbre && ia && ia.categorie && s(ia.categorie.valeur)) versNoeud(ia.categorie.valeur, 'ia', true);
  if (hab && hab.categorie && !out.categorie) {
    if (arbre) { const id = s(hab.catalogId); const f = id && idDansArbre(arbre, id) ? feuillesDe(arbre).find((x) => x.id === id) : null;
      if (f) out.categorie = { valeur: f.noms.join(' > '), sur: false, par: 'regles', catalogId: id }; else versNoeud(hab.categorie, 'regles', false); }
    else out.categorie = { valeur: hab.categorie, sur: false, par: 'regles', catalogId: s(hab.catalogId) };
  }
  if (hab && hab.colis) poser('colis', hab.colis, false, 'regles');
  // Le titre : bâti par règle sur la marque et le modèle proposés ; sûr seulement si les deux le sont.
  const t = titreRegle({ marque: out.marque ? out.marque.valeur : '', modele: out.modele ? out.modele.valeur : '' });
  if (t) poser('titre', t, !!(out.marque && out.marque.sur && (!out.modele || out.modele.sur)), out.marque ? out.marque.par : 'regles');
  return out;
}

// Le bilan montré après l'analyse : « 6 champs remplis · 2 à vérifier ».
export function bilan(props) {
  const l = Object.values(props || {});
  return { remplis: l.length, verifier: l.filter((x) => !x.sur).length };
}
