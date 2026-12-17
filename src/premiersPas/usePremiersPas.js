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
import { load, lireTout, enTeteSession, useAbonnementLu, etatNuageLu, onSyncChange, onCloudReady, regimeFiscal, prixAchatDe } from '../App.jsx';
import { etatAbonnement } from '../abonnement/etatAbonnement.js';
import { CLE_ROLES_COMPTES } from '../rolesComptes.js';
import { lirePlateformes, CLE_PLATEFORMES } from '../plateformesAffichage.js';
import { MOTIF_LIGNES_TIERS } from '../kopsCapte.js';
import { etapesPremiersPas, etatPremiersPas } from './regle.js';
import { lireInstallerIci } from '../installer/tuto.js';

// (17 déc.) VRM sur l'écran d'accueil : le cas de CET appareil, relu quand le navigateur offre l'installation, quand elle
// est faite, quand l'affichage passe en plein écran (ouverte depuis l'icône) ou au retour sur la page.
function useInstaller(actif) {
  const [v, setV] = React.useState(() => (actif ? lireInstallerIci() : null));
  React.useEffect(() => {
    if (!actif) return undefined;
    const relire = () => setV(lireInstallerIci());
    const evs = ['vrm:invite-installation', 'appinstalled', 'focus'];
    evs.forEach((n) => window.addEventListener(n, relire));
    let mq = null; try { mq = window.matchMedia('(display-mode: standalone)'); mq.addEventListener('change', relire); } catch (_) { mq = null; }
    return () => { evs.forEach((n) => window.removeEventListener(n, relire)); try { if (mq) mq.removeEventListener('change', relire); } catch (_) {} };
  }, [actif]);
  return v;
}

// Les adresses de réception et leur preuve (la même route que Paramètres → E-mails).
export async function lirePreuvesPremiersPas() {
  try {
    const r = await fetch('/api/email-rattacher?mode=preuves', { headers: { ...enTeteSession() }, cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return j && j.ok ? j : null;
  } catch (_) { return null; }
}
function useLu(lire, actif) {
  const [v, setV] = React.useState(undefined);
  React.useEffect(() => {
    if (!actif) return undefined;
    let mort = false;
    Promise.resolve().then(lire).then((x) => { if (!mort) setV(x === undefined ? null : x); }, () => { if (!mort) setV(null); });
    return () => { mort = true; };
  }, [actif]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

// (17 déc., accompagnement-app) LES PREMIERS GESTES, lus sur la ligne synchronisée (aucune requête : `load` de toujours).
// Le nuage pas lu ⇒ `undefined` ; sa lecture ratée ⇒ `null` ; relu quand une de ces clés change (ce geste, sur un autre écran).
export const CLES_GESTES_PP = Object.freeze(['vinted_buyprice_by_num', 'vinted_annonce_numeros', 'vinted_bords_printed', 'vrm_vc_imprimes', 'vrm_colis_aposter', 'vinted_regime']);
const compte = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.values(o).filter((v) => v != null && v !== '' && v !== false).length : 0);
export function lireGestesPremiersPas() {
  const nuage = etatNuageLu();
  if (nuage === 'lecture') return undefined;
  if (nuage !== 'pret') return null;
  try {
    const fiches = load('vinted_annonce_numeros', {}) || {};
    const couts = load('vinted_buyprice_by_num', {}) || {};
    const L = fiches && typeof fiches === 'object' ? Object.values(fiches).filter((f) => f && typeof f === 'object') : [];
    const avecPrix = L.filter((f) => { const p = prixAchatDe(f, couts); return p != null && p > 0; }).length;
    const prixSeuls = Object.values(couts).filter((v) => { const p = parseFloat(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(p) && p > 0; }).length;
    const pub = load('vrm_colis_aposter', null);
    const aPoster = pub && typeof pub === 'object' && Number.isFinite(Number(pub.total)) ? Number(pub.total) : null;
    return { prix: Math.max(avecPrix, prixSeuls), articles: L.length, imprimes: compte(load('vinted_bords_printed', {})) + compte(load('vrm_vc_imprimes', {})), aPoster, regime: regimeFiscal() };
  } catch (_) { return null; }
}
function useGestes(actif) {
  // Lu une fois, puis relu sur l'événement (jamais à chaque rendu : les fiches peuvent peser lourd).
  const [v, setV] = React.useState(() => (actif ? lireGestesPremiersPas() : undefined));
  React.useEffect(() => {
    if (!actif) return undefined;
    let t = 0;
    const maj = () => { clearTimeout(t); t = setTimeout(() => setV(lireGestesPremiersPas()), 120); };
    const f = (e) => { const k = e && e.detail && e.detail.k; if (!k || CLES_GESTES_PP.includes(k)) maj(); };
    window.addEventListener('vrm:save', f);
    const off1 = onCloudReady(maj), off2 = onSyncChange(maj);
    maj();
    return () => { clearTimeout(t); window.removeEventListener('vrm:save', f); off1(); off2(); };
  }, [actif]);
  return v;
}

export function usePremiersPas({ comptesVinted, ecarte = () => false, actif = true }) {
  const br = useBrancher({ comptesVinted, ecarte });
  const kops = useLu(() => lireTout(`id=like.${MOTIF_LIGNES_TIERS}&select=id`).then((l) => (Array.isArray(l) ? l : null)), actif);
  const emails = useLu(lirePreuvesPremiersPas, actif);
  const abo = useAbonnementLu();
  const gestes = useGestes(actif);
  const installer = useInstaller(actif);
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
    abonnement: etatAbonnement(abo),
    installer,
    gestes,
  };
  const etapes = etapesPremiersPas(faits);
  return { ...etatPremiersPas(etapes), faits };
}
