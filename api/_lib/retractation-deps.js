// Les vrais branchements de la rétractation en ligne (api/_lib/retractation.js) : l'accusé par le cycle des e-mails (registre
// `cycle_mails`, une fois par demande), l'horloge. Partagés par la route (api/compte.js) et le cron du matin (api/ship-reminders.js).
import { envoyerCycle, depsReelles, nomOffre } from './cycle-mails.js';
import { tm, langueMail, dateMail, eurosMail } from './mail-textes.js';

const quand = (iso, L, heure) => dateMail(Date.parse(iso), L, { day: 'numeric', month: 'long', year: 'numeric', ...(heure ? { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' } : {}) });
export function recapDemande(d, langue) {
  const L = langueMail(langue);
  return { nom: d.nom, contrat: nomOffre(d.offre), commande: d.souscrit ? quand(d.souscrit, L) : '', recue: quand(d.at, L, true), montant: d.calcul ? eurosMail(d.calcul.rendre / 100, L) : tm(L, 'rt.pasSu') };
}
export function depsRetractation(reels) {
  return { maintenant: () => Date.now(),
    envoyerAccuse: async (owner, d) => {
      const deps = depsReelles(); const adr = await deps.adresse(owner).catch(() => null);
      return envoyerCycle({ owner, type: 'retractation', cle: `retractation:${d.id}`, vars: { recap: recapDemande(d, adr && adr.langue) }, deps: { ...deps, adresse: async () => adr } });
    }, ...reels };
}
