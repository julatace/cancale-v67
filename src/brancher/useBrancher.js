// ═══════════════════════════════════════════════════════════════════════════
// « BRANCHER VRM » — LES LECTURES (1er déc., lot brancher-vrm)
// ═══════════════════════════════════════════════════════════════════════════
// Une seule façon de lire ce qu'il faut pour dire l'état du branchement, partagée par la page « Brancher VRM »
// (src/extension/EcranExtension.jsx) et « Mes comptes » (src/aDistance/EcranADistance.jsx). Toutes les lectures sont
// celles qu'avait déjà la page Extension (projections scalaires, jamais `select=data`) ; aucune écriture.
// Trois états partout : `undefined` (on lit) · `null` (pas su) · valeur lue.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { pageExtension } from '../extension/peutFaire.js';
import { etatBrancher } from './etatBrancher.js';
import { lignesServeur } from '../ordinateurServeur.js';
import { useLignesActions } from '../JaugeActions.jsx';
import { jaugeDuCompte } from '../jaugeActions.js';
import { etatArret } from '../arretTout.js';
import { useReglageDiscretion } from '../Discretion.jsx';
import { CLE_DISCRETION } from '../discretion.js';
import { SUPABASE_URL, sbAuth, load, lireCapturesDetail, useComptesAutresSites, faitsExtensionApp, useExtVivante, useSansSouris, useComptesExclus } from '../App.jsx';
import { nomCompteLie } from '../comptesLies.js';
import { lirePlateformes, CLE_PLATEFORMES } from '../plateformesAffichage.js';
import { signalFrais } from '../aDistance.js';
import { surRetour } from '../relireAuRetour.js';
import { relireSiVisible } from '../rythmeLectures.js';
import { estExclu } from '../../api/_lib/comptes-exclus.js';
import { lusCompteVinted } from './compteLu.js';

const NOMS_NAV = { chrome: 'Chrome', edge: 'Edge', opera: 'Opera', firefox: 'Firefox', orion: 'Orion', brave: 'Brave' };
const NOMS_SYS = { mac: 'Mac', windows: 'Windows', linux: 'Linux', iphone: 'iPhone', ipad: 'iPad', android: 'Android', chromeos: 'Chromebook' };

