// ══════════════════════════════════════════════════════════════════════════════
//  LA NOUVELLE ANNONCE N'EST JAMAIS MUETTE (20 déc. 2026, lot repub-reconnu-20dec)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (20 déc., capture : « Nike shox tl hyper royal Blue · 42 », en tête de « En ligne », sans N°, sans logo, sans âge) :
// « Il n'y a pas eu le processus d'ajout de numéro à la nouvelle annonce », « ça m'a pas dit de la supprimer ».
// La numérotation (src/ecrans/Comptabilite.jsx, <repub-main-attente> et l'attente de lecture des dossiers filigranés) TIENT une
// annonce sans N° tant que ses photos ne sont pas lues (24 h au plus) : la rangée restait vide. Ici, un seul propriétaire
// (la numérotation) PUBLIE ce qu'elle attend, la liste (src/ecrans/AnnoncesEgalite.jsx) le DIT sur la rangée :
//   · { etat: 'lecture' }                         ⇒ « Filigrane pas encore lu »
//   · { etat: 'ancienne', numero, ancien }        ⇒ « N° 12 · ancienne en ligne » (la marque est lue : c'est l'article du N° 12 ;
//                                                   le N° passe dessus dès que l'ancienne n'est plus en ligne — §5, deux annonces
//                                                   présentes ne portent jamais le même N°)
//   · { etat: 'reconnu', numero }                 ⇒ « N° 12 reconnu »
// Rien n'est deviné ici : l'état vient de la numérotation, par identité (la marque lue), jamais par le titre.
// Module PUR (aucun import) : la numérotation, la liste, scripts/audit-repub-carte-ancienne.cjs et scripts/audit-numeros-filigrane.cjs (S) l’exécutent.

const str = (v) => String(v == null ? '' : v).trim();
const ETATS = new Set(['lecture', 'ancienne', 'reconnu']);
let etats = {};
const abonnes = new Set();

// L'état propre d'une annonce (ou null) : seulement les formes connues, un identifiant d'annonce valide.
export function etatPropre(e) {
  if (!e || typeof e !== 'object' || !ETATS.has(e.etat)) return null;
  if (e.etat === 'lecture') return { etat: 'lecture' };
  const numero = str(e.numero);
  if (!numero) return { etat: 'lecture' };
  if (e.etat === 'ancienne' && /^\d{4,15}$/.test(str(e.ancien))) return { etat: 'ancienne', numero, ancien: str(e.ancien) };
  return { etat: 'reconnu', numero };
}
export const etatsFiligrane = () => etats;
// La numérotation publie TOUT ce qu'elle tient à ce passage (ce qui n'y est plus n'attend plus).
export function poserEtatsFiligrane(o) {
  const n = {};
  for (const [id, e] of Object.entries(o && typeof o === 'object' ? o : {})) { const p = etatPropre(e); if (p && /^\d{1,15}$/.test(str(id))) n[str(id)] = p; }
  if (JSON.stringify(n) === JSON.stringify(etats)) return false;
  etats = n;
  for (const f of [...abonnes]) { try { f(etats); } catch (_) {} }
  return true;
}
export function abonnerEtatsFiligrane(f) { abonnes.add(f); return () => abonnes.delete(f); }
// L'état d'un ARTICLE de la liste (src/articles/modele.js) : celui de son annonce Vinted SANS N° (un N° posé ne dit plus rien).
export function etatFiligraneArticle(a, E = etats) {
  if (!a || str(a.numero)) return null;
  const ids = (Array.isArray(a.annonces) ? a.annonces : []).filter((x) => x && x.site === 'vinted').map((x) => str(x.id));
  const m = /^vinted#(\d{1,15})$/.exec(str(a.cle)); if (m && !ids.includes(m[1])) ids.push(m[1]);
  for (const id of ids) if (E && E[id]) return E[id];
  return null;
}
// Combien d'annonces attendent la LECTURE de leurs photos (l'écran relit les marques tant qu'il en reste).
export const nbEnLecture = (E = etats) => Object.values(E || {}).filter((e) => e && e.etat === 'lecture').length;
