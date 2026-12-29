// ── LES E-MAILS QUI PROUVENT UN COLIS À RETIRER (28 déc.) ────────────────────
// Julien : « sur les colis à retirer, je veux bien le lien à chaque fois du mail […] le lien du mail qui a
// permis de voir que c'était bien ça. Comme ça, si on a un doute, on vérifie. »
//
// Une ligne de suivi (`email_track_*`) est écrite par PLUSIEURS e-mails du même colis (en route → disponible →
// rappels → retiré) : `emailRecu` n'est que le DERNIER. Chaque preuve garde ici l'identité de l'e-mail qui l'a
// posée — l'id de SA ligne `email_reception_{empreinte du Message-ID}` (api/_lib/accuse-email.js) :
//   · `emailArrivee` : l'e-mail qui a mis le colis « disponible » (le premier ; un rappel ne le remplace pas) ;
//   · `emailCode`    : l'e-mail qui a écrit le code montré (un code plus récent ⇒ SON e-mail ; le même code
//                      répété par un rappel garde le premier) ;
//   · `emailFin`     : l'e-mail qui a dit « retiré » ou « renvoyé ».
// Jamais deviné : un e-mail sans identité (pas de Message-ID, pas de réception) ne pose rien ; la preuve d'avant
// reste seulement si elle prouve encore la même chose (même état, même code). Aucun e-mail n'est lu ici.
// Sans dépendance (ni `node:crypto`) : la relecture de l'app importe aussi ce fichier par api/_lib/achat-arrive-relais.js.
// La même forme que `ID_RECEPTION_RE` (api/_lib/accuse-email.js, src/VoirEmailColis.jsx).
export const ID_RECEPTION_RE = /^email_reception_[0-9a-f]{16,64}$/;

const sur = (v) => (ID_RECEPTION_RE.test(String(v || '')) ? String(v) : null);
const normCode = (c) => String(c == null ? '' : c).toUpperCase().replace(/[\s\u00a0-]+/g, '');
const FIN = new Set(['delivered', 'retour']);

// id : la ligne de réception de CET e-mail (ou null) · prev : la ligne rangée d'avant (ou null)
// statutEmail : l'état que CET e-mail dit (avant toute fusion) · statut : l'état rangé (après fusion)
// codeEmail : le code que CET e-mail écrit · code : le code rangé.
export function preuvesEmailLigne({ id = null, prev = null, statutEmail = '', statut = '', codeEmail = null, code = null } = {}) {
  const p = prev || {};
  const moi = sur(id);
  const out = {};
  // L'ARRIVÉE : tant que le colis est (ou a été) au point, le premier e-mail « disponible » fait foi.
  if (statut === 'available' || FIN.has(statut)) {
    const avant = (p.status === 'available' || FIN.has(p.status)) ? sur(p.emailArrivee) : null;
    const a = avant || (statutEmail === 'available' ? moi : null);
    if (a) out.emailArrivee = a;
  }
  // LE CODE montré : l'e-mail qui l'écrit.
  const c = normCode(code);
  if (c) {
    const k = (normCode(p.code) === c && sur(p.emailCode)) || (normCode(codeEmail) === c ? moi : null);
    if (k) out.emailCode = k;
  }
  // LA FIN : l'e-mail qui l'a dite (le premier de cet état).
  if (FIN.has(statut)) {
    const f = (p.status === statut && sur(p.emailFin)) || (statutEmail === statut ? moi : null);
    if (f) out.emailFin = f;
  }
  return out;
}
