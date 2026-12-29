// ═════════════════════════════════════════════════════════════════════════════
//  L'OFFRE DANS LE FIL, COMME VINTED (21 déc. 2026, lot messages-favoris-21dec)
// ═════════════════════════════════════════════════════════════════════════════
// Julien (21 déc.) : « fais le même affichage que pour Vinted, mais dans VRM » — l'offre, quand on accepte le prix, quand
// on fait une contre-offre. Chaque offre du fil devient UNE carte (montant, prix d'avant barré, état), du côté de celui qui
// l'a faite (l'acheteur à gauche, toi à droite), comme sur Vinted.
//
// RÈGLE PURE (aucune lecture, aucune langue) : l'ÉTAT montré d'une offre, tiré de ce que l'app a LU, jamais deviné.
//   offre   : { sens: 'recue'|'envoyee'|…, etat?: code de `etatOffreVinted` (acceptee, refusee, attente, terminee,
//               precedente, inconnu), statut?: son libellé (les fils d'avant ne portent que lui), type?: entity_type } ;
//   tranchee: 'accepter' | 'refuser' | null — SON geste fait ICI et relu « fait » (la commande relue) ;
//   close   : l'annonce de l'offre est prouvée partie (« Plus acceptable »).
// Rend un des ETATS_OFFRE :
//   proposee  — l'acheteur propose, rien n'est tranché (le geste est à toi : ambre) ;
//   contre    — TA proposition (contre-offre ou offre à un favori), en attente de sa réponse ;
//   acceptee  — acceptée (vert) ;   refusee — refusée ;   expiree — expirée, annulée, plus acceptable ;
//   remplacee — une offre précédente, remplacée par une plus récente (Vinted : « current: false ») ;
//   averifier — un état que l'app ne sait pas lire : jamais « en attente » par défaut (« pas su » ne vaut pas « oui »).
// Exécutée par scripts/audit-messages-offres-cartes.cjs.
// ═════════════════════════════════════════════════════════════════════════════

export const ETATS_OFFRE = Object.freeze(['proposee', 'contre', 'acceptee', 'refusee', 'expiree', 'remplacee', 'averifier']);
// La teinte de l'étiquette (NATIF.md §0 : vert = fait · ambre = geste à faire · teal = en route · gris = en attente/fini).
// (29 déc., revue messages) le vert ne dit qu'une hausse (§3) : une offre acceptée est dite à l'encre.
export const TON_OFFRE = Object.freeze({ proposee: 'ambre', contre: 'teal', acceptee: 'encre', refusee: 'gris', expiree: 'gris', remplacee: 'gris', averifier: 'gris' });

// Le code d'état depuis le LIBELLÉ seul (les fils lus avant ce lot n'ont que lui : « Offre acceptée », « En attente »…).
export function codeDuLibelle(l) {
  const t = String(l || '').trim();
  if (!t) return '';
  if (/^plus acceptable$/i.test(t)) return 'terminee';
  if (/^(?:offre\s+)?accept[ée]e?[.!]?$/i.test(t) || /^accepted$/i.test(t)) return 'acceptee';
  if (/^(?:offre\s+)?refus[ée]e?[.!]?$/i.test(t) || /^(?:rejected|declined)$/i.test(t)) return 'refusee';
  if (/expir|annul|cancel|retir|termin/i.test(t)) return 'terminee';
  if (/pr[ée]c[ée]dente/i.test(t)) return 'precedente';
  if (/^en attente$/i.test(t)) return 'attente';
  return 'inconnu';
}

export function etatCarteOffre(offre, { tranchee = null, close = false } = {}) {
  const o = offre && typeof offre === 'object' ? offre : {};
  if (tranchee === 'accepter') return 'acceptee';
  if (tranchee === 'refuser') return 'refusee';
  if (close) return 'expiree';
  const code = o.etat ? String(o.etat) : codeDuLibelle(o.statut);
  if (code === 'acceptee') return 'acceptee';
  if (code === 'refusee') return 'refusee';
  if (code === 'terminee') return 'expiree';
  if (code === 'precedente') return 'remplacee';
  // TON offre (`offer_message` : la contre-offre, ou l'offre faite à un favori) : Vinted ne lui donne pas d'état lisible dans
  // le fil ; tant qu'aucune réponse n'est lue, elle attend la sienne.
  if (o.sens === 'envoyee') return code === 'inconnu' ? 'averifier' : 'contre';
  if (o.sens === 'recue' && code === 'attente') return 'proposee';
  return 'averifier';
}

// Le côté de la carte : la tienne à droite, celle de l'acheteur à gauche ; inconnu ⇒ au milieu (jamais deviné).
export function coteOffre(offre) {
  const s = offre && offre.sens;
  return s === 'envoyee' ? 'moi' : s === 'recue' ? 'eux' : 'milieu';
}

// L'écart au prix d'avant (« −18 % »), seulement quand les deux montants sont lus et que l'offre est en dessous.
export function ecartOffre(montant, avant) {
  const m = Number(montant), a = Number(avant);
  if (!(Number.isFinite(m) && m > 0 && Number.isFinite(a) && a > 0) || m >= a) return null;
  return Math.round((1 - m / a) * 100);
}
