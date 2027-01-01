// ═══════════════════════════════════════════════════════════════════════════
// « PREMIERS PAS » — LES LECTURES (15 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Une seule façon de lire les preuves, partagée par la page « Premiers pas » et la carte d'Aujourd'hui (la carte et la
// page disent toujours le même nombre). Aucune écriture. Trois états partout : `undefined` on lit · `null` pas su · lu.
// Tout passe par les lecteurs de toujours (aucune nouvelle requête lourde, jamais `select=data`) :
//   · `useBrancher` (src/brancher/useBrancher.js) : l'extension, sa connexion, les dates de lecture des comptes Vinted,
//     les comptes Leboncoin, Vestiaire et eBay ;
//   · les lignes de Kops : `select=id` seulement ;
//   · les adresses prouvées : la route de toujours (`/api/email-rattacher?mode=preuves`) ;
//   · l'abonnement : la lecture partagée de la coque (`useAbonnementLu`).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { useBrancher } from '../brancher/useBrancher.js';
import { load, enTeteSession, useAbonnementLu, SUPABASE_URL, sbAuth } from '../App.jsx';
import { etatAbonnement } from '../abonnement/etatAbonnement.js';
import { CLE_ROLES_COMPTES } from '../rolesComptes.js';
import { lirePlateformes, CLE_PLATEFORMES } from '../plateformesAffichage.js';
import { MOTIF_LIGNES_TIERS } from '../kopsCapte.js';
import { surRetour } from '../relireAuRetour.js';
import { etapesPremiersPas, etatPremiersPas } from './regle.js';

// Les adresses de réception et leur preuve (la même route que Paramètres → E-mails).
export async function lirePreuvesPremiersPas() {
  try {
    const r = await fetch('/api/email-rattacher?mode=preuves', { headers: { ...enTeteSession() }, cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return j && j.ok ? j : null;
  } catch (_) { return null; }
}
// (28 déc., audit 5.818) Relu au retour sur VRM et au signal de l'extension (src/relireAuRetour.js) : le geste se fait dans un
// AUTRE onglet, l'étape restait « à faire ». Une relecture ratée ne fait pas oublier ce qu'on savait.
function useLu(lire, actif, ext = 'maj') {
  const [v, setV] = React.useState(undefined);
  React.useEffect(() => {
    if (!actif) return undefined;
    let mort = false;
    const tour = (force) => Promise.resolve().then(() => lire(force)).then((x) => { if (!mort) setV((avant) => (x == null ? (avant === undefined ? null : avant) : x)); }, () => { if (!mort) setV((avant) => (avant === undefined ? null : avant)); });
    tour(false);
    const arreter = surRetour(() => tour(true), { ext });
    return () => { mort = true; arreter(); };
  }, [actif]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

// (24 déc., nouvel-utilisateur) La preuve d'un compte Vinted lu : SON dressing, SES ventes ou SES achats (le profil seul ne prouve
// rien). (30 déc., revue onboarding) La règle vit dans src/brancher/compteLu.js (Brancher VRM, le parcours et le voyant la lisent
// aussi) et la lecture est CELLE de `useBrancher` (une seule lecture, plus deux lectures forcées en double à chaque signal).
export { lusCompteVinted as lusDressingVentes } from '../brancher/compteLu.js';
export async function lireKopsUne() {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=like.${MOTIF_LIGNES_TIERS}&select=id&limit=1`, { headers: sbAuth(), cache: 'no-store' });
    if (!r.ok) return null;
    const l = await r.json();
    return Array.isArray(l) ? l : null;
  } catch (_) { return null; }
}
export function usePremiersPas({ comptesVinted, ecarte = () => false, actif = true }) {
  const br = useBrancher({ comptesVinted, ecarte });
  // (30 déc., revue onboarding) Kops : savoir s'il en existe UNE suffit (`limit=1`, plus la pagination de toutes les lignes) ;
  // les e-mails (une fonction serverless) ne se relisent qu'au retour sur l'onglet, jamais à chaque signal de l'extension.
  const kops = useLu(() => lireKopsUne(), actif);
  const emails = useLu(lirePreuvesPremiersPas, actif, false);
  const abo = useAbonnementLu();
  const etapesBr = br.etat && Array.isArray(br.etat.etapes) ? br.etat.etapes : [];
  const plateformes = lirePlateformes(load(CLE_PLATEFORMES, null));
  const faits = {
    brancher: { installer: etapesBr.find((x) => x.cle === 'installer'), connecter: etapesBr.find((x) => x.cle === 'connecter') },
    telephone: !!(br.faits && br.faits.telephone),
    plateformes: plateformes ? plateformes.sites : null,
    vinted: comptesVinted === undefined ? undefined : Array.isArray(comptesVinted) ? comptesVinted.filter((a) => a && !ecarte(String(a.vinted_user_id))) : null,
    roles: load(CLE_ROLES_COMPTES, {}) || {},
    lus: br.lus,
    leboncoin: br.listes ? br.listes.leboncoin : undefined,
    vestiaire: br.listes ? br.listes.vestiaire : undefined,
    ebay: br.listes ? br.listes.ebay : undefined,
    kops,
    emails,
    // (1er janv. 2027) Toutes les offres FERMÉES par le serveur : « Commence ton essai gratuit » serait un geste impossible.
    abonnement: { ...etatAbonnement(abo), ferme: !!(abo && abo.offres && typeof abo.offres === 'object' && Object.keys(abo.offres).length && !Object.values(abo.offres).some((o) => o && o.ouvert)) },
  };
  const etapes = etapesPremiersPas(faits);
  return { ...etatPremiersPas(etapes), faits };
}
