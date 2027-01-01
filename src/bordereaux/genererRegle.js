// ═══════════════════════════════════════════════════════════════════════════
// « GÉNÉRER LE BORDEREAU » SUR LA RANGÉE D'UNE VENTE — la règle (30 déc., lot genbord)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « à côté des ventes où les bordereaux ne sont pas encore générés, je voudrais un bouton où on peut générer le
// bordereau directement depuis l'extension ou depuis VRM si jamais l'extension est connectée. Et si jamais le [réglage]
// généré automatiquement [« Bordereau tout seul »] n'est pas encore appuyé. »
//
// Règle PURE (aucune lecture, aucune langue) : pour UNE vente (son n° de transaction, une identité — §5), que montre le
// bouton et par où part la commande. Une vente = une commande `bordereau` pour CETTE transaction, au nom de SON compte
// (l'extension revérifie : compte de l'onglet `gardeStricte`, 50/h + réserve, 6 par 5 min, pause 403/429, captcha — §3).
//   · un PDF déjà là ⇒ AUCUN bouton « Générer » (c'est « Imprimer ») ;
//   · une génération en vol pour CETTE transaction (la file de l'extension ici, la file « À distance », un envoi en cours)
//     ⇒ « en cours », jamais une seconde demande ;
//   · la porte de l'app (`peutAgir`, src/agir/peutAgir.js, geste `bordereau`) dit non ⇒ bouton ÉTEINT, visible, sa raison ;
//   · elle dit oui : par le pont de CE navigateur (ou le relais du téléphone) quand il a CE compte dans son onglet, sinon
//     par la file « À distance » (`cmd_dist_*`, l'ordinateur allumé qui a CE compte) quand la porte le dit (`voie: distance`).
// Le réglage « Bordereau tout seul » ne change RIEN ici : allumé ou non, le bouton reste (il permet de le faire maintenant).
// Exécuté par scripts/audit-generer-bordereau-ligne.cjs.
// ═══════════════════════════════════════════════════════════════════════════

export const ETAPES_LOCALES_EN_COURS = Object.freeze(['file', 'generation', 'pdf', 'relais-attente', 'relais-pris']);
export const ETAPES_LOCALES_KO = Object.freeze(['echec', 'genere_sans_pdf', 'relais-inconnu']);
// La file « À distance » (src/agir/suivi.js) : ce qui est encore en vol, ce qui est fini.
export const SUIVI_EN_VOL = Object.freeze(['attente', 'pris']);

const txOk = (tx) => /^\d{1,20}$/.test(String(tx == null ? '' : tx));
const uidOk = (u) => /^\d{1,20}$/.test(String(u == null ? '' : u));

// La RANGÉE d'une vente porte-t-elle « Générer » : Vinted seulement (eBay : VRM n'achète jamais d'étiquette, §2.8 ; Leboncoin et
// Vestiaire gardent leur bordereau sur leur site), le geste posé par l'écran (`gestes.generer` : vente à expédier, pas de PDF), et
// AUCUN bordereau prêt ou imprimé (la touche « Imprimer » est alors là, à sa place).
export function ligneGenerable(r) {
  return !!(r && (r.site || 'vinted') === 'vinted' && r.gestes && r.gestes.generer && typeof r.gestes.generer === 'object'
    && typeof r.gestes.imprimerLigne !== 'function' && r.bordereau !== 'pret' && r.bordereau !== 'imprime');
}

// Le PAS d'une génération, pour le libellé et l'animation : file · vinted · pdf · fait.
export function pasDe(jobEtape, suiviEtat) {
  if (jobEtape === 'generation') return 'vinted';
  if (jobEtape === 'pdf') return 'pdf';
  if (jobEtape === 'fait') return 'fait';
  if (suiviEtat === 'pris') return 'vinted';
  if (suiviEtat === 'fait') return 'fait';
  return 'file';
}

