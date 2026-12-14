// ════════════════════════════════════════════════════════════════════════════
//  « LA UNE » D'AUJOURD'HUI — LE SEUL GRAND CHIFFRE DU JOUR (1er déc. 2026, Julien : « lance tout ») — LA RÈGLE, PURE
//  En tête d'Aujourd'hui : UN nombre qui compte aujourd'hui, UNE ligne dessous, rien d'autre (le plein de l'écran reste
//  « Imprimer »). Le choix, dans cet ordre, sans exception :
//    1. CE QUI PRESSE — l'alerte du jour (`alerteDuJour`, src/aujourdhui/modele.js : UNE règle, déjà la seule source de
//       l'alerte de l'écran) : des colis à poster dont la limite LUE tombe aujourd'hui, demain ou est passée ; sinon des
//       colis à retirer qui pressent ; sinon des retours à déposer aujourd'hui ou demain. Le nombre = SON nombre.
//    2. SINON, LE VENDU DU JOUR — `chiffres.stats.jour.vendu` (la même valeur que la tuile « Vendu » : `valeurChiffre`,
//       `ventesFaites`). Partiel ⇒ « au moins » ; pas su ⇒ « — » et la raison ; 0 € seulement quand 0 est LU.
//  Une limite ESTIMÉE ne presse jamais (`alerteDuJour` l'écarte déjà) ; une alerte sans nombre lu n'est pas reprise.
//  Rien n'est compté ici : ce module CHOISIT entre deux nombres déjà comptés par leurs propriétaires (§5 « une seule règle »).
//  Trois états du vendu : 'encours' (on lit) · 'passu' (« — ») · 'lu'.
// ════════════════════════════════════════════════════════════════════════════
export const SORTES_UNE = Object.freeze(['poster', 'retirer', 'retour', 'vendu']);

// `alerte` : { id: 'poster'|'retirer'|'retour', n, quand?, faire? } | null — l'alerte de l'écran (Comptabilite.jsx `alerteJ`).
// `chiffres` : { etat: 'encours'|'passu'|'lu', raison?, stats: { jour: { vendu: { valeur, partiel, note } } } } | null.
// `lecture` : l'écran lit encore ses sources (rien ne presse tant qu'on ne sait pas : on montre le vendu en lecture).
// Rend { sorte, n?, quand?, etat?, valeur?, partiel?, raison?, ouvrir? }.
// `periode` (14 déc., audit visuel #8 — « une notion, un libellé, une source ») : 'semaine' sur Aujourd'hui, la MÊME notion que le
// grand chiffre du téléphone (« Vendu cette semaine », `chiffres.stats.semaine`) ; 'jour' par défaut (la règle d'avant).
export function uneDuJour({ alerte = null, chiffres = null, lecture = false, periode = 'jour', fenetre = null } = {}) {
  // (14 déc., audit visuel #8, 2e passe) '7j' : les 7 DERNIERS JOURS, lus dans `fenetre` = `courbe.fenetres[7]` — LA source du grand
  // chiffre du téléphone, du « 7 j » de l'ordinateur et de la courbe des sept jours. Un seul nombre, un seul libellé, partout.
  const P = periode === '7j' ? '7j' : periode === 'semaine' ? 'semaine' : 'jour';
  const a = alerte && typeof alerte === 'object' ? alerte : null;
  const n = a ? Number(a.n) : NaN;
  if (a && ['poster', 'retirer', 'retour'].includes(a.id) && Number.isInteger(n) && n > 0) {
    return { sorte: a.id, n, quand: a.id === 'poster' && typeof a.quand === 'string' ? a.quand.trim() : '', ouvrir: typeof a.faire === 'function' ? a.faire : null };
  }
  const c = chiffres && typeof chiffres === 'object' ? chiffres : null;
  const ouvrir = c && typeof c.ouvrirPeriode === 'function' ? () => c.ouvrirPeriode(P === '7j' ? 'semaine' : P) : null;
  if (!c || c.etat === 'encours' || (lecture && c.etat !== 'lu' && c.etat !== 'passu')) return { sorte: 'vendu', periode: P, etat: 'encours', valeur: null, partiel: false, raison: '', ouvrir: null };
  const F = fenetre && typeof fenetre === 'object' ? fenetre : null;
  const v = P === '7j' ? (F ? { valeur: F.vendu, partiel: !!F.partiel, note: F.raison || '' } : null)
    : c.etat === 'lu' && c.stats && c.stats[P] ? c.stats[P].vendu : null;
  const nv = P === '7j' ? (F && Number.isFinite(F.ventes) && !F.ventesPartiel ? F.ventes : null)
    : c.etat === 'lu' && c.stats && c.stats[P] && c.stats[P].ventes && Number.isFinite(c.stats[P].ventes.valeur) ? c.stats[P].ventes.valeur : null;
  if (!v || v.valeur == null || !Number.isFinite(Number(v.valeur))) {
    return { sorte: 'vendu', periode: P, etat: 'passu', valeur: null, partiel: false, raison: String((v && v.note) || c.raison || ''), ouvrir };
  }
  // « Au moins 0 € » ne se dit jamais (§5) : un partiel à 0 est « pas su ».
  if (v.partiel && Number(v.valeur) === 0) return { sorte: 'vendu', periode: P, etat: 'passu', valeur: null, partiel: false, raison: String(v.note || ''), ouvrir };
  return { sorte: 'vendu', periode: P, etat: 'lu', valeur: Number(v.valeur), partiel: !!v.partiel, ventes: nv, raison: '', ouvrir };
}
