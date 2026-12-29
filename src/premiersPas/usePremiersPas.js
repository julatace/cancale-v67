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
import { load, lireTout, enTeteSession, useAbonnementLu, lireCapturesDetail } from '../App.jsx';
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
function useLu(lire, actif) {
  const [v, setV] = React.useState(undefined);
  React.useEffect(() => {
    if (!actif) return undefined;
    let mort = false;
    const tour = (force) => Promise.resolve().then(() => lire(force)).then((x) => { if (!mort) setV((avant) => (x == null ? (avant === undefined ? null : avant) : x)); }, () => { if (!mort) setV((avant) => (avant === undefined ? null : avant)); });
    tour(false);
    const arreter = surRetour(() => tour(true));
    return () => { mort = true; arreter(); };
  }, [actif]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

// (24 déc., nouvel-utilisateur — audit : « onglet vinted.fr ✓ constaté » sans extension) La preuve d'un onglet vinted.fr ouvert
// pour un compte est une lecture de SON dressing, de SES ventes ou de SES achats : le profil seul (vu une fois, `harvest_*_profile`) ne prouve
// pas que l'extension lit ce compte. `{ uid: ms }` · undefined on lit · null pas su (la même forme que `lus`).
export function lusDressingVentes(d) {
  if (!d || typeof d !== 'object') return null;
  const out = {};
  for (const m of [d.annonces, d.ventes, d.achats]) if (m && typeof m === 'object') for (const [k, v] of Object.entries(m)) { const t = Number(v); if (t > 0 && (!out[k] || t > out[k])) out[k] = t; }
  return out;
}
export function usePremiersPas({ comptesVinted, ecarte = () => false, actif = true }) {
  const br = useBrancher({ comptesVinted, ecarte });
  const kops = useLu(() => lireTout(`id=like.${MOTIF_LIGNES_TIERS}&select=id`).then((l) => (Array.isArray(l) ? l : null)), actif);
  const emails = useLu(lirePreuvesPremiersPas, actif);
  const lusVinted = useLu((force) => lireCapturesDetail(force ? { force: true } : undefined).then(lusDressingVentes), actif);
  const abo = useAbonnementLu();
  const etapesBr = br.etat && Array.isArray(br.etat.etapes) ? br.etat.etapes : [];
  const plateformes = lirePlateformes(load(CLE_PLATEFORMES, null));
  const faits = {
    brancher: { installer: etapesBr.find((x) => x.cle === 'installer'), connecter: etapesBr.find((x) => x.cle === 'connecter') },
    telephone: !!(br.faits && br.faits.telephone),
    plateformes: plateformes ? plateformes.sites : null,
    vinted: comptesVinted === undefined ? undefined : Array.isArray(comptesVinted) ? comptesVinted.filter((a) => a && !ecarte(String(a.vinted_user_id))) : null,
    roles: load(CLE_ROLES_COMPTES, {}) || {},
    lus: lusVinted,
    leboncoin: br.listes ? br.listes.leboncoin : undefined,
    vestiaire: br.listes ? br.listes.vestiaire : undefined,
    ebay: br.listes ? br.listes.ebay : undefined,
    kops,
    emails,
    abonnement: etatAbonnement(abo),
  };
  const etapes = etapesPremiersPas(faits);
  return { ...etatPremiersPas(etapes), faits };
}
