// api/_lib/essai-regle.js
// ════════════════════════════════════════════════════════════════════════════
// LA DURÉE DE L'ESSAI GRATUIT — UNE règle, un propriétaire (15 déc. 2026, décision de Julien :
// « Je veux trois jours au final », remplace les 7 jours du 27 oct.).
// ════════════════════════════════════════════════════════════════════════════
// Qui la lit : api/compte.js (`trial_period_days` de la session Stripe, `essaiJours` rendu à l'app,
// la métadonnée `essai`), api/_lib/relances-essai.js (les e-mails de l'essai), src/accueilReste/essaiBilan.js
// et Paramètres → Abonnement (la jauge). Les textes (CGV, aide, accueil, e-mails) disent le même nombre :
// scripts/audit-essai-trois-jours.cjs le vérifie partout et échoue sur un « 7 jours » d'essai restant.
//
// ⚠️ UN ESSAI EN COURS N'EST JAMAIS RACCOURCI. La fin d'un essai est posée par STRIPE à la souscription
//    (`trial_end`, calculée avec le `trial_period_days` de CE jour-là) et n'est relue que chez lui
//    (webhook signé → `abonnements.fin_periode`). Changer la durée ne touche que les sessions de paiement
//    ouvertes APRÈS : aucun appel ne modifie `trial_end` d'un abonnement existant (l'audit l'exige).
//    Ce qui se DÉDUIT de la durée (le début de l'essai, la jauge) se lit sur l'abonnement lui-même
//    (`trial_start` chez Stripe), jamais sur la durée du moment : un essai de 7 jours souscrit avant le
//    changement garde ses 7 jours partout.
// JS pur, sans import : l'app (Vite) et le serveur (Node) l'importent tels quels.

export const ESSAI_JOURS = 3;
// La durée d'AVANT (27 oct. → 15 déc. 2026) : seulement pour reconnaître un essai souscrit avant le changement.
export const ESSAI_JOURS_AVANT = 7;
// La métadonnée posée chez Stripe sur l'abonnement (lue par le webhook : l'essai est consommé).
export const ESSAI_METADONNEE = `${ESSAI_JOURS}j`;
const JOUR = 86400e3;

// Le début de l'essai d'un abonnement Stripe (objet `subscription`) : `trial_start` (secondes), sinon null.
export function debutEssaiStripe(sub) {
  const s = sub && Number(sub.trial_start);
  return Number.isFinite(s) && s > 0 ? new Date(s * 1000).toISOString() : null;
}

// La durée d'UN essai, en jours entiers, d'après son début et sa fin LUS (ISO ou ms). Pas lu ⇒ null.
export function dureeEssaiLue(debut, fin) {
  const d = typeof debut === 'number' ? debut : Date.parse(debut || '');
  const f = typeof fin === 'number' ? fin : Date.parse(fin || '');
  if (!Number.isFinite(d) || !Number.isFinite(f) || f <= d) return null;
  return Math.max(1, Math.round((f - d) / JOUR));
}

// Le début d'un essai quand seul sa FIN est lue (la ligne `abonnements` ne garde pas le début).
//   · il reste plus de ESSAI_JOURS jours : l'essai a forcément commencé avant le changement ⇒ fin − 7 j (exact) ;
//   · sinon ce peut être un essai de 3 jours OU la fin d'un essai de 7 jours : rien n'est deviné ⇒ `sur: false`,
//     et `debut` = fin − 3 j, la fenêtre la plus courte possible (tout ce qu'elle contient est DANS l'essai :
//     un compte fait sur elle est un minimum, dit « au moins »).
// Rend { debut (ms), sur: boolean } ou null (fin illisible).
export function debutEssaiDeduit(fin, maintenant = Date.now()) {
  const f = typeof fin === 'number' ? fin : Date.parse(fin || '');
  if (!Number.isFinite(f)) return null;
  if (f - maintenant > ESSAI_JOURS * JOUR) return { debut: f - ESSAI_JOURS_AVANT * JOUR, sur: true };
  return { debut: f - ESSAI_JOURS * JOUR, sur: false };
}
