// ── src/agir/supprimerMasse.js — SUPPRIMER PLUSIEURS ANNONCES VINTED, SUR SON CHOIX (22 déc., concurrents-vinted) ─────────────
// Julien (22 déc.) : « construire ce qui manque » — la suppression en masse des outils concurrents, mais à la manière de VRM :
//  · c'est LUI qui coche les annonces et qui confirme « Supprimer N annonces ? » (irréversible) : rien d'automatique ;
//  · UNE annonce à la fois : la commande suivante ne part qu'après l'ISSUE de la précédente (jamais `envoyerSerie`, qui refuse
//    toujours la suppression — GESTES_JAMAIS_EN_SERIE, §3) ; l'extension l'exécute dans SES plafonds (10 suppressions/h,
//    compte de l'onglet, captcha, prudence, pause 403/429) ;
//  · ARRÊT au premier signal du compte (vérification/captcha, plafond, prudence, pause, onglet absent ou autre compte, issue pas
//    sûre, porte fermée) : le reste n'est PAS envoyé, et c'est dit. Une raison propre à UNE annonce (déjà fermée, brouillon,
//    introuvable) la saute et continue ;
//  · au plus SUPPRESSION_MAX par série (le plafond horaire de l'extension) : au-delà, rien n'est coché d'office, c'est dit.
// Ce module ne lit ni n'écrit rien lui-même : `envoyer(cible)` dépose UNE commande ({ ok, id } ou { ok:false, raison }),
// `attendre(id)` rend l'issue ({ etat, code }) — injectés, pour être jugés par l'audit.

// (22 déc.) OUVERT sur SA décision écrite du 22 déc. : « Oui jusqu'à 10 » — une confirmation peut couvrir jusqu'à 10 annonces
// cochées par lui, exécutées une par une, arrêt au premier signal ; jamais sans son clic (CLAUDE.md §3). Faux ⇒ l'action
// « Supprimer » n'apparaît nulle part et la série refuse de partir.
export const SUPPRESSION_SERIE_OUVERTE = true;
export const SUPPRESSION_MAX = 10;
// Une raison propre à l'annonce : on la saute, la série continue (rien ne dit que le compte est en danger).
export const CODES_ANNONCE = Object.freeze(['fermee', 'brouillon', 'inconnue', 'invalide', 'sans-retour', 'introuvable']);

// La sélection : les annonces Vinted cochées, par identité (compte + id numérique), sans doublon, au plus SUPPRESSION_MAX.
export function ciblesSuppression(liste) {
  const vues = new Set(), out = [];
  let ecartees = 0;
  for (const x of Array.isArray(liste) ? liste : []) {
    const compte = String((x && x.compte) == null ? '' : x.compte), id = String((x && x.id) == null ? '' : x.id);
    if (!/^\d{1,15}$/.test(compte) || !/^\d{4,15}$/.test(id)) { ecartees++; continue; }
    const k = compte + ':' + id;
    if (vues.has(k)) continue;
    vues.add(k);
    out.push({ compte, id, numero: String((x && x.numero) || '').slice(0, 12), titre: String((x && x.titre) || '').slice(0, 120) });
  }
  return { cibles: out.slice(0, SUPPRESSION_MAX), enTrop: Math.max(0, out.length - SUPPRESSION_MAX), ecartees };
}

// La série, une à une. `confirme` doit être SA réponse (true) ; `surAvance({ i, total, cible, issue })` après chaque annonce.
export async function supprimerEnMasse({ cibles, confirme, envoyer, attendre, surAvance } = {}) {
  const bilan = { faites: 0, sautees: 0, arret: null, nonEnvoyees: 0, total: Array.isArray(cibles) ? cibles.length : 0 };
  if (!SUPPRESSION_SERIE_OUVERTE) { bilan.arret = 'fermee'; bilan.nonEnvoyees = bilan.total; return bilan; }
  if (confirme !== true) { bilan.arret = 'confirmation'; bilan.nonEnvoyees = bilan.total; return bilan; }
  if (typeof envoyer !== 'function' || typeof attendre !== 'function') { bilan.arret = 'envoi-absent'; bilan.nonEnvoyees = bilan.total; return bilan; }
  for (let i = 0; i < bilan.total; i++) {
    const cible = cibles[i];
    let issue;
    const r = await Promise.resolve(envoyer(cible)).catch(() => null);
    if (!r || !r.ok || !r.id) issue = { etat: 'refuse', code: (r && r.raison) || 'base', rienParti: true };
    else issue = (await Promise.resolve(attendre(r.id)).catch(() => null)) || { etat: 'incertain', code: 'pas-su' };
    if (issue.etat === 'fait') bilan.faites++;
    else if (issue.etat === 'refuse' && CODES_ANNONCE.includes(String(issue.code || ''))) bilan.sautees++;
    else { bilan.arret = String(issue.code || issue.etat || 'pas-su'); bilan.nonEnvoyees = bilan.total - i - 1; }
    try { if (typeof surAvance === 'function') surAvance({ i, total: bilan.total, cible, issue }); } catch (_) {}
    if (bilan.arret) break;
  }
  return bilan;
}
