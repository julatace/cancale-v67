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
import { jaugeDuCompte, toutArreteDe } from '../jaugeActions.js';
import { useReglageDiscretion } from '../Discretion.jsx';
import { CLE_DISCRETION } from '../discretion.js';
import { SUPABASE_URL, sbAuth, load, lireCapturesDetail, useComptesAutresSites, faitsExtensionApp, useExtVivante, useSansSouris } from '../App.jsx';
import { nomCompteLie } from '../comptesLies.js';
import { lirePlateformes, CLE_PLATEFORMES } from '../plateformesAffichage.js';
import { signalFrais } from '../aDistance.js';
import { surRetour } from '../relireAuRetour.js';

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
      .then((rows) => { if (mort) return; setV(Array.isArray(rows) ? rows.map((x) => ({ id: String(x.id || '').replace(/^ext_appareil_/, ''), ver: String(x.ver || ''), atMs: Number(x.atMs) || 0,
        nom: [NOMS_NAV[x.nav] || '', NOMS_SYS[x.sys] || ''].filter(Boolean).join(' · '), vus: x.vus && typeof x.vus === 'object' ? x.vus : {} })).filter((x) => x.atMs > 0) : null); });
    lire();
    const m = setInterval(lire, 120000);
    return () => { mort = true; clearInterval(m); };
  }, [actif]);
  return v;
}
// La fraîcheur des lectures Vinted (`harvest_*`) : `undefined` · `null` · { uid: ms }.
export function useLectures(actif = true) {
  const [v, setV] = React.useState(undefined);
  React.useEffect(() => { if (!actif) return undefined; let mort = false;
    const pas = () => { if (!mort) setV((avant) => (avant === undefined ? null : avant)); };
    const tour = (force) => lireCapturesDetail(force ? { force: true } : undefined).then((d) => { if (!mort) { if (d) setV(d.by); else pas(); } }).catch(pas);
    tour(false);
    const arreter = surRetour(() => tour(true));   // (28 déc.) relu au retour sur VRM : le geste se fait dans un autre onglet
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
  React.useEffect(() => { if (!actif) return undefined; lire(); const m = setInterval(lire, tempsSrv().relire); return () => clearInterval(m); }, [lire, actif]);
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

  const liste = Array.isArray(comptesVinted) ? comptesVinted.filter((a) => a && a.vinted_user_id != null && !ecarte(String(a.vinted_user_id))) : [];
  const vinted = liste.map((a) => ({ id: String(a.vinted_user_id), nom: String(a.login || '') }));
  const lbc = Array.isArray(autresSites && autresSites.leboncoin) ? autresSites.leboncoin.map((c) => ({ id: c.id, nom: nomCompteLie(c), ouvert: !!c.ouvert, lu: c.lu })) : [];
  const vc = Array.isArray(autresSites && autresSites.vestiaire) ? autresSites.vestiaire.map((c) => ({ id: c.id, nom: nomCompteLie(c), ouvert: !!c.ouvert, lu: c.lu, nonIdentifie: !!c.nonIdentifie })) : [];
  const jauges = {};
  for (const c of vinted) jauges[c.id] = rows === undefined ? undefined : jaugeDuCompte(rows, c.id, maintenant);
  const brut = load(CLE_DISCRETION, null);
  const faits = faitsForces || {
    ...faitsExtensionApp(sansSouris),
    maintenant,
    appareils: Array.isArray(appareils) ? appareils : [],
    comptes: { vinted, leboncoin: lbc, vestiaire: vc },
    lus: { vinted: lus || {} },
    jauges,
    reprises: reg.reprises || {},
    toutArrete: toutArreteDe(Array.isArray(rows) ? rows : [], brut && brut.tout),
  };
  const vm = pageExtension(faits);
  const ebay = autresSites ? autresSites.ebay : undefined;
  // (5 déc., sante-comptes) Les listes de comptes, nommées une fois : la règle du branchement ET le tableau « État des comptes ».
  const listes = faitsForces && faitsForces.listes ? faitsForces.listes : {
    vinted: comptesVinted === undefined ? undefined : Array.isArray(comptesVinted) ? comptesVinted : null,
    leboncoin: autresSites ? autresSites.leboncoin : undefined,
    vestiaire: autresSites ? autresSites.vestiaire : undefined,
    ebay: Array.isArray(ebay) ? ebay.map((c) => ({ ...c, nom: nomCompteLie(c) })) : ebay,
  };
  const etat = etatBrancher(vm, {
    ...faits,
    maintenant: faits.maintenant || maintenant,
    appareils: faitsForces ? faits.appareils : appareils,
    listes,
    lusSu: faitsForces ? true : lus !== null,
    serveur: lignesServeur(presences, maintenant),
    sites: (lirePlateformes(load(CLE_PLATEFORMES, null)) || {}).sites || null,   // (17 déc.) ses sites : le geste « aucun compte » les nomme
  });
  return { faits, vm, etat, listes, rows, reg, ecrire, brut, maintenant, autresSites, relireAutres, lus, appareils, presences, sansSouris };
}
