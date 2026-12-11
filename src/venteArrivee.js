// ── src/venteArrivee.js — LA VENTE QUI ARRIVE (9 déc., règles PURES) ───────────────────────────────────────────────────
// Julien (9 déc., une vente Vestiaire : un sac) : « je veux que ça s'affiche en pop-up quand j'ouvre VRM. Pour la première
// fois, je veux voir l'animation de la captation de la vente. » Ce module dit QUELLES ventes montrer et s'en souvient ; la
// feuille (src/ecrans/VenteArrivee.jsx) les dessine.
//   · Une vente ne se montre que PROUVÉE (`venteVcProuvee`, api/_lib/vestiaire-regle.js : écrite par Vestiaire, identité =
//     l'identifiant de l'article, jamais un titre ; annulée ⇒ jamais).
//   · Récente : vendue (date lue, sinon 1re fois vue) depuis `FENETRE_MS` au plus — une vente d'il y a un mois ne
//     surgit pas au premier lancement. Sans aucune date ⇒ pas montrée (« pas su » ne vaut pas « nouvelle »).
//   · Montrée UNE fois : le mémo `vrm_ventes_montrees` = { [site:id]: ms, _anim: ms } — clé synchronisée comme ses
//     réglages (App.jsx, la liste des clés du nuage) : vue sur un appareil, vue partout. Lu seulement quand le nuage est
//     chargé (sinon un appareil neuf remontrerait tout).
//   · L'animation de captation : la PREMIÈRE fois de sa vie dans VRM (`_anim` absent), jamais ensuite.
import { venteVcProuvee, dateVenteVc } from '../api/_lib/vestiaire-regle.js';

export const CLE_VENTES_MONTREES = 'vrm_ventes_montrees';
export const FENETRE_MS = 7 * 86400000;
export const MEMO_MAX = 300;
export const cleMontree = (site, id) => `${site}:${id}`;
const estObjet = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

// L'instant de la vente : la date de vente lue (heure de Paris), sinon la 1re fois que VRM l'a vue ; 0 = pas su.
export function instantVenteVc(v) {
  const t = dateVenteVc(v);
  if (Number.isFinite(t) && t > 0) return t;
  const p = Date.parse(String((v && v.premiereVue) || ''));
  return Number.isFinite(p) && p > 0 ? p : 0;
}

// Les ventes à montrer, la plus récente d'abord. `liste` = les ventes Vestiaire (chacune avec `id`), `vus` = le mémo.
export function ventesAMontrer(liste, vus, { maintenant = Date.now(), fenetre = FENETRE_MS } = {}) {
  const memo = estObjet(vus) ? vus : {};
  const out = [];
  const deja = new Set();
  for (const v of Array.isArray(liste) ? liste : []) {
    if (!estObjet(v) || !venteVcProuvee(v)) continue;
    const id = String(v.productId);
    const cle = cleMontree('vestiaire', id);
    if (deja.has(cle) || memo[cle]) continue;
    const t = instantVenteVc(v);
    if (!t || t > maintenant + 3600000 || maintenant - t > fenetre) continue;
    deja.add(cle);
    out.push({ cle, site: 'vestiaire', id, t, v });
  }
  return out.sort((a, b) => b.t - a.t);
}

export const animationDejaVue = (vus) => !!(estObjet(vus) && Number(vus._anim) > 0);

// Le mémo après avoir montré `cles` (les plus anciennes entrées tombent au-delà de MEMO_MAX ; `_anim` est gardé).
export function marquerMontrees(vus, cles, maintenant = Date.now(), { anim = false } = {}) {
  const base = estObjet(vus) ? vus : {};
  const o = {};
  for (const [k, t] of Object.entries(base)) if (k !== '_anim' && Number(t) > 0) o[k] = Number(t);
  for (const c of Array.isArray(cles) ? cles : []) if (typeof c === 'string' && c) o[c] = maintenant;
  const garde = Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, MEMO_MAX));
  const a = Number(base._anim) > 0 ? Number(base._anim) : (anim ? maintenant : 0);
  return a ? { ...garde, _anim: a } : garde;
}
