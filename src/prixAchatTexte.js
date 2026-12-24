// Le TEXTE de la demande de prix d'achat (sorti de src/prixAchatVente.js le 24 déc., tel quel) : il appelle
// `rediger` (api/_lib/notif-sortes.js), que l'app ne charge qu'à la demande — laissé dans prixAchatVente.js (chargé
// au démarrage), il y gardait les sortes de notifications et leurs textes (budget-vitesse). Lu par le serveur
// (api/_lib/prix-achat-demande.js).
import { rediger } from '../api/_lib/notif-sortes.js';
import { MAX_GROUPE } from './prixAchatVente.js';

const str = (v) => String(v == null ? '' : v).trim();

// Le texte de la notification (et de la carte) : une vente, ou plusieurs.
// (15 nov.) La règle de rédaction (api/_lib/notif-redaction.js) : « Vendu 62 € · Nike
// Air Max 1 » / « N°215 · touche pour saisir ton prix d'achat. » ; `redaction` le fait
// refaire dans la langue du compte au moment d'envoyer.
export function texteDemande(liste) {
  const l = Array.isArray(liste) ? liste.filter(Boolean) : [];
  if (!l.length) return null;
  const redaction = { sorte: 'prixAchat', ventes: l.slice(0, MAX_GROUPE).map((v) => ({ num: str(v.num), eur: v.eur != null && Number.isFinite(Number(v.eur)) ? Number(v.eur) : null, titre: str(v.titre).slice(0, 80) })) };
  if (l.length > MAX_GROUPE) redaction.ventes.push(...l.slice(MAX_GROUPE).map((v) => ({ num: str(v.num), eur: null, titre: '' })));
  const r = rediger(redaction);
  return r ? { title: r.title, body: r.body, redaction } : null;
}