// Les navigateurs du compte (`ext_appareil_*`) : `undefined` on lit · `null` pas su · liste.
export function useAppareils(actif = true) {
  const [v, setV] = React.useState(undefined);
  React.useEffect(() => {
    if (!actif) return undefined;
    let mort = false;
    const lire = () => fetch(`${SUPABASE_URL}/rest/v1/app_data?id=like.ext_appareil_*&select=id,ver:data->>ver,atMs:data->>atMs,nav:data->appareil->>nav,sys:data->appareil->>systeme,vus:data->vus&order=meta->>atMs.desc.nullslast,id.asc&limit=30`, { headers: sbAuth(), cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null)
      // (30 déc., revue onboarding) Une relecture ratée ne fait pas oublier la liste déjà lue (comme `usePresencesServeur`).
      .then((rows) => { if (mort) return; setV((avant) => (!Array.isArray(rows) ? (avant === undefined ? null : avant) : rows.map((x) => ({ id: String(x.id || '').replace(/^ext_appareil_/, ''), ver: String(x.ver || ''), atMs: Number(x.atMs) || 0,
        nom: [NOMS_NAV[x.nav] || '', NOMS_SYS[x.sys] || ''].filter(Boolean).join(' · '), vus: x.vus && typeof x.vus === 'object' ? x.vus : {} })).filter((x) => x.atMs > 0))); });
    lire();
    const stop = relireSiVisible(lire, 120000);   // (30 déc.) onglet caché ⇒ rien n'est relu
    return () => { mort = true; stop(); };
  }, [actif]);
  return v;
}
// La fraîcheur des lectures Vinted (`harvest_*`) : `undefined` · `null` · { uid: ms }.
export function useLectures(actif = true) {
  const [v, setV] = React.useState(undefined);
  React.useEffect(() => { if (!actif) return undefined; let mort = false;
    const pas = () => { if (!mort) setV((avant) => (avant === undefined ? null : avant)); };
    // (30 déc., revue onboarding) UNE règle « compte lu » (./compteLu.js) : annonces, ventes ou achats — le profil seul ne prouve
    // rien. Et sans `force` : le memo est déjà oublié à chaque signal de l'extension, `force` cassait seulement le partage.
    const tour = () => lireCapturesDetail().then((d) => { if (!mort) { const l = d ? lusCompteVinted(d) : null; if (l) setV(l); else pas(); } }).catch(pas);
    tour();
    const arreter = surRetour(() => tour(), { ext: 'maj' });   // (28 déc.) relu au retour sur VRM : le geste se fait dans un autre onglet
    return () => { mort = true; arreter(); }; }, [actif]);
  return v;
}
export function useMaintenant(ms = 20000) {
  const [t, setT] = React.useState(() => Date.now());
  React.useEffect(() => { const m = setInterval(() => setT(Date.now()), ms); return () => clearInterval(m); }, [ms]);
  return t;
}

// Les profils du « Mode ordinateur allumé » (`presence_*`, projection) : `undefined` · `null` · liste.
// (Déplacé de src/serveur/EcranServeur.jsx, inchangé : une relecture ratée ne fait pas oublier la précédente.)
export const SELECT_SERVEUR = 'id,atMs:meta->>atMs,ver:meta->>ver,appareil:data->appareil,serveur:data->serveur';
const tempsSrv = () => Object.assign({ relire: 15000 }, (typeof window !== 'undefined' && window.__VRM_SRV_TEMPS) || {});
export function usePresencesServeur(base = `${SUPABASE_URL}/rest/v1`, entetes = sbAuth, actif = true) {
  const [v, setV] = React.useState(undefined);
  const lire = React.useCallback(() => {
    fetch(`${base}/app_data?id=like.presence_*&select=${SELECT_SERVEUR}&order=id.asc&limit=20`, { headers: entetes(), cache: 'no-store', signal: signalFrais() })
      .then((r) => (r.ok ? r.json() : null)).then((x) => setV((avant) => (Array.isArray(x) ? x.map((p) => ({ ...p, id: String(p.id || '').replace(/^presence_/, '') })) : avant === undefined ? null : avant)))
      .catch(() => setV((avant) => (avant === undefined ? null : avant)));
  }, [base, entetes]);
  React.useEffect(() => { if (!actif) return undefined; lire(); return relireSiVisible(lire, tempsSrv().relire); }, [lire, actif]);   // (30 déc.) onglet caché ⇒ rien n'est relu
  React.useEffect(() => {
    if (!actif) return undefined;
    let t = null;
    const f = (e) => { const id = String((e && e.detail && e.detail.id) || ''); if (id.startsWith('presence_') && !t) t = setTimeout(() => { t = null; lire(); }, 200); };
    window.addEventListener('vrm:ligne', f);
    return () => { window.removeEventListener('vrm:ligne', f); if (t) clearTimeout(t); };
  }, [lire, actif]);
  return v;
}

// TOUT l'état du branchement. `comptesVinted` : la table `vinted_accounts` (undefined = on lit, null = pas lue) ;
// `ecarte(uid)` : un compte Vinted retiré de ses totaux n'est ni montré ni compté (« ne plus lui parler des comptes retirés »).
// `faitsForces` : les faits d'un banc (la page Extension les acceptait déjà).
export function useBrancher({ comptesVinted, ecarte = () => false, faitsForces = null }) {
  useExtVivante();
  const sansSouris = useSansSouris();
  const maintenant = useMaintenant();
  const appareils = useAppareils(true);
  const lus = useLectures(true);
  const [rows] = useLignesActions('', true);
  const [autresSites, relireAutres] = useComptesAutresSites(true);
  const [reg, ecrire] = useReglageDiscretion();
  const presences = usePresencesServeur();
  // (30 déc., revue onboarding) La sélection des comptes vaut pour TOUS les sites : un compte Leboncoin, Vestiaire ou eBay retiré de
  // ses totaux (Mes comptes, `vrm_comptes_exclus`) n'est ni montré ni compté — ni ici, ni dans Premiers pas (mêmes `listes`).
  const [exclus] = useComptesExclus();
  const ecarteSite = (site, id) => (site === 'vinted' ? !!ecarte(String(id)) : estExclu(exclus, site, id));
  const garder = (site) => (l) => (Array.isArray(l) ? l.filter((c) => c && !ecarteSite(site, site === 'ebay' ? c.ref : c.id)) : l);

  const liste = Array.isArray(comptesVinted) ? comptesVinted.filter((a) => a && a.vinted_user_id != null && !ecarte(String(a.vinted_user_id))) : [];
  const vinted = liste.map((a) => ({ id: String(a.vinted_user_id), nom: String(a.login || '') }));
  const lbcL = garder('leboncoin')(autresSites ? autresSites.leboncoin : undefined);
  const vcL = garder('vestiaire')(autresSites ? autresSites.vestiaire : undefined);
  // Leboncoin : LU = « Mes annonces » lues (`annoncesLues`) — une session vue ne suffit pas (la règle de Premiers pas, ./compteLu.js).
  const lbc = Array.isArray(lbcL) ? lbcL.map((c) => ({ id: c.id, nom: nomCompteLie(c), ouvert: !!c.ouvert, lu: c.annoncesLues !== undefined ? c.annoncesLues : c.lu, annoncesLues: c.annoncesLues })) : [];
  const vc = Array.isArray(vcL) ? vcL.map((c) => ({ id: c.id, nom: nomCompteLie(c), ouvert: !!c.ouvert, lu: c.lu, nonIdentifie: !!c.nonIdentifie })) : [];
  const jauges = {};
  for (const c of vinted) jauges[c.id] = rows === undefined ? undefined : jaugeDuCompte(rows, c.id, maintenant);
  const brut = load(CLE_DISCRETION, null);
  const faits = faitsForces || {
    ...faitsExtensionApp(sansSouris),
    maintenant,
    appareils: Array.isArray(appareils) ? appareils : [],
    comptes: { vinted, leboncoin: lbc, vestiaire: vc },
    lus: { vinted: lus || {} },   // la table seule ; « on lit » / « pas su » passent par `lusSu` (trois états)
    jauges,
    reprises: reg.reprises || {},
    toutArrete: etatArret({ discretion: brut, securite: load('vrm_securite_comptes', null), rows }),
  };
  const vm = pageExtension(faits);
  const ebay = garder('ebay')(autresSites ? autresSites.ebay : undefined);
  // (5 déc., sante-comptes) Les listes de comptes, nommées une fois : la règle du branchement ET le tableau « État des comptes ».
  const listes = faitsForces && faitsForces.listes ? faitsForces.listes : {
    vinted: comptesVinted === undefined ? undefined : Array.isArray(comptesVinted) ? liste : null,
    leboncoin: lbcL,
    vestiaire: vcL,
    ebay: Array.isArray(ebay) ? ebay.map((c) => ({ ...c, nom: nomCompteLie(c) })) : ebay,
  };
  const etat = etatBrancher(vm, {
    ...faits,
    maintenant: faits.maintenant || maintenant,
    appareils: faitsForces ? faits.appareils : appareils,
    listes,
    lusSu: faitsForces ? true : lus === undefined ? undefined : lus !== null,   // undefined on lit · false pas su · true lu
    ecarte: ecarteSite,
    serveur: lignesServeur(presences, maintenant),
    sites: (lirePlateformes(load(CLE_PLATEFORMES, null)) || {}).sites || null,   // (17 déc.) ses sites : le geste « aucun compte » les nomme
  });
  return { faits, vm, etat, listes, rows, reg, ecrire, brut, maintenant, autresSites, relireAutres, lus, appareils, presences, sansSouris };
}
