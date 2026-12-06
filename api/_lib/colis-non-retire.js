// ════════════════════════════════════════════════════════════════════════════
//  UN COLIS QU'IL N'EST PAS ALLÉ CHERCHER : PLUS « DISPONIBLE » (30 nov. 2026, lot colis-non-retire)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « quand on ne va pas chercher un colis, je veux que le statut soit mis à jour en temps réel pour ne pas
// qu'on ait l'impression que le colis est toujours disponible. Il faut bien que ça soit marqué retourné à l'acheteur
// en attente de remboursement… » Puis (Autry, 30 nov.) : « J'ai reçu le remboursement aujourd'hui. Même si je n'ai pas
// réactualisé Vinted, ça doit être en automatique. »
//
// LA RÈGLE, UNE SEULE (§5 « une seule règle par notion ») — l'app (Achats : l'étiquette `etapeAchat`, le bloc des
// colis repartis ; Colis → À retirer), le widget et le rappel du matin (par `finDeCommandeAchat`,
// api/_lib/suivi-colis.js, qui lit `statutRetourneExpediteur` d'ici). Pure : aucune lecture, aucune écriture.
//
// Ce qui PROUVE qu'un colis d'ACHAT a quitté le point sans lui (par identité seulement — son n° de suivi, sa
// transaction ; jamais le titre, le lieu, la date) :
//   · Vinted : la commande « Commande non réclamée - Retournée à l'expéditeur.rice » (MESURÉ le 6 sept. : 3 achats ;
//     le 21 nov. : transaction 430 « non réclamée – retournée », `docs/passation/historique-colis-retraits.md`) ;
//     l'expédition de la transaction (`ss`) « non réclamée » ;
//   · le transporteur lu par le serveur (api/_lib/transporteurs.js) : `retour_expediteur` (Chronopost, codes R ;
//     Vinted Go, groupes `return*` relevés) — `detail: 'rendu'` quand il est rendu ;
//   · l'e-mail du transporteur rangé `retour` (« retourné à l'expéditeur », jugé phrase par phrase :
//     api/_lib/etat-colis-email.js — une condition « s'il n'est pas retiré… » ne constate rien).
// Ce qui PROUVE le remboursement (src/coutAchatNet.js `remboursementAchat`, la règle du coût) : le statut Vinted
// « remboursé / annulé », la transaction ANNULÉE lue (≥ 500), l'e-mail « … a été remboursée » au même n°.
// Ce qui ne prouve RIEN et reste « à vérifier », la raison dite : la date limite passée sans aucune nouvelle,
// « a quitté le point relais sans être retiré » (`incident`), un libellé du transporteur inconnu (`inconnu`, le texte
// montré tel quel) — jamais « disponible », jamais caché.
//
// Les mots sont des CLÉS (src/i18n : `colisnr.*`) — l'app traduit, le serveur ne dit que l'état.
// ════════════════════════════════════════════════════════════════════════════

const str = (v) => String(v == null ? '' : v);

// Le statut Vinted d'un achat (ou l'état d'expédition de sa transaction) qui dit le colis REPARTI chez le vendeur
// faute d'avoir été retiré. Formes MESURÉES : « Commande non réclamée - Retournée à l'expéditeur.rice »,
// `ss` « non réclamée ». « Retournée à l'expéditeur » seul se lit pareil (même phrase, coupée) ; « Retour initié »
// (c'est LUI qui renvoie : `ACHAT_A_RENVOYER`) n'en est PAS un.
export const RE_RETOURNE_EXPEDITEUR = /non\s+r[ée]clam|retourn[ée]e?\s+(?:[àa]|chez)\s+l['’\s]*exp[ée]dit|renvoy[ée]e?\s+(?:[àa]|chez)\s+l['’\s]*exp[ée]dit/i;
export function statutRetourneExpediteur(s) {
  return RE_RETOURNE_EXPEDITEUR.test(str(s));
}

// L'état d'un colis d'achat qui n'est plus (ou peut-être plus) à retirer.
//   statut        : le statut Vinted de la commande (texte, tel que lu)
//   etat          : la transaction lue { s, ss } ou null
//   transporteur  : la ligne `transp_` du n° { etat, detail, libelle } ou null
//   emailRetour   : true si un e-mail du MÊME n° est rangé « retour »
//   retire        : true si une fin « retiré / livré » est prouvée (le transporteur, l'e-mail, sa case cochée)
//   remboursement : 'rembourse' | 'partiel' | 'attente' | 'aucun' | null (src/coutAchatNet.js)
//   limiteDepassee: true si la date limite LUE (ou la garde du transporteur) est passée
// Rend { etat, cle, raison, texte } :
//   'retire'     — il l'a eu (un retiré gagne toujours) ;
//   'rembourse'  — reparti ET remboursé (prouvé) ;
//   'retourne'   — reparti chez l'expéditeur, remboursement pas encore prouvé ;
//   'a_verifier' — limite passée sans preuve, incident, libellé inconnu : la raison (et le texte lu) ;
//   null         — rien ne dit qu'il est parti : la règle des retraits d'avant s'applique.
//   prouve        : la preuve d'un départ déjà trouvée par identité ailleurs (la règle des retraits de l'app) :
//                   'transporteur' | 'email' | 'vinted' | '' (aucune)
export function etatColisNonRetire({ statut = '', etat = null, transporteur = null, emailRetour = false, retire = false, remboursement = null, limiteDepassee = false, prouve = '' } = {}) {
  if (retire === true) return { etat: 'retire', cle: '', raison: 'retire', texte: '' };
  const t = transporteur && typeof transporteur === 'object' ? transporteur : null;
  if (t && (t.etat === 'retire' || t.etat === 'livre')) return { etat: 'retire', cle: '', raison: 'transporteur', texte: '' };
  const parVinted = statutRetourneExpediteur(statut) || !!(etat && statutRetourneExpediteur(etat.ss));
  const parTransp = !!(t && t.etat === 'retour_expediteur');
  const preuve = parVinted ? 'vinted' : parTransp ? 'transporteur' : emailRetour === true ? 'email' : (['transporteur', 'email', 'vinted'].includes(prouve) ? prouve : '');
  if (preuve) {
    if (remboursement === 'rembourse') return { etat: 'rembourse', cle: 'colisnr.rembourse', raison: preuve, texte: '' };
    return { etat: 'retourne', cle: 'colisnr.retourne', raison: preuve, texte: '' };
  }
  if (t && t.etat === 'incident') return { etat: 'a_verifier', cle: 'colisnr.verifier.incident', raison: 'incident', texte: str(t.libelle).trim() };
  if (t && t.etat === 'inconnu' && limiteDepassee) return { etat: 'a_verifier', cle: 'colisnr.verifier.inconnu', raison: 'inconnu', texte: str(t.libelle).trim() };
  if (limiteDepassee === true) return { etat: 'a_verifier', cle: 'colisnr.verifier.limite', raison: 'limite', texte: '' };
  return null;
}

// Le mot d'un colis reparti, selon le remboursement : la clé i18n.
export function cleReparti(remboursement) {
  return remboursement === 'rembourse' ? 'colisnr.rembourse' : 'colisnr.retourne';
}
