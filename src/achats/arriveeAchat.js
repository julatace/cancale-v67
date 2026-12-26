// ════════════════════════════════════════════════════════════════════════════
//  OÙ ARRIVE UN ACHAT, ET OÙ IL EN EST (26 déc. 2026) — module PUR (exécuté par scripts/audit-achats-telephone.cjs, avec mutations).
//  Julien : « achats en route : s'ils ont été captés, c'est qu'on sait qu'ils vont arriver, dans quel point relais : tu mets le point
//  relais d'arrivée […] Et pourquoi tu mets "détail pas encore lu" à chaque fois sous chaque truc ? Ça, tu m'enlèves ça. »
//  Le lieu vient de la ligne de CET achat seulement (`destination`, src/destinationAchat.js : SA commande, SON n° de suivi) ; à défaut,
//  de ses deux sources déjà reliées par identité (`point`, `arrivee`). Jamais d'un achat voisin, d'un titre ni d'un point « habituel ».
//  Rien de lu ⇒ `null` : l'écran n'écrit RIEN pour cet achat, et dit une fois en tête combien sont connus (`couverturePoints`).
// ════════════════════════════════════════════════════════════════════════════
import { pointsDesAchats } from '../achatsColis.js';
import { nomRelaisPropre, adresseGeocodable } from '../relaisColis.js';
import { lisibleVille } from '../colis/enteteRetrait.js';
import { itineraireDestination } from '../destinationAchat.js';

const txt = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();

// { sorte: 'relais' | 'consigne', nom, rue, cp, ville, lieu… } · { sorte: 'domicile' } · null (rien de lu).
export function lieuDArrivee(l) {
  if (!l || l.lot) return null;
  const d = l.destination && l.destination.connu ? l.destination : null;
  const a = l.arrivee && txt(l.arrivee.nom) ? l.arrivee : null;
  const p = l.point && txt(l.point.nom) ? l.point : null;
  if (d && d.sorte === 'domicile' && !p && !a) return { sorte: 'domicile', brut: '', nom: '', rue: '', cp: '', ville: '', lieu: '', lignes: [], adresse: '', pointId: '', horaires: '' };
  const b = d && d.sorte !== 'domicile' && txt(d.nom || d.adresse) ? d : p || a;
  if (!b) return null;
  const rue = txt(b.rue), cp = txt(b.cp), ville = lisibleVille(txt(b.ville));
  const brut = txt(b.nom);
  // Le nom du commerce, écrit lisiblement ; un nom qui n'est que le réseau (« Point Relais ») reste tel que lu, jamais inventé.
  const nom = lisibleVille(nomRelaisPropre(brut, txt(b.ville)) || brut) || rue;
  const lignes = [lisibleVille(rue), [cp, ville].filter(Boolean).join(' ')].filter((x) => x && x !== nom);
  if (!lignes.length && b === p && txt(p.adresse)) lignes.push(txt(p.adresse));
  const lieu = lignes.join(', ');
  return { sorte: b.sorte === 'consigne' || b.consigne === true ? 'consigne' : 'relais', brut, nom, rue, cp, ville, lieu, lignes,
    adresse: txt(b.adresse) || [rue, [cp, ville].filter(Boolean).join(' ')].filter(Boolean).join(', '), pointId: txt(b.pointId), horaires: txt(b.horaires) };
}

// « Itinéraire » : l'adresse LUE du point (jamais un domicile, jamais une ville seule).
export const itineraireArrivee = (x, { apple = false } = {}) => (x && x.sorte !== 'domicile' && x.rue ? itineraireDestination({ connu: true, sorte: x.sorte, nom: x.brut || x.nom, adresse: x.adresse }, { apple }) : '');

