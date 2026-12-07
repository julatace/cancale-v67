// api/_lib/bilan-coherence.js
// ════════════════════════════════════════════════════════════════════════════
// LE GARDE-FOU DES BILANS (7 déc. — Julien, photo de l'e-mail « Ta semaine » du lundi : Ventes « — », Vendu « — »,
// Bénéfice « — » à côté de « Colis à envoyer 4 » : « ce genre d'erreur n'est pas possible à ce stade »).
// ════════════════════════════════════════════════════════════════════════════
// UN BILAN (e-mail « Ta semaine », e-mail du mois, notification du dimanche) qui dirait « — » / « pas su » pour les
// VENTES alors qu'une autre lecture PROUVE une activité ne part pas :
//   · « — » pour les ventes = `pas-su`, ou `partiel` avec 0 vente lue (le texte écrit « — ») ;
//   · une activité prouvée = des colis à envoyer (la règle de Colis et du widget) OU des e-mails de vente reçus dans
//     la fenêtre (comptes liés et gardés : `vendu.mailsVente`, api/_lib/bilan-semaine.js).
// Il est RETENU (rien d'envoyé, la clé de la période n'est PAS prise : il repart au passage suivant, dès qu'il est
// cohérent), et NOTÉ dans `vrm_bilans_retenus` (une entrée par bilan) que le contrôle de nuit lit
// (api/_lib/controle-nuit.js, contrôle `bilan-retenu`, « Tout va bien ? »). Envoyé ⇒ son entrée est levée.
// Rien n'est inventé : le garde-fou ne remplace aucun chiffre, il empêche seulement d'envoyer un « — » faux.
// Module pur, sauf `noterRetenu`/`leverRetenu` qui reçoivent leurs fonctions de lecture et d'écriture.
export const ID_RETENUS = 'vrm_bilans_retenus';
export const QUOI_BILANS = ['semaine-mail', 'mois-mail', 'semaine-notif'];
// Une entrée plus vieille ne dit plus rien de cette semaine (la période suivante a son propre passage).
export const RETENU_VIE_MS = 8 * 86400000;

const entier = (x) => (Number.isFinite(Number(x)) && Number(x) > 0 ? Math.floor(Number(x)) : 0);

// Les ventes s'écriraient « — » (le texte de `lignesSemaine`, `texteBilan`, `texteBilanMois`).
export function ventesAffichentRien(vendu) {
  if (!vendu || typeof vendu !== 'object') return true;
  if (vendu.etat === 'pas-su') return true;
  return vendu.etat === 'partiel' && !(Number(vendu.n) > 0);
}

// `vendu` : `calculerBilan(...).vendu` ; `colis` : le nombre de colis à envoyer (ou null = pas su).
// Rend null (cohérent) ou { raison, colis, mails }.
export function incoherenceVentes({ vendu, colis = null } = {}) {
  if (!ventesAffichentRien(vendu)) return null;
  const c = entier(colis), m = entier(vendu && vendu.mailsVente);
  if (!c && !m) return null;
  return { raison: c ? 'ventes-vides-avec-colis' : 'ventes-vides-avec-e-mails', colis: c, mails: m };
}

// La phrase du cron (aucun montant, aucun nom).
export const raisonRetenue = (inc) => `retenu : ventes « — » alors que ${inc.colis ? `${inc.colis} colis à envoyer` : `${inc.mails} e-mail(s) de vente`} — réessai au prochain passage`;

// Note (lire-fusionner-réécrire, §5) : une lecture ratée n'écrit RIEN. `lire(id)` : objet · null · undefined (pas su).
export async function noterRetenu({ lire, ecrire, quoi, periode, inc, maintenant = Date.now() }) {
  if (!QUOI_BILANS.includes(quoi) || !inc) return false;
  try {
    const avant = await lire(ID_RETENUS);
    if (avant === undefined) return false;
    const b = avant && typeof avant === 'object' && avant.bilans && typeof avant.bilans === 'object' ? avant.bilans : {};
    const bilans = { ...b, [quoi]: { periode: String(periode || ''), at: new Date(maintenant).toISOString(), raison: inc.raison, colis: inc.colis, mails: inc.mails } };
    return !!(await ecrire(ID_RETENUS, { bilans }));
  } catch (_) { return false; }
}
export async function leverRetenu({ lire, ecrire, quoi }) {
  try {
    const avant = await lire(ID_RETENUS);
    if (!avant || typeof avant !== 'object' || !avant.bilans || !avant.bilans[quoi]) return false;
    const bilans = { ...avant.bilans };
    delete bilans[quoi];
    return !!(await ecrire(ID_RETENUS, { bilans }));
  } catch (_) { return false; }
}

// Les bilans retenus encore actuels (pour le contrôle de nuit) : la liste de leurs clés. `row` illisible ⇒ null.
export function bilansRetenus(row, maintenant = Date.now()) {
  if (row === undefined) return null;
  const b = row && typeof row === 'object' && row.bilans && typeof row.bilans === 'object' ? row.bilans : {};
  return QUOI_BILANS.filter((q) => {
    const x = b[q];
    const t = x && Date.parse(String(x.at || ''));
    return Number.isFinite(t) && maintenant - t >= 0 && maintenant - t < RETENU_VIE_MS;
  });
}
