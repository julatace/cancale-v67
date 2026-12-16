// ═══════════════════════════════════════════════════════════════════════════
// « COMBIEN JE DÉCLARE ? » — LA RÈGLE DE LA PAGE PUBLIQUE (15 déc. 2026, vrm.center/combien-je-declare)
// ═══════════════════════════════════════════════════════════════════════════
// Une calculette sans compte : ce qu'on touche selon le site, les seuils DAC7 par plateforme, et pour un
// micro-entrepreneur (achat-revente) le chiffre d'affaires, les cotisations URSSAF et les seuils de l'année.
//
// ⚠️ AUCUNE RÈGLE N'EST ÉCRITE ICI. Chaque chiffre vient de la règle de l'app, IMPORTÉE telle quelle (la page est un
//    morceau du même paquet : rien n'est recopié, donc rien ne peut diverger) :
//      · ce que dit et calcule chaque statut : `profilFiscal` (src/profilFiscal.js) — le statut n'est JAMAIS deviné
//        (aucun choisi ⇒ rien calculé ; « je ne sais pas » ⇒ l'aide neutre et les pages officielles) ;
//      · les frais par site : `fraisVintedSelon`, `FRAIS_LEBONCOIN`, `toucheSur`, `SOURCES_FRAIS` (src/ouVendre.js) —
//        eBay et Vestiaire n'ont AUCUN barème vérifié (pages jamais ouvertes) : non calculés, DITS, sans rien demander
//        (15 déc., Julien : « ça ne doit pas demander le relevé » — aucun champ « reçu d'après ton relevé ») ;
//      · DAC7 : `verdictDac7` (src/seuilsAnnee.js, 30 ventes ou plus de 2 000 €, en centimes) ;
//      · les cotisations : `aPayerUrssaf`, `tauxDe` (api/_lib/urssaf-regle.js — la copie de src/App.jsx REFABRIQUÉE par
//        `node scripts/audit-rappel-urssaf.cjs --recopie`, la même que le serveur) ; le taux par défaut est le taux
//        composé de l'achat-revente (`tauxMicro`, src/profilFiscal.js), modifiable ;
//      · les seuils de l'année : `jaugeSeuils` (src/microEntreprise.js) — 203 100 € · TVA 85 000 € / 93 500 € (2026,
//        vérifiés) ; une année sans seuils vérifiés ⇒ rien comparé.
//    scripts/audit-combien-declare.cjs compare cette page aux règles de l'app sur des cas, et refuse tout nombre de
//    seuil ou de taux écrit dans la page.
// Le CA d'un micro-entrepreneur suit l'app : l'argent que le vendeur REÇOIT (ce qu'il « touche »). Un site dont on ne
// sait pas ce qu'il reçoit fait du total un MINIMUM (« au moins »), le site NOMMÉ — jamais compté à 0 en silence.
// Module PUR : aucune lecture, aucune écriture, aucun envoi. Ce qui est saisi ne quitte pas la page.
// ═══════════════════════════════════════════════════════════════════════════
// (16 déc.) `?copie-page` : la page emporte SA copie de ces fichiers de l'app (mêmes sources), App garde les siens
// (vite.config.js, `copiePage`).
import { profilFiscal, tauxMicro, detailTaux, SOURCES_OFFICIELLES } from '../profilFiscal.js?copie-page';
import { SITES_OU_VENDRE, SOURCES_FRAIS, FRAIS_LEBONCOIN, fraisVintedSelon, toucheSur, centimesPrix } from '../ouVendre.js?copie-page';
import { DAC7, verdictDac7 } from '../seuilsAnnee.js?copie-page';
import { jaugeSeuils, seuilsDe } from '../microEntreprise.js?copie-page';
import { valeurSue } from '../sommeConnue.js?copie-page';
import { aPayerUrssaf, tauxDe, TAUX_URSSAF_DEFAUT } from '../../api/_lib/urssaf-regle.js?copie-page';

export { DAC7, SOURCES_FRAIS, SOURCES_OFFICIELLES, TAUX_URSSAF_DEFAUT, SITES_OU_VENDRE as SITES };