// Les achats rangés par point d'arrivée, DANS L'ORDRE reçu : un point qui attend deux achats (ou plus) fait un groupe, posé à la place
// du premier ; les autres restent seuls. L'identité du point est celle des points de retrait (`pointsDesAchats` : nom, code postal, rue,
// identifiant du transporteur) — trois « Super U » à trois adresses restent trois points.
export function parPointDArrivee(liste) {
  const L = liste || [];
  const lieux = new Map(L.map((t) => [t, lieuDArrivee(t && t.ligne)]));
  const ids = pointsDesAchats(L.filter((t) => { const x = lieux.get(t); return x && x.sorte !== 'domicile'; }).map((t) => { const x = lieux.get(t), l = t.ligne;
    return { id: String(t.cle), nom: x.brut || x.nom, adresse: x.adresse, pointId: x.pointId, sorte: x.sorte, transporteur: (l.transporteur && !l.transporteur.raison && l.transporteur.cle) || '' }; }));
  const cleDe = (t) => { const p = ids.get(String(t.cle)); return p && !p.inconnu ? p.cle : ''; };
  const n = new Map(); for (const t of L) { const k = cleDe(t); if (k) n.set(k, (n.get(k) || 0) + 1); }
  const out = [], poses = new Map();
  for (const t of L) {
    const k = cleDe(t), lieu = lieux.get(t);
    if (!k || n.get(k) < 2) { out.push({ cle: 'seul:' + t.cle, lieu, l: [t], groupe: false }); continue; }
    if (poses.has(k)) { poses.get(k).l.push(t); continue; }
    const g = { cle: 'point:' + k, lieu, l: [t], groupe: true }; poses.set(k, g); out.push(g);
  }
  return out;
}
// (26 déc., la carte et les groupes) TOUS les achats en route, par point d'arrivée : un groupe par point (même pour un seul achat), puis « à
// domicile », puis « point pas encore connu ». L'ordre reçu est gardé ; chaque achat une fois. `geo` : l'adresse à placer sur la carte.
export function groupesArrivee(liste) {
  const out = [], maison = [], inconnus = [];
  for (const g of parPointDArrivee(liste)) {
    const s = g.lieu ? g.lieu.sorte : '';
    if (!s) inconnus.push(...g.l); else if (s === 'domicile') maison.push(...g.l);
    else out.push({ ...g, sorte: 'point', geo: { nom: g.lieu.nom, rue: g.lieu.rue, cp: g.lieu.cp, ville: g.lieu.ville, geocode: adresseGeocodable(g.lieu) } });
  }
  if (maison.length) out.push({ cle: 'domicile', lieu: { sorte: 'domicile' }, l: maison, groupe: true, sorte: 'domicile' });
  if (inconnus.length) out.push({ cle: 'inconnu', lieu: null, l: inconnus, groupe: true, sorte: 'inconnu' });
  return out;
}
// Au plus `max` achats affichés (« Voir plus ») ; `n` reste le nombre du groupe entier.
export function couperGroupes(groupes, max) {
  const out = []; let r = max;
  for (const g of groupes) { if (r <= 0) break; out.push({ ...g, n: g.l.length, l: g.l.slice(0, r) }); r -= g.l.length; }
  return out;
}

// Combien d'achats en chemin ont leur lieu lu — UNE ligne en tête, seulement s'il en manque plusieurs.
export function couverturePoints(liste) {
  const L = (liste || []).filter((t) => t && t.ligne && !t.ligne.lot);
  const connus = L.filter((t) => lieuDArrivee(t.ligne)).length;
  return { connus, total: L.length, dire: L.length - connus >= 2 };
}

// La frise : Expédié · En route · Au point relais · Retiré (à domicile : Livré, sans point). `fait` = les étapes passées ou en cours,
// d'après l'étape prouvée de la ligne (`etapeAchat` : 1 payé, 2 en route, 3 au point, 4 arrivé) ; null = pas de frise (annulé, retour).
export function friseAchat(l) {
  const st = l && l.etape ? l.etape : null;
  if (!st || !(st.step >= 1) || st.retour || st.litige || st.nonRetire || st.inconnu) return null;
  const x = lieuDArrivee(l), maison = !!x && x.sorte === 'domicile';
  const cles = maison ? ['expedie', 'route', 'livre'] : ['expedie', 'route', 'point', 'retire'];
  const fait = st.step === 1 ? 0 : st.step === 2 ? 2 : st.step === 3 ? (maison ? 2 : 3) : cles.length;
  return { cles, fait, courant: fait ? cles[fait - 1] : 'paye' };
}
