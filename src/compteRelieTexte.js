// Le TEXTE de la notification « compte relié » (sorti de src/compteRelie.js le 24 déc., tel quel) : il appelle
// `rediger` (api/_lib/notif-sortes.js), que l'app ne charge qu'à la demande. Laissé dans compteRelie.js, il faisait
// partir les sortes de notifications et leurs textes (~10 Ko compressés) avec l'écran « Compte relié », ouvert dès
// Annonces et Messages (budget-vitesse). Lu par le serveur (api/_lib/compte-relie.js) et les aperçus.
import { rediger } from '../api/_lib/notif-sortes.js';

// ── LA NOTIFICATION ─────────────────────────────────────────────────────────
// `comptes` : [{ plateforme, nom, id }]. (15 nov., capture de Julien : « n° 37451417
// est relié à VRM ») Le compte se nomme par SON pseudo quand il est connu, sinon par
// sa plateforme (« Ton compte Vestiaire est relié ») — JAMAIS par son identifiant.
// Le texte vient de la règle de rédaction (api/_lib/notif-redaction.js) ; `redaction`
// le fait refaire dans la langue du compte au moment d'envoyer.
export function texteCompteRelie(comptes) {
  const l = (Array.isArray(comptes) ? comptes : []).filter(Boolean)
    .map((c) => ({ plateforme: String(c.plateforme || ''), nom: c.plateforme === 'ebay' && c.id === 'principal' && !c.nom ? '' : String(c.nom || '') }));
  if (!l.length) return null;
  const redaction = { sorte: 'compteRelie', comptes: l };
  const r = rediger(redaction);
  return r ? { title: r.title, body: r.body, redaction } : null;
}