// Les pages officielles des seuils (citées par src/microEntreprise.js, lues le 29 oct. 2026) : citées, jamais lues par le code.
export const SOURCES_SEUILS = Object.freeze([
  Object.freeze({ cle: 'cd.src.plafond', url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F32353' }),
  Object.freeze({ cle: 'cd.src.tva', url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F21746' }),
]);

// Les choix de la page : trois statuts de l'app, plus « je ne sais pas » (rien n'est choisi pour lui).
export const STATUTS = Object.freeze(['particulier', 'micro', 'societe', 'inconnu']);

// Les taux proposés d'un toucher (achat-revente) : composés par la règle de l'app, jamais écrits ici.
export const TAUX_PROPOSES = Object.freeze([
  Object.freeze({ id: 'standard', taux: tauxMicro({ activite: 'vente' }) }),
  Object.freeze({ id: 'liberatoire', taux: tauxMicro({ activite: 'vente', liberatoire: true }) }),
  Object.freeze({ id: 'acre', taux: tauxMicro({ activite: 'vente', acre: 'avant' }) }),
  Object.freeze({ id: 'acreApres', taux: tauxMicro({ activite: 'vente', acre: 'apres' }) }),
]);
export const detailTauxStandard = () => detailTaux({ activite: 'vente' });

// Les comptes Vinted qu'un vendeur peut désigner (le type de SON compte, jamais deviné).
export const COMPTES_VINTED = Object.freeze(['particulier', 'pro']);
// Les frais d'un site, selon le statut choisi. Vinted : compte particulier ⇒ aucune commission (mesuré par l'app) ;
// un micro-entrepreneur ou une société peut vendre sur un compte particulier ou Pro : c'est SON choix (`compteVinted`) ;
// rien de choisi ⇒ pas su (« pas su » ne vaut pas « oui »), jamais supposé particulier.
export function fraisDuSite(site, statut, compteVinted = null) {
  if (site === 'vinted') return fraisVintedSelon(statut === 'particulier' ? 'particulier' : COMPTES_VINTED.includes(compteVinted) ? compteVinted : null);
  if (site === 'leboncoin') return FRAIS_LEBONCOIN;
  return { regle: 'inconnu', raison: 'nonVerifie' };
}

// Une saisie → valeur, ou `vide`, ou `erreur` (jamais devinée).
const VIDE = Object.freeze({ vide: true });
const ERREUR = Object.freeze({ erreur: true });
export function lireNombre(s) {
  const t = String(s == null ? '' : s).replace(/[\s  ]/g, '');
  if (!t) return VIDE;
  return /^\d{1,6}$/.test(t) ? { v: Number(t) } : ERREUR;
}
export function lireMontant(s) {
  const t = String(s == null ? '' : s).trim();
  if (!t) return VIDE;
  const c = centimesPrix(t);
  if (c != null) return { v: c };
  return valeurSue(t) === 0 ? { v: 0 } : ERREUR;
}
export function lireTaux(s) {
  const v = valeurSue(s);
  // `tauxDe` borne le taux (0 à 50 %) en remettant le défaut : une saisie hors bornes n'est PAS ce défaut, elle est dite.
  return v != null && tauxDe(String(v)) === v ? { v } : ERREUR;
}

// LA RÈGLE. `saisie` : { statut, sites: { [site]: { n, montant } }, taux, compteVinted }. Aucun « reçu » saisi : ce qu'on touche
// vient du barème vérifié du site, sinon il est dit non calculé (le site nommé, le total « au moins »).
export function calculDeclare({ statut = null, sites = {}, taux = '', compteVinted = null, maintenant = new Date() } = {}) {
  const annee = maintenant.getFullYear();
  const regime = statut === 'inconnu' || !STATUTS.includes(statut) ? null : statut;
  const profil = profilFiscal({ regime, inconnu: statut === 'inconnu', options: { activite: 'vente' }, annee });
  const lignes = SITES_OU_VENDRE.map((site) => {
    const s = sites[site] || {};
    const n = lireNombre(s.n), m = lireMontant(s.montant);
    const utilise = !n.vide || !m.vide;
    const frais = fraisDuSite(site, regime, compteVinted);
    let touche = null;
    if (utilise) {
      const t = m.v != null && m.v > 0 ? toucheSur(m.v, frais) : null;
      if (m.v === 0) touche = { etat: 'connu', cTouche: 0 };
      else if (t && t.etat !== 'inconnu') touche = { etat: t.etat, cTouche: t.cTouche, cFrais: t.cFrais };
      else touche = { etat: 'inconnu', cTouche: null, raison: m.v == null ? 'montant' : frais.raison || 'pasLu' };
    }
    // DAC7 : sur le nombre de ventes et leur montant (le prix, comme l'app) ; une moitié manquante ⇒ jamais « sous ».
    const dac7 = utilise && (n.v != null || m.v != null)
      ? verdictDac7({ n: n.v || 0, centimes: m.v || 0, manque: n.v == null || m.v == null })
      : null;
    return { site, utilise, n: n.v == null ? null : n.v, frais, touche, dac7, erreurs: { n: !!n.erreur, montant: !!m.erreur } };
  });
  const utilises = lignes.filter((l) => l.utilise);
  const erreur = lignes.some((l) => l.erreurs.n || l.erreurs.montant);

  // Le chiffre d'affaires d'un micro-entrepreneur : ce qu'il reçoit, sites connus ; les autres NOMMÉS.
  let urssaf = null, seuils = null;
  if (profil.cotisations && utilises.length) {
    const connus = utilises.filter((l) => l.touche && l.touche.cTouche != null);
    const manquent = utilises.filter((l) => !l.touche || l.touche.cTouche == null).map((l) => l.site);
    const cts = connus.reduce((a, l) => a + l.touche.cTouche, 0);
    const ca = connus.length ? cts / 100 : null;
    const tx = lireTaux(taux === '' || taux == null ? String(TAUX_PROPOSES[0].taux) : taux);
    urssaf = { ca, partiel: manquent.length > 0, manquent, taux: tx.v != null ? tx.v : null, tauxErreur: !!tx.erreur,
      aPayer: ca != null && tx.v != null ? aPayerUrssaf(ca, tx.v) : null };
    if (ca != null && seuilsDe(annee, 'vente')) {
      const ligne = { mois: [{ ym: `${annee}-01`, ca }], nonComptees: manquent.length ? { n: manquent.length, par: Object.fromEntries(manquent.map((s) => [`${s}|page`, 1])) } : undefined };
      const j = jaugeSeuils({ ligne, now: maintenant, activite: 'vente' });
      if (j) seuils = { annee: j.annee, partiel: j.partiel, ca: j.ca, plafond: { seuil: j.plafond.seuil, pct: j.plafond.pct, etat: j.plafond.etat },
        tva: { seuil: j.tva.seuil, majore: j.tva.majore, pct: j.tva.pct, etat: j.tva.etat } };
    }
  }
  return { annee, statut: STATUTS.includes(statut) ? statut : null, profil, lignes, utilises: utilises.length, erreur, urssaf, seuils,
    seuilsAnnee: !!seuilsDe(annee, 'vente') };
}
