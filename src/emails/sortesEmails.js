// ═══════════════════════════════════════════════════════════════════════════
// « TES E-MAILS » — CE QUE VRM PEUT T'ENVOYER PAR E-MAIL (24 déc. 2026, proposition 251)
// ═══════════════════════════════════════════════════════════════════════════
// Sur le modèle de « Tes notifications » (src/notifications/ChoixNotifs.jsx) : chaque sorte d'e-mail, son APERÇU (le sujet
// tel qu'il arrive dans sa boîte, tiré des VRAIS textes des e-mails, api/_lib/mail-textes.js, dans sa langue, sur des
// valeurs d'exemple) et, pour les facultatifs, l'interrupteur — celui de toujours (routes `?mode=bilan-mois`,
// `?mode=bilan-semaine-mail`, `?mode=relances` d'api/compte.js : le serveur les lit avant d'envoyer).
//   · AU CHOIX : le résumé du mois, « Ta semaine », les conseils (essai, inscription, relances). UN par jour au plus
//     (api/_lib/mails-jour.js) : le suivant attend le lendemain.
//   · TOUJOURS ENVOYÉS : l'abonnement et les paiements, les reçus, la sécurité, la preuve d'adresse, l'effacement des
//     données — la loi ou la sécurité de SON compte les exige ; aucun interrupteur, la raison est dite.
// Pur : aucune lecture ; scripts/audit-propositions-251.cjs vérifie que chaque sujet existe dans les cinq langues.
// ═══════════════════════════════════════════════════════════════════════════

export const SORTES_EMAILS = Object.freeze([
  { id: 'mois', groupe: 'choix', reglage: 'mois', sujet: 'bilan.sujet', vars: ['deMois'] },
  { id: 'semaine', groupe: 'choix', reglage: 'semaine', sujet: 'sem.sujet', vars: [] },
  { id: 'conseils', groupe: 'choix', reglage: 'conseils', sujet: 'j3.sujetManque', vars: [] },
  { id: 'abonnement', groupe: 'toujours', sujet: 'e3.sujet', vars: ['date'] },
  { id: 'paiement', groupe: 'toujours', sujet: 'i0.sujet', vars: [] },
  { id: 'recu', groupe: 'toujours', sujet: 'ok.sujet', vars: [] },
  { id: 'securite', groupe: 'toujours', sujet: null, vars: [] },
  { id: 'adresse', groupe: 'toujours', sujet: 'preuve.sujet', vars: [] },
  { id: 'donnees', groupe: 'toujours', sujet: 'inactif.sujet', vars: ['quand'] },
]);
export const sortesDuGroupe = (g) => SORTES_EMAILS.filter((s) => s.groupe === g);

// Les valeurs d'exemple d'un aperçu (jamais une donnée du vendeur) : le mois dernier, une date dans 3 jours, dans 30 jours.
export function varsExemple(langue = 'fr', maintenant = Date.now()) {
  const loc = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' }[langue] || 'fr-FR';
  const d = new Date(maintenant);
  const moisDernier = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 15));
  let mois = '';
  try { mois = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(moisDernier); } catch (_) { mois = ''; }
  const deMois = langue === 'fr' ? ((/^[aeiouyàâéèêîôû]/i.test(mois) ? 'd’' : 'de ') + mois) : mois;
  const jour = (j) => { try { return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }).format(new Date(maintenant + j * 864e5)); } catch (_) { return ''; } };
  return { deMois, date: jour(3), quand: jour(30) };
}

// Le sujet d'une sorte, dans une langue, par la fonction `tm` des e-mails (passée : l'écran la charge à la demande).
export function sujetDe(sorte, tm, langue = 'fr', maintenant = Date.now()) {
  if (!sorte || !sorte.sujet || typeof tm !== 'function') return null;
  const v = varsExemple(langue, maintenant);
  const s = tm(langue, sorte.sujet, v);
  return s ? String(s).replace(/\s+/g, ' ').trim() : null;
}