// f = {
//   pdf: bool                 — un PDF rangé pour CETTE vente,
//   aGenerer: bool            — la vente est à expédier, sans bordereau (posé par l'écran : `gestes.generer`),
//   uid, tx                   — l'identité (compte Vinted, n° de transaction),
//   verdict                   — la porte (`agirMaintenant('vinted', uid, 'bordereau')`) : { ok, voie, raison… },
//   raisonLocale              — le pont de CE navigateur ne peut pas porter ce geste (pas d'extension, autre compte…) : texte ou '',
//   job                       — l'état local de la commande (`__vmrJobs['bord:uid:tx']`) : { etape, at, vivant } | null,
//   jobVivant                 — vrai si ce job est réellement en cours (`jobEnCours`),
//   suivi                     — la commande « À distance » relue : undefined | null | { etat, raison },
//   suiviId                   — son identifiant (déposée) ou '',
//   envoi                     — un envoi part en ce moment (le toucher n'a pas encore sa réponse),
// }
// Rend { montrer, etat: 'pret'|'grise'|'encours'|'fait'|'echec', voie: 'ici'|'distance'|null, pas, raison: 'porte'|'locale'|null }.
export function decisionGenerer(f) {
  const F = f || {};
  if (F.pdf) return { montrer: false, etat: 'pdf', voie: null, pas: null, raison: null };
  if (!F.aGenerer || !uidOk(F.uid) || !txOk(F.tx)) return { montrer: false, etat: 'rien', voie: null, pas: null, raison: null };
  const job = F.job && typeof F.job === 'object' ? F.job : null;
  const suivi = F.suivi && typeof F.suivi === 'object' ? F.suivi : null;
  // 1. Déjà en vol pour CETTE transaction : jamais une seconde demande.
  if (F.envoi) return { montrer: true, etat: 'encours', voie: null, pas: 'file', raison: null };
  if (job && F.jobVivant && ETAPES_LOCALES_EN_COURS.includes(job.etape)) return { montrer: true, etat: 'encours', voie: 'ici', pas: pasDe(job.etape, null), raison: null };
  if (F.suiviId && (F.suivi === undefined || (suivi && SUIVI_EN_VOL.includes(suivi.etat)))) return { montrer: true, etat: 'encours', voie: 'distance', pas: pasDe(null, suivi ? suivi.etat : 'attente'), raison: null };
  // 2. Fini sans PDF encore relu : « Prêt » (l'écran relit ses bordereaux ; « Imprimer » remplace le bouton).
  if ((job && job.etape === 'fait') || (F.suiviId && suivi && suivi.etat === 'fait')) return { montrer: true, etat: 'fait', voie: null, pas: 'fait', raison: null };
  // 3. La porte d'abord : elle seule dit si un geste peut partir (pas su ⇒ non).
  const v = F.verdict && typeof F.verdict === 'object' ? F.verdict : null;
  const ko = (job && ETAPES_LOCALES_KO.includes(job.etape)) || (F.suiviId && suivi && !SUIVI_EN_VOL.includes(suivi.etat) && suivi.etat !== 'fait');
  if (!v || v.ok !== true) return { montrer: true, etat: 'grise', voie: null, pas: null, raison: 'porte' };
  // 4. Par où : le pont ici quand il a CE compte, sinon la file « À distance » quand la porte la donne.
  const voie = !F.raisonLocale ? 'ici' : v.voie === 'distance' ? 'distance' : null;
  if (!voie) return { montrer: true, etat: 'grise', voie: null, pas: null, raison: 'locale' };
  return { montrer: true, etat: ko ? 'echec' : 'pret', voie, pas: null, raison: null };
}

// Le toucher : rend la commande à déposer, ou null (rien ne part). La SEULE forme : une transaction, son compte.
export function commandeGenerer(d, { uid, tx }) {
  if (!d || !d.montrer || !(d.etat === 'pret' || d.etat === 'echec') || !d.voie) return null;
  if (!uidOk(uid) || !txOk(tx)) return null;
  return d.voie === 'ici'
    ? { voie: 'ici', cmd: { cmd: 'bordereau', uid: String(uid), tx: String(tx) } }
    : { voie: 'distance', geste: { site: 'vinted', compte: String(uid), geste: 'bordereau', distGeste: 'bordereau', args: { tx: String(tx) } } };
}
